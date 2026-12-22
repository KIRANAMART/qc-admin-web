import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchApplicationDocument } from './fetch-document';

const LINK = 'https://storage.test/private/pan.pdf?signature=abc';
const request = (cookie = 'qc_admin_at=token-123') =>
  new Request('http://admin.test/api/vendor-applications/a1/documents/d1/file?x=1', {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', 'x-request-id': 'req_1' },
    body: '{"ignored":true}'
  });

/** The backend's link answer, then the storage's answer. */
function servers(file: Response | Error, link = Response.json({ data: { url: LINK } })) {
  const fetcher = vi.fn().mockResolvedValueOnce(link);
  if (file instanceof Error) fetcher.mockRejectedValueOnce(file);
  else fetcher.mockResolvedValueOnce(file);
  return fetcher;
}
const pdf = (type = 'application/pdf') =>
  new Response('%PDF-1.7', { headers: { 'content-type': type, 'x-amz-id': 'internal' } });

describe('fetchApplicationDocument (KAN-318)', () => {
  beforeEach(() => vi.stubEnv('ADMIN_API_URL', 'http://backend.test'));
  afterEach(() => vi.unstubAllEnvs());

  it('asks the backend for a link and passes the file on', async () => {
    const fetcher = servers(pdf());
    const res = await fetchApplicationDocument(request(), 'a1', 'd1', fetcher);
    expect(String(fetcher.mock.calls[0]![0])).toBe(
      'http://backend.test/admin/v1/partners/applications/a1/documents/d1/link'
    );
    expect(fetcher.mock.calls[0]![1].body.byteLength).toBe(0);
    // The storage never gets the staff token.
    expect(fetcher.mock.calls[1]![0]).toBe(LINK);
    expect(fetcher.mock.calls[1]![1].headers).toBeUndefined();
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('%PDF-1.7');
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('content-security-policy')).toContain('sandbox');
    expect(res.headers.get('x-amz-id')).toBeNull();
  });

  it('without a session or permission nothing is fetched from the storage', async () => {
    const none = vi.fn();
    expect((await fetchApplicationDocument(request('x=1'), 'a1', 'd1', none)).status).toBe(401);
    expect(none).not.toHaveBeenCalled();

    const forbidden = servers(
      pdf(),
      Response.json({ status: 403, code: 'FORBIDDEN' }, { status: 403 })
    );
    expect((await fetchApplicationDocument(request(), 'a1', 'd1', forbidden)).status).toBe(403);
    expect(forbidden).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the storage is down', new Error('refused')],
    ['the link expired', new Response('<Error/>', { status: 403 })],
    ['the file is a web page', pdf('text/html')]
  ])('answers 502 without the address when %s', async (_, file) => {
    const res = await fetchApplicationDocument(request(), 'a1', 'd1', servers(file));
    expect(res.status).toBe(502);
    const body = await res.text();
    expect(body).toContain('FILE_UNAVAILABLE');
    expect(body).not.toContain('storage.test');
  });

  it('refuses ids that could leave the path', async () => {
    const fetcher = vi.fn();
    expect((await fetchApplicationDocument(request(), '..', 'd1', fetcher)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
