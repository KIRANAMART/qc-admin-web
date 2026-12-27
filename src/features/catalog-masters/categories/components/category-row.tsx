import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { CatalogStatusBadge } from '../../shared/components/catalog-status-badge';
import { countOf } from '../../shared/lib/format';
import { productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { editCategoryHref } from '../lib/paths';
import { matches } from '../lib/tree';
import type { Category } from '../types';

const INDENT = ['', 'pl-3.5 md:pl-7', 'pl-7 md:pl-14'];

/** One line of the tree: handle, open / close, name, products, status and the ⋯ menu. */
export function CategoryRow({
  category,
  search,
  open,
  onToggle,
  abilities,
  handle,
  menu,
  dimmed
}: {
  category: Category;
  search: string;
  /** Null when nothing is below it. */
  open: boolean | null;
  onToggle: () => void;
  abilities: CatalogAbilities;
  handle: ReactNode;
  menu: ReactNode;
  dimmed: boolean;
}) {
  const { id, name, level, status, products } = category;
  const Chevron = open ? Icons.chevronDown : Icons.chevronRight;
  return (
    <div
      className={cn(
        'flex min-h-12 items-center gap-1.5 border-b pr-1 text-sm transition-opacity md:min-h-11 md:gap-2',
        INDENT[level - 1],
        dimmed && 'opacity-50'
      )}
    >
      {handle}
      {open === null ? (
        <span className='w-8 shrink-0 md:w-7' />
      ) : (
        <button
          type='button'
          aria-label={`${open ? 'Close' : 'Open'} ${name}`}
          aria-expanded={open}
          onClick={onToggle}
          className='hover:bg-muted focus-visible:ring-ring/50 flex h-10 w-8 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-3 md:size-7'
        >
          <Chevron className='size-4' aria-hidden='true' />
        </button>
      )}
      <span className={cn('min-w-0 flex-1 break-words', level === 1 && 'font-semibold')}>
        {abilities.canEdit ? (
          <Link href={editCategoryHref(id)} className='hover:underline'>
            <Marked text={name} search={search} />
          </Link>
        ) : (
          <Marked text={name} search={search} />
        )}
      </span>
      <span className='text-muted-foreground md:text-foreground text-xs md:w-28 md:text-sm'>
        {abilities.canViewProducts && products > 0 ? (
          <Link
            href={productsHref('category', id)}
            aria-label={`${name}: ${countOf(products, 'product')}`}
            className='underline underline-offset-4'
          >
            {products.toLocaleString('en-IN')}
          </Link>
        ) : (
          <>
            {products.toLocaleString('en-IN')}
            <span className='sr-only'> products</span>
          </>
        )}
      </span>
      {/* On a phone only what is unusual: Hidden. */}
      <span className={cn('md:w-32', status === 'active' && 'hidden md:block')}>
        <CatalogStatusBadge status={status} />
        {status === 'active' && !category.visible && (
          <span className='text-muted-foreground block text-xs'>inside a hidden one</span>
        )}
      </span>
      <span className='flex w-9 shrink-0 justify-end'>{menu}</span>
    </div>
  );
}

/** The name with the searched letters marked. */
function Marked({ text, search }: { text: string; search: string }) {
  const needle = search.trim();
  if (!needle || !matches({ name: text }, needle)) return text;
  const start = text.toLowerCase().indexOf(needle.toLowerCase());
  const end = start + needle.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className='bg-warning/30 text-foreground rounded-sm'>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}
