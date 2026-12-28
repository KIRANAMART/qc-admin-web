'use client';

import { toast } from '@kiranamart/ui-web';
import { DeleteDialog } from '@/features/catalog-masters/shared/components/delete-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import type { PurchaseOrder } from '../../types';
import { useCancelOrder } from '../api/use-cancel-order';
import { useCloseOrder } from '../api/use-close-order';
import { useDeleteOrder } from '../api/use-delete-order';
import { useSendBackOrder } from '../api/use-send-back-order';
import { useSendOrder } from '../api/use-send-order';
import { CloseOrderDialog } from './close-order-dialog';
import { ReasonDialog } from './reason-dialog';
import { SendDialog } from './send-dialog';

export interface OrderQuestion {
  what: 'approve' | 'send_back' | 'close' | 'cancel' | 'delete';
  order: PurchaseOrder;
}

/** The questions before an order goes one step on, for the list and for its page. */
export function OrderDialogs({
  asked,
  onRefused,
  onDeleted,
  onClose
}: {
  asked: OrderQuestion | null;
  /** The order can't take this step any more; the page says why. */
  onRefused: (error: ApiError) => void;
  onDeleted?: () => void;
  onClose: () => void;
}) {
  const send = useSendOrder();
  const sendBack = useSendBackOrder();
  const close = useCloseOrder();
  const cancel = useCancelOrder();
  const remove = useDeleteOrder();
  if (!asked) return null;
  const { what, order } = asked;
  const { id, number, supplier, version } = order;

  async function run(step: Promise<unknown>, done: string) {
    try {
      await step;
      toast.success(done);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && !error.isRetryable) {
        onRefused(error);
        onClose();
      } else {
        // The dialog stays, with everything that was typed.
        toast.error(toProblem(error, `${number} was not changed. Try again.`).message);
      }
    }
  }

  switch (what) {
    case 'approve':
      return (
        <SendDialog
          order={order}
          approves
          sending={send.isPending}
          onSend={(by) =>
            void run(send.mutateAsync({ id, version, by }), `${number} is approved and sent`)
          }
          onClose={onClose}
        />
      );
    case 'send_back':
      return (
        <ReasonDialog
          title={`Send ${number} back?`}
          placeholder='For example: 200 cookies are too many'
          confirmLabel='Send back'
          saving={sendBack.isPending}
          onConfirm={(reason) =>
            void run(sendBack.mutateAsync({ id, reason }), `${number} is sent back`)
          }
          onClose={onClose}
        >
          {order.approval_asked_by_name ?? 'The store'} sees your text and can change the order.
        </ReasonDialog>
      );
    case 'close':
      return (
        <CloseOrderDialog
          order={order}
          saving={close.isPending}
          onConfirm={(reason) => void run(close.mutateAsync({ id, reason }), `${number} is closed`)}
          onClose={onClose}
        />
      );
    case 'cancel':
      return (
        <ReasonDialog
          title={`Cancel ${number}?`}
          hint={
            order.sent_to_email ? 'The supplier sees this text' : 'For the history of the order'
          }
          placeholder='For example: ordered twice'
          confirmLabel='Cancel order'
          cancelLabel='Keep order'
          saving={cancel.isPending}
          onConfirm={(reason) =>
            void run(cancel.mutateAsync({ id, reason }), `${number} is cancelled`)
          }
          onClose={onClose}
        >
          {order.sent_to_email
            ? `${supplier.name} gets an email that the order is cancelled. If the goods are already on the way, call them too.`
            : `${supplier.name} got this order by hand, so tell them yourself.`}
        </ReasonDialog>
      );
    case 'delete':
      return (
        <DeleteDialog
          what='draft'
          target={{
            name: number,
            question: 'The supplier never got this draft. This can’t be undone.',
            blocked: null,
            products: null
          }}
          onDelete={async () => {
            await remove.mutateAsync(id);
            onDeleted?.();
          }}
          onClose={onClose}
        />
      );
  }
}
