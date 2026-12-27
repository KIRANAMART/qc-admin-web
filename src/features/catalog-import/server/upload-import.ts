// Takes a CSV from the browser (KAN-376, backend KAN-370): asks the backend for an upload link, sends
// the file there and starts the check. The browser can't send it itself: the storage bucket on Oracle
// has no CORS rule (KAN-324). Works like catalog-masters/shared/server/upload-image.ts.
import type { components } from '@kiranamart/api-admin';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { problemResponse } from '@/lib/api/problem-response';
import { fileProblem } from '../lib/csv-file';
import type { ImportMode } from '../types';

type UploadLink = components['schemas']['ImportUploadResource'];

/** The backend's link works for 5 minutes. */
const TIMEOUT_MS = 60_000;
const isMode = (value: unknown): value is ImportMode =>
  value === 'add_new' || value === 'add_and_change';

/** POST /api/catalog/imports: the import, being checked; or why the file can't be used. */
export async function uploadImport(req: Request, fetcher: typeof fetch = fetch): Promise<Response> {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const mode = form?.get('mode');
  if (!(file instanceof File) || !isMode(mode)) {
    return problem(req, 400, 'FILE_MISSING', 'Choose a CSV file.');
  }
  const wrong = fileProblem(file);
  if (wrong) return problem(req, 400, 'FILE_NOT_ALLOWED', wrong);

  const started = await postToImports(
    req,
    [],
    { file_name: file.name, size_bytes: file.size, mode },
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
  return postToImports(req, [id, 'check'], {}, fetcher);
}

const postToImports = (req: Request, path: string[], body: object, fetcher: typeof fetch) => {
  const headers = new Headers(req.headers);
  // These describe the multipart body of the browser.
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return forwardToBackend(
    new Request(new URL(req.url).origin, { method: 'POST', headers, body: JSON.stringify(body) }),
    ['admin', 'v1', 'catalog', 'imports', ...path],
    { fetch: fetcher }
  );
};

const problem = (req: Request, status: number, code: string, text: string) =>
  problemResponse(status, code, text, { requestId: req.headers.get('x-request-id') });
