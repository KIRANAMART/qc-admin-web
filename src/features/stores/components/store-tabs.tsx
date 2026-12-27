import Link from 'next/link';
import type { MouseEvent } from 'react';
import { cn } from '@/lib/utils';
import { storeTabHref } from '../lib/paths';
import type { StoreTab } from '../types';

/** Tabs of the store page. Each one is its own route, so it can be linked and guarded. */
export function StoreTabs({
  storeId,
  tabs,
  current,
  onLeave
}: {
  storeId: string;
  tabs: StoreTab[];
  /** Module registry code of the open tab, e.g. M06.2. */
  current: string;
  /** Called before another page opens; preventDefault() keeps this one, with its unsaved changes. */
  onLeave?: (event: MouseEvent) => void;
}) {
  return (
    <nav aria-label='Store pages' className='flex gap-5 overflow-x-auto border-b text-sm'>
      {tabs.map((tab) => {
        const active = tab.code === current;
        return (
          <Link
            key={tab.code}
            href={storeTabHref(tab.path, storeId)}
            onClick={onLeave}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'border-b-2 py-2 whitespace-nowrap',
              active
                ? 'border-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
