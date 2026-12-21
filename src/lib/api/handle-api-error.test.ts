import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { handleApiError, resetErrorHandlerState, type ErrorHandlerDeps } from './handle-api-error';

function makeDeps(path = '/dashboard/orders?page=2') {
  return {
    // Refresh fails by default: the 401 tests below are about a session that is really gone.
    refresh: vi.fn<ErrorHandlerDeps['refresh']>().mockResolvedValue(false),
    retry: vi.fn<ErrorHandlerDeps['retry']>(),
    logout: vi.fn<ErrorHandlerDeps['logout']>().mockResolvedValue(undefined),
    redirect: vi.fn<ErrorHandlerDeps['redirect']>(),
    notify: vi.fn<ErrorHandlerDeps['notify']>(),
    currentPath: () => path
  };
}

describe('handleApiError', () => {
  beforeEach(() => resetErrorHandlerState());

  it('401: logs out, then shows /session-expired with the current page as next', async () => {
    const deps = makeDeps();
    await handleApiError(new ApiError(401), deps);
    expect(deps.logout).toHaveBeenCalledOnce();
    expect(deps.redirect).toHaveBeenCalledWith(
      '/session-expired?next=%2Fdashboard%2Forders%3Fpage%3D2'
    );
    expect(deps.logout.mock.invocationCallOrder[0]).toBeLessThan(
      deps.redirect.mock.invocationCallOrder[0]
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('401: a working refresh renews the session silently and runs the queries again', async () => {
    const deps = makeDeps();
    deps.refresh.mockResolvedValue(true);
    await Promise.all([1, 2, 3].map(() => handleApiError(new ApiError(401), deps)));
    expect(deps.refresh).toHaveBeenCalledOnce();
    expect(deps.retry).toHaveBeenCalledOnce();
    expect(deps.logout).not.toHaveBeenCalled();
    expect(deps.redirect).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('401 on a write after a refresh asks the user to try again (never repeats it)', async () => {
    const deps = makeDeps();
    deps.refresh.mockResolvedValue(true);
    await handleApiError(new ApiError(401), deps, 'mutation');
    expect(deps.notify).toHaveBeenCalledWith('Your session was renewed. Please try again.');
    expect(deps.logout).not.toHaveBeenCalled();
  });

  it('401 again right after a refresh is real: logs out instead of looping', async () => {
    const deps = makeDeps();
    deps.refresh.mockResolvedValue(true);
    await handleApiError(new ApiError(401), deps);
    await handleApiError(new ApiError(401), deps);
    expect(deps.refresh).toHaveBeenCalledOnce();
    expect(deps.logout).toHaveBeenCalledOnce();
    expect(deps.redirect).toHaveBeenCalledOnce();
  });

  it('401 from many queries at once logs out only one time', async () => {
    const deps = makeDeps();
    await Promise.all([1, 2, 3].map(() => handleApiError(new ApiError(401), deps)));
    expect(deps.logout).toHaveBeenCalledOnce();
    expect(deps.redirect).toHaveBeenCalledOnce();
  });

  it('401 still redirects when the logout call fails', async () => {
    const deps = makeDeps();
    deps.logout.mockRejectedValue(new Error('offline'));
    await handleApiError(new ApiError(401), deps);
    expect(deps.redirect).toHaveBeenCalledOnce();
  });

  it('403: shows a no-access toast with the request id, no logout', async () => {
    const deps = makeDeps();
    await handleApiError(new ApiError(403, { request_id: 'req_9' }), deps);
    expect(deps.notify).toHaveBeenCalledWith("You don't have access to this.", 'Request id: req_9');
    expect(deps.logout).not.toHaveBeenCalled();
  });

  it('other errors: toast with the backend message', async () => {
    const deps = makeDeps();
    await handleApiError(
      new ApiError(500, { detail: 'Database is down', request_id: 'req_5' }),
      deps
    );
    expect(deps.notify).toHaveBeenCalledWith('Database is down', 'Request id: req_5');
  });

  it('unknown errors get a generic toast', async () => {
    const deps = makeDeps();
    await handleApiError(new Error('boom'), deps);
    expect(deps.notify).toHaveBeenCalledWith('Something went wrong. Please try again.');
  });
});
