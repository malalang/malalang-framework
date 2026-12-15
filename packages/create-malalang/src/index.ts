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
  "src/app/layout.tsx": "import type { ReactNode } from \"react\";\nexport default function RootLayout({ children }: { children: ReactNode }) { return <div className=\"app-shell\"><header><strong>Malalang</strong><nav><a href=\"/\">Home</a> <a href=\"/about\">About</a></nav></header>{children}</div>; }\n",
  "src/app/page.tsx": 'export default function HomePage() { return <main><h1>Welcome to Malalang</h1><p>Your application starts here.</p><nav><a href="/about">About this starter</a> <a href="/posts/hello-world">Dynamic route example</a></nav></main>; }\n',
  "src/app/posts/[slug]/page.tsx": "export default function PostPage({ params = {} }: { params?: Record<string, string> }) { return <main><h1>Post: {params.slug}</h1><p>This route receives its slug from the URL.</p><a href=\"/\">Back home</a></main>; }\n",
  "src/app/about/page.tsx": "export default function AboutPage() { return <main><h1>About</h1><p>This page was discovered from the file system.</p><a href=\"/\">Back home</a></main>; }\n",
  "src/app/api/health/route.ts": "export function GET() { return Response.json({ status: \"ok\", framework: \"Malalang\" }); }\n",
  "src/main.tsx": "import React from \"react\";\nimport { hydrateRoot } from \"react-dom/client\";\nimport { routes } from \"virtual:malalang-routes\";\nimport { matchRoute } from \"@malalang/router\";\nimport \"./styles.css\";\n\nfunction App() {\n  const [url, setUrl] = React.useState(window.location.pathname + window.location.search);\n\n  React.useEffect(() => {\n    const onPopState = () => setUrl(window.location.pathname + window.location.search);\n    const onDocumentClick = (event: MouseEvent) => {\n      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||\n          event.ctrlKey || event.shiftKey || event.altKey) return;\n\n      const target = event.target;\n      if (!(target instanceof Element)) return;\n      const anchor = target.closest<HTMLAnchorElement>(\"a[href]\");\n      if (!anchor || anchor.target || anchor.hasAttribute(\"download\")) return;\n\n      const url = new URL(anchor.href, window.location.href);\n      if (url.origin !== window.location.origin) return;\n      if (url.pathname === window.location.pathname && url.search === window.location.search) return;\n\n      event.preventDefault();\n      window.history.pushState({}, \"\", url);\n      setUrl(url.pathname + url.search);\n    };\n\n    window.addEventListener(\"popstate\", onPopState);\n    document.addEventListener(\"click\", onDocumentClick);\n    return () => {\n      window.removeEventListener(\"popstate\", onPopState);\n      document.removeEventListener(\"click\", onDocumentClick);\n    };\n  }, []);\n\n  const currentUrl = new URL(url, window.location.origin);\n  const match = matchRoute(currentUrl.pathname, routes);\n  const searchParams = Object.fromEntries([...new Set(currentUrl.searchParams.keys())].map((key) => {\n    const values = currentUrl.searchParams.getAll(key);\n    return [key, values.length > 1 ? values : values[0] ?? \"\"];\n  }));\n  const route = routes.find((item) => item.id === match?.route.id);\n  const Page = route?.component;\n\n  let content: React.ReactNode = Page && match\n    ? <Page params={match.params} searchParams={searchParams} />\n    : <main><h1>404 - Page not found</h1><a href=\"/\">Return home</a></main>;\n\n  for (const Layout of [...(route?.layouts ?? [])].reverse()) {\n    content = <Layout>{content}</Layout>;\n  }\n\n  return content;\n}\n\nhydrateRoot(document.getElementById(\"root\")!,\n  <React.StrictMode><App /></React.StrictMode>\n);\n",
  "src/vite-env.d.ts": "/// <reference types=\"vite/client\" />\ndeclare module \"virtual:malalang-routes\" { import type { ComponentType, ReactNode } from \"react\"; export const routes: { path: string; id: string; component: ComponentType<{ params?: Record<string, string>; searchParams?: Record<string, string | string[]> }>; layouts: ComponentType<{ children: ReactNode }>[] }[]; }\n",
  "src/styles.css": "body { margin: 0; font-family: system-ui, sans-serif; color: #172033; } main { max-width: 48rem; margin: 12vh auto; padding: 2rem; } h1 { font-size: clamp(2rem, 6vw, 4rem); }\n"
};
for (const [path, content] of Object.entries(files)) {
  await mkdir(resolve(target, path, ".."), { recursive: true });
  await writeFile(resolve(target, path), content, { flag: "wx" });
}
console.log(`Created ${basename(target)}. Next: cd ${projectName} && pnpm install && pnpm dev`);
