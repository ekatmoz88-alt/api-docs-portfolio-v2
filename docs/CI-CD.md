# CI/CD Architecture and Execution Evidence

## Scope

This document describes the configured documentation quality pipeline. It separates deterministic contract checks, a narrow runtime probe, site building, and publication.

## Pipeline

The workflow is defined in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

```text
Pull request to main / push to main
                 |
       +---------+----------+------------------+
       |                    |                  |
       v                    v                  v
  quality              spectral-lint     contract-validation
  - npm ci             - npm ci           - npm ci
  - npm audit          - Spectral         - AJV 2020-12
  - Spectral                              - regression tests
  - Redocly
       |                    |                  |
       +--------------------+------------------+
                            |
                            v
                     smoke-get-only
                     - GET /orders
                     - no credentials
                     - expect HTTP 401
                            |
                            v
                       build-pages
                 needs all four checks
                            |
                            v
                      deploy-pages
                push to main only
```

The four required checks run independently. The Jekyll build waits for all of them. The existing Pages deployment job still runs only for pushes to `main`.

## Required checks

| Job | What it checks | Success condition |
|---|---|---|
| `quality` | Locked dependency installation, npm audit, Spectral, Redocly | All commands exit 0 |
| `spectral-lint` | Independent Spectral pass over all three OpenAPI documents | Spectral exits 0 |
| `contract-validation` | OpenAPI YAML parsing, inline examples against JSON Schema 2020-12, validator regression tests | All examples valid and both regression tests pass |
| `smoke-get-only` | Unauthenticated GET to the Orders Edge Function | HTTP 401 |
| `build-pages` | Jekyll site build | All four required jobs pass and build exits 0 |
| `deploy-pages` | Publish Pages artifact | Push to `main` and successful build |

## OpenAPI scope

All three maintained OpenAPI 3.1 YAML documents are checked:

- `openapi/openapi.yaml`
- `openapi/navigation-api.yaml`
- `openapi.yaml`

Spectral and Redocly provide independent lint checks. The AJV-based validator checks inline schema examples, including component references and examples that contain falsy values such as `false`.

The validator dependencies are declared explicitly in `package.json` and locked in `package-lock.json`. A missing dependency, YAML parser error, unresolved reference, invalid example, or zero discovered examples fails the job. No shallow type-check fallback is used.

## Runtime smoke-test boundary

The smoke job sends only:

`GET https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api/orders?limit=1&offset=0`

It sends no token, logs no response body, and expects HTTP 401.

A passing result proves only that the endpoint was reachable and rejected an unauthenticated request as expected. It does not prove authenticated order retrieval, business logic, database correctness, or behavior for every user.

DNS/network errors, timeouts, and any HTTP status other than 401 fail the smoke job. A small retry allowance handles transient network errors without changing the expected status.

## Publication gate

`build-pages` has explicit dependencies on:

- `quality`
- `spectral-lint`
- `contract-validation`
- `smoke-get-only`

There is no `continue-on-error` on these required checks. A failed or skipped required job prevents the Pages build from running. The existing Jekyll build and Pages deployment actions remain unchanged.

## Execution evidence

The latest verified pull-request run is [Run #115](https://github.com/ekatmoz88-alt/api-docs-portfolio-v2/actions/runs/49194506468).

- **Commit:** `1dc2c170e6b1e4d3deecbce39935da679cf31be2`
- **Conclusion:** `success`
- **Required jobs:** `quality`, `spectral-lint`, `contract-validation`, `smoke-get-only` — all successful
- **Example validation:** 61 checked, 0 failed
- **Validator regression tests:** 2 passed, 0 failed
- **Runtime smoke:** HTTP 401
- **Jekyll build:** successful
- **Pages deployment:** skipped as expected for a pull request

A workflow result is evidence only for the exact commit and configuration that ran. For each recorded run, inspect:

- workflow run URL and commit SHA;
- each required job conclusion;
- `npm ci` result;
- validator summary (examples checked and failures);
- regression-test pass/fail count;
- HTTP status from the smoke test;
- Jekyll build result.

Do not transfer a PASS result to a later commit without checking that commit's own run.

## Checks not claimed

This pipeline does not currently run:
- authenticated end-to-end Orders API tests;
- full business-rule or database integration tests;
- automated semantic evaluation by an LLM;
- an autonomous AI coding agent.

See [AI-assisted Quality Engineering](AI-QUALITY-ENGINEERING.md) for the evidence model and review boundaries.

Orders API contract tests validate the OpenAPI operations, authentication schemes, and schemas. Runtime assertions run against an isolated local mock server; they do not mutate or claim to test the deployed service. The deployed-service smoke test remains unauthenticated and GET-only.
