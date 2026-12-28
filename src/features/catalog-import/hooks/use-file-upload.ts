import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import type { SendOptions } from '@/lib/api/send-file';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';

/** One file on its way: how far it is, Cancel, and why it was refused. */
export function useFileUpload<Answer>({ onSent }: { onSent: (answer: Answer) => void }) {
  /** 0 to 1; null while nothing is sent. */
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  async function run(send: (options: SendOptions) => Promise<Answer>) {
    const controller = new AbortController();
    running.current = controller;
    setProblem(null);
    setProgress(0);
    try {
      onSent(await send({ onProgress: setProgress, signal: controller.signal }));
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
    run,
    clearProblem: () => setProblem(null),
    cancel: () => {
      running.current?.abort();
      setProgress(null);
    }
  };
}
