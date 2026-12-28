import { useRouter } from 'next/navigation';
import { toast } from '@kiranamart/ui-web';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { receiptHref } from '../../shared/lib/paths';
import { useStartReceipt } from '../api/use-start-receipt';

/** Starts to receive an order, or goes on with the receipt somebody started already. */
export function useReceive() {
  const router = useRouter();
  const start = useStartReceipt();
  return {
    /** Id of the order that is being opened. */
    starting: start.isPending ? start.variables : null,
    receive: async (orderId: string) => {
      try {
        const { receipt } = await start.mutateAsync(orderId);
        router.push(receiptHref(receipt.number));
      } catch (error) {
        toast.error(toProblem(error, "The delivery couldn't be opened. Try again.").message);
      }
    }
  };
}
