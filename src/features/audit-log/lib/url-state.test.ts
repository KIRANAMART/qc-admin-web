import { describe, expect, it } from 'vitest';
import { hasActiveFilters, rangeLabel, timeWindow, todayInIst } from './url-state';

const NOW = Date.parse('2026-12-21T20:00:00Z'); // 22 Dec 01:30 IST

describe('audit log time window (IAM-W4.1)', () => {
  it('leaves the 7 day default to the backend', () => {
    expect(timeWindow({ range: '7d', from: null, to: null }, NOW)).toEqual({ ok: true });
  });

  it('uses the IST day for Today', () => {
    expect(todayInIst(NOW)).toBe('2026-12-22');
    expect(timeWindow({ range: 'today', from: null, to: null }, NOW)).toEqual({
      ok: true,
      from: '2026-12-22T00:00:00+05:30'
    });
  });

  it('starts the last 30 days at the beginning of an IST day', () => {
    expect(timeWindow({ range: '30d', from: null, to: null }, NOW)).toEqual({
      ok: true,
      from: '2026-11-22T00:00:00+05:30'
    });
  });

  it('turns custom dates into whole IST days, at most 90', () => {
    expect(timeWindow({ range: 'custom', from: '2026-12-01', to: '2026-12-20' }, NOW)).toEqual({
      ok: true,
      from: '2026-12-01T00:00:00+05:30',
      to: '2026-12-20T23:59:59+05:30'
    });
    expect(timeWindow({ range: 'custom', from: '2026-08-01', to: '2026-12-20' }, NOW)).toEqual({
      ok: false,
      message: 'Pick at most 90 days.'
    });
    expect(timeWindow({ range: 'custom', from: '2026-12-20', to: '2026-12-01' }, NOW).ok).toBe(
      false
    );
    expect(timeWindow({ range: 'custom', from: null, to: null }, NOW).ok).toBe(false);
  });

  it('labels the range and knows when filters are active', () => {
    expect(rangeLabel({ range: '30d', from: null, to: null })).toBe('Last 30 days');
    const none = {
      actor: null,
      module: null,
      action: null,
      range: '7d' as const,
      from: null,
      to: null,
      record: ''
    };
    expect(hasActiveFilters(none)).toBe(false);
    expect(hasActiveFilters({ ...none, module: 'identity' })).toBe(true);
  });
});
