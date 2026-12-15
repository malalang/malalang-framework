# ADR 0004: Supabase project ownership

- **Status:** Accepted
- **Date:** 15 December 2026
- **Decision owners:** Malalang platform maintainers

## Context

Malalang is a framework/platform used to create multiple independent products. The framework itself also has platform applications and platform-owned data. Reusable database integration code must not accidentally couple generated products to the framework's own Supabase project.

## Decision

1. The Malalang repository owns a Supabase project for Malalang platform applications and platform-owned data.
2. `packages/supabase` is reusable integration code. It supplies browser, cookie-backed server, session, authentication and explicitly elevated server-client factories.
3. Every product generated with Malalang owns and configures a separate Supabase project by default.
4. Each product supplies its own `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY` values through its deployment environment. The secret key is only required by product features that need elevated server operations.
5. Product migrations, generated database types, RLS policies, Auth configuration, Storage buckets and credentials belong to that product. They are never inherited from or shared with the platform database by default.
6. The platform database migrations and generated types in this repository describe only the Malalang platform database. They must not be copied into a generated product automatically.
7. The standard SSR clients use the publishable key and user session. The elevated client is a separate server-only entry point and is forbidden in browser bundles and ordinary user-scoped operations.
8. A future application generator must create product-owned database scaffolding and environment examples without embedding any real credentials. It must not silently provision, reuse or connect to a Supabase project without explicit product-owner configuration.

## Consequences

- Framework packages remain reusable and environment-driven.
- The platform and every product can evolve database schemas and security policies independently.
- Generated products can be deployed, backed up, migrated and transferred without coupling to the Malalang platform database.
- The framework needs a product template and CLI workflow that establish this ownership boundary. That generator is a separate implementation milestone; this ADR does not claim it already exists.
- Any cross-product data sharing must be an explicit integration with separately reviewed authorization and data contracts, never an implicit shared database.

## Security constraints

- Never expose `SUPABASE_SECRET_KEY` to the browser or prefix it with `NEXT_PUBLIC_`.
- Never use an elevated client as a substitute for user-scoped access protected by RLS.
- Never trust client-supplied role claims or user IDs for privileged operations.
- Validate each product's environment independently at startup/build time.
