// A vendor asks for a product the catalog does not have (KAN-382), through the public vendor API like the vendor portal:
// photos straight to the private bucket, then the request.
import { expect } from '@playwright/test';
import type { Photo } from './test-photos';
import type { VendorLogin } from './vendor-login';

interface VendorCategory {
  id: string;
  name: string;
  holds_products: boolean;
}
export interface RequestSize {
  size: number;
  unit: 'g' | 'kg';
  mrp_paise: number;
  barcode: string | null;
}
/** What the vendor sees of a request. */
export interface OwnRequest {
  id: string;
  number: string;
  status: string;
  decision: string | null;
  product: { id: string; name: string } | null;
  sizes: { label: string; became: { label: string; new: boolean } | null }[];
  listings: { status: string; pack_size: { label: string } }[];
  reject_reason: string | null;
  message: string | null;
  can_send_again: boolean;
}

/** A number no real pack has: codes that start with 2 are for use inside a shop. */
export function newBarcode() {
  const digits = `2${String(Math.floor(Math.random() * 1e11)).padStart(11, '0')}`;
  const sum = [...digits].reduce((all, one, i) => all + Number(one) * (i % 2 ? 3 : 1), 0);
  return `${digits}${(10 - (sum % 10)) % 10}`;
}

export class ProductRequester {
  constructor(
    private readonly owner: VendorLogin,
    private readonly locationId: string
  ) {}

  private async done<T>(method: string, path: string, data?: unknown): Promise<T> {
    const answer = await this.owner.call<T>(method, `/catalog${path}`, data);
    expect(answer.status, `${method} ${path}: ${answer.code}`).toBeLessThan(300);
    return answer.data;
  }

  private async upload(photo: Photo): Promise<string> {
    const link = await this.done<{ id: string; url: string; headers: Record<string, string> }>(
      'POST',
      '/product-requests/uploads',
      { file_name: photo.name, content_type: photo.mimeType, size_bytes: photo.buffer.length }
    );
    const put = await fetch(link.url, {
      method: 'PUT',
      headers: link.headers,
      body: new Uint8Array(photo.buffer)
    });
    expect(put.status, `upload ${photo.name}`).toBe(200);
    await this.done('POST', `/product-requests/uploads/${link.id}/complete`);
    return link.id;
  }

  /** A packed snack with everything the pack says, so staff have nothing to ask. */
  async send(details: {
    name: string;
    brand: string;
    sizes: RequestSize[];
    front: Photo;
    back: Photo;
  }): Promise<OwnRequest> {
    const categories = await this.done<VendorCategory[]>('GET', '/categories');
    const category = categories.find((one) => one.name === 'Namkeen' && one.holds_products);
    expect(category, 'category "Namkeen": run php artisan catalog:seed-categories').toBeDefined();
    return this.done('POST', '/product-requests', {
      name: details.name,
      brand_name: details.brand,
      unbranded: false,
      category_id: category!.id,
      sold_as: 'packed',
      food_type: 'veg',
      storage: 'room_temperature',
      shelf_life: 180,
      country_of_origin: 'in',
      label: {
        maker: 'Test Snacks, 2 Test Road, Kavaratti 682555',
        care: 'care@example.test',
        fssai: '10012345678901',
        ingredients: 'Gram flour, oil, salt.'
      },
      sizes: details.sizes,
      photos: [
        { kind: 'front', upload_id: await this.upload(details.front) },
        { kind: 'back', upload_id: await this.upload(details.back) }
      ],
      location_ids: [this.locationId],
      vendor_note: 'Customers ask for it every week'
    });
  }

  read = (number: string) => this.done<OwnRequest>('GET', `/product-requests/${number}`);
}
