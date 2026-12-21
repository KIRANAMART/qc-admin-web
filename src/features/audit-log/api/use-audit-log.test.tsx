import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderHookWithQuery } from '../../staff-users/test-utils';
import { auditEntry, page } from '../test-utils';
import type { AuditListParams } from './keys';
import { AUDIT_REFRESH_MS, useAuditLog } from './use-audit-log';

const firstPage: AuditListParams = {
  actor: null,
  module: null,
  action: null,
  record: '',
  cursor: null
};

describe('useAuditLog refresh (KAN-173)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('refreshes the first page every 30 s, so new entries show within a minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const sent = fakeBackend({ 'GET /access/audit-log': { body: page([auditEntry()]) } });
    const { result } = renderHookWithQuery(() => useAuditLog(firstPage));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(sent).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(AUDIT_REFRESH_MS);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(AUDIT_REFRESH_MS).toBeLessThanOrEqual(60_000);
  });

  it('leaves older pages alone (no refresh while paging back in time)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const sent = fakeBackend({ 'GET /access/audit-log': { body: page([auditEntry()]) } });
    const { result } = renderHookWithQuery(() => useAuditLog({ ...firstPage, cursor: 'c2' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await vi.advanceTimersByTimeAsync(AUDIT_REFRESH_MS * 2);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.search.get('cursor')).toBe('c2');
  });
});
