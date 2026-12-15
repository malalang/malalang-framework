import { z } from "zod";

const applicationName = /^[A-Za-z][A-Za-z0-9_-]*$/;

export const MalalangApplicationSchema = z.object({
  name: z.string().regex(applicationName),
  template: z.string().min(1).optional(),
  path: z.string().startsWith("apps/").refine((value) => !value.split("/").includes(".."), "Application paths cannot traverse outside apps/"),
});

export const MalalangConfigSchema = z.object({
  name: z.string().min(1).optional(),
  applications: z.array(MalalangApplicationSchema).default([]),
});

export type MalalangConfig = z.infer<typeof MalalangConfigSchema>;
export type MalalangApplication = z.infer<typeof MalalangApplicationSchema>;

export function defineConfig(config: MalalangConfig): MalalangConfig {
  return MalalangConfigSchema.parse(config);
}
