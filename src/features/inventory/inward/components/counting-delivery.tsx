'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { parseAsString, useQueryState } from 'nuqs';
import { useRef, useState } from 'react';
import { Button, Input } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { looksLikeBarcode, saveState } from '../../counts/lib/save-state';
import { CountProgress } from '../../counts/components/count-progress';
import { finishReceiptHref, purchaseOrderHref } from '../../shared/lib/paths';
import type {
  BuyingAbilities,
  CountGoodsBody,
  GoodsReceiptDetail,
  GoodsReceiptLine
} from '../../types';
import { useInvoiceForm } from '../hooks/use-invoice-form';
import { useReceiving } from '../hooks/use-receiving';
import { withUnsent } from '../lib/line-state';
import { CountGoodsPanel } from './count-goods-panel';
import { InvoiceCard } from './invoice-card';
import { ReceiptLines } from './receipt-lines';
import { StopReceivingDialog } from './stop-receiving-dialog';

/** INV-W2.4, made for a phone at the back door: scan, type, save and next. */
export function CountingDelivery({
  detail: { receipt, lines },
  receiptKey,
  userId,
  abilities,
  onClosed
}: {
  detail: GoodsReceiptDetail;
  receiptKey: string;
  userId: string;
  abilities: BuyingAbilities;
  /** Somebody else finished it or threw it away: load it again. */
  onClosed: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useQueryState('line', parseAsString.withOptions({ history: 'replace' }));
  const [search, setSearch] = useState('');
  const [stopping, setStopping] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const receiving = useReceiving({ receiptKey, receiptId: receipt.id, userId, onClosed });
  const invoice = useInvoiceForm(receipt, receiptKey, onClosed);
  const { unsent, waiting, wrong } = receiving;

  const words = search.trim().toLowerCase();
  const matches = (line: GoodsReceiptLine) =>
    line.pack_size?.barcode === words ||
    `${line.product_name} ${line.pack_size?.sku ?? ''}`.toLowerCase().includes(words);
  const found = words === '' ? lines : lines.filter(matches);

  const isCounted = (line: GoodsReceiptLine) => line.came !== null || unsent[line.id] !== undefined;
  const counted = lines.filter(isCounted).length;
  const allCounted = counted === lines.length;
  const openLine = lines.find(({ id }) => id === open) ?? null;
  const mine = openLine ? unsent[openLine.id] : undefined;

  return (
    <PageContainer
      pageTitle={`Receive: ${receipt.supplier.name}`}
      pageDescription={receipt.number}
      pageHeaderAction={
        <Button variant='outline' onClick={() => setStopping(true)}>
          Stop receiving
        </Button>
      }
    >
      <div className='flex flex-1 flex-col gap-4'>
        <CountProgress
          counted={counted}
          products={lines.length}
          state={saveState({ waiting, wrong, saving: receiving.saving || invoice.saving })}
        />
        <p className='text-muted-foreground -mt-2 text-sm'>
          For order{' '}
          {abilities.canViewOrders ? (
            <Link
              href={purchaseOrderHref(receipt.purchase_order.number)}
              className='underline underline-offset-4'
            >
              {receipt.purchase_order.number}
            </Link>
          ) : (
            receipt.purchase_order.number
          )}
          , started by {receipt.started_by_name}
        </p>
        {waiting > 0 && (
          <AuthBanner tone='warning'>
            <p>
              <strong>No connection.</strong> Go on counting. {countOf(waiting, 'product')}{' '}
              {waiting === 1 ? 'is' : 'are'} kept on this device and sent later.
            </p>
          </AuthBanner>
        )}
        <InfoCard title='Invoice'>
          <InvoiceCard invoice={invoice} />
        </InfoCard>
        <form
          role='search'
          onSubmit={(e) => {
            e.preventDefault();
            // A scanner types the barcode and Enter.
            const [only] = found;
            if (words !== '' && only && found.length === 1) void setOpen(only.id);
          }}
        >
          <Input
            ref={searchRef}
            type='search'
            aria-label='Scan a barcode or search in this order'
            placeholder='Scan a barcode or search in this order'
            autoComplete='off'
            enterKeyHint='search'
            maxLength={60}
            className='h-11 text-base md:text-base'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        {found.length === 0 ? (
          <NotInOrder
            barcode={looksLikeBarcode(search)}
            onBack={() => {
              setSearch('');
              searchRef.current?.focus();
            }}
          />
        ) : (
          <ReceiptLines lines={found} unsent={unsent} onCount={({ id }) => void setOpen(id)} />
        )}
        <div className='bg-background sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-sm'>
            {allCounted ? (
              <strong>
                {lines.length === 1 ? 'The product is' : `All ${lines.length} products are`}{' '}
                counted.
              </strong>
            ) : (
              'Numbers are saved, but nothing is in the stock before you finish.'
            )}
          </p>
          <Button
            type='button'
            className='h-11'
            disabled={!allCounted || waiting > 0 || wrong > 0 || receiving.saving}
            loading={leaving}
            onClick={() => void check()}
          >
            Check and finish
          </Button>
        </div>
      </div>
      <CountGoodsPanel
        line={openLine && mine ? withUnsent(openLine, mine.body) : openLine}
        note={mine?.problem}
        onSave={(body) => save(openLine!, body)}
        onClose={() => void setOpen(null)}
      />
      {stopping && (
        <StopReceivingDialog
          receipt={receipt}
          receiptKey={receiptKey}
          onClosed={onClosed}
          onCancel={() => setStopping(false)}
        />
      )}
    </PageContainer>
  );

  async function check() {
    setLeaving(true);
    const saved = await invoice.submit();
    setLeaving(false);
    if (saved) router.push(finishReceiptHref(receipt.number));
  }

  /** Opens the next product that is not counted, those below this one first. */
  async function save(line: GoodsReceiptLine, body: CountGoodsBody) {
    const result = await receiving.save(line.id, body);
    if (result === 'closed') return void setOpen(null);
    const at = lines.indexOf(line);
    const next = [...lines.slice(at + 1), ...lines.slice(0, at)].find((one) => !isCounted(one));
    setSearch('');
    void setOpen(next?.id ?? null);
  }
}

function NotInOrder({ barcode, onBack }: { barcode: boolean; onBack: () => void }) {
  return (
    <EmptyPanel
      title={barcode ? 'Not in this order' : 'No products match'}
      text={
        barcode
          ? 'This product was not ordered. Give it back to the driver, or make a second order for it.'
          : 'Try another name or scan the barcode.'
      }
    >
      <Button type='button' variant='outline' onClick={onBack}>
        Go on counting
      </Button>
    </EmptyPanel>
  );
}
