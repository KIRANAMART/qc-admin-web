import { z } from 'zod';

const WITH_TWO_LETTERS = /^(?=(?:.*[\p{L}\p{N}]){2})[\p{L}\p{N}][\p{L}\p{M}\p{N} &,.'’()+%/!-]*$/u;

/** Names of catalog masters: the same rule as the backend's CatalogChangeRequest. */
export const catalogName = (max: number) => {
  const message = `Enter 2 to ${max} letters`;
  return (
    z
      .string()
      .trim()
      .min(2, message)
      .max(max, message)
      // Too short already has its message.
      .refine((name) => name.length < 2 || WITH_TWO_LETTERS.test(name), {
        message: "Start with a letter or number, then letters, numbers and & , . ' ( ) + % / ! -"
      })
  );
};
