import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';

describe('ApiError', () => {
  it('keeps code, detail, request id and field errors from problem+json', () => {
    const res = new Response(null, { status: 400, headers: { 'x-request-id': 'req_header' } });
    const error = ApiError.fromResponse(res, {
      status: 400,
      code: 'VALIDATION_FAILED',
      detail: 'The name field is required.',
      request_id: 'req_body',
      errors: { name: ['The name field is required.'] }
    });
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'The name field is required.',
      requestId: 'req_body',
      fieldErrors: { name: ['The name field is required.'] }
    });
  });

  it('turns the Laravel list of { field, message } into a map (KAN-165)', () => {
    const res = new Response(null, { status: 422 });
    const error = ApiError.fromResponse(res, {
      code: 'VALIDATION_FAILED',
      errors: [
        { field: 'email', message: 'The email has already been taken.' },
        { field: 'email', message: 'Second message.' },
        { field: 'phone', message: 'Bad phone.' }
      ]
    });
    expect(error.fieldErrors).toEqual({
      email: ['The email has already been taken.', 'Second message.'],
      phone: ['Bad phone.']
    });
  });

  it('falls back to the X-Request-Id header and a friendly message', () => {
    const res = new Response(null, { status: 503, headers: { 'x-request-id': 'req_header' } });
    const error = ApiError.fromResponse(res, undefined);
    expect(error.requestId).toBe('req_header');
    expect(error.code).toBe('HTTP_503');
    expect(error.message).toMatch(/try again/);
  });

  it('only network errors and 5xx are retryable', () => {
    expect(new ApiError(0).isRetryable).toBe(true);
    expect(new ApiError(500).isRetryable).toBe(true);
    expect(new ApiError(503).isRetryable).toBe(true);
    for (const status of [400, 401, 403, 404, 422, 429]) {
      expect(new ApiError(status).isRetryable).toBe(false);
    }
  });
});
