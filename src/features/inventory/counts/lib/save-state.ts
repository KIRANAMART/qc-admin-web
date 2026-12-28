/** What stands beside "18 of 42 counted". */
export function saveState({
  waiting,
  wrong,
  saving
}: {
  waiting: number;
  wrong: number;
  saving: boolean;
}): { text: string; ok: boolean } {
  if (waiting > 0) return { text: `${waiting} not sent yet`, ok: false };
  if (wrong > 0) return { text: `${wrong} not saved`, ok: false };
  return { text: saving ? 'Saving…' : 'Saved', ok: true };
}

/** Numbers of 6 to 14 digits come from a scanner, not from somebody who looks for a name. */
export const looksLikeBarcode = (text: string) => /^\d{6,14}$/.test(text.trim());
