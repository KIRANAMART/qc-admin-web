import { useEffect } from 'react';
import { rememberedStore, rememberStore } from '../lib/remembered-store';
import type { PriceStore } from '../../types';

/**
 * The store of the page: the one in the URL, else the last one on this device, else the first.
 * `notFound` = the link names a store that isn't there or belongs to another city.
 */
export function useChosenStore(stores: PriceStore[] | undefined, code: string | null) {
  const byCode = (wanted: string | null) =>
    stores?.find((one) => one.code.toLowerCase() === wanted?.toLowerCase());
  const store = code
    ? byCode(code)
    : // The stores come after the page was drawn, so there is a window here.
      stores && (byCode(rememberedStore()) ?? stores[0]);
  const shown = store?.code;
  useEffect(() => {
    if (shown) rememberStore(shown);
  }, [shown]);
  return { store, notFound: stores !== undefined && code !== null && !store };
}
