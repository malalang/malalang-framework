import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

export interface PageRenderContext {
  params: Record<string, string>;
  searchParams: Record<string, string | string[]>;
}

export type PageComponent = ComponentType<PageRenderContext>;
export type LayoutComponent = ComponentType<{ children?: ReactNode } & Record<string, unknown>>;

export interface RenderablePageRoute {
  id: string;
  path: string;
  component: PageComponent;
  layouts?: LayoutComponent[];
}

/**
 * Render a matched page and its layouts to HTML.
 *
 * Layouts are supplied from outermost to innermost and are composed in that
 * order, matching the filesystem layout hierarchy.
 */
export function renderPageToString(
  route: RenderablePageRoute,
  context: PageRenderContext,
): string {
  let tree: ReactNode = createElement(route.component, context);

  for (const Layout of [...(route.layouts ?? [])].reverse()) {
    tree = createElement(Layout, null, tree);
  }

  return renderToString(tree);
}
