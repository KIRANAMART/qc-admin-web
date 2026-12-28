// What a customer pays at a place: the public bill of the customer API (KAN-444), and what a coupon does there (KAN-443).
// The cart page asks for the same ones.
import { expect, type APIRequestContext } from '@playwright/test';
import { CUSTOMER_API_URL } from './dev-env';
import type { Point } from './geo';

export interface Fees {
  delivery_steps: { from_paise: number; fee_paise: number }[];
  free_from_paise: number | null;
  small_cart: { below_paise: number; fee_paise: number } | null;
  handling_paise: number;
}
export interface CouponProblem {
  code: string;
  starts_at: string | null;
  ends_at: string | null;
  limit: number | null;
  min_order_paise: number | null;
  missing_paise: number | null;
}
export interface CustomerBill {
  lines: { status: string; price_paise: number | null }[];
  bill: {
    item_total_paise: number;
    mrp_total_paise: number;
    coupon_discount_paise: number;
    delivery_fee_paise: number;
    small_cart_fee_paise: number;
    handling_fee_paise: number;
    to_pay_paise: number;
    saving_paise: number;
    free_delivery_missing_paise: number | null;
  };
  fees: Fees;
  coupon: { works: boolean; discount_paise: number; problem: CouponProblem | null } | null;
  changes: {
    needs_yes: boolean;
    to_pay_before_paise: number;
    items: { kind: string; before_paise: number; now_paise: number }[];
  } | null;
  can_order: boolean;
  kept: { id: string } | null;
}
export interface CartInput {
  items?: { pack_size_id: string; quantity: number; seen_price_paise?: number }[];
  seen_fees?: Fees;
  coupon_code?: string;
  keep_prices?: boolean;
}

const headers = ({ latitude, longitude }: Point, accessToken?: string) => ({
  Accept: 'application/json',
  ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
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

/** What our own store asks for these pack sizes, as the shop pages show it. */
export async function shopPrices(customer: APIRequestContext, place: Point, sizeIds: string[]) {
  const query = sizeIds.map((id) => `pack_size_ids[]=${id}`).join('&');
  const answer = await customer.get(`${CUSTOMER_API_URL}/pricing/prices?${query}`, {
    headers: headers(place)
  });
  expect(answer.status(), await answer.text()).toBe(200);
  const { data } = (await answer.json()) as {
    data: { pack_size_id: string; sellers: { listing_id: string | null; price_paise: number }[] }[];
  };
  return sizeIds.map(
    (id) =>
      data
        .find((size) => size.pack_size_id === id)
        ?.sellers.find(({ listing_id: listing }) => listing === null)?.price_paise ?? null
  );
}

/** A code typed at a place. Without a token it is a guest. */
export async function checkCoupon(
  customer: APIRequestContext,
  place: Point,
  code: string,
  itemTotalPaise: number,
  accessToken?: string
) {
  const answer = await customer.post(`${CUSTOMER_API_URL}/pricing/coupons/check`, {
    data: { code, item_total_paise: itemTotalPaise },
    headers: headers(place, accessToken)
  });
  expect(answer.status(), await answer.text()).toBe(200);
  const { data } = (await answer.json()) as {
    data: { works: boolean; saving_paise: number; problem: CouponProblem | null };
  };
  return data;
}

/** The codes in the coupon list of a cart. */
export async function listedCoupons(
  customer: APIRequestContext,
  place: Point,
  itemTotalPaise: number
) {
  const answer = await customer.get(
    `${CUSTOMER_API_URL}/pricing/coupons?item_total_paise=${itemTotalPaise}`,
    { headers: headers(place) }
  );
  expect(answer.status(), await answer.text()).toBe(200);
  const { data } = (await answer.json()) as { data: { coupon: { code: string } }[] };
  return data.map(({ coupon }) => coupon.code);
}
