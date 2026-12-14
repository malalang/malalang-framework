export interface RouteDefinition { path: string; id: string; }
export interface RouteMatch { route: RouteDefinition; params: Record<string, string>; }

function normalizePath(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (!path || path === "/") return "/";
  return `/${path.split("/").filter(Boolean).join("/")}`;
}
function compilePattern(pattern: string): { expression: RegExp; names: string[] } {
  const names: string[] = [];
  const segments = normalizePath(pattern).split("/").filter(Boolean);
  const parts = segments.map((segment) => {
    if (segment.startsWith(":")) { names.push(segment.slice(1)); return "([^/]+)"; }
    if (segment.startsWith("*")) { names.push(segment.slice(1) || "path"); return "(.*)"; }
    return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  });
  return { expression: new RegExp(parts.length ? `^/${parts.join("/")}/?$` : "^/$"), names };
}
export function sortRoutes(routes: RouteDefinition[]): RouteDefinition[] {
  const score = (path: string) => normalizePath(path).split("/").filter(Boolean)
    .reduce((n, segment) => n + (segment.startsWith("*") ? 0 : segment.startsWith(":") ? 1 : 10), 0);
  return [...routes].sort((a,b) => score(b.path)-score(a.path) || a.path.localeCompare(b.path));
}
export function matchRoute(pathname: string, routes: RouteDefinition[]): RouteMatch | null {
  const cleanPath = normalizePath(pathname);
  for (const route of sortRoutes(routes)) {
    const { expression, names } = compilePattern(route.path);
    const match = expression.exec(cleanPath);
    if (!match) continue;
    const params: Record<string,string> = {};
    names.forEach((name,index) => { const value=match[index+1]; if (value !== undefined) params[name]=decodeURIComponent(value); });
    return { route, params };
  }
  return null;
}
