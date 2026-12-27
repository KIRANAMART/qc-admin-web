import { afterEach, describe, expect, it, vi } from 'vitest';
import { imageFileProblem, MAX_IMAGE_BYTES } from './lib/image-file';
import { countOf, lastChange } from './lib/format';
import { findTaken } from './lib/find-taken';
import { leaveGuard } from './lib/leave-guard';
import { catalogName } from './lib/name-rule';
import { historyHref, productsHref } from './lib/paths';
import { catalogAbilities } from './lib/permissions';
import { replaceCatalogImage, uploadCatalogImage } from './server/upload-image';

describe('catalogAbilities', () => {
  it('changes need the action and the "All cities" scope', () => {
    const permissions = ['catalog.brands.view', 'catalog.brands.edit', 'catalog.products'];
    expect(catalogAbilities({ permissions, scopeLevel: 'platform' }, 'brands')).toEqual({
      canCreate: false,
      canEdit: true,
      canDelete: false,
      canViewProducts: true,
      canViewHistory: false
    });
    expect(catalogAbilities({ permissions, scopeLevel: 'city' }, 'brands').canEdit).toBe(false);
    expect(catalogAbilities({ permissions, scopeLevel: 'platform' }, 'tax').canEdit).toBe(false);
  });
});

describe('texts and links', () => {
  it('counts in Indian style', () => {
    expect(countOf(1, 'product')).toBe('1 product');
    expect(countOf(120400, 'product')).toBe('1,20,400 products');
  });
  it('says who changed a record last, when known', () => {
    const at = '2026-12-18T06:35:00+00:00';
    expect(lastChange({ updated_at: at, updated_by: 'Sana Qureshi' })).toMatch(
      /18 Dec.*12:05, by Sana Qureshi$/
    );
    expect(lastChange({ updated_at: at, updated_by: null })).not.toContain('by');
  });
  it('escapes ids', () => {
    expect(productsHref('tax_class', 'a b')).toBe('/dashboard/catalog/products?tax_class=a%20b');
    expect(historyHref('x&y')).toContain('record=x%26y');
  });
});

describe('catalogName', () => {
  const rule = catalogName(60);
  it.each(['Bread & buns', '7UP', "Haldiram's", 'दूध', '100% Juice (1+1)'])('takes %s', (name) =>
    expect(rule.safeParse(name).success).toBe(true)
  );
  it.each(['', 'K', '--', '<b>x</b>', 'x'.repeat(61)])('refuses "%s"', (name) =>
    expect(rule.safeParse(name).success).toBe(false)
  );
});

describe('imageFileProblem', () => {
  it('takes JPG, PNG and WebP up to 2 MB', () => {
    expect(imageFileProblem({ type: 'image/png', size: MAX_IMAGE_BYTES })).toBeNull();
    expect(imageFileProblem({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toMatch(/2 MB/);
    // Product photos may be bigger.
    expect(
      imageFileProblem({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 }, 'product')
    ).toBeNull();
    expect(imageFileProblem({ type: 'image/png', size: 11 * 1024 ** 2 }, 'product')).toMatch(
      /10 MB/
    );
    expect(imageFileProblem({ type: 'image/png', size: 0 })).toMatch(/empty/);
    expect(imageFileProblem({ type: 'application/pdf', size: 10 })).toMatch(/JPG, PNG or WebP/);
  });
});

describe('leaveGuard', () => {
  afterEach(() => vi.restoreAllMocks());
  it('asks only when something changed', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    expect(leaveGuard(() => true).mayLeave()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    const e = { preventDefault: vi.fn() };
    leaveGuard(() => false).guardLink(e as never);
    expect(e.preventDefault).toHaveBeenCalled();
  });
});

describe('findTaken', () => {
  const pattern = /^(.+) is already in the list/;
  it('finds the record the message names, not only one that looks like it', async () => {
    const search = vi.fn(async () => [{ name: 'Britannia Gold' }, { name: 'Britannia' }]);
    const found = await findTaken(['Britannia is already in the list.'], pattern, search);
    expect(found).toEqual({ name: 'Britannia' });
    expect(search).toHaveBeenCalledWith('Britannia');
  });
  it('gives nothing for another message or when the lookup fails', async () => {
    const search = vi.fn(() => Promise.reject(new Error('down')));
    expect(await findTaken(['Enter 2 to 60 letters.'], pattern, search)).toBeUndefined();
    expect(search).not.toHaveBeenCalled();
    expect(await findTaken(['A is already in the list.'], pattern, search)).toBeUndefined();
  });
});

describe('replaceCatalogImage', () => {
  const request = (fields: Record<string, string | File>) =>
    ({
      url: 'http://localhost:3000/api/catalog/images/img1/replace',
      headers: new Headers({ cookie: 'qc_admin_at=tok' }),
      formData: async () => {
        const body = new FormData();
        for (const [name, value] of Object.entries(fields)) body.set(name, value);
        return body;
      }
    }) as unknown as Request;
  const file = new File(['pixels'], 'new.png', { type: 'image/png' });

  it('sends the new file, then replaces with the version that was on the screen', async () => {
    const calls: { url: string; body: unknown }[] = [];
    const fetcher = async (url: URL | string, init?: RequestInit) => {
      const { body } = init!;
      calls.push({
        url: String(url),
        body: body instanceof ArrayBuffer ? JSON.parse(new TextDecoder().decode(body)) : body
      });
      if (String(url).endsWith('/uploads')) {
        const data = { id: 'up1', url: 'https://storage.test/put', method: 'PUT', headers: {} };
        return Response.json({ data }, { status: 201 });
      }
      return Response.json({ data: { id: 'img1' } });
    };
    vi.stubEnv('ADMIN_API_URL', 'http://api.test');
    const answer = await replaceCatalogImage(
      request({ file, version: '4', used_for: 'product' }),
      'img1',
      fetcher as typeof fetch
    );
    expect(answer.status).toBe(200);
    expect(calls.at(-1)).toEqual({
      url: 'http://api.test/admin/v1/catalog/media/img1/replace',
      body: { upload_id: 'up1', version: 4 }
    });
    vi.unstubAllEnvs();
  });

  it('refuses a missing version and an id that climbs out of the path', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ data: { id: 'up1', url: 'https://s.test' } })
    );
    const noVersion = request({ file, used_for: 'product' });
    expect((await replaceCatalogImage(noVersion, 'img1', fetcher)).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
    const good = request({ file, version: '1', used_for: 'product' });
    expect((await replaceCatalogImage(good, '../brands', fetcher)).status).toBe(404);
  });
});

