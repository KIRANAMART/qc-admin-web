'use client';

import { toast } from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { packSizeName } from '../../shared/lib/pack-size';
import type { PriceListItem } from '../../types';
import { useBackToRule } from '../api/use-back-to-rule';

/** Names the new price and the rule before anything changes. */
export function BackToRuleDialog({
  items,
  onClose,
  onDone
}: {
  /** Prices of one store; null keeps it closed. */
  items: PriceListItem[] | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const back = useBackToRule();
  if (!items?.[0]) return null;
  const [first] = items;
  // Only a price set by hand can go back, and only to a rule.
  const able = items.filter(({ set_by: by, by_rule: rule }) => by === 'hand' && rule !== null);
  const skipped = items.length - able.length;

  const confirm = () =>
    back.mutate(
      { storeId: first.store.id, packSizeIds: able.map(({ pack_size: size }) => size.id) },
      {
        onSuccess: ({ done, failed }) => {
          if (failed[0]) {
            toast.error(`${countOf(failed.length, 'price')} stayed as set by hand`, {
              description: failed[0].message
            });
          }
          if (done.length > 0) {
            toast.success(
              able.length === 1
                ? `${packSizeName(first.pack_size)} follows the rule again`
                : `${countOf(done.length, 'price')} follow the rules again`
            );
          }
          onDone();
        },
        onSettled: onClose
      }
    );

  if (items.length === 1 && first.by_rule) {
    const { by_rule: rule } = first;
    return (
      <ConfirmDialog
        open
        title='Go back to the rule?'
        confirmLabel='Use the rule'
        saving={back.isPending}
        onConfirm={confirm}
        onCancel={onClose}
      >
        {packSizeName(first.pack_size)} in {first.store.name} changes from{' '}
        {first.price_paise === null ? 'no price' : formatPaise(first.price_paise)} to{' '}
        <strong>{formatPaise(rule.price_paise)}</strong> now. After that it follows the rule{' '}
        <strong>{rule.rule_name}</strong> whenever the MRP, the buying cost or the rule changes.
      </ConfirmDialog>
    );
  }
  return (
    <ConfirmDialog
      open
      title={able.length === 0 ? 'Nothing to change' : `Go back to the rule for ${able.length}?`}
      confirmLabel={able.length === 0 ? 'Close' : 'Use the rules'}
      saving={back.isPending}
      onConfirm={able.length === 0 ? onClose : confirm}
      onCancel={onClose}
    >
      {able.length === 0
        ? 'None of the selected prices is set by hand, or no rule fits them.'
        : `${countOf(able.length, 'price')} in ${first.store.name} change to what their rules give, now and from now on.`}
      {able.length > 0 && skipped > 0 && (
        <span className='mt-2 block'>
          The other {skipped} stay as they are: not set by hand, or no rule fits.
        </span>
      )}
    </ConfirmDialog>
  );
}
