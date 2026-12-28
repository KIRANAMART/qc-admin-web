'use client';

import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { GoodsReceiptLine } from '../../types';
import { openOf } from '../lib/line-state';

/** Which products are still open, for the question if they come later. */
export function RestChoice({ lines, disabled }: { lines: GoodsReceiptLine[]; disabled: boolean }) {
  const open = lines.filter((line) => openOf(line) > 0);
  const pieces = open.reduce((sum, line) => sum + openOf(line), 0);
  const names = open.map((line) => `${openOf(line)} ${line.product_name}`).join('; ');
  return (
    <ChoiceCardsField
      legend={`${countOf(pieces, 'piece')} ${pieces === 1 ? 'is' : 'are'} still open`}
      required
      disabled={disabled}
      description={names}
      className='sm:grid-cols-2'
      options={[
        { value: 'later', title: 'They come later', hint: 'The order stays open' },
        { value: 'never', title: "They don't come any more", hint: 'The order is closed' }
      ]}
    />
  );
}
