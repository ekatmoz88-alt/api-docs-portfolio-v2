# API Overview

## Purpose

The Supabase Data API exposes the `public.api_resources` table through REST endpoints. Supabase generates these endpoints from the PostgreSQL schema; this project does not use a custom HTTP server for this table.

## Base URL

```text
https://ajnslobbgvnsoyezboqa.supabase.co/rest/v1
```

The resource path is:

```text
/api_resources
```

## Data format

Requests and responses use JSON. The API represents table rows as JSON objects and list queries as JSON arrays.

## Available operations

| Operation | HTTP method | Path | Access rule |
|---|---|---|---|
| Read resources | GET | `/api_resources` | Public read policy |
| Create a resource | POST | `/api_resources` | Authenticated owner |
| Update a resource | PATCH | `/api_resources?id=eq.{id}` | Row owner |
| Delete a resource | DELETE | `/api_resources?id=eq.{id}` | Row owner |

See [Authentication](authentication.md), [Endpoints](endpoints.md), and [RLS](../database/rls.md) for details.

## Query example

```http
GET /rest/v1/api_resources?select=id,name,category
apikey: <SUPABASE_PUBLISHABLE_KEY>
```

For a signed-in user, include the access token:

```http
Authorization: Bearer <USER_ACCESS_TOKEN>
```

Use a publishable key in client applications. Do not expose secret or service-role keys.
