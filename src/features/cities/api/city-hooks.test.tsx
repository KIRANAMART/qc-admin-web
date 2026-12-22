import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderHookWithQuery } from '@/features/staff-users/test-utils';
import { emptyCity, type CityInput } from '../schemas/city';
import { city, cityPage } from '../test-utils';
import { findTakenCity } from './find-taken-city';
import type { CityListParams } from './keys';
import { useCityList } from './use-city-list';
import { useCreateCity } from './use-create-city';
import { useUpdateCity } from './use-update-city';

const input: CityInput = {
  ...emptyCity,
  name: 'Pune',
  state: 'Maharashtra',
  code: 'pnq',
  latitude: '18.5204',
  longitude: '73.8567'
};
const body = {
  name: 'Pune',
  state: 'Maharashtra',
  code: 'PNQ',
  expected_launch_on: null,
  latitude: 18.5204,
  longitude: 73.8567
};

describe('city hooks (KAN-263)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('use-city-list sends search, status, sort and page', async () => {
    const sent = fakeBackend({ 'GET /stores/cities': { body: cityPage([city()]) } });
    const params: CityListParams = {
      search: ' pun ',
      status: 'coming_soon',
      sort: 'updated_at',
      direction: 'desc',
      page: 2,
      perPage: 20
    };
    const { result } = renderHookWithQuery(() => useCityList(params));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Object.fromEntries(sent[0]!.search)).toEqual({
      search: 'pun',
      status: 'coming_soon',
      sort: 'updated_at',
      direction: 'desc',
      page: '2',
      per_page: '20'
    });
  });

  it('use-create-city posts the fields without a status', async () => {
    const sent = fakeBackend({ 'POST /stores/cities': { status: 201, body: { data: city() } } });
    const { result } = renderHookWithQuery(() => useCreateCity());
    await act(() => result.current.mutateAsync(input));
    expect(sent[0]!.body).toEqual(body);
  });

  it('use-update-city sends status and the loaded version', async () => {
    const sent = fakeBackend({ 'PATCH /stores/cities/pnq': { body: { data: city() } } });
    const { result } = renderHookWithQuery(() => useUpdateCity({ id: 'pnq', version: 3 }));
    await act(() => result.current.mutateAsync({ ...input, status: 'live' }));
    expect(sent[0]!.body).toEqual({ ...body, status: 'live', version: 3 });
  });

  it('findTakenCity needs an exact match and never throws', async () => {
    const other = city({ id: 'x', name: 'Punewadi', code: 'PUN' });
    const sent = fakeBackend({ 'GET /stores/cities': { body: cityPage([other, city()]) } });
    // The name is taken, the code is a new one: search by name.
    const byName = { name: 'pune', state: 'Maharashtra', code: 'zzz' };
    expect((await findTakenCity('name', byName))?.id).toBe('pnq');
    expect(sent[0]!.search.get('search')).toBe('pune');
    expect(await findTakenCity('name', { ...byName, state: 'Goa' })).toBeNull();
    expect((await findTakenCity('code', { ...byName, code: 'pun' }))?.id).toBe('x');
    expect(sent.at(-1)!.search.get('search')).toBe('pun');
    fakeBackend({ 'GET /stores/cities': { status: 500 } });
    expect(await findTakenCity('code', byName)).toBeNull();
  });
});
