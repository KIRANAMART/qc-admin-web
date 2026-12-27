import { IMAGES_ROUTE } from '@/features/catalog-masters/shared/api/use-upload-image';
import { ApiError } from '@/lib/api/api-error';
import type { MediaImage } from '../types';

export interface SentPhoto {
  image: MediaImage;
  /** The same file was there already; nothing was added. */
  known: boolean;
}

interface Options {
  /** 0 to 1, how much of the file has left the browser. */
  onProgress?: (part: number) => void;
  signal?: AbortSignal;
}

/**
 * Sends one photo to our own server, which puts it into the media library
 * (catalog-masters/shared/server/upload-image.ts). XMLHttpRequest, because fetch can't tell how far
 * an upload is.
 */
export function sendPhoto(
  path: string,
  file: File,
  fields: Record<string, string>,
  { onProgress, signal }: Options = {}
): Promise<SentPhoto> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.set('file', file);
    for (const [name, value] of Object.entries(fields)) body.set(name, value);

    const request = new XMLHttpRequest();
    request.open('POST', `${IMAGES_ROUTE}${path}`);
    request.upload.addEventListener('progress', ({ loaded, total, lengthComputable }) => {
      if (lengthComputable && total > 0) onProgress?.(loaded / total);
    });
    request.addEventListener('load', () => {
      const answer = parse(request.responseText);
      if (request.status >= 200 && request.status < 300 && answer?.data) {
        const { data, meta } = answer as {
          data: MediaImage;
          meta?: { already_in_library?: boolean };
        };
        resolve({ image: data, known: meta?.already_in_library === true });
      } else {
        const id = request.getResponseHeader('x-request-id') ?? undefined;
        reject(new ApiError(request.status, answer ?? {}, id));
      }
    });
    request.addEventListener('error', () => reject(new ApiError(0)));
    request.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
    signal?.addEventListener('abort', () => request.abort(), { once: true });
    request.send(body);
  });
}

function parse(text: string): Record<string, unknown> | null {
  try {
    const answer: unknown = JSON.parse(text);
    return typeof answer === 'object' && answer !== null
      ? (answer as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
