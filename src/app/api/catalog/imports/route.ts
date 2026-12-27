import { uploadImport } from '@/features/catalog-import/server/upload-import';

export const dynamic = 'force-dynamic';

/** POST /api/catalog/imports (KAN-376): a CSV with products and what it should do, as form data. */
export async function POST(req: Request): Promise<Response> {
  return uploadImport(req);
}
