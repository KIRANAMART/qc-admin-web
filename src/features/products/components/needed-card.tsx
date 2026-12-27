'use client';

import { useSelector } from '@tanstack/react-form';
import { Icons } from '@/components/icons';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useProductForm } from '../hooks/use-product-form';
import type { Asked } from '../lib/asked-attributes';
import { focusField } from '../lib/focus-field';
import { fieldName, PARTS, productGaps, type Part } from '../lib/gaps';
import type { ProductInput } from '../schemas/product';

function partName(part: Part, loose: boolean): string {
  switch (part) {
    case 'basics':
      return 'Name and category';
    case 'brand':
      return 'Brand, or "No brand"';
    case 'packSizes':
      return `Pack size with ${loose ? 'highest price' : 'MRP'}`;
    case 'images':
      return 'Image';
    case 'taxClass':
      return 'Tax class';
    case 'attributes':
      return 'Attributes';
    case 'label':
      return 'Label details';
    case 'prescription':
      return 'No prescription needed';
  }
}

const isAsked = (part: Part, { soldAs }: ProductInput, { medicine }: Asked) =>
  part === 'label' ? soldAs === 'packed' : part === 'prescription' ? medicine : true;

/** The checklist beside the form. A missing part is a link to its first empty field. */
export function NeededCard({ asked }: { asked: Asked }) {
  const form = useProductForm();
  const input = useSelector(form.store, ({ values }) => values);
  const gaps = productGaps(input, asked);
  const parts = PARTS.filter((part) => isAsked(part, input, asked)).map((part) => ({
    part,
    name: partName(part, input.soldAs === 'loose'),
    gap: gaps.find((one) => one.part === part)
  }));
  const ready = parts.filter(({ gap }) => !gap).length;
  return (
    <InfoCard
      title='Needed for Active'
      action={
        <span className='text-muted-foreground text-sm' role='status'>
          {ready} of {parts.length}
        </span>
      }
    >
      <ul className='flex flex-col gap-2 text-sm'>
        {parts.map(({ part, name, gap }) => (
          <li key={part} className='flex items-center gap-2'>
            {gap ? (
              <>
                <Icons.circle
                  className='text-muted-foreground size-4 shrink-0'
                  aria-hidden='true'
                />
                <button
                  type='button'
                  className='text-left underline underline-offset-4'
                  onClick={() => focusField(fieldName(gap.path))}
                >
                  {name}
                </button>
              </>
            ) : (
              <>
                <Icons.circleCheck className='text-success size-4 shrink-0' aria-hidden='true' />
                <span>
                  {name}
                  <span className='sr-only'>, done</span>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </InfoCard>
  );
}
