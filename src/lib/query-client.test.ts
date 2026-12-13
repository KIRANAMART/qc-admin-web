import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/api-error';
import { makeQueryClient, shouldRetryQuery } from './query-client';

describe('query client rules', () => {
  it('retries network errors and 5xx at most twice', () => {
    expect(shouldRetryQuery(0, new ApiError(0))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError(503))).toBe(true);
    expect(shouldRetryQuery(2, new ApiError(503))).toBe(false);
  });

  it('never retries 4xx or unknown errors', () => {
    for (const status of [400, 401, 403, 404, 429]) {
      expect(shouldRetryQuery(0, new ApiError(status))).toBe(false);
    }
    expect(shouldRetryQuery(0, new Error('x'))).toBe(false);
  });

  it('never retries mutations and caches queries for 60 s', () => {
    const defaults = makeQueryClient().getDefaultOptions();
    expect(defaults.mutations?.retry).toBe(false);
    expect(defaults.queries?.staleTime).toBe(60_000);
    expect(defaults.queries?.retry).toBe(shouldRetryQuery);
  });
});
