export interface RouteDefinition {
  path: string;
  id: string;
}

export interface RouteMatch<T extends RouteDefinition = RouteDefinition> {
  route: T;
  params: Record<string, string>;
}

function normalizePath(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (!path || path === "/") return "/";
  return `/${path.split("/").filter(Boolean).join("/")}`;
}

function routeSpecificity(path: string): number[] {
  return normalizePath(path).split("/").filter(Boolean).map((segment) => {
    if (segment.startsWith("*")) return 1;
    if (segment.startsWith(":")) return 2;
    return 3;
  });
}

function compareRoutes(a: RouteDefinition, b: RouteDefinition): number {
  const left = routeSpecificity(a.path);
  const right = routeSpecificity(b.path);
  const length = Math.min(left.length, right.length);

  for (let index = 0; index < length; index += 1) {
    const difference = (right[index] ?? 0) - (left[index] ?? 0);
    if (difference !== 0) return difference;
  }

  if (left.length === 0 || right.length === 0) return left.length - right.length;
  return right.length - left.length || a.path.localeCompare(b.path);
}

function compilePattern(pattern: string): { expression: RegExp; names: string[] } {
  const names: string[] = [];
  const segments = normalizePath(pattern).split("/").filter(Boolean);

  const parts = segments.map((segment, index) => {
    if (segment.startsWith(":")) {
      const name = segment.slice(1);
      if (!name || name.includes("*") || name.includes(":")) {
        throw new TypeError(`Invalid dynamic route segment "${segment}" in "${pattern}".`);
      }
      names.push(name);
      return "([^/]+)";
    }

    if (segment.startsWith("*")) {
      const name = segment.slice(1) || "path";
      if (index !== segments.length - 1) {
        throw new TypeError(`Catch-all route segments must be last in "${pattern}".`);
      }
      names.push(name);
      return "(.*)";
    }

    if (segment.includes(":") || segment.includes("*")) {
      throw new TypeError(`Route parameters must occupy an entire segment in "${pattern}".`);
    }

    return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  });

  return {
    expression: new RegExp(parts.length ? `^/${parts.join("/")}/?$` : "^/$"),
    names
  };
}

/** Sort routes from most specific to least specific, segment by segment. */
export function sortRoutes<T extends RouteDefinition>(routes: T[]): T[] {
  return [...routes].sort(compareRoutes);
}

/** Match a pathname against file-system style route definitions. */
export function matchRoute<T extends RouteDefinition>(pathname: string, routes: T[]): RouteMatch<T> | null {
  const cleanPath = normalizePath(pathname);

  for (const route of sortRoutes(routes)) {
    const { expression, names } = compilePattern(route.path);
    const match = expression.exec(cleanPath);
    if (!match) continue;

    const params: Record<string, string> = {};
    try {
      names.forEach((name, index) => {
        const value = match[index + 1];
        if (value !== undefined) params[name] = decodeURIComponent(value);
      });
    } catch {
      // Malformed percent-encoding should behave like an invalid URL, not crash routing.
      return null;
    }

    return { route, params };
  }

  return null;
}
