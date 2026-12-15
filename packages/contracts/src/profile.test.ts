import { describe, expect, it } from "vitest";

import { updateProfileSchema } from "./profile";

describe("updateProfileSchema", () => {
  it("trims a valid display name", () => {
    expect(updateProfileSchema.parse({ displayName: "  Ntsako  " })).toEqual({
      displayName: "Ntsako",
    });
  });

  it("rejects empty display names", () => {
    expect(updateProfileSchema.safeParse({ displayName: "   " }).success).toBe(false);
  });

  it("rejects display names longer than 80 characters", () => {
    expect(updateProfileSchema.safeParse({ displayName: "a".repeat(81) }).success).toBe(false);
  });
});
