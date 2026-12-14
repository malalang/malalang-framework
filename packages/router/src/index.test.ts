import { describe, expect, it } from "vitest";
import { matchRoute, sortRoutes, type RouteDefinition } from "./index.js";

const routes: RouteDefinition[] = [
  { path: "/posts/:slug", id: "post" },
  { path: "/posts/new", id: "new-post" },
  { path: "/posts/:slug/edit", id: "edit-post" },
  { path: "/docs/*slug", id: "docs" },
  { path: "/", id: "home" }
];

describe("matchRoute", () => {
  it("matches the root route", () => {
    expect(matchRoute("/", routes)?.route.id).toBe("home");
  });

  it("extracts dynamic parameters", () => {
    expect(matchRoute("/posts/hello", routes)?.params).toEqual({ slug: "hello" });
  });

  it("decodes URI-encoded parameters", () => {
    expect(matchRoute("/posts/hello%20world", routes)?.params.slug).toBe("hello world");
  });

  it("matches nested dynamic routes", () => {
    expect(matchRoute("/posts/hello/edit", routes)?.route.id).toBe("edit-post");
  });

  it("matches catch-all routes and preserves nested segments", () => {
    expect(matchRoute("/docs/a/b/c", routes)?.params.slug).toBe("a/b/c");
  });

  it("prefers a static route over a dynamic route", () => {
    expect(matchRoute("/posts/new", routes)?.route.id).toBe("new-post");
  });

  it("prefers a longer static prefix over a dynamic sibling", () => {
    expect(matchRoute("/posts/hello/edit", routes)?.route.id).toBe("edit-post");
  });

  it("ignores query strings and fragments", () => {
    expect(matchRoute("/posts/hello?tab=about#top", routes)?.params.slug).toBe("hello");
  });

  it("normalizes repeated and trailing slashes", () => {
    expect(matchRoute("//posts//hello///", routes)?.params.slug).toBe("hello");
  });

  it("returns null when no route matches", () => {
    expect(matchRoute("/missing", routes)).toBeNull();
  });

  it("returns null for malformed encoded parameters", () => {
    expect(matchRoute("/posts/%E0%A4%A", routes)).toBeNull();
  });

  it("rejects catch-all segments that are not last", () => {
    expect(() => matchRoute("/docs/a", [
      { path: "/docs/*rest/edit", id: "invalid" }
    ])).toThrow(/must be last/);
  });
});

describe("sortRoutes", () => {
  it("orders static segments before dynamic and catch-all segments", () => {
    expect(sortRoutes(routes).map((route) => route.id)).toEqual([
      "home", "new-post", "edit-post", "post", "docs"
    ]);
  });

  it("does not mutate the input array", () => {
    const input = [...routes];
    sortRoutes(input);
    expect(input).toEqual(routes);
  });
});
