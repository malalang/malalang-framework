import { z } from "zod";

export const MalalangConfigSchema = z.object({
  name: z.string().min(1).optional(),
  packageScope: z.string().regex(/^@[a-z0-9][a-z0-9-]*$/).optional(),
  templateDefaults: z.object({
    application: z.string().min(1).optional(),
  }).optional(),
});

export type MalalangConfig = z.infer<typeof MalalangConfigSchema>;

export function defineConfig(config: MalalangConfig): MalalangConfig {
  return MalalangConfigSchema.parse(config);
}
