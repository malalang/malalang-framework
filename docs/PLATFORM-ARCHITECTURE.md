# Malalang Full-Stack Application Platform

**Status:** Direction approved; workspace, app shells, contracts, Supabase SSR clients, initial platform authentication, and the application/template architecture decision are documented on the migration branch. The Next.js app/template CLI and initial standalone project generator are implemented; database workflow, customizable auth API, clean lockfile generation and generated-product executable validation remain outstanding.
**Primary objective:** Build a reusable, standards-driven full-stack application platform on top of Next.js. Malalang is not a Next.js competitor and will not maintain its own React renderer, router, compiler, or Flight implementation.

## 1. Product definition

Malalang combines proven framework capabilities with a consistent application architecture:

- Next.js App Router provides routing, React Server Components, SSR, streaming, Server Actions, route handlers, metadata, caching and navigation.
- Malalang provides shared application infrastructure: Supabase database/Auth integration, authorization, SQL migration tooling, generated data-access scaffolding, validation contracts, configuration and developer tooling.
- Each application owns its routes, presentation, product-specific workflows, SQL schema, Auth configuration and deployment settings.
- The engineering blueprint in `malalang/architecture` is the normative design reference.

## 2. Supabase ownership: one project per application

Each application uses **one Supabase project** for its business database, Supabase Auth and Storage.

- The Malalang platform applications use the Malalang platform's own Supabase project.
- Each product generated with Malalang configures its own separate Supabase project by default.
- A product does not create a second Supabase project just for authentication. Business data and authentication use the same project's Postgres database and Supabase Auth.
- `packages/supabase` is reusable integration code. It reads the consuming application's environment and never hardcodes hosted project credentials.
- Each app owns its migrations, schema, RLS policies, Auth provider configuration, Storage buckets, generated database types and backups.
- The standard browser and cookie-backed server clients use the publishable key and verified user session. `SUPABASE_SECRET_KEY` is optional, server-only and only for trusted operations that genuinely require elevated access. Normal business queries and mutations must use the user-scoped client and RLS.

See [ADR 0004](decisions/0004-supabase-project-ownership.md) and [ADR 0005](decisions/0005-sql-first-database-and-auth.md).

## 3. SQL-first database development

SQL migration files are the source of truth for the application database. The developer owns and can customize all SQL.

- Developers can create or alter tables, columns, constraints, relationships, indexes, views, functions, triggers, grants and RLS policies in timestamped SQL migrations.
- Every application has its own `supabase/migrations/` history.
- Migrations are append-only after deployment. Never edit an already-deployed migration to change production schema; add a forward migration.
- New application tables enable RLS by default and receive no permissive access policy automatically. The developer explicitly adds the intended grants and policies.
- The CLI validates SQL identifiers and never interpolates unchecked user input into SQL.
- SQL is reviewed and committed like application code. Dashboard-only production schema edits are not the normal workflow.

### Intended terminal workflow

```bash
# Creates a timestamped SQL migration and editable Query/Mutation starters.
pnpm malalang db create customers

# Starts local Supabase as needed and applies committed local migrations.
pnpm malalang db reset

# Generates the application's Database TypeScript type from the applied schema.
pnpm malalang db types

# Uses applied schema metadata/types to generate typed Query/Mutation starters.
pnpm malalang db generate customers

# Executes SQL/pgTAP database tests.
pnpm malalang db test
```

The create command scaffolds:
- `supabase/migrations/<timestamp>_create_customers.sql`
- `src/server/database/Queries/customers.ts`
- `src/server/database/Mutations/customers.ts`
- a database test starter where appropriate.

The SQL migration is editable and authoritative. Query/Mutation files are editable application code. Schema-dependent generation occurs only after the migration has been applied locally and database types have been generated. The CLI must not overwrite developer-authored files on regeneration.

### Queries and Mutations

- Queries are read-only and use the generated `Database` type and the user's scoped server client. RLS controls which rows can be read.
- Mutations are the only generated database write modules. They validate inputs with Zod, use the user's scoped server client, and rely on RLS.
- Privileged operations require explicit server-side authorization and may use an elevated client only where unavoidable.
- Application Server Actions and Route Handlers remain thin orchestration/transport boundaries.
- Generated types are derived from the application's applied SQL schema; do not maintain duplicate handwritten row types.

## 4. Built-in but customizable authentication

Authentication is a built-in Malalang capability powered by the **same Supabase project** used for business data.

The default framework auth package provides:
- Browser and cookie-backed server clients.
- Session refresh and secure session helpers.
- Sign-in, sign-up, sign-out and email confirmation/callback.
- Password reset and password update flows.
- Protected-route and server-side authenticated-user helpers.
- Role/permission guard integration and RLS conventions.

Customization is expected, not an afterthought:
- Apps can replace auth pages, forms and components.
- Apps can customize branding, layouts, validation, messages and redirects.
- Apps can enable/configure supported Supabase Auth providers per application.
- Apps can compose the framework's auth primitives in custom routes and flows.
- Provider secrets and privileged auth operations stay server-side.

Authentication proves identity; authorization decides what the identity may do. Never trust client-editable `user_metadata` for roles. Verify sessions server-side and enforce database access with RLS.

