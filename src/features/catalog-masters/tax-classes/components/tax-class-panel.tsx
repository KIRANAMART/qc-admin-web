'use client';

import { useState } from 'react';
import { FormSkeleton } from '../../shared/components/form-skeleton';
import { MasterPanel } from '../../shared/components/master-panel';
import { PanelProblem } from '../../shared/components/panel-problem';
import { useTaxClass } from '../api/use-tax-class';
import { NEW } from '../lib/url-state';
import { TaxClassForm } from './tax-class-form';

interface Props {
  /** Id, NEW, or null while the panel is closed. */
  selected: string | null;
  /** Name from the list, so the title is there before the class is loaded. */
  name: string | undefined;
  rates: number[];
  canEdit: boolean;
  canViewHistory: boolean;
  onClose: () => void;
}

/** CAT-W1.4 side panel: add, edit, or only look at a tax class. */
export function TaxClassPanel({ selected, name, ...rest }: Props) {
  const isNew = selected === NEW;
  const title = isNew
    ? 'Add tax class'
    : name
      ? `${rest.canEdit ? 'Edit ' : ''}${name}`
      : 'Tax class';
  return (
    <MasterPanel
      open={selected !== null}
      title={title}
      description='An HSN code with its GST rate.'
      onClose={rest.onClose}
    >
      {isNew ? (
        <TaxClassForm rates={rest.rates} onClose={rest.onClose} />
      ) : (
        selected && <Saved key={selected} id={selected} {...rest} />
      )}
    </MasterPanel>
  );
}

function Saved({
  id,
  rates,
  canEdit,
  canViewHistory,
  onClose
}: Omit<Props, 'selected' | 'name'> & { id: string }) {
  const query = useTaxClass(id);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  if (query.data) {
    return (
      <TaxClassForm
        key={reloads}
        taxClass={query.data}
        rates={rates}
        readOnly={!canEdit}
        canViewHistory={canViewHistory}
        onReload={async () => {
          if ((await query.refetch()).isSuccess) setReloads((n) => n + 1);
        }}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return (
      <PanelProblem
        what='tax class'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading tax class' fields={4} />;
}
