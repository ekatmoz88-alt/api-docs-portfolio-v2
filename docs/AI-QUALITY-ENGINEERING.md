# AI-assisted Engineering and Documentation Quality Model

## Purpose

This repository demonstrates an evidence-first approach to reviewing API contracts and technical documentation, including material drafted or modified with AI assistance.

The central rule is simple: **an AI-generated statement is a candidate, not evidence**. A statement becomes publishable only after it is checked against an authoritative source or an explicitly recorded runtime observation.

This document describes the review method. It does not claim that this repository contains an autonomous AI agent or an LLM-powered CI job.

## Review pipeline

| Stage | Question | Evidence / control |
|---|---|---|
| 1. Scope | What system, API, version, and environment are being reviewed? | Repository path, commit, OpenAPI version, environment label |
| 2. Source inspection | Does the statement match the source contract or implementation? | OpenAPI paths, schemas, security definitions, source locations |
| 3. AI-output triage | Is this a verified fact, a source-based interpretation, or an AI suggestion? | Explicit evidence status and source pointer |
| 4. Static validation | Is the contract structurally valid and are examples schema-conformant? | Spectral, Redocly, AJV 2020-12 |
| 5. Runtime probe | Does the deployed endpoint respond as expected for the tested scenario? | Read-only GET, HTTP status, timestamp, CI run |
| 6. Human review | Are meaning, completeness, security, and wording correct? | Reviewer decision and unresolved questions |
| 7. Publication | Have all blocking checks passed? | Required GitHub Actions jobs and build dependency chain |

## Evidence statuses

Use these labels in review notes and reports:

- **VERIFIED** — directly confirmed by a repeatable test or observed runtime result.
- **SOURCE-BASED** — directly supported by a specific source file, schema, or contract element.
- **INTERPRETATION** — a reasoned explanation based on sources; not a direct observation.
- **AI SUGGESTION** — a generated hypothesis or recommendation that still needs checking.
- **NOT VERIFIED** — evidence is missing, inaccessible, or insufficient.
- **CONTRADICTED** — available evidence conflicts with the statement.

Do not convert INTERPRETATION or AI SUGGESTION into VERIFIED without new evidence.

## Deterministic controls implemented in this repository

1. **Spectral** checks all three maintained OpenAPI 3.1 YAML documents.
2. **Redocly** performs a second independent lint pass over the same three documents.
3. **AJV 2020-12** validates inline examples against their associated schemas, including local component references.
4. **Validator regression tests** prove both sides of the gate: valid examples are accepted, while a schema-invalid example is rejected. They also cover a valid `false` example so falsy values are not silently ignored.
5. **Orders API contract tests** verify the OpenAPI operations, authentication requirements, and JSON schemas for orders, order input, statuses, and Problem Details responses.
6. **Orders API local runtime tests** exercise success and error cases against an isolated mock server. They do not call or mutate the deployed API.
7. **Read-only Orders API smoke test** sends an unauthenticated GET to the deployed Edge Function and expects HTTP 401. It logs the status only; it does not print the response body or send mutations.
8. **Pages build gate** waits for the quality job and all independent validation checks.

These controls are deterministic. They do not ask an LLM to decide whether a check passes.

## What the runtime smoke test proves

A successful HTTP 401 response confirms that the tested Edge Function endpoint was reachable and rejected an unauthenticated request as expected.

It does **not** prove:
- successful authenticated retrieval of orders;
- correctness of order data;
- business-rule behavior;
- database consistency;
- authorization behavior for every user or role.

The smoke test is intentionally narrow and read-only.

## AI review rules

When reviewing AI-generated code, specifications, diagrams, or explanations:

1. Break the output into individual claims.
2. Attach a source pointer or test evidence to each material claim.
3. Compare expected behavior with observed behavior; do not infer missing implementation.
4. Check references, data flow, authentication, error handling, and boundary conditions.
5. Separate confirmed defects from AI hypotheses and improvement suggestions.
6. Preserve uncertainty when the source or environment cannot establish a fact.
7. Require human review for semantic correctness, security implications, and publication wording.

An AI system may propose a status and cite evidence. It must not be the authority that changes a blocking status to PASS or authorizes publication.

## Blocking policy

**HARD GATE**
- YAML parsing or OpenAPI lint failure;
- schema-invalid inline example;
- validator dependency or reference-resolution failure;
- validator regression test failure;
- smoke network failure or HTTP status other than 401;
- Jekyll build failure.

Any required failure blocks the Pages build.

**SOFT GATE**
- style improvements that do not change meaning;
- optional metadata or non-blocking recommendations;
- README metrics and badges, which are updated only from real runs.

## Evidence record

For each important validation result, preserve:

| Field | Example |
|---|---|
| Repository commit | Full Git SHA |
| Workflow run | GitHub Actions run URL |
| Check | Exact job and step name |
| Result | PASS / FAIL / SKIPPED |
| Exit code | Numeric process exit code where available |
| HTTP status | Exact status for runtime probes |
| Scope | Files, endpoint, method, and tested scenario |
| Limitations | What the check does not prove |

Never include tokens, credentials, response bodies containing personal data, or confidential customer information in evidence logs.

## Current implementation boundary

The repository now has deterministic contract, example, smoke, and documentation-build checks. It does not currently run an LLM, autonomous coding agent, semantic AI evaluator, or authenticated end-to-end Orders API test. Those capabilities must not be claimed until implemented and independently verified.