describe('uploadCatalogImage', () => {
  const png = new File(['pixels'], 'logo.png', { type: 'image/png' });
  const request = (file: File | null, usedFor = 'brand') => {
    const body = new FormData();
    if (file) body.set('file', file);
    body.set('used_for', usedFor);
    // jsdom's Request can't read a body back; only these parts are used.
    return {
      url: 'http://localhost:3000/api/catalog/images',
      headers: new Headers({ cookie: 'qc_admin_at=tok', 'content-type': 'multipart/x' }),
      formData: async () => body
    } as unknown as Request;
  };
  const link = {
    data: {
      id: 'up1',
      url: 'https://storage.test/put',
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' }
    }
  };

  it('asks for a link, sends the file without our token, then completes', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetcher = vi.fn(async (url: URL | string, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      if (String(url).endsWith('/uploads')) return Response.json(link, { status: 201 });
      if (String(url).startsWith('https://storage.test')) return new Response(null);
      return Response.json({ data: { id: 'img9' } });
    });
    vi.stubEnv('ADMIN_API_URL', 'http://api.test');
    const answer = await uploadCatalogImage(request(png), fetcher as unknown as typeof fetch);
    expect(await answer.json()).toEqual({ data: { id: 'img9' } });
    expect(calls.map(({ url }) => url)).toEqual([
      'http://api.test/admin/v1/catalog/media/uploads',
      'https://storage.test/put',
      'http://api.test/admin/v1/catalog/media/uploads/up1/complete'
    ]);
    expect(JSON.stringify(calls[1]!.init!.headers)).not.toMatch(/authorization|cookie/i);
    expect(calls[1]!.init!.body).toBe(png);
    vi.unstubAllEnvs();
  });

  it('refuses a wrong file or purpose before asking the backend', async () => {
    const fetcher = vi.fn();
    const pdf = new File(['%PDF'], 'x.pdf', { type: 'application/pdf' });
    for (const req of [request(null), request(pdf), request(png, 'poster')]) {
      expect((await uploadCatalogImage(req, fetcher)).status).toBe(400);
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('passes a refusal on, and hides storage trouble behind a plain message', async () => {
    vi.stubEnv('ADMIN_API_URL', 'http://api.test');
    const refused = vi.fn(async () => Response.json({ code: 'FORBIDDEN' }, { status: 403 }));
    expect((await uploadCatalogImage(request(png), refused as never)).status).toBe(403);
    const broken = vi.fn(async (url: URL | string) =>
      String(url).endsWith('/uploads')
        ? Response.json(link, { status: 201 })
        : new Response('<Error>secret</Error>', { status: 403 })
    );
    const answer = await uploadCatalogImage(request(png), broken as never);
    expect(answer.status).toBe(502);
    expect(await answer.text()).not.toContain('secret');
    vi.unstubAllEnvs();
  });
});
