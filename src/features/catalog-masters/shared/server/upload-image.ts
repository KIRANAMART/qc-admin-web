// Takes a picture from the browser and puts it into the media library (KAN-374, backend KAN-369):
// asks the backend for an upload link, sends the file there and tells the backend it has arrived.
// The browser can't send it itself: the storage bucket on Oracle has no CORS rule (KAN-324).
import type { components } from '@kiranamart/api-admin';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { problemResponse } from '@/lib/api/problem-response';
import { imageFileProblem } from '../lib/image-file';
import type { ImagePurpose } from '../types';

type UploadLink = components['schemas']['ImageUploadResource'];

/** A photo of 10 MB may take a while; the backend's link works for 5 minutes. */
const TIMEOUT_MS = 60_000;
const PURPOSES: readonly string[] = ['category', 'brand', 'product'] satisfies ImagePurpose[];
const isPurpose = (value: unknown): value is ImagePurpose =>
  typeof value === 'string' && PURPOSES.includes(value);

/** POST /api/catalog/images: a new picture, or the one that is already there with the same file. */
export async function uploadCatalogImage(
  req: Request,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  const form = await req.formData().catch(() => null);
  const usedFor = form?.get('used_for');
  const sent = isPurpose(usedFor)
    ? await sendToStorage(req, form?.get('file'), usedFor, fetcher)
    : missing(req);
  if (sent instanceof Response) return sent;
  return postToMedia(req, ['uploads', sent.uploadId, 'complete'], {}, fetcher);
}

/** POST /api/catalog/images/{id}/replace: another file for a picture, everywhere it is used. */
export async function replaceCatalogImage(
  req: Request,
  imageId: string,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  const form = await req.formData().catch(() => null);
  const version = Number(form?.get('version'));
  const usedFor = form?.get('used_for');
  if (!Number.isInteger(version) || version < 1 || !isPurpose(usedFor)) return missing(req);
  const sent = await sendToStorage(req, form?.get('file'), usedFor, fetcher);
  if (sent instanceof Response) return sent;
  return postToMedia(req, [imageId, 'replace'], { upload_id: sent.uploadId, version }, fetcher);
}

/** The file on the storage, not yet in the library; or the answer that says what went wrong. */
async function sendToStorage(
  req: Request,
  file: FormDataEntryValue | null | undefined,
  usedFor: ImagePurpose,
  fetcher: typeof fetch
): Promise<{ uploadId: string } | Response> {
  if (!(file instanceof File)) return missing(req);
  const wrong = imageFileProblem(file, usedFor);
  if (wrong) return problem(req, 400, 'IMAGE_NOT_ALLOWED', wrong);

  const started = await postToMedia(
    req,
    ['uploads'],
    { file_name: file.name, content_type: file.type, size_bytes: file.size, used_for: usedFor },
    fetcher
  );
  if (!started.ok) return started;
  try {
    const { data } = (await started.json()) as { data: UploadLink };
    const sent = await fetcher(data.url, {
      method: data.method,
      headers: data.headers,
      body: file,
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    await sent.body?.cancel();
    if (!sent.ok) throw new Error(`Storage answered ${sent.status}`);
    return { uploadId: data.id };
  } catch {
    return problem(
      req,
      502,
      'STORAGE_UNAVAILABLE',
      'The image could not be saved. Please try again.'
    );
  }
}

const postToMedia = (req: Request, path: string[], body: object, fetcher: typeof fetch) =>
  forwardToBackend(
    new Request(new URL(req.url).origin, {
      method: 'POST',
      headers: jsonHeaders(req.headers),
      body: JSON.stringify(body)
    }),
    ['admin', 'v1', 'catalog', 'media', ...path],
    { fetch: fetcher }
  );

const problem = (req: Request, status: number, code: string, text: string) =>
  problemResponse(status, code, text, { requestId: req.headers.get('x-request-id') });

const missing = (req: Request) => problem(req, 400, 'IMAGE_MISSING', 'Choose an image.');

/** The caller's headers, without those that describe its multipart body. */
function jsonHeaders(headers: Headers): Headers {
  const out = new Headers(headers);
  out.delete('content-length');
  out.set('content-type', 'application/json');
  return out;
}
