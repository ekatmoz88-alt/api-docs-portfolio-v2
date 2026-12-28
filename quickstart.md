---
layout: default
title: Orders API Quickstart
permalink: /quickstart/
---

# Orders API — Quickstart

This guide explains how to authenticate and call the deployed Orders API. The API is hosted as a Supabase Edge Function and stores orders in PostgreSQL.

## 1. API base URL

```text
https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api
```

All API operations require two headers:

- `apikey`: the Supabase publishable key for this project;
- `Authorization: Bearer <access_token>`: a Supabase Auth access token for a signed-in user.

Do not put a secret or service-role key in browser code, Postman shared collections, or this repository.

## 2. Get an access token

If you do not have an account, create one using Supabase Auth. Replace the placeholders with your email, password, and project publishable key.

### Sign up

```bash
curl --request POST \
  --url "https://ajnslobbgvnsoyezboqa.supabase.co/auth/v1/signup" \
  --header "apikey: YOUR_SUPABASE_PUBLISHABLE_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "email": "you@example.com",
    "password": "Use-a-strong-password"
  }'
```

If email confirmation is enabled for the project, confirm the address before signing in.

### Sign in

```bash
curl --request POST \
  --url "https://ajnslobbgvnsoyezboqa.supabase.co/auth/v1/token?grant_type=password" \
  --header "apikey: YOUR_SUPABASE_PUBLISHABLE_KEY" \
  --header "Content-Type: application/json" \
  --data '{
    "email": "you@example.com",
    "password": "Use-a-strong-password"
  }'
```

The response contains an `access_token`. Use that value as the Bearer token in the requests below. Treat it as a credential and do not commit it to source control.

## 3. List cases

`GET /orders` returns the authenticated user's adapted case records, newest first. The public route name `/orders` is retained, but records map to the logical legacy entity `LEGACY_ENTITY` and are stored in the new Supabase table `public.cases`. Pagination is controlled by `limit` (1–100, default 50) and `offset` (default 0).

```bash
curl --request GET \
  --url "https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api/orders?limit=50&offset=0" \
  --header "apikey: YOUR_SUPABASE_PUBLISHABLE_KEY" \
  --header "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

A successful response is `200 OK` with a JSON array:

```json
[
  {
    "id": 1001,
    "version": 1,
    "invalid": false,
    "in_checklist": false,
    "case_type_id": 2,
    "department_id": 7,
    "case_status_id": 3,
    "created_at": "2026-11-07T10:30:00Z",
    "invalid_at": null,
    "case_number": "CASE-2026-001",
    "archive_case_number": null,
    "description": "Synthetic demonstration case"
  }
]
```

An empty array means the current user has no cases yet.

## 4. Create a case

`POST /orders` creates an adapted `LEGACY_ENTITY` record for the authenticated user. Required fields are positive integer reference IDs: `case_type_id`, `department_id`, and `case_status_id`. Optional fields are `invalid`, `in_checklist`, `invalid_at`, `case_number`, `archive_case_number`, and `description`.

```bash
curl --request POST \
  --url "https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api/orders" \
  --header "apikey: YOUR_SUPABASE_PUBLISHABLE_KEY" \
  --header "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  --header "Content-Type: application/json" \
  --data '{
    "case_type_id": 2,
    "department_id": 7,
    "case_status_id": 3,
    "case_number": "CASE-2026-001",
    "description": "Synthetic demonstration case"
  }'
```

A successful request returns `201 Created` and the new case:

```json
{
  "id": 1003,
  "version": 1,
  "invalid": false,
  "in_checklist": false,
  "case_type_id": 2,
  "department_id": 7,
  "case_status_id": 3,
  "created_at": "2026-11-07T10:30:00Z",
  "invalid_at": null,
  "case_number": "CASE-2026-001",
  "archive_case_number": null,
  "description": "Synthetic demonstration case"
}
```

The database assigns the identifier, owner, version, and creation timestamp. The client must not submit `id`, `owner_id`, `version`, or `created_at`.

## 5. Get a case by ID

`GET /orders/{id}` returns one case if it belongs to the authenticated user.

```bash
curl --request GET \
  --url "https://ajnslobbgvnsoyezboqa.supabase.co/functions/v1/orders-api/orders/1003" \
  --header "apikey: YOUR_SUPABASE_PUBLISHABLE_KEY" \
  --header "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

The API returns `404 Not Found` if the case does not exist or is not visible to the current user.

## 6. Error responses

Errors use the `application/problem+json` media type and the RFC 9457 Problem Details structure.

| HTTP status | Meaning |
|---|---|
| `400` | Invalid JSON, case fields, ID, or pagination values |
| `401` | Missing, invalid, or expired access token |
| `403` | The authenticated user is not allowed to create cases |
| `404` | Case not found or not visible to the current user |
| `405` | HTTP method not supported for the route |
| `413` | Request body exceeds 10000 bytes |
| `500` | Server or database error |

Example:

```json
{
  "type": "urn:orders-api:problems:400",
  "title": "Invalid case",
  "status": 400,
  "detail": "case_type_id, department_id and case_status_id must be positive integers. Optional fields must match the documented types and lengths."
}
```

## 7. Data model boundary

`public.cases` is a new API adapter for selected fields from the logical `LEGACY_ENTITY` model, not a verified physical copy of the historical Oracle table. Lookup IDs are stored as numeric references; their lookup tables are not included in this first version. The API maps logical `RECORD_CREATED_AT` to `created_at`. The logical model calls the status reference `RECORD_STATUS_ID`, while the recovered physical inventory uses `STATUS_ID`; this difference is intentionally documented and has not been verified against a live Oracle database. `owner_id` is a technical Supabase ownership field and is not the legacy `LEGACY_ACCOUNT_ID`.

## 8. Data access and security

- Each case is associated with the authenticated Supabase user.
- PostgreSQL Row Level Security restricts reads and inserts to that owner.
- The Edge Function validates the access token with Supabase Auth.
- The API never accepts a client-supplied `owner_id`.
- The publishable key identifies the Supabase project; it is not a substitute for user authentication.

## 9. OpenAPI reference

Explore the [interactive API reference (Redoc)]({{ '/openapi/' | relative_url }}) or inspect the raw [OpenAPI 3.1 YAML specification]({{ '/openapi/openapi.yaml' | relative_url }}) for the complete contract, request schemas, responses, and authentication requirements.

---

*Environment note: this API is deployed on Supabase for controlled testing and portfolio access. Do not submit real customer, payment, or confidential business data.*

