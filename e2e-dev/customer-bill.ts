// What a customer pays at a place: the public bill of the customer API (KAN-444). The cart page asks for the same one.
import { expect, type APIRequestContext } from '@playwright/test';
import { CUSTOMER_API_URL } from './dev-env';
import type { Point } from './geo';

export interface Fees {
  delivery_steps: { from_paise: number; fee_paise: number }[];
  free_from_paise: number | null;
  small_cart: { below_paise: number; fee_paise: number } | null;
  handling_paise: number;
}
export interface CustomerBill {
  lines: { status: string }[];
  bill: {
    item_total_paise: number;
    delivery_fee_paise: number;
    small_cart_fee_paise: number;
    handling_fee_paise: number;
    to_pay_paise: number;
  };
  fees: Fees;
  changes: { needs_yes: boolean; items: { kind: string }[] } | null;
  can_order: boolean;
  kept: { id: string } | null;
}
export interface CartInput {
  items?: { pack_size_id: string; quantity: number; seen_price_paise?: number }[];
  seen_fees?: Fees;
  keep_prices?: boolean;
}

const headers = ({ latitude, longitude }: Point) => ({
  Accept: 'application/json',
  'X-Delivery-Location': `${latitude.toFixed(6)},${longitude.toFixed(6)}`
});

/** Without items it still has the fees that count at this place. */
export async function billAt(
  customer: APIRequestContext,
  place: Point,
  { items = [], ...cart }: CartInput = {}
): Promise<CustomerBill> {
  const answer = await customer.post(`${CUSTOMER_API_URL}/pricing/quotes`, {
    data: { items, ...cart },
    headers: headers(place)
  });
  expect(answer.status(), await answer.text()).toBe(200);
  return ((await answer.json()) as { data: CustomerBill }).data;
}

/** The bill kept at the start of a checkout. */
export async function keptBill(customer: APIRequestContext, place: Point, id: string) {
  const answer = await customer.get(`${CUSTOMER_API_URL}/pricing/quotes/${id}`, {
    headers: headers(place)
  });
  expect(answer.status(), await answer.text()).toBe(200);
  return ((await answer.json()) as { data: CustomerBill }).data.bill;
}
