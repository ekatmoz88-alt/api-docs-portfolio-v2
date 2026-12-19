'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const validator = path.join(__dirname, 'validate-examples.js');

function runValidator(source) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'openapi-example-test-'));
  const file = path.join(directory, 'fixture.yaml');
  try {
    fs.writeFileSync(file, source, 'utf8');
    return spawnSync(process.execPath, [validator, file], {
      encoding: 'utf8',
      cwd: process.cwd(),
      timeout: 15000,
    });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

const base = `openapi: 3.1.0
info:
  title: Validator fixture
  version: 1.0.0
paths:
  /records:
    get:
      responses:
        '200':
          description: A record
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Record'
              example: EXAMPLE_VALUE
components:
  schemas:
    Record:
      type: object
      required: [name]
      properties:
        name:
          type: string
    FeatureFlag:
      type: boolean
      examples: [false]
`;

test('accepts valid examples, false values, and local component references', () => {
  const result = runValidator(base.replace('EXAMPLE_VALUE', '{ name: sample }'));
  assert.equal(result.error, undefined, result.error && result.error.message);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Example validation: 2 checked, 0 failed\./);
});

test('rejects an example that violates a referenced schema', () => {
  const result = runValidator(base.replace('EXAMPLE_VALUE', '{}'));
  assert.equal(result.error, undefined, result.error && result.error.message);
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout + result.stderr, /FAIL/);
});
