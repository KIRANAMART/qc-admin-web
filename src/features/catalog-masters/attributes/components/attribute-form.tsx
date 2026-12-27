'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { ChoiceCardsField, type Choice } from '../../shared/components/choice-cards-field';
import { FormNoticeBanner } from '../../shared/components/form-notice';
import { PanelActions } from '../../shared/components/panel-actions';
import { UsedByCard } from '../../shared/components/used-by-card';
import { usePanelGuard } from '../../shared/hooks/use-panel-guard';
import { useSaveProblems } from '../../shared/hooks/use-save-problems';
import { countOf } from '../../shared/lib/format';
import { leaveGuard } from '../../shared/lib/leave-guard';
import { useCreateAttribute } from '../api/use-create-attribute';
import { useUpdateAttribute } from '../api/use-update-attribute';
import { OWNER_LABELS, TYPE_LABELS } from '../lib/format';
import { attributeHref } from '../lib/url-state';
import {
  attributeSchema,
  attributeToInput,
  emptyAttribute,
  OWN_TYPES,
  SERVER_FIELDS,
  type AttributeInput
} from '../schemas/attribute';
import type { Attribute } from '../types';
import { CategoriesField } from './categories-field';
import { ValuesField } from './values-field';

const TYPES = OWN_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] }));
const OWNERS = (['product', 'pack_size'] as const).map((value) => ({
  value,
  label: OWNER_LABELS[value]
}));
const USES: Choice<AttributeInput['usedIn']>[] = [
  { value: 'main_categories', title: 'Only some', hint: 'Pick them below' },
  { value: 'all_categories', title: 'All categories', hint: 'Every product form asks for it' }
];

/** Add and edit share this one form (CAT-W1.3). Pass `attribute` to edit or only look at it. */
export function AttributeForm({
  attribute,
  others,
  readOnly = false,
  canViewHistory = false,
  onReload,
  onClose
}: {
  attribute?: Attribute;
  /** The whole list, to link to the one that already has a name. */
  others: Attribute[];
  readOnly?: boolean;
  canViewHistory?: boolean;
  onReload?: () => void;
  onClose: () => void;
}) {
  const create = useCreateAttribute();
  const update = useUpdateAttribute();
  const saving = create.isPending || update.isPending;
  const formRef = useRef<HTMLFormElement>(null);
  /** Values that wait for a yes, because products without an answer can't be saved any more. */
  const [toConfirm, setToConfirm] = useState<AttributeInput | null>(null);
  const problems = useSaveProblems<keyof AttributeInput>({
    formRef,
    fields: SERVER_FIELDS,
    codes: { ATTRIBUTE_VALUE_IN_USE: 'values', ATTRIBUTE_LIMIT_REACHED: null }
  });
  const locked = readOnly || saving || problems.outdated;
  const missing = attribute?.products_without_answer ?? 0;

  const [defaultValues] = useState(() =>
    attribute ? attributeToInput(attribute) : emptyAttribute()
  );
  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: attributeSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      if (attribute && !attribute.required && value.required && missing > 0) setToConfirm(value);
      else await send(value);
    }
  });
  const { mayLeave, guardLink } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !form.state.isSubmitting && mayLeave());

  async function send(input: AttributeInput) {
    try {
      const saved = attribute
        ? await update.mutateAsync({ attribute, input })
        : await create.mutateAsync(input);
      toast.success(attribute ? 'Changes saved' : `${saved.name} added`);
      onClose();
    } catch (error) {
      setToConfirm(null);
      problems.show(form, error);
      if (!(error instanceof ApiError) || !error.fieldErrors.name) return;
      const name = input.name.trim().toLowerCase();
      const other = others.find(
        (one) => one.id !== attribute?.id && one.name.toLowerCase() === name
      );
      if (other) {
        problems.setNotice({
          kind: 'taken',
          text: `${other.name} is already in the list.`,
          other: { name: other.name, href: attributeHref(other.code) }
        });
      }
    }
  }

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={attribute ? attribute.name : 'Add attribute'}
        className='flex flex-1 flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='attribute'
            onOpenOther={guardLink}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}
        {/* A disabled fieldset locks every input and button inside it. */}
        <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField
                label='Name'
                required
                autoFocus={!readOnly}
                autoComplete='off'
                maxLength={40}
                placeholder='e.g. Flavour'
                description='As customers see it on the product page'
              />
            )}
          />
          <div className='grid gap-5 sm:grid-cols-2'>
            <form.AppField
              name='type'
              children={(field) => (
                <field.SelectField
                  label='Answer'
                  required
                  options={TYPES}
                  disabled={locked || attribute !== undefined}
                  description={attribute ? 'Locked after create' : 'What staff fill in'}
                />
              )}
            />
            <form.AppField
              name='belongsTo'
              children={(field) => (
                <field.SelectField
                  label='Belongs to'
                  required
                  options={OWNERS}
                  disabled={locked || attribute !== undefined}
                  description={
                    attribute ? 'Locked after create' : 'Each pack size, if sizes can differ'
                  }
                />
              )}
            />
          </div>
          <form.AppField
            name='usedIn'
            children={() => (
              <ChoiceCardsField
                legend='Used in'
                options={USES}
                disabled={locked}
                className='sm:grid-cols-2'
              />
            )}
          />
          <form.Subscribe selector={({ values }) => values.usedIn}>
            {(usedIn) =>
              usedIn === 'main_categories' && (
                <form.AppField
                  name='categoryIds'
                  children={() => (
                    <CategoriesField saved={attribute?.categories ?? []} disabled={locked} />
                  )}
                />
              )
            }
          </form.Subscribe>
          <form.Subscribe selector={({ values }) => values.type}>
            {(type) =>
              type === 'choice' && (
                <form.AppField name='values' children={() => <ValuesField disabled={locked} />} />
              )
            }
          </form.Subscribe>
          <form.AppField
            name='required'
            children={(field) => (
              <field.CheckboxField
                label='Must be filled for every product'
                disabled={locked}
                description='A product can only be saved with an answer'
              />
            )}
          />
        </fieldset>
        {attribute && (
          <UsedByCard
            title='Used by'
            rows={[['Products', attribute.products.toLocaleString('en-IN')]]}
            record={attribute}
            canViewHistory={canViewHistory}
            onLeave={guardLink}
          />
        )}
        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <PanelActions
              label={attribute ? 'Save changes' : 'Create attribute'}
              savingLabel={attribute ? 'Saving…' : 'Creating…'}
              saving={saving}
              disabled={locked || (attribute !== undefined && unchanged)}
              readOnly={readOnly}
              onCancel={() => mayLeave() && onClose()}
            />
          )}
        </form.Subscribe>
      </form>
      {attribute && (
        <ConfirmDialog
          open={toConfirm !== null}
          title={`Make ${attribute.name} a must?`}
          confirmLabel='Save attribute'
          saving={saving}
          onConfirm={() => toConfirm && void send(toConfirm)}
          onCancel={() => setToConfirm(null)}
        >
          <strong>{countOf(missing, 'product')}</strong> {missing === 1 ? 'has' : 'have'} no answer
          yet. They stay on sale, but nobody can save changes to them until it is filled.
        </ConfirmDialog>
      )}
    </>
  );
}
