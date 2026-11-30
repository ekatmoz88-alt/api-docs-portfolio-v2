# Technical Documentation: Supabase API Resources

This section documents the Supabase project `technical-documentation`.

## Scope

The project uses Supabase Database and the automatically generated PostgREST Data API.

- **Supabase project:** `technical-documentation`
- **Project reference:** `ajnslobbgvnsoyezboqa`
- **Region:** `eu-central-1` (Frankfurt)
- **Database:** PostgreSQL 17
- **REST base URL:** `https://ajnslobbgvnsoyezboqa.supabase.co/rest/v1`
- **Documented table:** `public.api_resources`

The API URL and table name identify the service. They are not credentials.

## Documentation

- [API overview](api/overview.md)
- [Authentication](api/authentication.md)
- [Endpoints](api/endpoints.md)
- [Database schema](database/schema.md)
- [Row Level Security](database/rls.md)
- [CI/CD overview](ci-cd/overview.md)

## OpenAPI

The root-level [openapi.yaml](../../openapi.yaml) describes the documented `api_resources` REST endpoints.

## Security note

The Supabase publishable key is intended for client-side use. Never put a Supabase secret key or `service_role` key in public documentation, browser code, or a Git repository.

## Evidence boundary

This documentation describes the table and access policies created for this project. It does not claim that a separate custom Edge Function has been implemented for `api_resources`.
