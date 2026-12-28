'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { Progress } from '@/components/ui/progress';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useVendorLimits } from '../../limits/api/use-vendor-limits';
import { LimitsView } from '../../limits/components/limits-view';
import { refreshPrices } from '../../price-list/api/refresh-prices';
import { LineTabs } from '../../shared/components/line-tabs';
import { usePriceStores } from '../../shared/api/use-price-stores';
import type { PriceRuleLine, PricingAbilities } from '../../types';
import { useRuleList } from '../api/use-rule-list';
import { ruleFor, ruleTitle } from '../lib/rule-text';
import { NEW, ruleUrlState } from '../lib/url-state';
import { whereValue } from '../schemas/price-rule';
import { DeleteRuleDialog } from './delete-rule-dialog';
import { RulePanel } from './rule-panel';
import { RuleRowMenu } from './rule-row-menu';
import { RulesTable } from './rules-table';
import { SwitchRuleDialog } from './switch-rule-dialog';

/** PRC-W1.3 price rules, and the limits for vendors in the second tab. */
export function RulesPage({ abilities }: { abilities: PricingAbilities }) {
  const [url, setUrl] = useQueryStates(ruleUrlState, { history: 'replace' });
  const rules = useRuleList();
  const limits = useVendorLimits();
  const stores = usePriceStores();
  const [toSwitch, setToSwitch] = useState<PriceRuleLine | null>(null);
  const [toDelete, setToDelete] = useState<PriceRuleLine | null>(null);
  const onRules = url.tab === 'rules';

  const all = rules.data ?? [];
  const busy = all.filter(({ progress }) => progress !== null);
  useRefreshWhenDone(busy.length > 0);

  const words = url.q.trim().toLowerCase();
  const shown = all.filter(
    (rule) =>
      (words === '' || ruleFor(rule).name.toLowerCase().includes(words)) &&
      (url.where === null || whereValue(rule.scope_type, rule.scope_id) === url.where) &&
      (url.status === null || rule.active === (url.status === 'on'))
  );
  const places = [
    ...new Map(
      all.map((rule) => [
        whereValue(rule.scope_type, rule.scope_id),
        rule.scope_type === 'all' ? 'All stores' : (rule.scope_name ?? 'Deleted')
      ])
    )
  ].map(([value, label]) => ({ value, label }));
  const active = [url.where, url.status].filter((value) => value !== null).length;

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null }), [setUrl]);
  const clear = () => void setUrl({ q: null, where: null, status: null });
  const add = () => void setUrl(onRules ? { rule: NEW } : { limit: NEW });
  const canAdd = onRules
    ? abilities.canCreateRules && all.length > 0
    : abilities.canCreateRules && abilities.allCities;

  return (
    <PageContainer
      pageTitle='Price rules'
      pageDescription='A rule gives every product of a category or brand its price, also new ones.'
      pageHeaderAction={
        canAdd ? <Button onClick={add}>{onRules ? '+ Add rule' : '+ Add limit'}</Button> : undefined
      }
    >
      <LineTabs
        label='Price rules'
        tabs={[
          { value: 'rules', label: 'Selling prices', count: rules.data?.length },
          { value: 'limits', label: 'Limits for vendors', count: limits.data?.length }
        ]}
        value={url.tab}
        onChange={(tab) => void setUrl({ tab })}
      >
        {onRules ? (
          rulesTab()
        ) : (
          <LimitsView
            limits={limits}
            abilities={abilities}
            selected={url.limit}
            onSelect={(limit) => void setUrl({ limit })}
          />
        )}
      </LineTabs>
      {onRules && (
        <RulePanel
          // The places to pick from come with the stores.
          selected={stores.isPending ? null : url.rule}
          category={url.category}
          stores={stores.data ?? []}
          abilities={abilities}
          onOpenOther={(rule) => void setUrl({ rule, category: null })}
          onClose={() => void setUrl({ rule: null, category: null })}
        />
      )}
      {toSwitch && <SwitchRuleDialog rule={toSwitch} onClose={() => setToSwitch(null)} />}
      {toDelete && <DeleteRuleDialog rule={toDelete} onClose={() => setToDelete(null)} />}
    </PageContainer>
  );

  function rulesTab() {
    if (rules.isError && !rules.data) {
      return (
        <LoadError
          what='the price rules'
          error={rules.error}
          onRetry={() => void rules.refetch()}
        />
      );
    }
    if (rules.data?.length === 0) {
      return (
        <EmptyPanel
          title='No price rules yet'
          text='A rule gives every product of a category its price, for example buying cost + 12%. New products get a price by themselves.'
        >
          {abilities.canCreateRules && <Button onClick={add}>Add your first rule</Button>}
        </EmptyPanel>
      );
    }
    return (
      <>
        {busy.map((rule) => (
          <UpdatingBanner key={rule.id} rule={rule} />
        ))}
        <ListFilters
          what='rules'
          placeholder='Search category or brand'
          search={url.q}
          active={active}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) => (
            <>
              <FilterSelect
                label='Where'
                value={url.where}
                options={places}
                onChange={(where) => void setUrl({ where })}
                className={className}
              />
              <FilterSelect
                label='Status'
                value={url.status}
                options={[
                  { value: 'on', label: 'On' },
                  { value: 'off', label: 'Off' }
                ]}
                onChange={(status) => void setUrl({ status })}
                className={className}
              />
            </>
          )}
        </ListFilters>
        {rules.data && shown.length === 0 ? (
          <EmptyPanel title='No rules match' text='Try another word, or clear the filters.'>
            <Button variant='outline' onClick={clear}>
              Clear filters
            </Button>
          </EmptyPanel>
        ) : (
          <>
            <RulesTable
              rules={shown}
              loading={rules.isPending}
              linkPrices={abilities.canViewPrices}
              menu={(rule) => (
                <RuleRowMenu
                  rule={rule}
                  abilities={abilities}
                  onOpen={() => void setUrl({ rule: rule.id })}
                  onSwitch={() => setToSwitch(rule)}
                  onDelete={() => setToDelete(rule)}
                />
              )}
            />
            <p className='text-muted-foreground text-sm' aria-live='polite'>
              {rules.isPending
                ? 'Loading…'
                : `${countOf(shown.length, 'rule')}. The closest one wins: brand before category, store before city.`}
            </p>
          </>
        )}
      </>
    );
  }
}

/** More than 500 prices change in the background; the lists of prices are old until that is done. */
function useRefreshWhenDone(busy: boolean) {
  const queryClient = useQueryClient();
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) void refreshPrices(queryClient);
    wasBusy.current = busy;
  }, [busy, queryClient]);
}

function UpdatingBanner({ rule }: { rule: PriceRuleLine }) {
  const { done, total } = rule.progress!;
  return (
    <div role='status' className='flex flex-col gap-2 rounded-lg border p-3 text-sm'>
      <span>
        <strong>Updating the prices of {ruleTitle(rule)}.</strong> {done.toLocaleString('en-IN')} of{' '}
        {countOf(total, 'pack size')} done. You can leave this page.
      </span>
      <Progress
        value={total === 0 ? 0 : Math.round((done / total) * 100)}
        aria-label='Updating prices'
      />
    </div>
  );
}
