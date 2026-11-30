# Supabase Migrations

This directory is reserved for version-controlled SQL migrations for the `technical-documentation` Supabase project.

## Current database state

The `public.api_resources` table and its access policies were created in the Supabase project before this repository documentation was added.

## Adding a migration

Use the Supabase CLI to create migration files. Do not invent timestamps or manually rename generated migration files.

Typical workflow:

```bash
supabase migration new describe_change
```

Review the generated SQL, apply it in the intended environment, and verify the resulting schema before committing the migration.

The current repository change documents the existing table. It does not replay or modify the live database.
