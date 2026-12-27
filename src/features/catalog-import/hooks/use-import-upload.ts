import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { applyImport } from '../api/apply-import';
import { sendImport } from '../api/send-import';
import type { ImportJob, ImportMode } from '../types';

/** One file on its way: how far it is, Cancel, and why it was refused. */
export function useImportUpload({ onSent }: { onSent: (job: ImportJob) => void }) {
  const queryClient = useQueryClient();
  /** 0 to 1; null while nothing is sent. */
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  async function send(file: File, mode: ImportMode) {
    const controller = new AbortController();
    running.current = controller;
    setProblem(null);
    setProgress(0);
    try {
      const job = await sendImport(file, mode, {
        onProgress: setProgress,
        signal: controller.signal
      });
      applyImport(queryClient, job);
      onSent(job);
    } catch (error) {
      if (controller.signal.aborted) return;
      setProgress(null);
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        void handleApiError(error, undefined, 'mutation');
      } else setProblem(toProblem(error, "The file couldn't be sent. Try again."));
    }
  }

  return {
    progress,
    problem,
    send,
    clearProblem: () => setProblem(null),
    cancel: () => {
      running.current?.abort();
      setProgress(null);
    }
  };
}
