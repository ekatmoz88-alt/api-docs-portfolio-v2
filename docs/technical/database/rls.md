# Row Level Security

## What RLS does

Row Level Security (RLS) controls which rows a database role can read or change. It works alongside SQL privileges: a role needs table privileges, and the row must also pass the relevant policy.

RLS is enabled on `public.api_resources`.

## Policies

| Operation | Role | Rule |
|---|---|---|
| SELECT | `anon`, `authenticated` | Read is allowed for all rows |
| INSERT | `authenticated` | `owner_id` must equal `auth.uid()` |
| UPDATE | `authenticated` | The existing row must belong to `auth.uid()`; the resulting row must still belong to that user |
| DELETE | `authenticated` | The row must belong to `auth.uid()` |

## Important consequence

The SELECT policy is public. This means rows in this table are readable by anonymous and authenticated API roles. The ownership rules for UPDATE and DELETE do not make reads private.

Do not store confidential information in this table unless the read policy is changed and verified.

## Ownership check

The core ownership condition is:

```sql
auth.uid() = owner_id
```

For UPDATE, both the row being changed and the resulting row must satisfy the ownership condition. This prevents a user from changing a row's owner to another user.

## Operational notes

- A publishable API key does not bypass RLS.
- A user access token supplies the identity used by `auth.uid()`.
- Do not expose secret or service-role keys. Privileged server credentials can bypass normal user-level access controls.
- Review policies whenever a new table or operation is added.

## Further reading

See the official [Supabase Row Level Security guide](https://supabase.com/docs/guides/database/postgres/row-level-security).
