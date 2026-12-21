import type { AuditEntry } from './types';

export function auditEntry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    id: 'e1',
    created_at: '2026-12-21T03:42:31Z',
    actor: { id: 'u-anish', name: 'Anish Rai', email: 'an***@kiranamart.in' },
    module: 'identity',
    action: 'staff_user.access_changed',
    subject_type: 'staff_user',
    subject_id: 'u-ravi',
    changes: { roles: { from: ['Store manager'], to: ['City head'] } },
    reason: null,
    city_id: null,
    store_id: null,
    ip_address: '49.36.12.8',
    user_agent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    request_id: 'req-7c2e-91ab',
    ...overrides
  };
}

export const page = (
  data: AuditEntry[],
  next: string | null = null,
  prev: string | null = null
) => ({
  data,
  links: { first: null, last: null, prev: null, next: null },
  meta: { path: '', per_page: 50, next_cursor: next, prev_cursor: prev }
});
