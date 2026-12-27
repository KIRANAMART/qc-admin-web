import { uploadCatalogImage } from '@/features/catalog-masters/shared/server/upload-image';

export const dynamic = 'force-dynamic';

/** POST /api/catalog/images (KAN-374): one picture of a category, brand or product, as form data. */
export async function POST(req: Request): Promise<Response> {
  return uploadCatalogImage(req);
}
