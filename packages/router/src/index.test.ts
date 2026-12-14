import { describe, expect, it } from "vitest";
import { matchRoute } from "./index.js";
describe("matchRoute", () => {
  it("matches root", () => expect(matchRoute("/", [{path:"/",id:"home"}])?.route.id).toBe("home"));
  it("extracts dynamic params", () => expect(matchRoute("/posts/hello", [{path:"/posts/:slug",id:"post"}])?.params).toEqual({slug:"hello"}));
  it("decodes params", () => expect(matchRoute("/posts/hello%20world", [{path:"/posts/:slug",id:"post"}])?.params.slug).toBe("hello world"));
  it("matches catch-all", () => expect(matchRoute("/docs/a/b", [{path:"/docs/*slug",id:"docs"}])?.params.slug).toBe("a/b"));
  it("returns null for missing route", () => expect(matchRoute("/x", [{path:"/",id:"home"}])).toBeNull());
  it("prefers static paths", () => expect(matchRoute("/posts/new", [{path:"/posts/:slug",id:"dynamic"},{path:"/posts/new",id:"static"}])?.route.id).toBe("static"));
});
