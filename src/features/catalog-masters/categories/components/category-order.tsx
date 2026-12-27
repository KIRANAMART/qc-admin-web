'use client';

import { useId, useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { moved } from '../../shared/hooks/use-drag-order';
import type { NewOrder } from '../api/use-reorder-categories';
import { childrenOf } from '../lib/tree';
import type { Category } from '../types';

/**
 * Changing the order on a phone: pick a branch, move with arrows. A branch is saved with Done or
 * when another one is picked, not on every tap.
 */
export function CategoryOrder({
  categories,
  saving,
  onSave,
  onDone
}: {
  categories: Category[];
  saving: boolean;
  /** False when the order was refused; the saved order is shown again. */
  onSave: (order: NewOrder) => Promise<boolean>;
  onDone: () => void;
}) {
  const selectId = useId();
  const [parentId, setParentId] = useState<string | null>(null);
  /** The order on the screen while it differs from the saved one. */
  const [draft, setDraft] = useState<string[] | null>(null);

  const saved = childrenOf(categories, parentId);
  const byId = new Map(saved.map((category) => [category.id, category]));
  const ids = draft ?? saved.map(({ id }) => id);
  const parents = categories.filter(
    ({ id }) => categories.filter((category) => category.parent_id === id).length > 1
  );

  const save = async () => {
    if (!draft || draft.every((id, i) => id === saved[i]?.id)) return true;
    const ok = await onSave({ parentId, ids: draft });
    setDraft(null);
    return ok;
  };

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1.5'>
        <label htmlFor={selectId} className='text-sm font-medium'>
          Inside
        </label>
        <NativeSelect
          id={selectId}
          className='w-full'
          disabled={saving}
          value={parentId ?? ''}
          onChange={async (e) => {
            const next = e.target.value || null;
            if (await save()) setParentId(next);
          }}
        >
          <NativeSelectOption value=''>Main categories</NativeSelectOption>
          {parents.map((category) => (
            <NativeSelectOption key={category.id} value={category.id}>
              {category.path.join(' / ')}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <ol aria-label='Order' className='rounded-lg border'>
        {ids.map((id, index) => {
          const name = byId.get(id)?.name;
          const arrow = (to: number, label: string, icon: 'chevronUp' | 'chevronDown') => {
            const Icon = Icons[icon];
            return (
              <Button
                type='button'
                variant='outline'
                size='icon-lg'
                aria-label={`Move ${name} ${label}`}
                disabled={saving || to < 0 || to >= ids.length}
                onClick={() => setDraft(moved(ids, index, to))}
              >
                <Icon aria-hidden='true' />
              </Button>
            );
          };
          return (
            <li
              key={id}
              className='flex min-h-12 items-center gap-2 border-b p-2 text-sm last:border-0'
            >
              <span className='min-w-0 flex-1 break-words'>{name}</span>
              {arrow(index - 1, 'up', 'chevronUp')}
              {arrow(index + 1, 'down', 'chevronDown')}
            </li>
          );
        })}
      </ol>
      <Button
        type='button'
        size='lg'
        loading={saving}
        onClick={async () => {
          if (await save()) onDone();
        }}
      >
        Done
      </Button>
    </div>
  );
}
