// Takes a picture from the browser and puts it into the media library (KAN-374, backend KAN-369):
// asks the backend for an upload link, sends the file there and tells the backend it has arrived.
// The browser can't send it itself: the storage bucket on Oracle has no CORS rule (KAN-324).
import type { components } from '@kiranamart/api-admin';
import { forwardToBackend } from '@/lib/api/forward-to-backend';
import { problemResponse } from '@/lib/api/problem-response';
import { imageFileProblem } from '../lib/image-file';
import type { ImagePurpose } from '../types';

type UploadLink = components['schemas']['ImageUploadResource'];

const TIMEOUT_MS = 20_000;
/** Product photos may be larger and get their own way in (KAN-375). */
const PURPOSES: readonly string[] = ['category', 'brand'] satisfies ImagePurpose[];

export async function uploadCatalogImage(
  req: Request,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  const requestId = req.headers.get('x-request-id');
  const problem = (status: number, code: string, text: string) =>
    problemResponse(status, code, text, { requestId });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const usedFor = form?.get('used_for');
  if (!(file instanceof File) || typeof usedFor !== 'string' || !PURPOSES.includes(usedFor)) {
    return problem(400, 'IMAGE_MISSING', 'Choose an image.');
  }
  const wrong = imageFileProblem(file);
  if (wrong) return problem(400, 'IMAGE_NOT_ALLOWED', wrong);

  const post = (path: string[], body: object) =>
    forwardToBackend(
      new Request(new URL(req.url).origin, {
        method: 'POST',
        headers: jsonHeaders(req.headers),
        body: JSON.stringify(body)
      }),
      ['admin', 'v1', 'catalog', 'media', 'uploads', ...path],
      { fetch: fetcher }
    );

  const started = await post([], {
    file_name: file.name,
    content_type: file.type,
    size_bytes: file.size,
    used_for: usedFor
  });
  if (!started.ok) return started;

  let uploadId: string;
  try {
    const { data } = (await started.json()) as { data: UploadLink };
    uploadId = data.id;
    const sent = await fetcher(data.url, {
      method: data.method,
      headers: data.headers,
      body: file,
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    await sent.body?.cancel();
    if (!sent.ok) throw new Error(`Storage answered ${sent.status}`);
  } catch {
    return problem(502, 'STORAGE_UNAVAILABLE', 'The image could not be saved. Please try again.');
  }
  return post([uploadId, 'complete'], {});
}

/** The caller's headers, without those that describe its multipart body. */
function jsonHeaders(headers: Headers): Headers {
  const out = new Headers(headers);
  out.delete('content-length');
  out.set('content-type', 'application/json');
  return out;
}
