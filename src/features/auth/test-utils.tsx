import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';

/** Renders with a fresh QueryClient (no retries), like the app's providers. */
export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

/** Stubs fetch with one JSON answer and returns the spy. */
export function answer(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  const spy = vi.fn(async (_url: string, _init?: RequestInit) =>
    Response.json(body, { status, headers })
  );
  vi.stubGlobal('fetch', spy);
  return spy;
}

export const sentBody = (spy: ReturnType<typeof answer>) =>
  JSON.parse(String(spy.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
