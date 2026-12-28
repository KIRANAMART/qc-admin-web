// Orders with a coupon, until the shop can place them (KAN-86). They go through the contract that Orders will call, so
// limits, discount and report are the real ones. Only the order itself is missing: its number leads nowhere.
import { runArtisan } from './dev-env';

export interface CouponOrder {
  id: string;
  number: string;
  customerId: string;
  code: string;
  storeId: string;
  cityId: string;
  itemTotalPaise: number;
}

/** They become part of a command, so nothing but letters, numbers and "-" gets in. */
function text(value: string): string {
  if (!/^[\w-]+$/.test(value)) throw new Error(`"${value}" can't be a value of a test order.`);
  return `"${value}"`;
}

const CONTRACTS = '\\App\\Modules\\Pricing\\Contracts\\Coupons';
const inTransaction = (php: string) =>
  `echo "answer:" . \\Illuminate\\Support\\Facades\\DB::transaction(fn () => ${php});`;

/** What the command wrote after "answer:"; the rest can be notes of the console. */
export function answerOf(output: string): string {
  const answer = /answer:(\w*)/.exec(output)?.[1];
  if (answer === undefined) throw new Error(`The backend gave no answer:\n${output}`);
  return answer;
}

/** The discount in paise. With a coupon that can't be used it answers the reason, like "COUPON_USED_UP". */
export function placeOrder(order: CouponOrder): number | string {
  const { id, number, customerId, code, storeId, cityId, itemTotalPaise } = order;
  const values = [id, number, customerId, code, storeId, cityId].map(text);
  const php = inTransaction(
    `app(${CONTRACTS}\\ReserveCoupon::class)->reserve(new ${CONTRACTS}\\CouponOrder(${values.join(', ')}, ${Math.trunc(itemTotalPaise)}))->discountPaise`
  );
  const answer = answerOf(
    runArtisan(
      `try { ${php} } catch (${CONTRACTS}\\CouponRefused $refused) { echo "answer:", $refused->problem->code->value; }`
    )
  );
  return /^\d+$/.test(answer) ? Number(answer) : answer;
}

/** The whole order is cancelled. True when its use was given back. */
export function cancelOrder(orderId: string): boolean {
  const php = `(int) app(${CONTRACTS}\\ReleaseCoupon::class)->release(${text(orderId)})`;
  return answerOf(runArtisan(inTransaction(php))) === '1';
}

const LETTERS = '0123456789abcdefghjkmnpqrstvwxyz';

/** An id like the ones of the backend (ULID). */
export function newId(): string {
  let time = Date.now();
  let id = '';
  for (let i = 0; i < 10; i++) {
    id = LETTERS[time % 32]! + id;
    time = Math.floor(time / 32);
  }
  for (let i = 0; i < 16; i++) id += LETTERS[Math.floor(Math.random() * 32)]!;
  return id;
}
