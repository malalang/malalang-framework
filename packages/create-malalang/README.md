# create-malalang

Standalone generator for a new Malalang full-stack application platform. Generated projects use Next.js App Router, pnpm workspaces, Turborepo, TypeScript, Supabase SSR and SQL-first database structure.

## Usage

The package is not published to npm yet. After publication, run:

```bash
pnpm dlx create-malalang my-store
cd my-store
pnpm install
cp .env.example apps/client/.env.local
cp .env.example apps/admin/.env.local
pnpm dev
```

The client runs on port 3000 and the admin app on port 3001.

## Options

- `--package-scope @acme` changes the scope used by internal workspace packages (default: `@app`).
- `--template basic` selects the initial project starter.

Project names must be lowercase kebab-case. The generator refuses existing destinations and removes its newly created directory if generation fails. It does not overwrite existing files.

## Generated structure

- `apps/client` and `apps/admin`: independently deployable Next.js applications.
- `packages/contracts`: shared Zod environment contracts.
- `packages/supabase`: browser and cookie-backed server client factories.
- `packages/config/typescript`: shared TypeScript configuration.
- `supabase/migrations` and `supabase/tests`: product-owned SQL migration and test locations.

Both apps are configured to use one Supabase project per generated product. The public URL and publishable key are safe for browser use; `SUPABASE_SECRET_KEY` is optional and server-only. The starter does not create hosted infrastructure, production credentials, database policies, or authentication screens. Configure and test those before production use.

This package is intentionally separate from the repository's application-management CLI (`@malalang/platform-cli)). It creates a new project; the platform CLI adds applications to an existing project.
