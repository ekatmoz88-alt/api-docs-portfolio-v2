import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = Number(process.env.PORT || 4011);
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['scripts/test-api-server.mjs'], {
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let output = '';
server.stdout.on('data', chunk => output += chunk);
server.stderr.on('data', chunk => output += chunk);

async function request(path, options = {}) {
  return fetch(base + path, { ...options, signal: AbortSignal.timeout(3000) });
}

async function jsonResponse(path, expectedStatus, options = {}) {
  const response = await request(path, options);
  assert.equal(response.status, expectedStatus);
  const body = await response.json();
  const expectedType = expectedStatus >= 400 ? /application\/problem\+json/i : /application\/json/i;
  assert.match(response.headers.get('content-type') || '', expectedType);
  return body;
}

function checkCase(record) {
  assert.equal(typeof record.id, 'number');
  assert.equal(typeof record.version, 'number');
  assert.equal(typeof record.invalid, 'boolean');
  assert.equal(typeof record.in_checklist, 'boolean');
  for (const key of ['case_type_id', 'department_id', 'case_status_id']) assert.ok(Number.isSafeInteger(record[key]) && record[key] > 0);
  assert.equal(typeof record.created_at, 'string');
  assert.doesNotThrow(() => new Date(record.created_at).toISOString());
}

function checkProblem(body, status) {
  for (const key of ['type', 'title', 'status', 'detail']) assert.ok(Object.hasOwn(body, key), `Missing ${key}`);
  assert.equal(typeof body.title, 'string');
  assert.equal(typeof body.detail, 'string');
  assert.equal(body.status, status);
  assert.match(body.type, /^urn:orders-api:problems:\d+$/);
}

async function readiness() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Mock server stopped: ${output}`);
    try {
      const body = await jsonResponse('/health', 200);
      assert.equal(body.status, 'ok');
      return;
    } catch {
      await delay(250);
    }
  }
  throw new Error(`Readiness timeout: ${output}`);
}

async function run() {
  await readiness();

  let body = await jsonResponse('/orders', 200);
  assert.ok(Array.isArray(body));
  body.forEach(checkCase);
  console.log('PASS GET /orders — 200 and Case[] response');

  body = await jsonResponse('/orders?limit=1&offset=0', 200);
  assert.equal(body.length, 1);
  checkCase(body[0]);
  console.log('PASS GET /orders pagination — 200');

  body = await jsonResponse('/orders?limit=0', 400);
  checkProblem(body, 400);
  console.log('PASS GET /orders invalid pagination — 400');

  body = await jsonResponse('/orders', 201, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ case_type_id: 2, department_id: 7, case_status_id: 3, description: 'Synthetic test case' }),
  });
  checkCase(body);
  console.log('PASS POST /orders — 201 and Case response');

  body = await jsonResponse('/orders', 400, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ case_type_id: 2, department_id: 7 }),
  });
  checkProblem(body, 400);
  console.log('PASS POST /orders missing required case_status_id — 400');

  body = await jsonResponse('/orders', 400, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ case_type_id: 2, department_id: 7, case_status_id: 3, id: 10 }),
  });
  checkProblem(body, 400);
  console.log('PASS POST /orders rejects unknown fields — 400');

  body = await jsonResponse('/orders', 413, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-mock-response-code': '413' },
    body: JSON.stringify({ case_type_id: 2, department_id: 7, case_status_id: 3 }),
  });
  checkProblem(body, 413);
  console.log('PASS POST /orders oversized payload — 413');

  body = await jsonResponse('/orders', 400, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  checkProblem(body, 400);
  console.log('PASS POST /orders invalid JSON — 400');

  body = await jsonResponse('/orders/1', 200);
  checkCase(body);
  assert.equal(body.id, 1);
  console.log('PASS GET /orders/{id} — 200');

  body = await jsonResponse('/orders/abc', 400);
  checkProblem(body, 400);
  console.log('PASS GET /orders/{id} invalid ID — 400');

  body = await jsonResponse('/orders/999', 404);
  checkProblem(body, 404);
  console.log('PASS GET /orders/{id} not found — 404');

  body = await jsonResponse('/orders', 401, { headers: { 'x-mock-response-code': '401' } });
  checkProblem(body, 401);
  console.log('PASS GET /orders unauthenticated — 401');

  body = await jsonResponse('/orders', 401, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-mock-response-code': '401',
    },
    body: JSON.stringify({ case_type_id: 2, department_id: 7, case_status_id: 3 }),
  });
  checkProblem(body, 401);
  console.log('PASS POST /orders unauthenticated — 401');

  console.log('SUCCESS: All 13 Orders API runtime assertions passed against the local LEGACY_ENTITY contract mock.');
}

try {
  await run();
} catch (error) {
  console.error('Orders API runtime tests failed:', error);
  process.exitCode = 1;
} finally {
  server.kill('SIGTERM');
}
