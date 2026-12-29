#!/usr/bin/env node
import { access, mkdir, rm, writeFile } from "node:fs/promises";
import { isAbsolute, relative as relativePath, resolve } from "node:path";
import { Command } from "commander";

const cli = new Command();
cli.name("create-malalang")
  .description("Create a Next.js-based Malalang application platform")
  .argument("[project-name]", "Project directory", "my-malalang-app")
  .option("--package-scope <scope>", "Internal package scope", "@app")
  .option("--template <template>", "Project starter", "basic")
  .parse();

const name = cli.args[0] ?? "my-malalang-app";
const { packageScope: scope, template } = cli.opts();

function validate() {
  if (typeof name !== "string" || name.length > 100 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name)) {
    throw new Error("Project name must be lowercase kebab-case, for example my-store.");
  }
  if (!/^@[a-z0-9][a-z0-9-]*$/.test(scope)) throw new Error("Package scope must look like @acme.");
  if (template !== "basic") throw new Error("Unknown template. Available template: basic.");
}

const json = (value) => JSON.stringify(value, null, 2) + "\n";
const lines = (...items) => items.join("\n") + "\n";
const appPackage = (app, port) => json({
  name: scope + "/" + app, version: "0.1.0", private: true,
  scripts: { dev: "next dev --port " + port, build: "next build", start: "next start --port " + port, typecheck: "tsc --noEmit" },
  dependencies: {
    next: "catalog:", react: "catalog:", "react-dom": "catalog:",
    "@supabase/ssr": "catalog:", "@supabase/supabase-js": "catalog:",
    [scope + "/contracts"]: "workspace:*", [scope + "/supabase"]: "workspace:*"
  },
  devDependencies: {
    [scope + "/tsconfig"]: "workspace:*", "@types/node": "catalog:",
    "@types/react": "catalog:", "@types/react-dom": "catalog:", typescript: "catalog:"
  }
});

