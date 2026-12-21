import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderHookWithQuery, staffUser } from '../test-utils';
import { useCreateStaffUser } from './use-create-staff-user';
import { useDeactivateStaffUser } from './use-deactivate-staff-user';
import { useReactivateStaffUser } from './use-reactivate-staff-user';
import { useStaffUserList } from './use-staff-user-list';
import { useUpdateStaffUser } from './use-update-staff-user';

const page = { data: [staffUser()], meta: { total: 1, current_page: 1, last_page: 1 } };
const input = {
  name: 'Priya Sharma',
  email: 'Priya@KiranaMart.in',
  mobile: '9876543210',
  roleIds: ['r-city']
};

describe('staff user hooks (KAN-165)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('use-staff-user-list sends page, size, filters and searches from 2 characters', async () => {
    const sent = fakeBackend({ 'GET /access/users': { body: page } });
    const params = {
      page: 2,
      perPage: 50,
      search: 'p',
      status: 'invited' as const,
      roleId: 'r-city'
    };
    const { result, rerender } = renderHookWithQuery(() => useStaffUserList(params));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data[0]?.name).toBe('Priya Sharma');
    expect(Object.fromEntries(sent[0]!.search)).toEqual({
      page: '2',
      per_page: '50',
      status: 'invited',
      role_id: 'r-city'
    });

    params.search = 'pri';
    rerender();
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]!.search.get('search')).toBe('pri');
  });

  it('use-create-staff-user posts the profile with role ids and +91 mobile', async () => {
    const sent = fakeBackend({
      'POST /access/users': { status: 201, body: { data: staffUser() } }
    });
    const { result } = renderHookWithQuery(() => useCreateStaffUser());
    await act(() => result.current.mutateAsync(input));
    expect(sent[0]!.body).toEqual({
      name: 'Priya Sharma',
      email: 'priya@kiranamart.in',
      phone: '+919876543210',
      role_ids: ['r-city']
    });
  });

  it('use-update-staff-user patches the profile and replaces roles only when they changed', async () => {
    const user = staffUser();
    const sent = fakeBackend({
      'PATCH /access/users/u1': { body: { data: user } },
      'PUT /access/users/u1/access': { body: { data: user } }
    });
    const { result } = renderHookWithQuery(() => useUpdateStaffUser(user, { isSelf: false }));
    await act(() => result.current.mutateAsync(input));
    expect(sent.map((r) => r.method)).toEqual(['PATCH']);

    await act(() => result.current.mutateAsync({ ...input, roleIds: ['r-store'] }));
    expect(sent.map((r) => r.method)).toEqual(['PATCH', 'PATCH', 'PUT']);
    expect(sent[2]!.body).toEqual({ role_ids: ['r-store'], scope: user.scope });
  });

  it('use-update-staff-user never changes your own roles', async () => {
    const user = staffUser({ id: 'me' });
    const sent = fakeBackend({ 'PATCH /access/users/me': { body: { data: user } } });
    const { result } = renderHookWithQuery(() => useUpdateStaffUser(user, { isSelf: true }));
    await act(() => result.current.mutateAsync({ ...input, roleIds: ['r-store'] }));
    expect(sent.map((r) => r.method)).toEqual(['PATCH']);
  });

  it('use-deactivate-staff-user sends the trimmed reason; reactivate has no body', async () => {
    const sent = fakeBackend({
      'POST /access/users/u1/deactivate': { body: { data: staffUser({ status: 'inactive' }) } },
      'POST /access/users/u1/reactivate': { body: { data: staffUser() } }
    });
    const deactivate = renderHookWithQuery(() => useDeactivateStaffUser('u1')).result;
    await act(() => deactivate.current.mutateAsync({ reason: '  Left the company ' }));
    expect(sent[0]!.body).toEqual({ reason: 'Left the company' });

    const reactivate = renderHookWithQuery(() => useReactivateStaffUser('u1')).result;
    const user = await act(() => reactivate.current.mutateAsync());
    expect(user.status).toBe('active');
    expect(sent[1]!.path).toBe('/access/users/u1/reactivate');
  });
});
