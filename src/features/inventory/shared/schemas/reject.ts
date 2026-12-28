import { z } from 'zod';

export const REASON_MAX = 200;

/** Why an adjustment or a count was rejected; the people who made it read this. */
export const rejectSchema = z.object({
  reason: z.string().trim().min(5, 'Write a reason, at least 5 letters').max(REASON_MAX)
});
