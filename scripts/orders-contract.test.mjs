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

const validateCase = validatorFor('Case');
const validateCaseInput = validatorFor('CaseInput');
const validateProblem = validatorFor('ProblemDetails');

test('Orders API publishes exactly three LEGACY_ENTITY adapter operations', () => {
  assert.equal(contract.openapi, '3.1.0');
  assert.ok(contract.paths['/orders']?.get);
  assert.ok(contract.paths['/orders']?.post);
  assert.ok(contract.paths['/orders/{id}']?.get);
  assert.deepEqual(Object.keys(contract.paths).sort(), ['/orders', '/orders/{id}']);
  assert.deepEqual([
    contract.paths['/orders'].get.operationId,
    contract.paths['/orders'].post.operationId,
    contract.paths['/orders/{id}'].get.operationId,
  ], ['listOrders', 'createOrder', 'getOrderById']);
  assert.match(contract.info.description, /LEGACY_ENTITY/);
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
  assert.equal(list.responses['200'].content['application/json'].schema.items.$ref, '#/components/schemas/Case');
  assert.equal(create.requestBody.required, true);
  assert.equal(create.requestBody.content['application/json'].schema.$ref, '#/components/schemas/CaseInput');
  assert.equal(create.responses['201'].content['application/json'].schema.$ref, '#/components/schemas/Case');
  assert.equal(getOne.parameters[0].in, 'path');
  assert.equal(getOne.parameters[0].required, true);
  assert.equal(getOne.responses['200'].content['application/json'].schema.$ref, '#/components/schemas/Case');
  for (const operation of [list, create, getOne]) {
    for (const status of ['400', '401']) {
      const entry = operation.responses[status];
      const response = entry.$ref ? resolveLocalRef(entry.$ref) : entry;
      assert.equal(response.content['application/problem+json'].schema.$ref, '#/components/schemas/ProblemDetails');
    }
  }
});

test('Case schema accepts the adapted LEGACY_ENTITY representation and rejects extra fields', () => {
  const valid = {
    id: 1001, version: 1, invalid: false, in_checklist: false,
    case_type_id: 2, department_id: 7, case_status_id: 3,
    created_at: '2026-11-07T10:30:00Z', invalid_at: null,
    case_number: 'CASE-2026-001', archive_case_number: null,
    description: 'Synthetic demonstration case',
  };
  assert.equal(validateCase(valid), true, JSON.stringify(validateCase.errors));
  assert.equal(validateCase({ ...valid, owner_id: 'not-public' }), false);
  assert.equal(validateCase({ ...valid, version: 0 }), false);
});

test('CaseInput requires legacy reference IDs and rejects server-controlled fields', () => {
  const valid = { case_type_id: 2, department_id: 7, case_status_id: 3, description: 'Synthetic case' };
  assert.equal(validateCaseInput(valid), true, JSON.stringify(validateCaseInput.errors));
  assert.equal(validateCaseInput({ case_type_id: 2, department_id: 7 }), false);
  assert.equal(validateCaseInput({ ...valid, id: 1001 }), false);
  assert.equal(validateCaseInput({ ...valid, owner_id: 'forged' }), false);
  assert.equal(validateCaseInput({ ...valid, description: 'x'.repeat(4001) }), false);
});

test('ProblemDetails follows the documented error shape', () => {
  assert.equal(validateProblem({
    type: 'urn:orders-api:problems:404', title: 'Order not found', status: 404,
    detail: 'No case was found for the supplied identifier.',
  }), true);
  assert.equal(validateProblem({ title: 'Not found', status: 404 }), false);
});
