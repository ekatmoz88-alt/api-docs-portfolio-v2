#!/usr/bin/env bash
set -euo pipefail

node --check scripts/test-api-server.mjs
node --check scripts/api.test.mjs
node --check scripts/orders-contract.test.mjs
npm run lint:openapi
npm run validate:examples
npm run test:validator
npm run test:orders-contract
npm run test:orders-api