## 5. Repository and generated application model

The Malalang platform repository is one pnpm/Turborepo monorepo. Its platform apps live directly in `apps/` and are independently deployable. A generated product follows the same model, with a standard client and admin app plus optional applications.

```text
my-application/
├── apps/
│   ├── client/
│   ├── admin/
│   └── landingPage/           # optional; created by the CLI when requested
├── packages/
│   ├── supabase/              # reusable integration; product schema remains product-owned
│   ├── contracts/
│   ├── shared/
│   ├── config/
│   ├── typescript-config/
│   └── ui/                    # optional
├── supabase/
│   ├── migrations/
│   └── tests/
├── .env.example
├── malalang.config.ts
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

Real applications are placed directly inside `apps/`. There is no `apps/template` directory. Templates are reusable starter blueprints maintained by the framework distribution; the CLI copies a selected blueprint into a real `apps/<name>` application. Each app owns its routes, app configuration, environment contract and deployment settings. Apps share code through explicit workspace packages and must not import sibling app internals.

All apps in one generated product use that product's single Supabase project by default for business data, Supabase Auth and Storage. Do not create one Supabase project per app. The product owns its SQL migrations, generated database types, RLS policies and storage configuration. Platform migrations and platform generated types are not copied into generated products.

See [Applications and Templates](APPLICATIONS-AND-TEMPLATES.md) and [ADR 0006](decisions/0006-application-and-template-model.md).

## 6. Package boundaries

- `packages/contracts` owns shared Zod schemas, inferred types, ActionResult and environment validation.
- `packages/supabase` owns reusable Supabase client/session/auth primitives and the Malalang platform database schema/types/queries/mutations.
- The Next.js platform CLI will own application/template management and terminal-driven database scaffolding, migration, test and type-generation commands. The historical Vite-runtime CLI is not the implementation target for these commands.
- Product-specific SQL, Query/Mutation modules and business contracts live in the generated product repository.
- `packages/config/*` owns shared tooling configuration only.
- Every internal package uses explicit package export allowlists.

## 7. GitLab CI/CD to Supabase

The intended pipeline is:

1. Developer commits SQL migrations, tests, Query/Mutation files and generated types.
2. Merge-request pipeline installs dependencies, runs Biome/typecheck/unit tests, starts an isolated local Supabase stack, applies all migrations to a clean database, runs pgTAP tests and verifies generated type consistency.
3. Merge-request jobs receive no production Supabase credentials and never mutate production.
4. A protected production-branch deployment job uses protected GitLab CI variables for that application's Supabase project and runs Supabase CLI migration deployment against committed migration files.
5. The deployment is auditable and runs only after validation succeeds. Production migration jobs never run for arbitrary branches or untrusted merge requests.

GitLab variables are per application/project. Do not store secrets in the repository or expose a production secret to untrusted pipelines.

## 8. Workspace and code standards

- pnpm workspaces and Turborepo orchestrate apps and packages.
- Shared dependency versions use the pnpm catalog.
- TypeScript strict mode is shared from `packages/config/typescript`.
- Biome is the single formatter/linter; do not introduce ESLint or Prettier.
- Use Server Components by default and Client Components only for actual browser interaction.
- Application contracts use camelCase; SQL/generated/external boundaries retain snake_case.
- Validate untrusted inputs with Zod.
- Every package has explicit exports; no wildcard package exports.

## 9. Deployment

- Malalang's `apps/client` and `apps/admin` are independently deployable Next.js apps and use the platform Supabase project.
- Each generated app (including optional apps such as `landingPage`) is independently deployable.
- All apps belonging to one generated product use that product's single Supabase project by default.
- Vercel deploys each Next.js application; GitLab owns the validated SQL migration deployment workflow to Supabase.
- Each app's Vercel and GitLab environments must point to the same intended product Supabase project, while production credentials remain protected.

## 10. Implementation sequence

1. Monorepo foundation, strict TypeScript, Biome, catalogs and lockfile.
2. Platform Next.js apps and shared contracts.
3. Supabase platform integration and secure built-in auth primitives.
4. SQL migration conventions, local Supabase test workflow and generated database types.
5. **Initial implementation:** `packages/platform-cli` provides `app add`, `app list`, `app remove`, `template list` and `template info`, with a bundled Next.js landing-page template and Zod config schema. Remaining CLI work: template authoring/remote registry, project creation, database commands and schema-aware code generation.
6. Editable typed Query/Mutation scaffolding and schema introspection.
7. Customizable auth UI/provider/config APIs and complete auth flows.
8. GitLab templates for isolated validation and protected Supabase migration deployment.
9. Production hardening and independently verified generated product.

Do not claim CLI, auth flows, code generation or deployment stages complete until executable tests and a generated sample product prove them.

## 11. Definition of done

A developer can create an app, configure exactly one Supabase project for its business data and Auth, customize the default auth experience, create a table from the terminal, edit the resulting SQL migration, generate typed Queries/Mutations from the applied schema, commit all changes, and have GitLab validate and safely deploy those migrations to that app's Supabase project without exposing production secrets to untrusted jobs.
