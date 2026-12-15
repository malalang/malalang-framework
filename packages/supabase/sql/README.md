# Database schema

This directory is the canonical location for committed SQL schema and migration files.

Add reviewed, ordered SQL migrations here. The Supabase CLI is configured to read this directory through `supabase/config.toml`.

## Shared profile model

Migration `0002_shared_profiles.sql` creates the platform-wide `public.profiles` table:

- Each profile is keyed by the matching `auth.users.id`; deleting an Auth user cascades to the profile.
- A database trigger creates profiles for new Auth users, and the migration backfills existing users.
- Authenticated users can read their own profile and update only `display_name`.
- Administrators can read all profiles through the verified `app_metadata.role = 'admin'` claim and `public.is_admin()`.
- Clients cannot insert or delete profiles, change IDs or timestamps, or assign roles.
- Privileged roles remain in server-managed Supabase Auth `app_metadata`, never in profile rows or user-editable metadata.

Application-specific tables and policies belong in later migrations and should remain separate from this shared identity model.

Generated TypeScript database types are written only to `src/supabaseType.ts` after the local database has been started and the migrations have been applied.
