import { replaceCatalogImage } from '@/features/catalog-masters/shared/server/upload-image';

export const dynamic = 'force-dynamic';

/** POST /api/catalog/images/{id}/replace (KAN-375): a new file for a picture of the media library. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  return replaceCatalogImage(req, (await params).id);
}
