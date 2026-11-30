# Database Schema

## Table: public.api_resources

The table stores resource records used by the documentation example.

| Column | PostgreSQL type | Required | Default | Description |
|---|---|---:|---|---|
| `id` | `uuid` | Yes | `gen_random_uuid()` | Primary key |
| `name` | `text` | Yes | — | Resource name |
| `description` | `text` | No | — | Resource description |
| `category` | `text` | Yes | `'example'` | Resource category |
| `owner_id` | `uuid` | No | — | References `auth.users.id`; deleted users cascade to their rows |
| `created_at` | `timestamptz` | Yes | `now()` | Creation timestamp |
| `updated_at` | `timestamptz` | Yes | `now()` | Last-update timestamp |

## Constraints

- Primary key: `api_resources_pkey` on `id`.
- Foreign key: `owner_id` references `auth.users(id)`.
- Foreign-key deletion behavior: `ON DELETE CASCADE`.

## Defaults

PostgreSQL generates the UUID and timestamps when their columns are omitted from an insert.

The documented schema does not establish an automatic trigger for changing `updated_at` on every update. Clients should not assume that this timestamp changes automatically unless such a trigger is added and verified.

## Related documentation

- [REST endpoints](../api/endpoints.md)
- [Row Level Security](rls.md)
