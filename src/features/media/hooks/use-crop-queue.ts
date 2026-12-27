import { useState } from 'react';
import { isSquare } from '../lib/crop';
import type { MediaImage } from '../types';

/**
 * Pictures that still need a square: the crop tool opens by itself, one after the other (CAT-W2).
 * Closing it is fine too: then the whole picture is shown on white.
 */
export function useCropQueue() {
  const [queue, setQueue] = useState<string[]>([]);
  return {
    current: queue[0] ?? null,
    left: queue.length,
    addIfNeeded: (image: MediaImage) => {
      if (!isSquare(image) && image.crop === null && image.status !== 'failed') {
        setQueue((ids) => (ids.includes(image.id) ? ids : [...ids, image.id]));
      }
    },
    open: (id: string) => setQueue((ids) => [id, ...ids.filter((one) => one !== id)]),
    next: () => setQueue((ids) => ids.slice(1)),
    skipAll: () => setQueue([])
  };
}
