import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '@stoplight/yaml';

const html = readFileSync(new URL('../openapi/index.html', import.meta.url), 'utf8');
const contract = parse(readFileSync(new URL('../openapi/openapi.yaml', import.meta.url), 'utf8'));

assert.match(html, /<title>Orders API \| API Reference<\/title>/, 'Page title must identify the Orders API reference');
assert.match(html, /<html lang="en">/, 'Page must declare its document language');
assert.match(html, /name="viewport"/, 'Page must include a responsive viewport');
assert.match(html, /id="authentication"/, 'Authentication section is required');
assert.match(html, /id="schemas"/, 'Schemas section is required');
assert.match(html, /id="errors"/, 'Errors section is required');

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
for (const anchor of anchors) {
  assert.ok(ids.has(anchor), `Navigation target #${anchor} does not exist`);
}

const operations = [
  { path: '/orders', method: 'get', id: 'list-orders' },
  { path: '/orders', method: 'post', id: 'create-order' },
  { path: '/orders/{id}', method: 'get', id: 'get-order' },
];

for (const operation of operations) {
  const definition = contract.paths[operation.path]?.[operation.method];
  assert.ok(definition, `OpenAPI operation ${operation.method.toUpperCase()} ${operation.path} is missing`);
  assert.ok(ids.has(operation.id), `Reference page section #${operation.id} is missing`);
  assert.ok(html.includes(operation.path), `Reference page does not show path ${operation.path}`);
  for (const status of Object.keys(definition.responses)) {
    assert.ok(
      new RegExp(`(?:status-code[^>]*>\\s*)${status}(?:\\s*<)`).test(html),
      `Reference page does not document response ${status} for ${operation.method.toUpperCase()} ${operation.path}`,
    );
  }
}

assert.match(html, /SUPABASE_PUBLISHABLE_KEY/, 'Examples must use a publishable-key placeholder');
assert.match(html, /SUPABASE_ACCESS_TOKEN/, 'Examples must use an access-token placeholder');
assert.doesNotMatch(html, /eyJ[A-Za-z0-9_-]{20,}\./, 'A JWT must never be embedded in public documentation');
assert.doesNotMatch(html, /service_role/i, 'A service-role key must never appear in public documentation');

console.log('Orders API reference checks passed: page metadata, navigation, 3 OpenAPI operations, response codes, and credential safety.');
