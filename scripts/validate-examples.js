#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

let Ajv2020;
let parseYaml;
try {
  const ajvModule = require('ajv/dist/2020');
  Ajv2020 = ajvModule.default || ajvModule;
  ({ parse: parseYaml } = require('@stoplight/yaml'));
} catch (error) {
  fail(`Required validator dependency cannot be loaded: ${error.message}`);
  process.exit(1);
}

const files = process.argv.slice(2);
const defaultFiles = [
  'openapi/openapi.yaml',
  'openapi/navigation-api.yaml',
  'openapi.yaml',
];
const targets = files.length ? files : defaultFiles;
let totalExamples = 0;
let totalFailures = 0;

function hasOwn(value, key) {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function pointerGet(document, pointer) {
  if (!pointer.startsWith('#/')) {
    throw new Error(`Only local JSON Pointer references are supported: ${pointer}`);
  }
  return pointer.slice(2).split('/').reduce((value, part) => {
    const key = part.replace(/~1/g, '/').replace(/~0/g, '~');
    if (value === null || typeof value !== 'object' || !hasOwn(value, key)) {
      throw new Error(`Unresolved reference: ${pointer}`);
    }
    return value[key];
  }, document);
}

function resolveObject(node, document, stack = new Set()) {
  if (!node || typeof node !== 'object' || Array.isArray(node) || !node.$ref) return node;
  const ref = node.$ref;
  if (stack.has(ref)) throw new Error(`Circular OpenAPI object reference: ${ref}`);
  const target = pointerGet(document, ref);
  const nextStack = new Set(stack);
  nextStack.add(ref);
  const resolved = resolveObject(target, document, nextStack);
  return { ...resolved, ...Object.fromEntries(Object.entries(node).filter(([key]) => key !== '$ref')) };
}

function rewriteSchemaRefs(value, baseUri) {
  if (Array.isArray(value)) return value.map(item => rewriteSchemaRefs(item, baseUri));
  if (!value || typeof value !== 'object') return value;
  const result = {};
  for (const [key, child] of Object.entries(value)) {
    result[key] = key === '$ref' && typeof child === 'string' && child.startsWith('#/')
      ? `${baseUri}${child}`
      : rewriteSchemaRefs(child, baseUri);
  }
  return result;
}

function reportExample(ajv, schema, value, label, baseUri) {
  totalExamples += 1;
  try {
    const preparedSchema = rewriteSchemaRefs(schema, baseUri);
    const validate = ajv.compile(preparedSchema);
    if (!validate(value)) {
      totalFailures += 1;
      console.error(`FAIL ${label}`);
      for (const issue of validate.errors || []) {
        console.error(`  ${issue.instancePath || '/'}: ${issue.message || 'schema validation failed'}`);
      }
    }
  } catch (error) {
    totalFailures += 1;
    console.error(`FAIL ${label}: validator error: ${error.message}`);
  }
}

function collectSchemaExamples(schema, label, ajv, baseUri, seen = new WeakSet()) {
  if (!schema || typeof schema !== 'object' || seen.has(schema)) return;
  seen.add(schema);

  if (hasOwn(schema, 'example')) {
    reportExample(ajv, schema, schema.example, `${label} (example)`, baseUri);
  }
  if (Array.isArray(schema.examples)) {
    schema.examples.forEach((value, index) =>
      reportExample(ajv, schema, value, `${label} (examples[${index}])`, baseUri));
  }

  for (const [key, child] of Object.entries(schema)) {
    if (key === 'example' || key === 'examples' || key === '$ref') continue;
    if (Array.isArray(child)) {
      child.forEach((item, index) => collectSchemaExamples(item, `${label}/${key}/${index}`, ajv, baseUri, seen));
    } else if (child && typeof child === 'object') {
      collectSchemaExamples(child, `${label}/${key}`, ajv, baseUri, seen);
    }
  }
}

function collectMediaExamples(media, label, ajv, baseUri) {
  if (!media || typeof media !== 'object') return;
  if (media.schema) {
    if (hasOwn(media, 'example')) {
      reportExample(ajv, media.schema, media.example, `${label} (media example)`, baseUri);
    }
    if (media.examples && typeof media.examples === 'object') {
      for (const [name, exampleObject] of Object.entries(media.examples)) {
        if (exampleObject && hasOwn(exampleObject, 'value')) {
          reportExample(ajv, media.schema, exampleObject.value, `${label} (media examples.${name})`, baseUri);
        } else if (exampleObject && hasOwn(exampleObject, 'externalValue')) {
          console.warn(`SKIP ${label} (media examples.${name}): externalValue is not fetched by this offline validator`);
        }
      }
    }
    collectSchemaExamples(media.schema, `${label}/schema`, ajv, baseUri);
  }
}

function validateDocument(file) {
  const source = fs.readFileSync(file, 'utf8');
  const document = parseYaml(source);
  if (!document || document.openapi !== '3.1.0') {
    throw new Error('Expected a valid OpenAPI 3.1.0 document');
  }

  const baseUri = `https://openapi-validation.invalid/${encodeURIComponent(path.basename(file))}`;
  const ajv = new Ajv2020({
    allErrors: true,
    strict: false,
    validateSchema: false,
    addUsedSchema: false,
    allowUnionTypes: true,
  });

  // Register the complete document so local #/components/... references resolve
  // from every extracted schema without detaching component definitions.
  ajv.addSchema(document, baseUri);

  const components = document.components || {};
  for (const [name, schema] of Object.entries(components.schemas || {})) {
    collectSchemaExamples(schema, `${file}#/components/schemas/${name}`, ajv, baseUri);
  }

  for (const [route, pathItemValue] of Object.entries(document.paths || {})) {
    const pathItem = resolveObject(pathItemValue, document);
    for (const [method, operation] of Object.entries(pathItem || {})) {
      if (!['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'].includes(method)) continue;
      const operationLabel = `${file} ${method.toUpperCase()} ${route}`;

      for (const [index, parameterValue] of (operation.parameters || []).entries()) {
        const parameter = resolveObject(parameterValue, document);
        if (!parameter.schema) continue;
        if (hasOwn(parameter, 'example')) {
          reportExample(ajv, parameter.schema, parameter.example, `${operationLabel} parameter ${parameter.name || index}`, baseUri);
        }
        if (parameter.examples && typeof parameter.examples === 'object') {
          for (const [name, exampleObject] of Object.entries(parameter.examples)) {
            if (exampleObject && hasOwn(exampleObject, 'value')) {
              reportExample(ajv, parameter.schema, exampleObject.value, `${operationLabel} parameter ${parameter.name || index} example ${name}`, baseUri);
            }
          }
        }
        collectSchemaExamples(parameter.schema, `${operationLabel}/parameters/${index}`, ajv, baseUri);
      }

      if (operation.requestBody) {
        const requestBody = resolveObject(operation.requestBody, document);
        for (const [mediaType, media] of Object.entries(requestBody.content || {})) {
          collectMediaExamples(media, `${operationLabel} requestBody ${mediaType}`, ajv, baseUri);
        }
      }

      for (const [status, responseValue] of Object.entries(operation.responses || {})) {
        const response = resolveObject(responseValue, document);
        for (const [mediaType, media] of Object.entries(response.content || {})) {
          collectMediaExamples(media, `${operationLabel} response ${status} ${mediaType}`, ajv, baseUri);
        }
      }
    }
  }

  console.log(`CHECKED ${file}`);
}

for (const file of targets) {
  try {
    if (!fs.existsSync(file)) throw new Error('file does not exist');
    validateDocument(file);
  } catch (error) {
    totalFailures += 1;
    console.error(`ERROR ${file}: ${error.message}`);
  }
}

console.log(`Example validation: ${totalExamples} checked, ${totalFailures} failed.`);
if (totalFailures > 0) process.exit(1);
if (totalExamples === 0) {
  console.error('ERROR: no inline examples were discovered; refusing a false-green result.');
  process.exit(1);
}
