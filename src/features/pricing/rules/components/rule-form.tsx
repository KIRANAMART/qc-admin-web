'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { formatWhen } from '@/features/audit-log/lib/format';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { FormNoticeBanner } from '@/features/catalog-masters/shared/components/form-notice';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { useSaveProblems } from '@/features/catalog-masters/shared/hooks/use-save-problems';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import type {
  PriceRuleLine,
  PriceStore,
  PricingAbilities,
  RuleBody,
  RulePreview,
  RuleTarget
} from '../../types';
import { useCreateRule } from '../api/use-create-rule';
import { usePreviewRule } from '../api/use-preview-rule';
import { useUpdateRule } from '../api/use-update-rule';
import {
  priceTextInside,
  ROUNDINGS,
  ruleTitle,
  ruleWhere,
  ruleWhereInside,
  TARGETS
} from '../lib/rule-text';
import {
  emptyRule,
  MAX_PERCENT,
  readPercent,
  RULE_FIELDS,
  ruleSchema,
  ruleToInput,
  toRuleBody,
  type RuleInput
} from '../schemas/price-rule';
import { PreviewDialog } from './preview-dialog';
import { RuleExamples } from './rule-examples';
import { RuleBrandField, RuleCategoryField } from './target-fields';
import { WhereField, whereOptions } from './where-field';

