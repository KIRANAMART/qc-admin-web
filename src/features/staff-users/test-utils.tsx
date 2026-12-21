import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { vi } from 'vitest';
import type { StaffRole, StaffUser, Viewer } from './types';

export const superAdmin: Viewer = { id: 'me', isSuperAdmin: true, permissions: ['*'] };

export function staffUser(overrides: Partial<StaffUser> = {}): StaffUser {
  return {
    id: 'u1',
    name: 'Priya Sharma',
    email: 'priya@kiranamart.in',
    phone: '+919876543210',
    status: 'active',
    last_login_at: null,
    invited_at: '2026-12-20T10:00:00Z',
    deactivated_at: null,
    deactivation_reason: null,
    roles: [{ id: 'r-city', code: 'city_head', name: 'City head' }],
    scope: { level: 'city', city_ids: ['blr'], store_ids: [] },
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
    ...overrides
  };
}

export const roles: StaffRole[] = [
  {
    id: 'r-city',
    code: 'city_head',
    name: 'City head',
    description: null,
    is_system: true,
    scope_level: 'city',
    users_count: 1,
    created_at: '',
    updated_at: ''
  },
  {
    id: 'r-store',
    code: 'store_manager',
    name: 'Store manager',
    description: null,
    is_system: true,
    scope_level: 'stores',
    users_count: 0,
    created_at: '',
    updated_at: ''
  }
];

export interface SentRequest {
  method: string;
  path: string;
  search: URLSearchParams;
  body: unknown;
}

type Handler = (req: SentRequest) => { status?: number; body?: unknown } | undefined;

/**
 * Fake /api/backend/admin/v1 for the typed browser client: answers by "METHOD /path"
 * (path after /admin/v1) and records every request.
 */
export function fakeBackend(routes: Record<string, Handler | { status?: number; body?: unknown }>) {
  const sent: SentRequest[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const url = new URL(request.url, 'http://localhost');
      const path = url.pathname.replace('/api/backend/admin/v1', '');
      const text = await request.text();
      const req = {
        method: request.method,
        path,
        search: url.searchParams,
        body: text ? JSON.parse(text) : undefined
      };
      sent.push(req);
      const route = routes[`${request.method} ${path}`];
      const result = typeof route === 'function' ? route(req) : route;
      if (!result) return Response.json({ status: 404, code: 'NOT_FOUND' }, { status: 404 });
      return Response.json(result.body ?? {}, {
        status: result.status ?? 200,
        headers: { 'x-request-id': 'req_test' }
      });
    })
  );
  return sent;
}

function client() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  });
}

export function renderWithQuery(ui: ReactElement) {
  return render(<QueryClientProvider client={client()}>{ui}</QueryClientProvider>);
}

export function renderHookWithQuery<T>(hook: () => T) {
  const queryClient = client();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(hook, { wrapper });
}
