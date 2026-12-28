import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ApiError } from '@/lib/api/api-error';
import type { CountGoodsBody } from '../../types';
import { useCountGoods } from '../api/use-count-goods';
import { readUnsentGoods, unsentGoodsKey, writeUnsentGoods } from '../lib/unsent-goods';

const AGAIN_MS = 15_000;

interface Unsent {
  body: CountGoodsBody;
  /** Set when the backend said no after the connection was back. */
  problem?: string;
}

export type UnsentLines = Readonly<Record<string, Unsent>>;

/** Nothing is wrong with the numbers: the network, the server, too many at once, or an ended session. */
const comesBack = (error: unknown) =>
  !(error instanceof ApiError) || error.isRetryable || [401, 408, 429].includes(error.status);

/**
 * Saves each product of a delivery as soon as it is counted. Without a connection it stays on this
 * device, also after a reload, and goes out once the connection is back.
 */
export function useReceiving({
  receiptKey,
  receiptId,
  userId,
  onClosed
}: {
  /** Id or number, as in the address of the page. */
  receiptKey: string;
  receiptId: string;
  userId: string;
  /** Somebody finished the delivery or threw it away in the meantime. */
  onClosed: () => void;
}) {
  const key = unsentGoodsKey(receiptId, userId);
  const [unsent, setUnsent] = useState<UnsentLines>({});
  // What the callbacks see: state would be one render behind.
  const current = useRef<UnsentLines>({});
  const sending = useRef(false);
  const { mutateAsync, isPending } = useCountGoods(receiptKey);

  const update = useCallback(
    (next: UnsentLines) => {
      current.current = next;
      setUnsent(next);
      writeUnsentGoods(
        key,
        Object.fromEntries(Object.entries(next).map(([id, { body }]) => [id, body]))
      );
    },
    [key]
  );

  const drop = useCallback(
    (lineId: string) => {
      const { [lineId]: _gone, ...others } = current.current;
      update(others);
    },
    [update]
  );

  /** True when the delivery is closed: then nothing can be saved any more. */
  const closed = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiError) || error.code !== 'RECEIPT_NOT_COUNTING') return false;
      update({});
      onClosed();
      return true;
    },
    [onClosed, update]
  );

  /** "kept" = on this device until there is a connection. A wrong value throws, for the form. */
  const save = useCallback(
    async (lineId: string, body: CountGoodsBody): Promise<'saved' | 'kept' | 'closed'> => {
      try {
        await mutateAsync({ lineId, body });
        drop(lineId);
        return 'saved';
      } catch (error) {
        if (closed(error)) return 'closed';
        if (!comesBack(error)) throw error;
        update({ ...current.current, [lineId]: { body } });
        return 'kept';
      }
    },
    [closed, drop, mutateAsync, update]
  );

  const sendWaiting = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      for (const [lineId, one] of Object.entries(current.current)) {
        if (one.problem) continue;
        const stillThis = () => current.current[lineId] === one;
        try {
          await mutateAsync({ lineId, body: one.body });
          if (stillThis()) drop(lineId);
        } catch (error) {
          if (closed(error) || comesBack(error)) return;
          if (stillThis()) {
            const problem = error instanceof Error ? error.message : 'Not saved';
            update({ ...current.current, [lineId]: { ...one, problem } });
          }
        }
      }
    } finally {
      sending.current = false;
    }
  }, [closed, drop, mutateAsync, update]);

  // What was counted on this device before a reload. Only once: later it would overwrite newer numbers.
  const load = useEffectEvent(() => {
    const kept = Object.entries(readUnsentGoods(key));
    if (kept.length === 0) return;
    current.current = Object.fromEntries(kept.map(([id, body]) => [id, { body }]));
    setUnsent(current.current);
    void sendWaiting();
  });
  useEffect(() => load(), []);

  const all = Object.values(unsent);
  const waiting = all.filter(({ problem }) => !problem).length;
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

  return { unsent, waiting, wrong: all.length - waiting, saving: isPending, save };
}
