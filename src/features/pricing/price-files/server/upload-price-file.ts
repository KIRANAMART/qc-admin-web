import { uploadCsv } from '@/features/catalog-import/server/upload-csv';

/** The price file, being checked (backend KAN-441). The backend decides who may send one. */
export const uploadPriceFile = (req: Request, fetcher: typeof fetch = fetch): Promise<Response> =>
  uploadCsv(req, ['pricing', 'price-files'], () => ({}), fetcher);
