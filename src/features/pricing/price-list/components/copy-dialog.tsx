'use client';

import { useId, useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { packSizeName, storeName } from '../../shared/lib/pack-size';
import type { ChangedPrices, PriceListItem, PriceStore } from '../../types';
import { useCopyPrices } from '../api/use-copy-prices';
import { usePackSizePrices } from '../api/use-pack-size-prices';
import { StoreChecks } from './store-checks';

interface Props {
  items: PriceListItem[];
  /** All stores the admin may see. */
  stores: PriceStore[];
  onClose: () => void;
  onDone: () => void;
}

/** PRC-W1.1 "Copy to other stores": there the price then counts as set by hand too. */
export function CopyDialog({
  items,
  ...props
}: Omit<Props, 'items'> & { items: PriceListItem[] | null }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={items !== null} onOpenChange={(isOpen) => !isOpen && !busy && props.onClose()}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto'>
        {items && <Body items={items} {...props} onBusy={setBusy} />}
      </DialogContent>
    </Dialog>
  );
}

function Body({
  items,
  stores,
  onClose,
  onDone,
  onBusy
}: Props & { onBusy: (busy: boolean) => void }) {
  const id = useId();
  const [first] = items;
  const single = items.length === 1 ? first! : null;
  // For one product we can say what it costs there now.
  const now = usePackSizePrices(single?.pack_size.id ?? null);
  const copy = useCopyPrices();
  const [chosen, setChosen] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [failed, setFailed] = useState<ChangedPrices['failed']>([]);
  const from = first!.store;
  const others = stores.filter((store) => store.id !== from.id);
  const asks = failed.filter(({ code }) => code === 'PRICE_NEEDS_CONFIRMATION');

  async function send(confirmed: boolean) {
    setProblem(null);
    onBusy(true);
    try {
      const result = await copy.mutateAsync({
        storeId: from.id,
        packSizeIds: items.map(({ pack_size: size }) => size.id),
        toStoreIds: confirmed ? [...new Set(asks.map((one) => one.store_id))] : chosen,
        confirmed
      });
      if (result.done.length > 0) {
        toast.success(`${countOf(result.done.length, 'price')} copied`);
      }
      setFailed(result.failed);
      if (result.failed.length === 0) onDone();
    } catch (error) {
      setProblem(toProblem(error, "The prices couldn't be copied. Try again."));
    } finally {
      onBusy(false);
    }
  }

  const nameOf = ({ pack_size_id: size, store_id: store }: ChangedPrices['failed'][number]) => {
    const item = items.find((one) => one.pack_size.id === size);
    const where = stores.find((one) => one.id === store)?.name ?? 'Store';
    return `${item ? packSizeName(item.pack_size) : 'Product'}, ${where}`;
  };

  const hint = (storeId: string) => {
    if (!single) return stores.find((one) => one.id === storeId)?.city.name;
    if (now.isPending) return 'Loading…';
    const price = now.data?.stores.find((one) => one.store.id === storeId)?.price_paise;
    if (price === undefined) return 'Price not known';
    if (price === null) return 'No price yet';
    return price === single.price_paise
      ? `Already ${formatPaise(price)}`
      : `Now ${formatPaise(price)}`;
  };
  const isSame = (storeId: string) =>
    single !== null &&
    now.data?.stores.find((one) => one.store.id === storeId)?.price_paise === single.price_paise;

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {failed.length === 0
            ? 'Copy to other stores'
            : `${countOf(failed.length, 'price')} not copied`}
        </DialogTitle>
        <DialogDescription>
          {failed.length > 0
            ? asks.length > 0
              ? 'Some would move by more than half. Copy those only when the price is right.'
              : 'These stay as they were.'
            : `${
                single
                  ? `${packSizeName(single.pack_size)}, ${formatPaise(single.price_paise ?? 0)}`
                  : countOf(items.length, 'price')
              } from ${from.name}. There it then counts as set by hand too.`}
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      {failed.length > 0 ? (
        <ul className='flex max-h-64 flex-col gap-2 overflow-y-auto text-sm'>
          {failed.map((one) => (
            <li key={`${one.pack_size_id} ${one.store_id}`} className='flex flex-col'>
              <strong>{nameOf(one)}</strong>
              <span className='text-muted-foreground'>
                {asks.includes(one) ? 'Moves by more than half' : one.message}
              </span>
            </li>
          ))}
        </ul>
      ) : others.length === 0 ? (
        <p className='text-sm'>There is no other store you may change.</p>
      ) : (
        <StoreChecks
          idPrefix={id}
          label='Stores'
          stores={others.map((store) => ({
            id: store.id,
            name: storeName(store),
            hint: hint(store.id),
            disabled: isSame(store.id)
          }))}
          chosen={chosen}
          disabled={copy.isPending}
          onChange={setChosen}
        />
      )}
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          disabled={copy.isPending}
          onClick={failed.length > 0 ? onDone : onClose}
        >
          {failed.length > 0 ? 'Leave them' : 'Cancel'}
        </Button>
        {failed.length === 0 ? (
          <Button
            type='button'
            loading={copy.isPending}
            disabled={chosen.length === 0}
            onClick={() => void send(false)}
          >
            {chosen.length === 0 ? 'Copy' : `Copy to ${countOf(chosen.length, 'store')}`}
          </Button>
        ) : (
          asks.length > 0 && (
            <Button
              type='button'
              variant='destructive'
              loading={copy.isPending}
              onClick={() => void send(true)}
            >
              Yes, copy {asks.length === 1 ? 'it' : `these ${asks.length}`}
            </Button>
          )
        )}
      </DialogFooter>
    </>
  );
}