/** Add and edit share this form. Nothing is saved before "What changes" was seen (PRC-W1.3). */
export function RuleForm({
  rule: loaded,
  category,
  stores,
  abilities,
  readOnly = false,
  onReload,
  onOpenOther,
  onClose
}: {
  rule?: PriceRuleLine;
  category: string | null;
  stores: PriceStore[];
  abilities: PricingAbilities;
  readOnly?: boolean;
  onReload?: () => void;
  onOpenOther: (id: string) => void;
  onClose: () => void;
}) {
  // The list behind asks again by itself; the form keeps the rule, and the version, it started with.
  const [rule] = useState(loaded);
  const create = useCreateRule();
  const update = useUpdateRule();
  const check = usePreviewRule();
  const formRef = useRef<HTMLFormElement>(null);
  const [asked, setAsked] = useState<{ body: RuleBody; preview: RulePreview } | null>(null);
  /** The rule that is already there for the same products and stores. */
  const [exists, setExists] = useState<string | null>(null);
  const problems = useSaveProblems<keyof RuleInput>({ formRef, fields: RULE_FIELDS });
  const places = whereOptions(stores, abilities.allCities);
  const saving = create.isPending || update.isPending;
  const locked = readOnly || saving || check.isPending || problems.outdated;

  const targets = (Object.keys(TARGETS) as RuleTarget[]).filter(
    (one) =>
      (one !== 'category' || abilities.canViewCategories) &&
      (one !== 'brand' || abilities.canViewBrands)
  );
  const [defaultValues] = useState(() =>
    rule ? ruleToInput(rule) : emptyRule(places[0]?.value ?? '', category)
  );
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: ruleSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const body = toRuleBody(value, rule);
      try {
        setAsked({ body, preview: await check.mutateAsync({ body, ruleId: rule?.id }) });
      } catch (error) {
        refused(error);
      }
    }
  });
  const { mayLeave } = leaveGuard(() => readOnly || form.state.isDefaultValue);
  usePanelGuard(() => !form.state.isSubmitting && !saving && mayLeave());

  function refused(error: unknown) {
    setAsked(null);
    if (error instanceof ApiError) {
      const { rule_id: other } = error.details;
      if (error.code === 'PRICE_RULE_EXISTS' && typeof other === 'string') return setExists(other);
      const target = error.fieldErrors.target_id?.[0];
      if (target || error.isRetryable) {
        return problems.setNotice({
          kind: 'problem',
          text: target ?? 'The rule was not saved. Try again.',
          requestId: error.requestId
        });
      }
    }
    problems.show(form, error);
  }

  async function save(body: RuleBody) {
    try {
      const saved = rule
        ? await update.mutateAsync({ rule, body })
        : await create.mutateAsync(body);
      toast.success(`${ruleTitle(saved)} is saved`, {
        description: saved.progress ? 'The prices are being updated now.' : undefined
      });
      onClose();
    } catch (error) {
      refused(error);
    }
  }

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={rule ? ruleTitle(rule) : 'Add price rule'}
        className='flex flex-1 flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          setExists(null);
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {loaded?.progress && (
          <AuthBanner tone='info'>
            The prices of this rule are being updated. It can be changed when that is done.
          </AuthBanner>
        )}
        {rule && !rule.can_change && (
          <AuthBanner tone='info'>
            This rule counts for {ruleWhereInside(rule)}. Only staff who work in all cities can
            change it.
          </AuthBanner>
        )}
        {exists && (
          <AuthBanner tone='warning'>
            <p>
              <strong>This rule exists already.</strong> Change that one, or pick another place.{' '}
              <button
                type='button'
                className='font-medium underline'
                onClick={() => onOpenOther(exists)}
              >
                Open the rule
              </button>
            </p>
          </AuthBanner>
        )}
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='price rule'
            onOpenOther={(e) => !mayLeave() && e.preventDefault()}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}
        <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
          <form.AppField
            name='appliesTo'
            children={() => (
              <ChoiceCardsField
                legend='For'
                options={targets.map((value) => ({ value, title: TARGETS[value] }))}
                // One rule for each pair of products and place, so these stay after saving.
                disabled={locked || rule !== undefined}
                className='sm:grid-cols-3'
              />
            )}
          />
          <form.Subscribe selector={({ values }) => values.appliesTo}>
            {(target) =>
              target === 'category' ? (
                <form.AppField
                  name='category'
                  children={() => (
                    <RuleCategoryField
                      disabled={locked || rule !== undefined}
                      savedName={rule?.target_name}
                    />
                  )}
                />
              ) : (
                target === 'brand' && (
                  <form.AppField
                    name='brand'
                    children={() => <RuleBrandField disabled={locked || rule !== undefined} />}
                  />
                )
              )
            }
          </form.Subscribe>
          <form.AppField
            name='where'
            children={() => (
              <WhereField
                options={places}
                savedName={rule && ruleWhere(rule)}
                disabled={locked || rule !== undefined}
              />
            )}
          />
          <form.AppField
            name='method'
            children={() => (
              <ChoiceCardsField
                legend='Selling price'
                disabled={locked}
                options={[
                  {
                    value: 'markup',
                    title: 'Add to the buying cost',
                    hint: 'Without a buying cost the product is sold at MRP'
                  },
                  { value: 'off_mrp', title: 'Take off the MRP', hint: '0 means at MRP' }
                ]}
              />
            )}
          />
          <div className='grid gap-5 sm:grid-cols-2'>
            <form.Subscribe selector={({ values }) => values.method}>
              {(method) => (
                <form.AppField
                  name='percent'
                  children={(field) => (
                    <field.TextField
                      label={method === 'markup' ? 'Markup, %' : 'Off MRP, %'}
                      required
                      inputMode='decimal'
                      autoComplete='off'
                      maxLength={7}
                      placeholder='e.g. 12'
                      description={`0 to ${MAX_PERCENT[method]}`}
                    />
                  )}
                />
              )}
            </form.Subscribe>
            <form.AppField
              name='rounding'
              children={(field) => (
                <field.SelectField
                  label='Rounding'
                  disabled={locked}
                  options={Object.entries(ROUNDINGS).map(([value, label]) => ({ value, label }))}
                  description='Never above the MRP'
                />
              )}
            />
          </div>
        </fieldset>
        {!readOnly && (
          <form.Subscribe selector={({ values }) => values}>
            {(values) => (
              <RuleExamples
                ruleId={rule?.id}
                body={
                  ruleSchema.safeParse(values).success && readPercent(values.percent) !== null
                    ? toRuleBody(values, rule)
                    : null
                }
              />
            )}
          </form.Subscribe>
        )}
        {rule && (
          <p className='text-muted-foreground text-sm'>
            Last change {formatWhen(rule.changed_at)}
            {rule.changed_by_name && `, by ${rule.changed_by_name}`}
          </p>
        )}
        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <PanelActions
              label='See what changes'
              savingLabel='Checking…'
              saving={check.isPending}
              disabled={locked || (rule !== undefined && unchanged)}
              readOnly={readOnly}
              onCancel={() => mayLeave() && onClose()}
            />
          )}
        </form.Subscribe>
      </form>
      {asked && (
        <PreviewDialog
          name={`${titleOf(asked.body)}, ${priceTextInside(asked.body)}`}
          preview={asked.preview}
          saving={saving}
          onConfirm={() => void save(asked.body)}
          onCancel={() => setAsked(null)}
        />
      )}
    </>
  );

  /** A new rule has no name yet. */
  function titleOf(body: RuleBody) {
    if (rule) return ruleTitle(rule);
    const place = places.find(({ value }) => value === form.state.values.where)?.label ?? '';
    const what =
      body.applies_to === 'brand' ? form.state.values.brand?.name : TARGETS[body.applies_to];
    return body.applies_to === 'category' ? `This category, ${place}` : `${what}, ${place}`;
  }
}
