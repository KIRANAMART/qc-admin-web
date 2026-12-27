import { ApiError } from '@/lib/api/api-error';
import type { ImportJob, ImportMode } from '../types';

export const IMPORTS_ROUTE = '/api/catalog/imports';

/**
 * Sends the file to our own server, which gives it to the backend (server/upload-import.ts).
 * XMLHttpRequest, because fetch can't tell how far an upload is.
 */
export function sendImport(
  file: File,
  mode: ImportMode,
  { onProgress, signal }: { onProgress: (part: number) => void; signal: AbortSignal }
): Promise<ImportJob> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.set('file', file);
    body.set('mode', mode);

    const request = new XMLHttpRequest();
    request.open('POST', IMPORTS_ROUTE);
    request.upload.addEventListener('progress', ({ loaded, total, lengthComputable }) => {
      if (lengthComputable && total > 0) onProgress(loaded / total);
    });
    request.addEventListener('load', () => {
      const answer = parse(request.responseText);
      if (request.status >= 200 && request.status < 300 && answer?.data) {
        resolve(answer.data as ImportJob);
      } else {
        const id = request.getResponseHeader('x-request-id') ?? undefined;
        reject(new ApiError(request.status, answer ?? {}, id));
      }
    });
    request.addEventListener('error', () => reject(new ApiError(0)));
    request.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')));
    signal.addEventListener('abort', () => request.abort(), { once: true });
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
