import { fetchApplicationDocument } from '@/features/vendor-applications/server/fetch-document';

type Context = { params: Promise<{ id: string; documentId: string }> };

export const dynamic = 'force-dynamic';

/**
 * POST /api/vendor-applications/{id}/documents/{documentId}/file (KAN-318): the KYC file itself.
 * POST, because every opening writes an audit entry, and so that there is no address to share.
 */
export async function POST(req: Request, { params }: Context): Promise<Response> {
  const { id, documentId } = await params;
  return fetchApplicationDocument(req, id, documentId);
}
