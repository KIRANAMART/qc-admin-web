import { z } from 'zod';

export const NOTE_MAX = 200;

/** For staff, in the change history. */
export const note = z.string().max(NOTE_MAX, `Use up to ${NOTE_MAX} letters`);

/** An empty note is not sent. */
export const toNote = (text: string) => text.trim() || null;
