'use client';

import type { ReactNode } from 'react';
import { Button } from '@kiranamart/ui-web';
import { CatalogPicture } from '@/features/catalog-masters/shared/components/catalog-picture';
import { ProductStatusBadge } from '@/features/products/components/product-status-badge';
import type { Product } from '@/features/products/types';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import type { ProductMatch } from '../types';
import { MatchBadge } from './match-badge';

/** What the check found (at most 3) and what staff found by hand. One of them is compared below. */
export function MatchesCard({
  matches,
  found,
  selectedId,
  onSelect,
  onSearch
}: {
  matches: ProductMatch[];
  /** Picked in "Search catalog", when it is not one of the matches. */
  found: Product | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Left out for people who only look. */
  onSearch?: () => void;
}) {
  return (
    <InfoCard title='Possible matches'>
      <div className='flex flex-wrap items-center gap-3'>
        {matches.map((one) => (
          <Match
            key={one.product_id}
            picture={<CatalogPicture image={one.image} name={one.name} className='size-9' />}
            name={one.name}
            text={one.pack_sizes.map(({ label }) => label).join(', ') || 'No size yet'}
            badges={
              <>
                <MatchBadge match={one.match} />
                {one.status !== 'active' && <ProductStatusBadge status={one.status} />}
              </>
            }
            selected={selectedId === one.product_id}
            onSelect={() => onSelect(one.product_id)}
          />
        ))}
        {found && (
          <Match
            picture={
              <CatalogPicture
                image={found.images[0]?.image ?? null}
                name={found.name}
                className='size-9'
              />
            }
            name={found.name}
            text={found.pack_sizes.map(({ label }) => label).join(', ') || 'No size yet'}
            badges={
              found.status === 'active' ? (
                <span className='text-muted-foreground text-xs'>Found by you</span>
              ) : (
                <ProductStatusBadge status={found.status} />
              )
            }
            selected={selectedId === found.id}
            onSelect={() => onSelect(found.id)}
          />
        )}
        {onSearch && (
          <Button type='button' variant='outline' onClick={onSearch}>
            Search catalog
          </Button>
        )}
      </div>
    </InfoCard>
  );
}

function Match({
  picture,
  name,
  text,
  badges,
  selected,
  onSelect
}: {
  picture: ReactNode;
  name: string;
  text: string;
  badges: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type='button'
      aria-pressed={selected}
      aria-label={`Compare with ${name}`}
      onClick={onSelect}
      className={cn(
        'focus-visible:ring-ring/50 flex max-w-full min-w-0 items-center gap-2.5 rounded-lg border p-2.5 text-left text-sm outline-none focus-visible:ring-3 max-md:w-full',
        selected ? 'border-primary ring-primary ring-1' : 'hover:bg-muted'
      )}
    >
      {picture}
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='font-medium break-words'>{name}</span>
        <span className='text-muted-foreground truncate text-xs'>{text}</span>
      </span>
      <span className='flex shrink-0 flex-col items-end gap-1'>{badges}</span>
    </button>
  );
}
