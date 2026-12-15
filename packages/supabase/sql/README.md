# Database schema

This directory is the canonical location for committed SQL schema and migration files.

Add reviewed, ordered SQL migrations here. The Supabase CLI is configured to read this directory through `supabase/config.toml`.

No application tables or policies are assumed yet. Before adding them, define the platform's user/profile model, administrator role assignment, and Row Level Security policies. Generated TypeScript database types are written only to `src/supabaseType.ts` after the local database has been started and the migrations have been applied.
