import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToPipeableStream, renderToString, type PipeableStream, type RenderToPipeableStreamOptions } from "react-dom/server";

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
function createPageTree(route: RenderablePageRoute, context: PageRenderContext): ReactNode {
  let tree: ReactNode = createElement(route.component, context);

  for (const Layout of [...(route.layouts ?? [])].reverse()) {
    tree = createElement(Layout, null, tree);
  }

  return tree;
}

export function renderPageToString(
  route: RenderablePageRoute,
  context: PageRenderContext,
): string {
  return renderToString(createPageTree(route, context));
}

/** Stream a matched page and its layouts using React's Node streaming renderer. */
export function renderPageToPipeableStream(
  route: RenderablePageRoute,
  context: PageRenderContext,
  options: RenderToPipeableStreamOptions = {},
): PipeableStream {
  return renderToPipeableStream(createPageTree(route, context), options);
}
