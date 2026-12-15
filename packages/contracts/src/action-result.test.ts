import { describe, expect, it } from "vitest";
import { ActionResultSchema, failure, success } from "./action-result";
import { loginSchema } from "./auth";

describe("ActionResult", () => {
  it("creates a successful result with the ok discriminator", () => {
    const result = success({ id: "record-1" });

    expect(result).toEqual({ ok: true, data: { id: "record-1" } });
    expect(ActionResultSchema(loginSchema).safeParse(result).success).toBe(false);
  });

  it("creates a typed failure result", () => {
    const result = failure("INVALID", "The submitted value is invalid.", {
      email: ["Enter a valid email address."],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID");
      expect(result.error.fieldErrors?.email).toEqual(["Enter a valid email address."]);
    }
  });
});

describe("loginSchema", () => {
  it("accepts valid email and password values", () => {
    expect(loginSchema.safeParse({ email: "admin@example.com", password: "correct-horse" }).success)
      .toBe(true);
  });

  it("rejects malformed email and short passwords", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "short" }).success).toBe(false);
  });
});
