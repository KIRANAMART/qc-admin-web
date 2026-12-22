import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { useDocumentFile } from '../api/use-document-file';
import { openFile, type OpenedFile } from '../lib/open-file';

export interface OpenedFileState {
  /** Ready to be drawn; null while loading or after a failure. */
  file: OpenedFile | null;
  failed: boolean;
  requestId?: string;
  /** Asks for the file again, with a new link. */
  retry: () => void;
  /** The file arrived, but a page can't be drawn. */
  onBroken: () => void;
}

/** Fetches a KYC file and opens it for drawing. */
export function useOpenedFile(applicationId: string, documentId: string): OpenedFileState {
  const {
    data: blob,
    isFetching,
    isError,
    error,
    refetch
  } = useDocumentFile(applicationId, documentId);
  const [opened, setOpened] = useState<{ blob: Blob; file: OpenedFile | null } | null>(null);

  useEffect(() => {
    if (!blob) return;
    let live = true;
    let file: OpenedFile | undefined;
    openFile(blob).then(
      (result) => {
        if (!live) return result.close();
        file = result;
        setOpened({ blob, file: result });
      },
      () => {
        if (live) setOpened({ blob, file: null });
      }
    );
    return () => {
      live = false;
      file?.close();
      setOpened(null);
    };
  }, [blob]);

  const onBroken = useCallback(() => {
    if (blob) setOpened({ blob, file: null });
  }, [blob]);

  const current = opened && opened.blob === blob ? opened : null;
  return {
    file: isFetching ? null : (current?.file ?? null),
    failed: !isFetching && (isError || (current !== null && current.file === null)),
    requestId: error instanceof ApiError ? error.requestId : undefined,
    retry: () => void refetch(),
    onBroken
  };
}
