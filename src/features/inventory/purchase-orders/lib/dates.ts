import { todayInIst } from '@/features/audit-log/lib/url-state';

const DAY = 24 * 3600 * 1000;

/** Most days ahead a delivery can be (backend). */
export const MAX_DAYS_AHEAD = 60;

/** Today in India and so many days, as 2026-12-30. */
export const dayAhead = (days: number, now = Date.now()) => todayInIst(now + days * DAY);
