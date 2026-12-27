import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { NEW_IMPORT_PATH } from '../lib/paths';
import { TemplateButton } from './template-button';

/** Where an import and an export start. Who may only look has no import card. */
export function StartCards({ canImport, onExport }: { canImport: boolean; onExport: () => void }) {
  return (
    <div className={cn('grid gap-4', canImport && 'md:grid-cols-2')}>
      {canImport && (
        <StartCard
          title='Import products'
          text='Add many products at once, or change them with a CSV file. You see every problem before anything is saved.'
        >
          <Link href={NEW_IMPORT_PATH} className={buttonVariants()}>
            Import a file
          </Link>
          <TemplateButton variant='outline' />
        </StartCard>
      )}
      <StartCard
        title='Export products'
        text='Download products as a CSV file, all of them or a selection. The file can be edited and imported again.'
      >
        <Button type='button' variant={canImport ? 'outline' : 'default'} onClick={onExport}>
          Export
        </Button>
      </StartCard>
    </div>
  );
}

const StartCard = ({
  title,
  text,
  children
}: {
  title: string;
  text: string;
  children: ReactNode;
}) => (
  <InfoCard title={title}>
    <p className='text-muted-foreground mb-4 text-sm'>{text}</p>
    <div className='flex flex-wrap gap-2'>{children}</div>
  </InfoCard>
);
