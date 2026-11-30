# API Endpoints

All paths below are relative to:

```text
https://ajnslobbgvnsoyezboqa.supabase.co/rest/v1
```

Every request must include the `apikey` header. Requests made on behalf of a signed-in user must also include the user's access token in the `Authorization` header.

## List resources

```http
GET /api_resources?select=id,name,description,category,owner_id,created_at,updated_at
```

Returns rows visible under the table's SELECT policy.

## Create a resource

```http
POST /api_resources
Content-Type: application/json
Prefer: return=representation

{
  "name": "API guide",
  "description": "Developer documentation",
  "category": "documentation",
  "owner_id": "<SIGNED_IN_USER_UUID>"
}
```

The authenticated user's UUID must match `owner_id`. The database generates `id`, `created_at`, and `updated_at` when they are not supplied.

## Update a resource

```http
PATCH /api_resources?id=eq.<RESOURCE_UUID>
Content-Type: application/json
Prefer: return=representation

{
  "description": "Updated description"
}
```

The row must belong to the authenticated user. The UPDATE policy checks ownership before and after the change.

## Delete a resource

```http
DELETE /api_resources?id=eq.<RESOURCE_UUID>
```

The row must belong to the authenticated user.

## Filtering

PostgREST supports query filters. For example:

```http
GET /api_resources?category=eq.documentation&order=created_at.desc
```

The database access policies still apply when filters are used. A query filter does not grant additional access.
