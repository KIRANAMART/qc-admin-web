import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';
import { unwrap } from './unwrap';

describe('unwrap', () => {
  it('returns data for a successful call', async () => {
    const call = Promise.resolve({
      data: { status: 'ok' },
      response: new Response(null, { status: 200 })
    });
    await expect(unwrap(call)).resolves.toEqual({ status: 'ok' });
  });

  it('throws ApiError with the problem fields for an error response', async () => {
    const call = Promise.resolve({
      error: { code: 'FORBIDDEN', detail: 'No access', request_id: 'req_1' },
      response: new Response(null, { status: 403 })
    });
    await expect(unwrap(call)).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      requestId: 'req_1'
    });
  });

  it('turns a network failure into ApiError status 0', async () => {
    const error: unknown = await unwrap(Promise.reject(new TypeError('fetch failed'))).catch(
      (e: unknown) => e
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(0);
  });
});
