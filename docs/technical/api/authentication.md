# Authentication

## API key

Requests to the Supabase Data API include the project's publishable key in the `apikey` header.

```http
apikey: <SUPABASE_PUBLISHABLE_KEY>
```

The publishable key identifies the application project. It is not a user identity and does not replace Row Level Security.

## User access token

Operations that require an authenticated user also need a valid Supabase Auth access token:

```http
Authorization: Bearer <USER_ACCESS_TOKEN>
```

The token identifies the signed-in user. PostgreSQL policies use `auth.uid()` to compare that identity with the row's `owner_id`.

## Example

```http
POST /rest/v1/api_resources
apikey: <SUPABASE_PUBLISHABLE_KEY>
Authorization: Bearer <USER_ACCESS_TOKEN>
Content-Type: application/json
Prefer: return=representation

{
  "name": "API guide",
  "description": "Developer documentation",
  "category": "documentation",
  "owner_id": "<SIGNED_IN_USER_UUID>"
}
```

The `owner_id` must match the user represented by the access token.

## Key handling

- A publishable key may be used in a browser application when RLS is correctly configured.
- Never expose a secret key or the legacy `service_role` key.
- Do not commit access tokens, passwords, or environment files containing secrets.
- Store private credentials in the deployment platform's secret manager.
