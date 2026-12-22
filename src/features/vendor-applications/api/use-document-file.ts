'use client';

import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import { documentFileUrl } from '../lib/paths';
import { applicationKeys } from './keys';

/** As long as the backend's own link works. */
const KEEP_MS = 5 * 60 * 1000;

async function fetchFile(applicationId: string, documentId: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(documentFileUrl(applicationId, documentId), { method: 'POST' });
    if (response.ok) return await response.blob();
  } catch {
    throw new ApiError(0);
  }
  throw ApiError.fromResponse(response, await response.json().catch(() => null));
}

/**
 * A KYC file. Each request writes an audit entry, so a file is fetched when it is shown and again only
 * with "Try again" or 5 minutes after it was last on screen.
 */
export function useDocumentFile(applicationId: string, documentId: string) {
  return useQuery({
    queryKey: applicationKeys.file(applicationId, documentId),
    queryFn: () => fetchFile(applicationId, documentId),
    staleTime: Infinity,
    gcTime: KEEP_MS,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // The viewer says "This file didn't open".
    meta: { handlesOwnErrors: true }
  });
}
