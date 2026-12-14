#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { Command } from "commander";

const program = new Command();
program.name("create-malalang").description("Create a Malalang application")
  .argument("[project-name]", "Project directory", "my-malalang-app")
  .option("--template <template>", "Starter template", "basic")
  .parse();
const [projectName] = program.args as [string];
const { template } = program.opts<{ template: string }>();
if (template !== "basic") {
  console.error(`Unknown template "${template}". Available: basic`);
  process.exit(1);
}
const target = resolve(process.cwd(), projectName);
await mkdir(resolve(target, "src/app"), { recursive: true });
const files: Record<string, string> = {
  "package.json": JSON.stringify({
    name: basename(target), private: true, type: "module",
    scripts: { dev: "malalang dev", build: "malalang build", start: "malalang start" },
    dependencies: {
      "@malalang/cli": "^0.1.0", "@malalang/core": "^0.1.0",
      "@malalang/vite": "^0.1.0", "@malalang/router": "^0.1.0", react: "^19.0.0", "react-dom": "^19.0.0"
    },
    devDependencies: { "@types/react": "^19.0.0", "@types/react-dom": "^19.0.0", typescript: "^5.8.3", vite: "^6.3.0" }
  }, null, 2),
  "index.html": "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"UTF-8\"/><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\"/><title>Malalang App</title></head><body><div id=\"root\"></div><script type=\"module\" src=\"/src/main.tsx\"></script></body></html>\n",
  "malalang.config.ts": 'import { defineConfig } from "@malalang/core";\nexport default defineConfig({ server: { port: 3000 } });\n',
  "tsconfig.json": JSON.stringify({ compilerOptions: { target: "ES2022", lib: ["ES2022","DOM","DOM.Iterable"], module: "ESNext", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true }, include: ["src"] }, null, 2),
  "src/app/page.tsx": 'export default function HomePage() { return <main><h1>Welcome to Malalang</h1><p>Your application starts here.</p></main>; }\n',
  "src/main.tsx": 'import React from "react";\nimport { createRoot } from "react-dom/client";\nimport { routes } from "virtual:malalang-routes";\nimport { matchRoute } from "@malalang/router";\nimport "./styles.css";\nfunction App() { const [path, setPath] = React.useState(location.pathname); React.useEffect(() => { const onPop = () => setPath(location.pathname); addEventListener("popstate", onPop); return () => removeEventListener("popstate", onPop); }, []); const match = matchRoute(path, routes); const route = routes.find((item) => item.id === match?.route.id); const Page = route?.component; return Page ? <Page params={match?.params ?? {}} /> : <h1>404 - Page not found</h1>; }\ncreateRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);\n',
  "src/vite-env.d.ts": '/// <reference types="vite/client" />\ndeclare module "virtual:malalang-routes" { import type { ComponentType } from "react"; export const routes: { path: string; id: string; component: ComponentType<{ params?: Record<string, string> }> }[]; }\n',
  "src/styles.css": "body { margin: 0; font-family: system-ui, sans-serif; color: #172033; } main { max-width: 48rem; margin: 12vh auto; padding: 2rem; } h1 { font-size: clamp(2rem, 6vw, 4rem); }\n"
};
for (const [path, content] of Object.entries(files)) {
  await mkdir(resolve(target, path, ".."), { recursive: true });
  await writeFile(resolve(target, path), content, { flag: "wx" });
}
console.log(`Created ${basename(target)}. Next: cd ${projectName} && pnpm install && pnpm dev`);
