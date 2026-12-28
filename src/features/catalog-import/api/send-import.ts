import { sendFile, type SendOptions } from '@/lib/api/send-file';
import type { ImportJob, ImportMode } from '../types';

export const IMPORTS_ROUTE = '/api/catalog/imports';

/** Sends the file to our own server, which gives it to the backend (server/upload-import.ts). */
export function sendImport(file: File, mode: ImportMode, options: SendOptions): Promise<ImportJob> {
  const body = new FormData();
  body.set('file', file);
  body.set('mode', mode);
  return sendFile(IMPORTS_ROUTE, body, options);
}
