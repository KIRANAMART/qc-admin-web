import { uploadPriceFile } from '@/features/pricing/price-files/server/upload-price-file';

export const dynamic = 'force-dynamic';

/** POST /api/pricing/price-files (KAN-445): a CSV with prices, as form data. */
export async function POST(req: Request): Promise<Response> {
  return uploadPriceFile(req);
}
