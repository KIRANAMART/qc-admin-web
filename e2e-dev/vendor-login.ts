// One person of a vendor who signs in to the vendor portal (KAN-323), through the public vendor API.
import { expect, type APIRequestContext } from '@playwright/test';
import { VENDOR_API_URL, waitForSms } from './dev-env';

interface Answer<T> {
  status: number;
  /** The problem code of a refused call, like VENDOR_SUSPENDED. */
  code: string | undefined;
  /** Only when the call worked. */
  data: T;
}
interface Session {
  access_token: string;
  refresh_token: string;
  user: { role: string; vendor: { id: string } };
}

export class VendorLogin {
  private accessToken = '';
  private refreshToken = '';
  private readonly password = `E2e-Vendor-${Date.now()}`;

  constructor(
    private readonly request: APIRequestContext,
    /** E.164, as in the SMS log. */
    readonly phone: string
  ) {}

  /** Answers also when the call is refused: that is what the suspend test looks at. */
  async call<T = unknown>(method: string, path: string, data?: unknown): Promise<Answer<T>> {
    const response = await this.request.fetch(`${VENDOR_API_URL}${path}`, {
      method,
      data,
      headers: {
        accept: 'application/json',
        ...(this.accessToken && { authorization: `Bearer ${this.accessToken}` })
      }
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : {};
    return { status: response.status(), code: body.code, data: body.data };
  }

  /** Opens the link of the invite SMS and sets the password that every later sign-in uses. */
  async setPassword(): Promise<void> {
    const sms = await waitForSms(this.phone, /\/set-password\?token=\w+/);
    const token = /\/set-password\?token=(\w+)/.exec(sms)![1];
    const answer = await this.call('POST', '/auth/password/reset', {
      token,
      password: this.password,
      password_confirmation: this.password
    });
    expect(answer.status, `set password: ${answer.code}`).toBeLessThan(300);
  }

  /** Keeps the new session only when the sign-in works. */
  async signIn(): Promise<Answer<Session>> {
    const answer = await this.call<Session>('POST', '/auth/login', {
      identifier: this.phone,
      password: this.password
    });
    if (answer.status === 200) {
      this.accessToken = answer.data.access_token;
      this.refreshToken = answer.data.refresh_token;
    }
    return answer;
  }

  me = () => this.call('GET', '/auth/me');
  refresh = () => this.call('POST', '/auth/refresh', { refresh_token: this.refreshToken });
}
