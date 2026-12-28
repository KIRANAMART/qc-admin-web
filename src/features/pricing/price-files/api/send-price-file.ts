import { sendFile, type SendOptions } from '@/lib/api/send-file';
import type { PriceFile } from '../../types';

export const PRICE_FILES_ROUTE = '/api/pricing/price-files';

/** Sends the file to our own server, which gives it to the backend (server/upload-price-file.ts). */
export function sendPriceFile(file: File, options: SendOptions): Promise<PriceFile> {
  const body = new FormData();
  body.set('file', file);
  return sendFile(PRICE_FILES_ROUTE, body, options);
}
