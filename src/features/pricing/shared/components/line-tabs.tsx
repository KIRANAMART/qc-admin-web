'use client';

import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@kiranamart/ui-web';

/** Tabs with counts above one list. They scroll sideways on a phone. */
export function LineTabs<Tab extends string>({
  label,
  tabs,
  value,
  onChange,
  children
}: {
  label: string;
  tabs: { value: Tab; label: string; count?: number }[];
  value: Tab;
  onChange: (tab: Tab) => void;
  children: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as Tab)} className='gap-4'>
      {/* The padding keeps the line under the open tab inside the scroller. */}
      <div className='-mb-1 overflow-x-auto border-b pb-1'>
        <TabsList variant='line' aria-label={label}>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}{' '}
              {tab.count !== undefined && (
                <span className='tabular-nums'>{tab.count.toLocaleString('en-IN')}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={value} className='flex flex-col gap-4'>
        {children}
      </TabsContent>
    </Tabs>
  );
}
