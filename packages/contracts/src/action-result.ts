import { z } from "zod";

export const ActionErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
});

export const ActionResultSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.discriminatedUnion("success", [
    z.object({ success: z.literal(true), data: dataSchema }),
    z.object({ success: z.literal(false), error: ActionErrorSchema }),
  ]);

export type ActionError = z.infer<typeof ActionErrorSchema>;
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: ActionError };

export const success = <T>(data: T): ActionResult<T> => ({ success: true, data });

export const failure = (
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> => ({
  success: false,
  error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) },
});
