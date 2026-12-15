import { createElement } from "react";
import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { renderPageToPipeableStream, renderPageToString, type LayoutComponent, type PageComponent } from "./render.js";

const Page: PageComponent = ({ params }) =>
  createElement("main", null, `Hello ${params.name}`);

const RootLayout: LayoutComponent = ({ children }) =>
  createElement("html", null, createElement("body", null, children));

const DashboardLayout: LayoutComponent = ({ children }) =>
  createElement("section", { "data-layout": "dashboard" }, children);

describe("renderPageToString", () => {
  it("renders a page component to HTML", () => {
    expect(renderPageToString(
      { id: "hello", path: "/hello/:name", component: Page },
      { params: { name: "Malalang" }, searchParams: {} },
    )).toContain("<main>Hello Malalang</main>");
  });

  it("composes nested layouts from outermost to innermost", () => {
    const html = renderPageToString(
      {
        id: "dashboard",
        path: "/dashboard",
        component: Page,
        layouts: [RootLayout, DashboardLayout],
      },
      { params: { name: "Ntsako" }, searchParams: {} },
    );

    expect(html).toContain("<html><body>");
    expect(html).toContain('<section data-layout="dashboard">');
    expect(html).toContain("<main>Hello Ntsako</main>");
    expect(html.indexOf("<html>")).toBeLessThan(html.indexOf("<section"));
  });

  it("streams the page and nested layouts when React is ready", async () => {
    const body = new PassThrough();
    const chunks: Buffer[] = [];
    body.on("data", (chunk: Buffer) => chunks.push(chunk));
    const htmlPromise = new Promise<string>((resolve, reject) => {
      body.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      body.on("error", reject);
    });

    let stream!: ReturnType<typeof renderPageToPipeableStream>;
    stream = renderPageToPipeableStream(
      { id: "stream", path: "/stream", component: Page, layouts: [RootLayout] },
      { params: { name: "Stream" }, searchParams: {} },
      { onAllReady: () => stream.pipe(body), onShellError: (error) => body.destroy(error instanceof Error ? error : new Error(String(error))) },
    );

    expect(await htmlPromise).toContain("<main>Hello Stream</main>");
  });

  it("renders the page without requiring layouts", () => {
    expect(renderPageToString(
      { id: "home", path: "/", component: Page, layouts: [] },
      { params: { name: "World" }, searchParams: {} },
    )).toBe("<main>Hello World</main>");
  });
});