const files = {
  ".gitignore": lines("node_modules", ".next", ".turbo", "dist", ".env", ".env.*", "!.env.example"),
  ".env.example": lines("NEXT_PUBLIC_SUPABASE_URL=", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=", "SUPABASE_SECRET_KEY="),
  "package.json": json({
    name, version: "0.1.0", private: true, type: "module", packageManager: "pnpm@10.0.0",
    engines: { node: ">=22.0.0" },
    scripts: {
      build: "turbo run build", dev: "turbo run dev",
      "dev:client": "pnpm --filter " + scope + "/client dev",
      "dev:admin": "pnpm --filter " + scope + "/admin dev",
      typecheck: "turbo run typecheck", lint: "biome check .", clean: "turbo run clean"
    },
    devDependencies: { "@biomejs/biome": "catalog:", "@types/node": "catalog:", turbo: "catalog:", typescript: "catalog:" }
  }),
  "pnpm-workspace.yaml": lines(
    "packages:", '  - "apps/*"', '  - "packages/*"', '  - "packages/config/*"', "",
    "catalog:", '  "@biomejs/biome": "2.6.11"', '  "@supabase/ssr": "0.12.7"',
    '  "@supabase/supabase-js": "2.120.0"', '  "@types/node": "^22.15.0"',
    '  "@types/react": "^19.2.0"', '  "@types/react-dom": "^19.2.0"',
    '  next: "16.5.1"', '  react: "^19.2.0"', '  react-dom: "^19.2.0"',
    '  "server-only": "^0.0.1"', '  turbo: "^2.5.0"', '  typescript: "^5.9.3"', '  zod: "^4.1.0"'
  ),
  "turbo.json": json({ "$schema": "https://turborepo.com/schema.json", tasks: {
    build: { dependsOn: ["^build"], outputs: [".next/**", "!.next/cache/**", "dist/**"] },
    dev: { cache: false, persistent: true }, typecheck: { dependsOn: ["^typecheck"], outputs: [] },
    lint: { outputs: [] }, clean: { cache: false }
  }}),
  "tsconfig.base.json": json({ compilerOptions: {
    target: "ES2022", lib: ["ES2022", "DOM", "DOM.Iterable"], module: "ESNext",
    moduleResolution: "Bundler", strict: true, skipLibCheck: true, declaration: true,
    declarationMap: true, sourceMap: true, esModuleInterop: true,
    forceConsistentCasingInFileNames: true, noUncheckedIndexedAccess: true, noImplicitOverride: true
  }}),
  "biome.json": json({ "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
    formatter: { enabled: true, indentStyle: "space", indentWidth: 2, lineWidth: 100 }, linter: { enabled: true }
  }),
  "malalang.config.ts": 'export default { name: "' + name + '", packageScope: "' + scope + '", templateDefaults: { application: "nextjs-app" } } as const;\n',
  "README.md": lines(
    "# " + name, "", "A TypeScript-first full-stack application platform built on Next.js and Supabase.", "",
    "## Applications", "", "- apps/client: customer-facing Next.js application (port 3000).",
    "- apps/admin: administration Next.js application (port 3001).", "",
    "Both apps are independently deployable and use the same product Supabase project by default.",
    "Shared code belongs in packages; apps must not import sibling app source.", "",
    "## Getting started", "", "1. Copy .env.example to apps/client/.env.local and apps/admin/.env.local.",
    "2. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    "3. Run pnpm install and pnpm dev.", "",
    "SUPABASE_SECRET_KEY is optional and server-only. Never expose it to browser code.",
    "Authentication proves identity; enforce authorization on the server and with database RLS policies.",
    "SQL migrations in supabase/migrations are the source of truth."
  ),
  "apps/client/package.json": appPackage("client", 3000),
  "apps/admin/package.json": appPackage("admin", 3001),
  "apps/client/next.config.ts": 'import type { NextConfig } from "next";\nconst config: NextConfig = { reactStrictMode: true, transpilePackages: ["' + scope + '/contracts", "' + scope + '/supabase"] };\nexport default config;\n',
  "apps/admin/next.config.ts": 'import type { NextConfig } from "next";\nconst config: NextConfig = { reactStrictMode: true, transpilePackages: ["' + scope + '/contracts", "' + scope + '/supabase"] };\nexport default config;\n',
  "apps/client/tsconfig.json": '{\n  "extends": "' + scope + '/tsconfig/nextjs",\n  "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] }, "plugins": [{ "name": "next" }] },\n  "include": ["next-env.d.ts", ".next/types/**/*.ts", "**/*.ts", "**/*.tsx"],\n  "exclude": ["node_modules"]\n}\n',
  "apps/admin/tsconfig.json": '{\n  "extends": "' + scope + '/tsconfig/nextjs",\n  "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] }, "plugins": [{ "name": "next" }] },\n  "include": ["next-env.d.ts", ".next/types/**/*.ts", "**/*.ts", "**/*.tsx"],\n  "exclude": ["node_modules"]\n}\n',
  "apps/client/next-env.d.ts": '/// <reference types="next" />\n/// <reference types="next/image-types/global" />\n',
  "apps/admin/next-env.d.ts": '/// <reference types="next" />\n/// <reference types="next/image-types/global" />\n',
  "apps/client/src/app/layout.tsx": 'import type { Metadata } from "next";\nimport type { ReactNode } from "react";\nexport const metadata: Metadata = { title: "' + name + '", description: "Built with Malalang" };\nexport default function RootLayout({ children }: Readonly<{ children: ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }\n',
  "apps/client/src/app/page.tsx": 'export default function HomePage() { return <main><h1>Welcome to ' + name + '</h1><p>Your customer application is ready.</p></main>; }\n',
  "apps/admin/src/app/layout.tsx": 'import type { Metadata } from "next";\nimport type { ReactNode } from "react";\nexport const metadata: Metadata = { title: "' + name + ' Admin", description: "Administration" };\nexport default function RootLayout({ children }: Readonly<{ children: ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }\n',
  "apps/admin/src/app/page.tsx": 'export default function AdminHomePage() { return <main><h1>' + name + ' administration</h1><p>Your admin application is ready.</p></main>; }\n',
  "packages/config/typescript/package.json": json({
    name: scope + "/tsconfig", version: "0.1.0", private: true, files: ["*.json"],
    exports: { "./base": "./base.json", "./nextjs": "./nextjs.json" }
  }),
  "packages/config/typescript/base.json": '{\n  "$schema": "https://json.schemastore.org/tsconfig",\n  "extends": "../../../tsconfig.base.json",\n  "compilerOptions": { "module": "ESNext", "moduleResolution": "Bundler", "jsx": "preserve", "resolveJsonModule": true, "isolatedModules": true, "incremental": true }\n}\n',
  "packages/config/typescript/nextjs.json": '{\n  "$schema": "https://json.schemastore.org/tsconfig",\n  "extends": "./base.json",\n  "compilerOptions": { "plugins": [{ "name": "next" }] }\n}\n',
  "packages/contracts/package.json": json({
    name: scope + "/contracts", version: "0.1.0", private: true, type: "module", sideEffects: false,
    exports: { "./env": "./src/env.ts" }, dependencies: { zod: "^4.1.0" },
    devDependencies: { [scope + "/tsconfig"]: "workspace:*", typescript: "catalog:" },
    scripts: { typecheck: "tsc --noEmit" }
  }),
  "packages/contracts/tsconfig.json": '{\n  "extends": "' + scope + '/tsconfig/base",\n  "compilerOptions": { "noEmit": true },\n  "include": ["src/**/*.ts"]\n}\n',
  "packages/contracts/src/env.ts": 'import { z } from "zod";\nexport const PublicEnvSchema = z.object({ NEXT_PUBLIC_SUPABASE_URL: z.url(), NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1) });\nexport type PublicEnv = z.infer<typeof PublicEnvSchema>;\n',
  "packages/supabase/package.json": json({
    name: scope + "/supabase", version: "0.1.0", private: true, type: "module", sideEffects: false,
    exports: { "./client": "./src/client.ts", "./server": "./src/server.ts" },
    dependencies: { "@supabase/ssr": "catalog:", "@supabase/supabase-js": "catalog:", "server-only": "catalog:",
      [scope + "/contracts"]: "workspace:*", next: "catalog:" },
    devDependencies: { [scope + "/tsconfig"]: "workspace:*", "@types/node": "catalog:", typescript: "catalog:" },
    scripts: { typecheck: "tsc --noEmit" }
  }),
  "packages/supabase/tsconfig.json": '{\n  "extends": "' + scope + '/tsconfig/base",\n  "compilerOptions": { "noEmit": true },\n  "include": ["src/**/*.ts"]\n}\n',
  "packages/supabase/src/client.ts": lines(
    'import { createBrowserClient } from "@supabase/ssr";',
    'import type { SupabaseClient } from "@supabase/supabase-js";',
    'import { PublicEnvSchema } from "' + scope + '/contracts/env";',
    "export function createSupabaseBrowserClient(): SupabaseClient {",
    "  const env = PublicEnvSchema.parse({ NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY });",
    "  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);",
    "}"
  ),
  "packages/supabase/src/server.ts": lines(
    'import "server-only";',
    'import { createServerClient } from "@supabase/ssr";',
    'import { cookies } from "next/headers";',
    'import { PublicEnvSchema } from "' + scope + '/contracts/env";',
    "export async function createSupabaseServerClient() {",
    "  const env = PublicEnvSchema.parse({ NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY });",
    "  const cookieStore = await cookies();",
    "  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {",
    "    cookies: { getAll: () => cookieStore.getAll(), setAll: (items) => { try { items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* Server Components cannot write cookies. */ } } }",
    "  });",
    "}"
  ),
  "supabase/config.toml": 'project_id = "' + name + '"\n\n[api]\nenabled = true\n\n[db]\nmajor_version = 17\n',
  "supabase/migrations/.gitkeep": "",
  "supabase/tests/.gitkeep": "",
  "packages/shared/.gitkeep": ""
};

async function main() {
  validate();
  const target = resolve(process.cwd(), name);
  try {
    await access(target);
    throw new Error('Destination "' + name + '" already exists. No files were changed.');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  await mkdir(target, { recursive: false });
  try {
    for (const [relative, content] of Object.entries(files)) {
      const destination = resolve(target, relative);
      const rel = relativePath(target, destination);
      if (rel.startsWith("..") || isAbsolute(rel)) throw new Error("Unsafe generated path: " + relative);
      await mkdir(resolve(destination, ".."), { recursive: true });
      await writeFile(destination, content, { flag: "wx" });
    }
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
  console.log("\nCreated " + name + " with the Malalang Next.js platform starter.");
  console.log("Included: client/admin apps, shared contracts, Supabase clients, TypeScript config and SQL migration directories.");
  console.log("\nNext steps:\n  cd " + name + "\n  pnpm install\n  cp .env.example apps/client/.env.local\n  cp .env.example apps/admin/.env.local\n  pnpm dev");
  console.log("\nConfigure Supabase before using authentication or database features.");
}

main().catch((error) => {
  console.error("create-malalang:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
