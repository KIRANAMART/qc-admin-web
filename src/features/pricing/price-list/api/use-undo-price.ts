'use client';

import { toast } from '@kiranamart/ui-web';
import type { UndoSteps } from '../lib/undo';
import { useBackToRule } from './use-back-to-rule';
import { useSetPrice } from './use-set-price';

/** Takes back a price that was just saved. What goes wrong is told in a toast. */
export function useUndoPrice(packSizeId: string) {
  const setPrice = useSetPrice(packSizeId);
  const backToRule = useBackToRule();
  return async ({ backToRule: storeIds, setAgain }: UndoSteps) => {
    try {
      for (const body of setAgain) await setPrice.mutateAsync(body);
      for (const storeId of storeIds) {
        const { failed } = await backToRule.mutateAsync({ storeId, packSizeIds: [packSizeId] });
        if (failed[0]) throw new Error(failed[0].message);
      }
      toast.success('The old price is back');
    } catch {
      toast.error("The old price couldn't be put back everywhere. Look at the price again.");
    }
  };
}
