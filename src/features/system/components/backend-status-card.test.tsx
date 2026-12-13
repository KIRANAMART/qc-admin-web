import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackendStatusCard } from './backend-status-card';

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BackendStatusCard />
    </QueryClientProvider>
  );
}

describe('BackendStatusCard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('calls the typed client through the proxy and shows Online', async () => {
    const fetch = vi.fn(async (_req: Request) => Response.json({ status: 'ok' }));
    vi.stubGlobal('fetch', fetch);
    renderCard();
    expect(await screen.findByText('Online')).toBeInTheDocument();
    const request = fetch.mock.calls[0][0];
    expect(new URL(request.url, 'http://x').pathname).toBe('/api/backend/admin/v1/health');
  });

  it('shows Offline with the reason when the backend is down', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          {
            status: 502,
            code: 'BACKEND_UNAVAILABLE',
            detail: 'The backend is not reachable right now.'
          },
          { status: 502 }
        )
      )
    );
    renderCard();
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    expect(screen.getByText(/not reachable/)).toBeInTheDocument();
  });
});
