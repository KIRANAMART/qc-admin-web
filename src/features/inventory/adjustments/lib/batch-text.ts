import type { StockBatch } from '../../types';

const day = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});

/** "B2411-07, best before 28 Dec 2026, 9 left, 9 off sale". */
export const batchText = ({
  batch_number: number,
  expires_on: ends,
  pieces,
  blocked
}: Pick<StockBatch, 'batch_number' | 'expires_on' | 'pieces' | 'blocked'>) =>
  [
    number ?? 'No number',
    ends ? `best before ${day.format(new Date(ends))}` : 'no date',
    `${pieces.toLocaleString('en-IN')} left`,
    blocked > 0 && `${blocked.toLocaleString('en-IN')} off sale`
  ]
    .filter(Boolean)
    .join(', ');
