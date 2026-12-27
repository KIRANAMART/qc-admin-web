'use client';

import { useRef, type ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@kiranamart/ui-web';
import { PanelGuardContext } from '../hooks/use-panel-guard';

/** Side panel for one record; it fills the screen of a phone. */
export function MasterPanel({
  open,
  title,
  description,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const guardRef = useRef<(() => boolean) | null>(null);
  return (
    <Sheet
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && (guardRef.current?.() ?? true)) onClose();
      }}
    >
      <SheetContent
        side='right'
        className='gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className='flex flex-1 flex-col px-4 pb-4'>
          <PanelGuardContext value={guardRef}>{open && children}</PanelGuardContext>
        </div>
      </SheetContent>
    </Sheet>
  );
}
