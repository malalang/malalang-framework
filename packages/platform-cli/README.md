# @malalang/platform-cli

The command-line interface for the Malalang full-stack application platform.

## Workspace usage

From a Malalang monorepo:

```bash
pnpm malalang app add landingPage
pnpm malalang app list
pnpm malalang template list
```

The root workspace script builds the CLI before executing it.

## Package usage

After the package is published and installed:

```bash
pnpm add -D @malalang/platform-cli
pnpm exec malalang app add landingPage
```

The package exposes the `malalang` executable. Its bundled template catalog is shipped with the package.

## Current commands

```text
malalang app add <name> [--template <id>]
malalang app list
malalang app remove <name> [--yes]
malalang template list
malalang template info <id>
```

The initial catalog includes `nextjs-landing-page`. Generated applications are created directly under `apps/<name>` and are discovered through the pnpm `apps/*` workspace pattern.

## Configuration

Create `malalang.config.ts` in the project root:

```ts
import { defineConfig } from "@malalang/platform-cli/config";

export default defineConfig({
  name: "my-product",
  packageScope: "@acme",
  templateDefaults: {
    application: "nextjs-landing-page",
  },
});
```

The configuration module is exported from `@malalang/platform-cli/config`.
