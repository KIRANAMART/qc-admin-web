import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import { useSaveCounted } from '../api/use-save-counted';
import { readUnsent, unsentKey, writeUnsent, type UnsentNumber } from '../lib/unsent';

const AGAIN_MS = 15_000;

type Entry =
  /** On its way. */
  | ({ state: 'saving' } & UnsentNumber)
  /** No connection: kept on this device, sent later with the time it was typed. */
  | ({ state: 'waiting' } & UnsentNumber)
  /** Not a number, or the backend said no. */
  | { state: 'wrong'; text: string; message: string };

export type Entries = Readonly<Record<string, Entry>>;

/** Nothing is wrong with the number itself: the network, the server, too many at once, or an ended session. */
const comesBack = (error: unknown) =>
  !(error instanceof ApiError) || error.isRetryable || [401, 408, 429].includes(error.status);

/**
 * The numbers of one count that are not on the server yet. Each is sent as soon as its field is left. Without
 * a connection it stays on this device, also after a reload, and goes out once the connection is back.
 */
export function useCounting({
  countId,
  userId,
  onClosed
}: {
  countId: string;
  userId: string;
  /** Somebody finished or cancelled the count in the meantime. */
  onClosed: () => void;
}) {
  const key = unsentKey(countId, userId);
  const [entries, setEntries] = useState<Entries>({});
  // What the callbacks see: state would be one render behind when two fields are left quickly.
  const current = useRef<Entries>({});
  const sending = useRef(new Set<string>());
  const { mutateAsync } = useSaveCounted();

  const update = useCallback(
    (change: (old: Entries) => Entries) => {
      current.current = change(current.current);
      setEntries(current.current);
      writeUnsent(
        key,
        Object.fromEntries(
          Object.entries(current.current).flatMap(([id, one]) =>
            one.state === 'wrong'
              ? []
              : [[id, { counted: one.counted, typedAt: one.typedAt }] as const]
          )
        )
      );
    },
    [key]
  );
  const put = useCallback(
    (id: string, entry: Entry) => update((old) => ({ ...old, [id]: entry })),
    [update]
  );
  const drop = useCallback(
    (id: string) => update(({ [id]: _gone, ...others }) => others),
    [update]
  );

  /** False = no connection, so the others needn't try now. */
  const send = useCallback(
    async (lineId: string): Promise<boolean> => {
      // One at a time for each product: a second number waits for the answer to the first.
      if (sending.current.has(lineId)) return true;
      sending.current.add(lineId);
      try {
        for (;;) {
          const entry = current.current[lineId];
          if (!entry || entry.state === 'wrong') return true;
          const { counted, typedAt } = entry;
          const stillThis = () => {
            const now = current.current[lineId];
            return now !== undefined && now.state !== 'wrong' && now.typedAt === typedAt;
          };
          try {
            await mutateAsync({
              countId,
              lineId,
              counted,
              ...(entry.state === 'waiting' ? { countedAt: typedAt } : {})
            });
            if (stillThis()) {
              drop(lineId);
              return true;
            }
          } catch (error) {
            if (error instanceof ApiError && error.code === 'COUNT_NOT_COUNTING') {
              update(() => ({}));
              onClosed();
              return false;
            }
            if (comesBack(error)) {
              const now = current.current[lineId];
              if (now && now.state !== 'wrong') put(lineId, { ...now, state: 'waiting' });
              return false;
            }
            if (stillThis()) {
              put(lineId, {
                state: 'wrong',
                text: counted === null ? '' : String(counted),
                message: error instanceof Error ? error.message : 'Not saved'
              });
              return true;
            }
          }
          // Another number was typed meanwhile: send that one now.
        }
      } finally {
        sending.current.delete(lineId);
      }
    },
    [countId, drop, mutateAsync, onClosed, put, update]
  );

  const sendWaiting = useCallback(async () => {
    for (const [id, { state }] of Object.entries(current.current)) {
      if (state === 'waiting' && !(await send(id))) return;
    }
  }, [send]);

  // What was typed on this device before a reload. Only once (the page has a key for each count): later it
  // would overwrite what is typed now.
  const load = useEffectEvent(() => {
    const kept = Object.entries(readUnsent(key));
    current.current = Object.fromEntries(
      kept.map(([id, one]) => [id, { ...one, state: 'waiting' as const }])
    );
    setEntries(current.current);
    if (kept.length > 0) void sendWaiting();
  });
  useEffect(() => load(), []);

  const waiting = Object.values(entries).filter(({ state }) => state === 'waiting').length;
  useEffect(() => {
    if (waiting === 0) return;
    const again = () => void sendWaiting();
    const timer = setInterval(again, AGAIN_MS);
    window.addEventListener('online', again);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', again);
    };
  }, [waiting, sendWaiting]);

  return {
    entries,
    waiting,
    saving: Object.values(entries).some(({ state }) => state === 'saving'),
    wrong: Object.values(entries).filter(({ state }) => state === 'wrong').length,
    save: useCallback(
      (lineId: string, counted: number | null) => {
        put(lineId, { state: 'saving', counted, typedAt: new Date().toISOString() });
        void send(lineId);
      },
      [put, send]
    ),
    /** Marks a text that is no number; it is not sent. */
    refuse: useCallback(
      (lineId: string, text: string, message: string) =>
        put(lineId, { state: 'wrong', text, message }),
      [put]
    ),
    /** Back to what is saved. */
    forget: drop
  };
}
