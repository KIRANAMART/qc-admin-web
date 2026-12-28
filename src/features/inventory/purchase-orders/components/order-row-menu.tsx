'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  toast
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { useReceive } from '../../inward/hooks/use-receive';
import { editPurchaseOrderHref, purchaseOrderHref } from '../../shared/lib/paths';
import type { BuyingAbilities, PurchaseOrder } from '../../types';
import { useDownloadOrder } from '../api/use-download-order';
import { useCopyDraft } from '../hooks/use-copy-draft';
import { orderActions } from '../lib/order-actions';
import type { OrderQuestion } from './order-dialogs';

/** The entries depend on the status. An approval is given on the page, where the lines are. */
export function OrderRowMenu({
  order,
  abilities,
  onAsk
}: {
  order: PurchaseOrder;
  abilities: BuyingAbilities;
  onAsk: (what: OrderQuestion['what']) => void;
}) {
  const router = useRouter();
  const { receive } = useReceive();
  const { copyOrder } = useCopyDraft();
  const download = useDownloadOrder();
  const may = orderActions(order, abilities);
  const { id, number } = order;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${number}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-48'>
        {may.receive && (
          <DropdownMenuItem onClick={() => void receive(id)}>Receive goods</DropdownMenuItem>
        )}
        {(may.approve || may.sendBack) && (
          <DropdownMenuItem onClick={() => router.push(purchaseOrderHref(number))}>
            Check and approve
          </DropdownMenuItem>
        )}
        {may.edit && (
          <DropdownMenuItem onClick={() => router.push(editPurchaseOrderHref(number))}>
            Edit
          </DropdownMenuItem>
        )}
        {may.close && (
          <DropdownMenuItem onClick={() => onAsk('close')}>Close the order</DropdownMenuItem>
        )}
        {may.copy && (
          <DropdownMenuItem onClick={() => void copyOrder(order)}>Copy</DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={() =>
            download.mutate(
              { id, number },
              {
                onError: (error) =>
                  toast.error(toProblem(error, "The PDF couldn't be made. Try again.").message)
              }
            )
          }
        >
          Download PDF
        </DropdownMenuItem>
        {may.cancel && (
          <DropdownMenuItem variant='destructive' onClick={() => onAsk('cancel')}>
            Cancel order
          </DropdownMenuItem>
        )}
        {may.remove && (
          <DropdownMenuItem variant='destructive' onClick={() => onAsk('delete')}>
            Delete draft
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
