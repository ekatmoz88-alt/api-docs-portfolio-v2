import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from '@stoplight/yaml';

const contractPath = new URL('../openapi/openapi.yaml', import.meta.url);
const contract = parse(readFileSync(contractPath, 'utf8'));
const contractId = 'urn:orders-api:openapi:3.1.0';
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addFormat('int64', { type: 'number', validate: Number.isInteger });
ajv.addSchema(contract, contractId);

function validatorFor(name) {
  return ajv.compile({ $ref: `${contractId}#/components/schemas/${name}` });
}

function resolveLocalRef(ref) {
  assert.ok(ref.startsWith('#/'), `Expected a local reference, got ${ref}`);
  return ref.slice(2).split('/').reduce((value, part) => {
    const key = part.replace(/~1/g, '/').replace(/~0/g, '~');
    return value[key];
  }, contract);
}

const validateOrder = validatorFor('Order');
const validateOrderInput = validatorFor('OrderInput');
const validateProblem = validatorFor('ProblemDetails');
const validateStatus = validatorFor('OrderStatus');

test('Orders API publishes the expected OpenAPI 3.1 operations', () => {
  assert.equal(contract.openapi, '3.1.0');
  assert.ok(contract.paths['/orders']?.get);
  assert.ok(contract.paths['/orders']?.post);
  assert.ok(contract.paths['/orders/{id}']?.get);
  assert.deepEqual(
    [
      contract.paths['/orders'].get.operationId,
      contract.paths['/orders'].post.operationId,
      contract.paths['/orders/{id}'].get.operationId,
    ],
    ['listOrders', 'createOrder', 'getOrderById'],
  );
});

test('Orders API requires both Supabase API key and bearer authentication', () => {
  assert.deepEqual(contract.security, [{ apiKeyAuth: [], bearerAuth: [] }]);
  assert.equal(contract.components.securitySchemes.apiKeyAuth.name, 'apikey');
  assert.equal(contract.components.securitySchemes.bearerAuth.scheme, 'bearer');
});

test('operations bind their request and response schemas to the shared components', () => {
  const list = contract.paths['/orders'].get;
  const create = contract.paths['/orders'].post;
  const getOne = contract.paths['/orders/{id}'].get;

  assert.equal(list.responses['200'].content['application/json'].schema.type, 'array');
  assert.equal(list.responses['200'].content['application/json'].schema.items.$ref, '#/components/schemas/Order');
  assert.equal(create.requestBody.required, true);
  assert.equal(create.requestBody.content['application/json'].schema.$ref, '#/components/schemas/OrderInput');
  assert.equal(create.responses['201'].content['application/json'].schema.$ref, '#/components/schemas/Order');
  assert.equal(getOne.parameters[0].in, 'path');
  assert.equal(getOne.parameters[0].required, true);
  assert.equal(getOne.responses['200'].content['application/json'].schema.$ref, '#/components/schemas/Order');

  for (const operation of [list, create, getOne]) {
    for (const status of ['400', '401']) {
      const responseEntry = operation.responses[status];
      const response = responseEntry.$ref ? resolveLocalRef(responseEntry.$ref) : responseEntry;
      assert.equal(response.content['application/problem+json'].schema.$ref, '#/components/schemas/ProblemDetails');
    }
  }
});

test('Order schema accepts a complete order and rejects missing or extra fields', () => {
  const valid = {
    id: 1001,
    status: 'pending',
    created_at: '2026-11-07T10:30:00Z',
  };
  assert.equal(validateOrder(valid), true, JSON.stringify(validateOrder.errors));
  assert.equal(validateOrder({ id: 1001, status: 'pending' }), false);
  assert.equal(validateOrder({ ...valid, customer_secret: 'not-allowed' }), false);
});

test('OrderInput accepts only a supported status', () => {
  assert.equal(validateOrderInput({ status: 'pending' }), true);
  assert.equal(validateOrderInput({ status: 'unknown' }), false);
  assert.equal(validateOrderInput({ status: 'pending', id: 99 }), false);
  assert.equal(validateStatus('shipped'), true);
  assert.equal(validateStatus('cancelled'), false);
});

test('ProblemDetails follows the documented error shape', () => {
  assert.equal(validateProblem({
    type: 'urn:orders-api:problems:404',
    title: 'Order not found',
    status: 404,
    detail: 'No order was found for the supplied identifier.',
  }), true, JSON.stringify(validateProblem.errors));
  assert.equal(validateProblem({ title: 'Not found', status: 404 }), false);
});
