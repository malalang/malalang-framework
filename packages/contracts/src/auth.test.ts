import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";

describe("loginSchema", () => {
  it("accepts a valid email and password", () => {
    expect(
      loginSchema.safeParse({
        email: "member@example.com",
        password: "correct-horse",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email addresses and short passwords", () => {
    expect(
      loginSchema.safeParse({ email: "invalid", password: "short" }).success,
    ).toBe(false);
  });
});

describe("registerSchema", () => {
  const validInput = {
    displayName: "  Ntsako  ",
    email: "member@example.com",
    password: "correct-horse",
    confirmPassword: "correct-horse",
  };

  it("trims the display name and accepts matching credentials", () => {
    expect(registerSchema.parse(validInput).displayName).toBe("Ntsako");
  });

  it("rejects mismatched passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validInput,
        confirmPassword: "different-password",
      }).success,
    ).toBe(false);
  });

  it("rejects blank display names", () => {
    expect(
      registerSchema.safeParse({ ...validInput, displayName: "   " }).success,
    ).toBe(false);
  });
});
