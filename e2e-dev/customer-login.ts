// A new customer who signs in with the code of the SMS, through the public customer API (KAN-451).
import { expect, type APIRequestContext } from '@playwright/test';
import { CUSTOMER_API_URL, waitForSms } from './dev-env';

const OTP = /(\d{6}) is your KiranaMart login code/;

export interface TestCustomer {
  id: string;
  accessToken: string;
}

/** The first sign-in makes the account. Test numbers start with 6, as in the tests of the shop. */
export async function newCustomer(request: APIRequestContext): Promise<TestCustomer> {
  const phone = `+916${String(Date.now()).slice(-9)}`;
  const send = async (path: string, data: unknown) => {
    const answer = await request.post(`${CUSTOMER_API_URL}/auth/otp/${path}`, {
      data,
      headers: { Accept: 'application/json' }
    });
    expect(answer.ok(), await answer.text()).toBe(true);
    return answer;
  };
  await send('request', { phone });
  const code = OTP.exec(await waitForSms(phone, OTP))![1];
  const { data } = (await (await send('verify', { phone, code })).json()) as {
    data: { access_token: string; user: { id: string } };
  };
  return { id: data.user.id, accessToken: data.access_token };
}
