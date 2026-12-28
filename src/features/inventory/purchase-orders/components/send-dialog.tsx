'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { formatPaise } from '@/features/products/lib/money';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { PurchaseOrder, SendOrderBody } from '../../types';
import { DownloadOrderButton } from './download-order-button';

/**
 * Says again what goes out and to whom. Without an email address, or when somebody chooses it, the
 * order is sent by hand. `approves`: it was above the limit and this is the approval.
 */
export function SendDialog({
  order,
  approves = false,
  startMyself = false,
  sending,
  onSend,
  onClose
}: {
  order: PurchaseOrder;
  approves?: boolean;
  startMyself?: boolean;
  sending: boolean;
  onSend: (by: SendOrderBody['by']) => void;
  onClose: () => void;
}) {
  const { number, supplier } = order;
  const [myself, setMyself] = useState(startMyself || supplier.email === null);
  const verb = approves ? 'Approve and send' : 'Send';
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !sending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {myself ? 'Send this order yourself' : `${verb} ${number} to ${supplier.name}?`}
          </DialogTitle>
          <DialogDescription className='break-words'>
            {myself ? (
              <>
                {supplier.email === null && `${supplier.name} has no email address. `}
                Download the order and send it, for example with WhatsApp, or call them.
              </>
            ) : (
              <>
                They get an email with the order as a PDF at <strong>{supplier.email}</strong>.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <ul className='flex list-disc flex-col gap-1 pl-5 text-sm'>
          <li>
            Delivery on {formatDate(order.expected_on)} to {storeName(order.store)}
          </li>
          <li>
            {countOf(order.products, 'product')}, {countOf(order.pieces, 'piece')},{' '}
            {formatPaise(order.total_paise)} with GST
          </li>
        </ul>
        {myself ? (
          <DownloadOrderButton order={order} />
        ) : (
          <div className='flex flex-col items-start gap-2 text-sm'>
            <p>A sent order can&apos;t be changed any more, only cancelled and copied.</p>
            <Button
              type='button'
              variant='link'
              className='h-auto px-0'
              disabled={sending}
              onClick={() => setMyself(true)}
            >
              I send it myself
            </Button>
          </div>
        )}
        <DialogFooter>
          <Button type='button' variant='outline' disabled={sending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type='button'
            loading={sending}
            onClick={() => onSend(myself ? 'myself' : 'email')}
          >
            {myself
              ? approves
                ? 'Approve, I have sent it'
                : 'I have sent it'
              : approves
                ? 'Approve and send'
                : 'Send order'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
