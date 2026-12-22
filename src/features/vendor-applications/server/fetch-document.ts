// Gives the browser a KYC file without giving it the storage link (KAN-318). The backend checks the
// permission, writes the audit entry and makes a 5-minute link; this server opens it and passes the
// file on. So the private bucket needs no CORS rule and its address never reaches the browser.
import type { components } from '@kiranamart/api-admin';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { problemResponse } from '@/lib/api/problem-response';

type ViewLink = components['schemas']['ViewLinkResource'];

const FILE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const TIMEOUT_MS = 20_000;

export async function fetchApplicationDocument(
  req: Request,
  applicationId: string,
  documentId: string,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  const requestId = req.headers.get('x-request-id');
  const link = await forwardToBackend(
    // The caller's body is not for the backend.
    new Request(new URL(req.url).origin, { method: 'POST', headers: withoutBody(req.headers) }),
    ['admin', 'v1', 'partners', 'applications', applicationId, 'documents', documentId, 'link'],
    { fetch: fetcher }
  );
  if (!link.ok) return link;

  const unavailable = () =>
    problemResponse(502, 'FILE_UNAVAILABLE', 'The file could not be read from the storage.', {
      requestId
    });

  let file: Response;
  try {
    const { data } = (await link.json()) as { data: ViewLink };
    file = await fetcher(data.url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch {
    return unavailable();
  }
  const type = file.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
  if (!file.ok || !FILE_TYPES.has(type)) {
    await file.body?.cancel();
    return unavailable();
  }
  return new Response(file.body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'private, no-store',
      // If someone opens the answer as a page, nothing in it may run.
      'Content-Security-Policy': "default-src 'none'; sandbox",
      ...(requestId ? { 'X-Request-Id': requestId } : {})
    }
  });
}

function withoutBody(headers: Headers): Headers {
  const out = new Headers(headers);
  out.delete('content-type');
  out.delete('content-length');
  return out;
}
