# CI/CD Overview

## Purpose

Continuous Integration (CI) runs repeatable checks when documentation changes. Continuous Delivery (CD) publishes validated changes.

The repository already has GitHub Actions workflows for its existing API documentation portfolio. This page describes the intended checks for the Supabase documentation area; it does not claim that a new workflow has been added or that these files have been deployed.

## Recommended checks

1. Check that required documentation files exist.
2. Validate Markdown links and formatting.
3. Parse `openapi.yaml` as YAML.
4. Validate the OpenAPI document against its declared version.
5. Build the documentation site.
6. Publish only from the repository's configured publishing branch.

## Change workflow

Changes for this work are prepared on the `docs-update` branch. They should be reviewed before being merged into `main`.

A commit confirms that GitHub stored a change. It does not by itself prove that a workflow passed or that GitHub Pages was updated.

## Evidence

For every release, distinguish these facts:

- commit created;
- commit pushed to the intended branch;
- automated checks passed;
- site build completed;
- deployment completed;
- published page contains the new content.

Do not describe a stage as complete until its result has been checked.
