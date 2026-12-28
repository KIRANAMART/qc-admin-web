import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { toast } from '@kiranamart/ui-web';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { PurchaseOrder } from '../../types';
import { editPurchaseOrderHref } from '../../shared/lib/paths';
import { useCopyOrder } from '../api/use-copy-order';

/** A new draft with the same lines, opened at once. */
export function useCopyDraft() {
  const router = useRouter();
  const copy = useCopyOrder();
  // One key per order until it worked, so a lost answer never makes two drafts.
  const keys = useRef(new Map<string, string>());
  return {
    copying: copy.isPending,
    copyOrder: async ({ id, number }: Pick<PurchaseOrder, 'id' | 'number'>) => {
      const key = keys.current.get(id) ?? crypto.randomUUID();
      keys.current.set(id, key);
      try {
        const { order } = await copy.mutateAsync({ id, key });
        keys.current.delete(id);
        toast.success(`${order.number} is a copy of ${number}`);
        router.push(editPurchaseOrderHref(order.number));
      } catch (error) {
        toast.error(toProblem(error, `${number} was not copied. Try again.`).message);
      }
    }
  };
}
