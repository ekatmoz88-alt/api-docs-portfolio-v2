# Supabase Edge Functions

This directory is reserved for source code of custom Supabase Edge Functions.

The documented `api_resources` endpoints currently use the Supabase-generated Data API. No custom Edge Function for this table is included in this documentation change.

When a function is added:

- keep its source code in a dedicated subdirectory;
- document its URL, method, request, response, and authentication;
- keep secrets in Supabase project secrets, not in source files;
- verify JWT handling and authorization inside the function;
- add tests and deployment instructions.
