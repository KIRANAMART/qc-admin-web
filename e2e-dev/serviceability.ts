// What a customer gets for a place: the public check of the customer API (KAN-261).
import { expect, type APIRequestContext } from '@playwright/test';
import { CUSTOMER_API_URL } from './dev-env';
import type { Point } from './geo';

export interface Serviceability {
  serviceable: boolean;
  reason: 'outside' | 'coming_soon' | 'closed' | null;
  store: { id: string; name: string } | null;
  next_opening_at: string | null;
  closure_name: string | null;
}

export async function checkPlace(
  customer: APIRequestContext,
  { latitude, longitude }: Point
): Promise<Serviceability> {
  const answer = await customer.post(`${CUSTOMER_API_URL}/stores/serviceability/check`, {
    data: { latitude, longitude },
    headers: { Accept: 'application/json' }
  });
  expect(answer.status(), await answer.text()).toBe(200);
  return ((await answer.json()) as { data: Serviceability }).data;
}
