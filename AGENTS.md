# Engineering rules for this repository

## Purpose
This repository demonstrates evidence-based API documentation engineering and automated quality controls. Keep claims aligned with source files, deployed behavior, and recorded CI evidence.

## Quality gates
- HARD GATE: every required validation job must succeed before the Pages build can run.
- SOFT GATE: README badges, metrics, and completion claims are updated only from real workflow runs.
- EVIDENCE: distinguish configured, executed, and verified behavior. Record workflow URL, commit, job result, exit code, and HTTP status where applicable.

## Validation rules
- Validate every maintained OpenAPI document, not only the first specification.
- OpenAPI files in this repository are YAML; do not parse them with JSON.parse.
- Example validation must use a real JSON Schema validator compatible with OpenAPI 3.1 / JSON Schema 2020-12.
- Missing validator dependencies, unresolved references, parser errors, and zero discovered examples are failures. Never downgrade to shallow type checks or a zero-dependency imitation.
- Keep internal references resolvable against the complete OpenAPI document.
- Do not silently skip invalid or unsupported examples.

## Runtime smoke tests
- Smoke tests are read-only and use GET only.
- The Orders API unauthenticated probe expects HTTP 401 from the deployed Edge Function.
- Do not send POST, PATCH, PUT, or DELETE requests in smoke tests.
- Do not print response bodies, credentials, tokens, customer data, or personal data in CI logs.
- Network failures, timeouts, DNS errors, and unexpected HTTP statuses must fail the job.

## CI/CD safety
- Pin third-party GitHub Actions to immutable commit SHAs.
- Do not use continue-on-error to conceal required check failures.
- Do not alter the GitHub Pages publishing mechanism to bypass required gates.
- Do not claim branch protection is active unless verified in repository settings.
- Do not update documentation with hypothetical CI results.

## Change discipline
- Preserve the distinction between source-backed facts, observed runtime behavior, AI-generated suggestions, and recommendations.
- Never invent API behavior, test results, metrics, or implementation details.
- Keep secrets in GitHub Secrets and non-sensitive configuration in GitHub Variables. Never print their values.
