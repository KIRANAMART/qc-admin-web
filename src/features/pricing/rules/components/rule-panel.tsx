'use client';

import { useState } from 'react';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import type { PriceStore, PricingAbilities } from '../../types';
import { useRuleList } from '../api/use-rule-list';
import { NEW } from '../lib/url-state';
import { RuleForm } from './rule-form';

interface Props {
  /** Id, NEW, or null while the panel is closed. */
  selected: string | null;
  /** Filled in for a new rule. */
  category: string | null;
  stores: PriceStore[];
  abilities: PricingAbilities;
  onOpenOther: (id: string) => void;
  onClose: () => void;
}

/** PRC-W1.3 side panel: add, change or only look at a price rule. */
export function RulePanel({ selected, ...rest }: Props) {
  const isNew = selected === NEW;
  return (
    <MasterPanel
      open={selected !== null}
      title={isNew ? 'Add price rule' : 'Price rule'}
      description='Gives every product of a category or brand its price.'
      onClose={rest.onClose}
    >
      {isNew ? (
        <RuleForm {...rest} />
      ) : (
        selected && <Saved key={selected} id={selected} {...rest} />
      )}
    </MasterPanel>
  );
}

function Saved({ id, ...rest }: Omit<Props, 'selected'> & { id: string }) {
  const list = useRuleList();
  // The form keeps the values it started with; loading it again starts a new one.
  const [reloads, setReloads] = useState(0);
  const rule = list.data?.find((one) => one.id === id);
  if (rule) {
    const may = rest.abilities.canEditRules && rule.can_change;
    return (
      <RuleForm
        key={`${rule.id} ${reloads}`}
        rule={rule}
        readOnly={!may || rule.progress !== null}
        onReload={async () => {
          if ((await list.refetch()).isSuccess) setReloads((n) => n + 1);
        }}
        {...rest}
      />
    );
  }
  if (list.data || list.isError) {
    return (
      <PanelProblem
        what='price rule'
        error={list.data ? null : list.error}
        onRetry={() => void list.refetch()}
        onClose={rest.onClose}
      />
    );
  }
  return <FormSkeleton label='Loading price rule' fields={4} />;
}
