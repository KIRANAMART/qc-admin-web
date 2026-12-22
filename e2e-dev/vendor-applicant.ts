// A test shop that applies to sell with us (KAN-322), through the public vendor API like the vendor
// portal does: SMS code, form steps, files straight to the private bucket, submit.
import { expect, type APIRequestContext } from '@playwright/test';
import type { components } from '@kiranamart/api-admin';
import { VENDOR_API_URL, waitForSms } from './dev-env';

type DocumentType = components['schemas']['DocumentType'];

export interface KycFile {
  name: string;
  type: 'application/pdf' | 'image/png';
  body: Buffer;
}

export interface OwnApplication {
  id: string;
  number: string | null;
  status: string;
  open_items: string[];
  requested_changes: { item: string; reason: string; message: string | null; fixed: boolean }[];
  files: { id: string; type: DocumentType }[];
}

const pick = (from: string, length: number) =>
  Array.from({ length }, () => from[Math.floor(Math.random() * from.length)]).join('');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';

/** Made-up details, new for every run: GSTIN, PAN, mobile and shop name can be used only once. */
export function newShop() {
  const tag = pick(LETTERS, 5);
  const pan = `${pick(LETTERS, 5)}${pick(DIGITS, 4)}${pick(LETTERS, 1)}`;
  const account = `9${pick(DIGITS, 11)}`;
  return {
    shopName: `Test Vendor ${tag}`,
    legalName: `Test Vendor ${tag} Traders`,
    owner: `Test Owner ${tag}`,
    email: `e2e-vendor-${tag.toLowerCase()}-${Date.now()}@kiranamart.test`,
    phone: `+916${pick(DIGITS, 9)}`,
    pan,
    // 31 = Lakshadweep, the state of the test city.
    gstin: `31${pan}1Z5`,
    account
  };
}
export type Shop = ReturnType<typeof newShop>;

export class VendorApplicant {
  private token = '';

  constructor(
    private readonly request: APIRequestContext,
    readonly shop: Shop
  ) {}

  async call<T>(method: string, path: string, data?: unknown): Promise<T> {
    const response = await this.request.fetch(`${VENDOR_API_URL}${path}`, {
      method,
      data,
      headers: {
        accept: 'application/json',
        ...(this.token && { authorization: `Bearer ${this.token}` })
      }
    });
    expect(response.ok(), `${method} ${path}: ${response.status()}`).toBe(true);
    return response.status() === 204
      ? (undefined as T)
      : ((await response.json()) as { data: T }).data;
  }

  /** Confirms the mobile with the code from the SMS. */
  async open(): Promise<void> {
    const { phone } = this.shop;
    await this.call('POST', '/partners/registration/otp/request', { phone });
    const sms = await waitForSms(phone, /\b\d{6}\b/);
    const code = /\b\d{6}\b/.exec(sms.slice(sms.indexOf('"message"')))![0];
    const session = await this.call<{ access_token: string }>(
      'POST',
      '/partners/registration/otp/verify',
      { phone, code }
    );
    this.token = session.access_token;
  }

  async fillForm(cityId: string): Promise<void> {
    const { shop } = this;
    const nextYear = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const steps = {
      business: {
        shop_name: shop.shopName,
        legal_name: shop.legalName,
        business_type: 'proprietorship',
        city_id: cityId,
        building_street: 'Test jetty 2',
        area: 'Test Area',
        pincode: '682555',
        sells: ['grocery'],
        delivery_mode: 'own_delivery'
      },
      owner: { owner_name: shop.owner, owner_email: shop.email },
      documents: {
        gstin: shop.gstin,
        pan: shop.pan,
        fssai_number: '11223344556677',
        fssai_valid_until: nextYear,
        address_proof_type: 'electricity_bill'
      },
      bank: {
        bank_account_name: shop.legalName,
        bank_account_number: shop.account,
        bank_account_number_confirmation: shop.account,
        bank_ifsc: 'HDFC0001234'
      }
    };
    for (const [step, values] of Object.entries(steps)) {
      await this.call('PATCH', `/partners/application/${step}`, { ...values, complete: false });
    }
  }

  /** Sends one file to the private bucket with the signed link, then has it checked. */
  async upload(type: DocumentType, file: KycFile): Promise<void> {
    const link = await this.call<{ id: string; url: string; headers: Record<string, string> }>(
      'POST',
      '/partners/application/uploads',
      { type, file_name: file.name, content_type: file.type, size_bytes: file.body.length }
    );
    // A signed S3 link: the file goes to the bucket, not to the disk of the API server.
    expect(new URL(link.url).searchParams.has('X-Amz-Signature'), 'uploads use the bucket').toBe(
      true
    );
    const sent = await this.request.put(link.url, { headers: link.headers, data: file.body });
    expect(sent.ok(), `upload of ${type}: ${sent.status()} ${await sent.text()}`).toBe(true);
    await this.call('POST', `/partners/application/uploads/${link.id}/complete`);
  }

  application = () => this.call<OwnApplication>('GET', '/partners/application');

  submit = () =>
    this.call<OwnApplication>('POST', '/partners/application/submit', {
      details_confirmed: true,
      terms_accepted: true
    });

  linkTo = (documentId: string) =>
    this.call<{ url: string }>('POST', `/partners/application/documents/${documentId}/link`);
}
