import { z } from 'zod';

/** IAM-W2.3 deactivate dialog: reason is required (saved in the audit log). */
export const deactivateSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Enter a reason (at least 5 characters)')
    .max(250, 'Keep the reason under 250 characters')
});

export type DeactivateInput = z.infer<typeof deactivateSchema>;
