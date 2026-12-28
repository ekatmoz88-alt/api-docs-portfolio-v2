# API Documentation Portfolio V2

A documentation engineering portfolio demonstrating API contracts, evidence-based QA, and AI-assisted review methodology.

**Published documentation portal:** https://ekatmoz88-alt.github.io/api-docs-portfolio-v2/

**Focus:** REST APIs · OpenAPI 3.1 · API contract QA · AI-assisted review methodology · Docs-as-Code · CI/CD

## Project overview

This repository brings together API specifications, documentation examples, integration case studies, and automated documentation checks. It demonstrates how API documentation can be structured, validated, and published as part of a version-controlled workflow.

## Selected work

| Artifact | What it demonstrates |
|---|---|
| [Orders API specification](openapi/openapi.yaml) | OpenAPI 3.1, REST endpoints, schemas, and examples |
| [Orders API Quickstart](quickstart.md) | Authentication and request examples for the deployed API |
| [Navigation API specification](openapi/navigation-api.yaml) | A second API contract used in validation workflows |
| [Synthetic SOAP Contract Lab](synthetic-soap-contract-lab.html) | Invented SOAP 1.1 contract, XML examples, documentation gaps, SOAP Fault handling, and response XSD validation |
| [Portfolio landing page](index.md) | Information architecture, layout, and project navigation |
| [CI/CD architecture and execution evidence](docs/CI-CD.md) | Independent contract, example, and runtime gates with a recorded CI run |
| [AI-assisted quality engineering model](docs/AI-QUALITY-ENGINEERING.md) | Evidence statuses, deterministic validation, human review, and publication gates |
| [Supabase technical documentation](docs/technical/README.md) | PostgreSQL schema, RLS policies, Supabase Data API, and OpenAPI 3.1 contract |


## Skills and tools

- **API contracts:** OpenAPI 3.1, synthetic SOAP 1.1/XML, XSD, YAML
- **Code & Runtimes:** Node.js, PostgreSQL
- **Documentation:** Markdown, HTML, Jekyll
- **Validation:** Redocly CLI, Spectral, AJV 2020-12, Node.js test runner
- **Version control:** Git, GitHub
- **Automation:** GitHub Actions, Node.js, npm
- **API exploration:** Postman

## Documentation workflow

The GitHub Actions pipeline installs locked dependencies, audits npm packages, runs Spectral and Redocly over all three OpenAPI documents, validates inline examples with AJV 2020-12, runs Orders API contract and local mock-runtime tests, probes the deployed API with a read-only unauthenticated GET, and builds the Jekyll site. Current check results and deployment history are available in [GitHub Actions](https://github.com/ekatmoz88-alt/api-docs-portfolio-v2/actions). Pull-request runs build and validate the site; deployment to GitHub Pages runs only after a push to `main`.

The workflow validates inline examples against their JSON Schemas, tests the Orders API contract and local mock behavior, and runs regression tests for the validator. The local runtime tests do not call the deployed service. Its GET-only smoke probe verifies endpoint reachability and the unauthenticated 401 response; it does not test authenticated business behavior. See the [CI/CD architecture](docs/CI-CD.md) and [AI-assisted quality engineering model](docs/AI-QUALITY-ENGINEERING.md) for evidence boundaries.

## Run the checks locally

```bash
npm ci
npm test
```

`npm test` runs OpenAPI linting, example validation, validator regression tests, Orders API contract tests, and runtime tests against an isolated local mock server. The local runtime tests do not send requests to the deployed service. The deployed service is checked separately by the CI GET-only unauthenticated smoke test.

## Testing scope and access limitations

All SOAP materials in this public portfolio use invented operations, namespaces, and test data. Customer-specific proxy code, internal endpoints, production payloads, and customer-derived data models are not published.

The following checks remain within the public demonstration scope:

- static validation of published OpenAPI contracts with Spectral and Redocly;
- documentation build and link/structure checks included in the repository workflow;
- review of the invented SOAP contract, its XML examples, and response-side XSD validation;
- local tests of the synthetic SOAP mock and its controlled error responses.

These checks do not prove connectivity to, successful execution against, or current behavior of the original enterprise SOAP services.

The deployed sample Orders API is a separate, accessible demonstration service. Its own controlled checks must not be conflated with testing of the closed enterprise SOAP systems.

## Deployed Orders API

- Base URL: `https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api`
- Authentication: Supabase Auth access token + project publishable API key
- Operations: `GET /orders`, `POST /orders`, `GET /orders/{id}`
- Data isolation: PostgreSQL Row Level Security restricts orders to their owner

See the [Quickstart](quickstart.md) for signup, sign-in, and request examples.

## Project context

The Orders API is a real deployed service implemented as a Supabase Edge Function with PostgreSQL and Supabase Auth. Use controlled test data in the public environment; do not submit real customer, payment, or confidential business data. SOAP examples are synthetic and do not reproduce a customer integration.

## Author

**Kate Motsar** — Technical Writer | API Documentation | Documentation Engineering

[GitHub profile](https://github.com/ekatmoz88-alt) · [LinkedIn](https://www.linkedin.com/in/kate-motsar-b56974267/) · [Live API documentation](https://ekatmoz88-alt.github.io/api-docs-portfolio-v2/openapi/)


## Tags

`api-documentation` · `openapi-3-1` · `rest-api` · `soap` · `wsdl` · `docs-as-code` · `en-ru`


## Related portfolio example

The [Technical Writing Portfolio](https://ekatmoz88-alt.github.io/technical-writing-portfolio/) is a separate documentation case study built around an independent sample Orders API contract. It demonstrates API reference design, developer onboarding, error handling, webhook workflows, documentation QA, and Docs-as-Code practices.

Its sample contract is not the contract implemented by the deployed Supabase Orders API in this repository. The two repositories demonstrate different API documentation scenarios; their endpoints, authentication flows, webhook capabilities, and implementation details must not be treated as interchangeable.
