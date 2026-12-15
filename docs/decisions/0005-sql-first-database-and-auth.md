# ADR 0005: SQL-first database workflow and built-in authentication

- **Status:** Accepted
- **Date:** 15 December 2026
- **Decision owners:** Malalang platform maintainers

## Context

Malalang applications need a usable database and authentication foundation immediately, without forcing every developer to assemble Supabase clients, auth flows, SQL conventions, queries, mutations and deployment scripts from scratch. The foundation must remain customizable: product developers own their business schema and can add or change tables, relationships, indexes, constraints, functions, triggers and Row Level Security policies using versioned SQL.

## Decision

### One Supabase project per application

1. Each Malalang application uses one Supabase project for its application database, business logic data, Supabase Auth and Storage.
2. The Malalang platform itself uses one platform Supabase project for its own platform applications and data.
3. Every separately generated product uses its own Supabase project by default. Its database and Auth are part of that same project; do not create a separate Supabase project just for authentication.
4. The application owns its Supabase project credentials and schema. Framework packages provide reusable integration code and safe defaults; they do not hardcode or share credentials.
5. Standard user-scoped browser and server clients use the publishable key and verified session. A secret key is optional and server-only, reserved for operations that genuinely require elevated privileges. Ordinary business queries and mutations must use the authenticated user's scoped client and RLS.

### SQL is the source of truth

1. Versioned SQL migration files are the authoritative source for application schema and database security.
2. Developers may add and customize tables, columns, constraints, indexes, foreign keys, views, functions, triggers, grants and RLS policies in SQL migration files.
3. Generated files are convenience layers derived from the database schema; they never replace or supersede SQL migrations.
4. Migrations are append-only after being shared or deployed. Schema changes are made with new forward migrations; do not edit deployed migration history to alter production state.
5. Enable RLS on application tables by default. Do not generate permissive policies such as unrestricted `USING (true)` or `WITH CHECK (true)`. A new table remains inaccessible to client roles until explicit policies and grants are added.
6. SQL migrations must be deterministic, ordered and safe to apply in a clean database. Destructive changes require explicit review and migration tests.

### Terminal-driven developer workflow

The future `malalang` CLI will provide a database workflow with commands equivalent to:

```bash
# Create a migration and editable Query/Mutation starter modules.
pnpm malalang db create customers

# Apply all local migrations to the local Supabase stack.
pnpm malalang db reset

# Generate TypeScript database types from the applied local schema.
pnpm malalang db types

# Generate or refresh typed Query/Mutation modules from schema metadata.
pnpm malalang db generate customers

# Run database tests.
pnpm malalang db test
```

The create command should create, as one operation:

- A timestamped SQL migration under the application's `supabase/migrations/` directory.
- A read-only Query module under the application's database Queries directory.
- A write-only Mutation module under the application's database Mutations directory.
- A database test starter where the generated table has policies or behavior that needs verification.

The SQL file is immediately editable and is the schema source of truth. The Query and Mutation modules are editable starter code, not hidden runtime magic. Type-dependent generation must use the applied local schema and generated database types. The CLI must not guess a schema from a table name alone.

### Generated code safety

1. The CLI must never silently overwrite developer-authored SQL, Query, Mutation, tests or generated type customizations.
2. If a target file already exists, fail with a clear message or write a separately named new file only after explicit user confirmation.
3. Regeneration must preserve user-authored files. If a generated region convention is introduced, it must be explicit, bounded and conflict-safe; do not treat an entire file as disposable.
4. Generated Query modules are read-only. Generated Mutation modules contain write operations only.
5. All inputs are validated; SQL identifiers are safely quoted/validated by the generator. Never interpolate unchecked terminal input into SQL.
6. Generated mutations must use the normal authenticated Supabase client and RLS. Elevated admin client usage must be explicit, server-only and exceptional.
7. Generated queries and mutations must use the application's generated `Database` type, not hand-written duplicate table interfaces.

### GitLab to Supabase delivery

1. SQL migrations and generated code are committed to the application's Git repository.
2. GitLab merge-request pipelines validate formatting, TypeScript, unit tests, clean database migration application, pgTAP tests and generated-type consistency using an ephemeral local Supabase stack or equivalent isolated database.
3. Merge-request pipelines must not receive production Supabase secrets and must not mutate the production project.
4. A protected deployment pipeline on the protected production branch links to the application's Supabase project using protected GitLab CI variables and applies only committed migrations with Supabase CLI.
5. Production migration deployment is a distinct, auditable stage after validation. It must not run for arbitrary branches or untrusted merge requests.
6. Production schema changes are never made by ad-hoc dashboard edits. Emergency manual changes must be reconciled into a committed migration immediately.
7. GitLab deployment does not silently commit generated type files back to the repository. Type generation and the resulting source changes are reviewed and committed like other code.

### Built-in but customizable authentication

1. Malalang provides a default authentication implementation on top of the same application's Supabase Auth service and project.
2. The default includes reusable browser/server clients, session refresh, route protection helpers, sign-in, sign-up, sign-out, email confirmation/callback handling, password reset/update flows, and role/permission integration.
3. The default UI is a starter experience, not a fixed product identity. Applications can customize branding, layouts, forms, validation, messages, redirects, providers and auth pages.
4. Developers can replace UI components and compose framework auth functions in their own routes while retaining the secure session and authorization primitives.
5. Authentication providers and redirect behavior are configured per application and in its Supabase Auth settings. Provider secrets remain server-side.
6. Authorization is separate from authentication. Framework guards verify the session server-side; roles/permissions are trusted only when assigned through server-controlled claims or database-backed authorization rules. Client-editable user metadata is never an authorization source.
7. Database access remains protected by RLS even when routes or UI are protected.

## Consequences

- Every app has one Supabase project serving both business data and authentication.
- SQL remains transparent, reviewable, portable and customizable.
- Developers get fast terminal scaffolding without surrendering ownership of generated code.
- GitLab becomes the controlled path from committed migrations to the correct application's Supabase project.
- The CLI, SQL generator, schema introspection, auth customization API, templates and GitLab pipeline templates are required implementation work. This ADR defines the target; it does not claim these capabilities already exist.
