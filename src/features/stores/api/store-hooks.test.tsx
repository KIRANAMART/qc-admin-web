import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderHookWithQuery } from '@/features/staff-users/test-utils';
import { storeToInput } from '../schemas/store';
import { closedStore, store, storePage, storeRow } from '../test-utils';
import { findTakenStore } from './find-taken-store';
import type { StoreListParams } from './keys';
import { useCloseStore } from './use-close-store';
import { useCreateStore } from './use-create-store';
import { useOpenStore } from './use-open-store';
import { useStoreList } from './use-store-list';
import { useUpdateStore } from './use-update-store';

const input = storeToInput(store());

describe('store hooks (KAN-264)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('use-store-list sends search, filters, sort and page', async () => {
    const sent = fakeBackend({ 'GET /stores': { body: storePage([storeRow()]) } });
    const params: StoreListParams = {
      search: ' indira ',
      cityId: 'blr',
      type: 'franchise',
      status: 'closed',
      sort: 'city',
      direction: 'desc',
      page: 2,
      perPage: 20
    };
    const { result } = renderHookWithQuery(() => useStoreList(params));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Object.fromEntries(sent[0]!.search)).toEqual({
      search: 'indira',
      city_id: 'blr',
      type: 'franchise',
      status: 'closed',
      sort: 'city',
      direction: 'desc',
      page: '2',
      per_page: '20'
    });
  });

  it('use-create-store sends the city; use-update-store the version instead', async () => {
    const sent = fakeBackend({
      'POST /stores': { status: 201, body: { data: store() } },
      'PATCH /stores/s1': { body: { data: store() } }
    });
    const create = renderHookWithQuery(() => useCreateStore());
    await act(() => create.result.current.mutateAsync(input));
    expect(sent[0]!.body).toMatchObject({ city_id: 'blr', name: 'Indiranagar', type: 'company' });
    const update = renderHookWithQuery(() => useUpdateStore({ id: 's1', version: 3 }));
    await act(() => update.result.current.mutateAsync(input));
    expect(sent[1]!.body).toMatchObject({ version: 3, name: 'Indiranagar' });
    expect(sent[1]!.body).not.toHaveProperty('city_id');
  });

  it('use-close-store sends the reason; use-open-store sends nothing', async () => {
    const sent = fakeBackend({
      'POST /stores/s1/close': { body: { data: closedStore() } },
      'POST /stores/s1/open': { body: { data: store() } }
    });
    const close = renderHookWithQuery(() => useCloseStore('s1'));
    await act(() => close.result.current.mutateAsync({ reason: 'bad_weather', note: '' }));
    expect(sent[0]!.body).toEqual({ reason: 'bad_weather', note: null });
    const open = renderHookWithQuery(() => useOpenStore('s1'));
    await act(() => open.result.current.mutateAsync());
    expect(sent[1]!.body).toBeUndefined();
  });

  it('findTakenStore needs the exact name and never throws', async () => {
    const other = storeRow({ id: 'x', name: 'Indiranagar East' });
    const sent = fakeBackend({ 'GET /stores': { body: storePage([other, storeRow()]) } });
    const taken = { name: 'indiranagar ', cityId: 'blr' };
    expect((await findTakenStore(taken))?.id).toBe('s1');
    expect(sent[0]!.search.get('city_id')).toBe('blr');
    fakeBackend({ 'GET /stores': { status: 500 } });
    expect(await findTakenStore(taken)).toBeNull();
  });
});
