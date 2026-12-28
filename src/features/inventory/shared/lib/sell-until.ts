const DAY = 24 * 3600 * 1000;

// The rule of the backend (config/inventory.php, "batches"). It checks again when goods are saved.
const MOST_DAYS = 45;
const PERCENT = 30;

/** Days before the best before date from which customers don't get it any more. */
export const marginDays = (shelfLifeDays: number | null) =>
  shelfLifeDays === null
    ? MOST_DAYS
    : Math.min(MOST_DAYS, Math.ceil((shelfLifeDays * PERCENT) / 100));

/** Moves a day such as 2027-01-03. */
export const moveDay = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The last day customers may get a batch. */
export const sellUntil = (expiresOn: string, shelfLifeDays: number | null) =>
  moveDay(expiresOn, -marginDays(shelfLifeDays));
