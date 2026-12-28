import { ApiError } from '@/lib/api/api-error';

export interface SendOptions {
  /** 0 to 1. */
  onProgress: (part: number) => void;
  signal: AbortSignal;
}

/**
 * Sends a form with a file to one of our own routes and gives back its `data`.
 * XMLHttpRequest, because fetch can't tell how far an upload is.
 */
export function sendFile<Data>(
  route: string,
  body: FormData,
  { onProgress, signal }: SendOptions
): Promise<Data> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', route);
    request.upload.addEventListener('progress', ({ loaded, total, lengthComputable }) => {
      if (lengthComputable && total > 0) onProgress(loaded / total);
    });
    request.addEventListener('load', () => {
      const answer = parse(request.responseText);
      if (request.status >= 200 && request.status < 300 && answer?.data) {
        resolve(answer.data as Data);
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
