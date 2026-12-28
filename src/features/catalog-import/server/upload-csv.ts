// Takes a CSV from the browser, asks the backend for an upload link, sends the file there and starts the
// check. The browser can't send it itself: the storage bucket on Oracle has no CORS rule (KAN-324).
// Works like catalog-masters/shared/server/upload-image.ts. Used by KAN-376 (products) and KAN-445 (prices).
import type { components } from '@kiranamart/api-admin';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { problemResponse } from '@/lib/api/problem-response';
import { fileProblem } from '../lib/csv-file';

type UploadLink = components['schemas']['ImportUploadResource'];

/** The backend's link works for 5 minutes. */
const TIMEOUT_MS = 60_000;

/** The file as the backend knows it after the check began; or why it can't be used. */
export async function uploadCsv(
  req: Request,
  /** Below /admin/v1, e.g. ['catalog', 'imports']. */
  path: string[],
  /** What the backend needs besides the file; null = something is missing in the form. */
  extra: (form: FormData) => Record<string, unknown> | null,
  fetcher: typeof fetch
): Promise<Response> {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const more = form && extra(form);
  if (!(file instanceof File) || !more) {
    return problem(req, 400, 'FILE_MISSING', 'Choose a CSV file.');
  }
  const wrong = fileProblem(file);
  if (wrong) return problem(req, 400, 'FILE_NOT_ALLOWED', wrong);

  const started = await post(
    req,
    path,
    { file_name: file.name, size_bytes: file.size, ...more },
    fetcher
  );
  if (!started.ok) return started;

  let id: string;
  try {
    const { data } = (await started.json()) as { data: UploadLink };
    // The link is signed for exactly these headers.
    const sent = await fetcher(data.url, {
      method: data.method,
      headers: data.headers,
      body: await file.arrayBuffer(),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    await sent.body?.cancel();
    if (!sent.ok) throw new Error(`Storage answered ${sent.status}`);
    ({ id } = data);
  } catch {
    return problem(
      req,
      502,
      'STORAGE_UNAVAILABLE',
      'The file could not be saved. Please try again.'
    );
  }
  return post(req, [...path, id, 'check'], {}, fetcher);
}

const post = (req: Request, path: string[], body: object, fetcher: typeof fetch) => {
  const headers = new Headers(req.headers);
  // These describe the multipart body of the browser.
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return forwardToBackend(
    new Request(new URL(req.url).origin, { method: 'POST', headers, body: JSON.stringify(body) }),
    ['admin', 'v1', ...path],
    { fetch: fetcher }
  );
};

const problem = (req: Request, status: number, code: string, text: string) =>
  problemResponse(status, code, text, { requestId: req.headers.get('x-request-id') });
