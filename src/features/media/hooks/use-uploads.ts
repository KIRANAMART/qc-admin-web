'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { mediaKeys } from '../api/keys';
import { sendPhoto, type SentPhoto } from '../api/send-photo';
import { photoProblem } from '../lib/photo-file';

export interface Upload {
  key: string;
  file: File;
  /** refused = this file can't be used; failed = the way there broke, so trying again can help. */
  state: 'waiting' | 'sending' | 'done' | 'refused' | 'failed';
  /** 0 to 1 */
  progress: number;
  message?: string;
  sent?: SentPhoto;
}

const AT_ONCE = 3;
let made = 0;

const isOpen = ({ state }: Upload) => state === 'waiting' || state === 'sending';

/** Sends photos to the media library, three at a time, and remembers how each one went. */
export function useUploads({ onSent }: { onSent?: (sent: SentPhoto, file: File) => void } = {}) {
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<Upload[]>([]);
  /** The same list, for code that runs after an upload ends. */
  const latest = useRef<Upload[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const callback = useRef(onSent);
  useEffect(() => {
    callback.current = onSent;
  });
  useEffect(() => {
    const active = running.current;
    return () => active.forEach((controller) => controller.abort());
  }, []);

  const write = (next: Upload[]) => {
    latest.current = next;
    setUploads(next);
  };
  const change = (key: string, part: Partial<Upload>) =>
    write(latest.current.map((one) => (one.key === key ? { ...one, ...part } : one)));

  async function send({ key, file }: Upload) {
    const controller = new AbortController();
    running.current.set(key, controller);
    change(key, { state: 'sending', progress: 0, message: undefined });
    try {
      const wrong = await photoProblem(file);
      if (controller.signal.aborted) return;
      if (wrong) return change(key, { state: 'refused', message: wrong });
      const sent = await sendPhoto(
        '',
        file,
        { used_for: 'product' },
        {
          onProgress: (progress) => change(key, { progress }),
          signal: controller.signal
        }
      );
      change(key, { state: 'done', progress: 1, sent });
      void queryClient.invalidateQueries({ queryKey: mediaKeys.all });
      callback.current?.(sent, file);
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof ApiError ? error.message : 'Something went wrong.';
      const refused = error instanceof ApiError && error.status === 400;
      // An ended session needs the sign-in page, not a line in a list.
      if (error instanceof ApiError && error.status === 401) {
        void handleApiError(error, undefined, 'mutation');
      }
      change(key, { state: refused ? 'refused' : 'failed', message });
    } finally {
      running.current.delete(key);
      next();
    }
  }

  function next() {
    const waiting = latest.current.filter(({ state }) => state === 'waiting');
    for (const upload of waiting.slice(0, Math.max(0, AT_ONCE - running.current.size))) {
      void send(upload);
    }
  }

  return {
    uploads,
    busy: uploads.some(isOpen),
    add: (files: File[]) => {
      const added = files.map((file): Upload => ({
        key: `upload-${++made}`,
        file,
        state: 'waiting',
        progress: 0
      }));
      write([...latest.current, ...added]);
      next();
    },
    retry: (key: string) => {
      change(key, { state: 'waiting', progress: 0, message: undefined });
      next();
    },
    /** Takes one out of the list; stops it when it is still on its way. */
    remove: (key: string) => {
      running.current.get(key)?.abort();
      write(latest.current.filter((one) => one.key !== key));
    },
    /** Stops what is not finished yet. */
    cancelRest: () => {
      write(latest.current.filter((one) => !isOpen(one)));
      running.current.forEach((controller) => controller.abort());
    },
    clear: () => write(latest.current.filter(isOpen))
  };
}

export type Uploads = ReturnType<typeof useUploads>;
