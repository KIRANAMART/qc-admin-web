'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { useIsUploadingImage } from '../../shared/api/use-upload-image';
import { ChoiceCardsField, type Choice } from '../../shared/components/choice-cards-field';
import { FormNoticeBanner } from '../../shared/components/form-notice';
import { ImageField } from '../../shared/components/image-field';
import { UsedByCard } from '../../shared/components/used-by-card';
import { usePanelGuard } from '../../shared/hooks/use-panel-guard';
import { useSaveProblems } from '../../shared/hooks/use-save-problems';
import { findTaken } from '../../shared/lib/find-taken';
import { leaveGuard } from '../../shared/lib/leave-guard';
import type { CatalogStatus } from '../../shared/types';
import { searchBrands } from '../api/search-brands';
import { useCreateBrand } from '../api/use-create-brand';
import { useUpdateBrand } from '../api/use-update-brand';
import { hideText } from '../lib/format';
import { BRANDS_PATH, editBrandHref } from '../lib/paths';
import { isStricter } from '../lib/price-rule';
import {
  brandSchema,
  brandToInput,
  emptyBrand,
  SERVER_FIELDS,
  toBrandBody,
  type BrandInput
} from '../schemas/brand';
import type { Brand, PriceRule } from '../types';

const RULES: Choice<PriceRule>[] = [
  { value: 'up_to_mrp', title: 'Up to MRP', hint: 'Any price, never above MRP' },
  { value: 'mrp_only', title: 'MRP only', hint: 'No discount on this brand' },
  {
    value: 'max_discount',
    title: 'Discount up to a limit',
    hint: 'The brand allows only a small discount'
  }
];
const STATUSES: Choice<CatalogStatus>[] = [
  { value: 'active', title: 'Active', hint: 'Its products can be bought' },
  { value: 'hidden', title: 'Hidden', hint: 'Also hides its products' }
];

/** What needs a yes before saving. */
interface Question {
  input: BrandInput;
  hides: boolean;
  stricter: boolean;
}

/** Add and edit share this one form (CAT-W1.2). Pass `brand` to edit. */
export function BrandForm({
  brand,
  startName = '',
  canEdit,
  canViewHistory = false,
  onReload,
  onSaved,
  onCancel
}: {
  brand?: Brand;
  /** Name of a new brand that is known already. */
  startName?: string;
  /** May open the brand that already uses a name. */
  canEdit: boolean;
  canViewHistory?: boolean;
  onReload?: () => void;
  /** In a side panel (product form, KAN-375) the form doesn't go back to the brands list. */
  onSaved?: (brand: Brand) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const create = useCreateBrand();
  const update = useUpdateBrand();
  const saving = create.isPending || update.isPending;
  const uploading = useIsUploadingImage();
  const formRef = useRef<HTMLFormElement>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const problems = useSaveProblems<keyof BrandInput>({ formRef, fields: SERVER_FIELDS });
  const locked = saving || problems.outdated;

  const [defaultValues] = useState(() =>
    brand ? brandToInput(brand) : { ...emptyBrand, name: startName }
  );
  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: brandSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const hides = brand?.status === 'active' && value.status === 'hidden';
      const stricter = brand !== undefined && isStricter(toBrandBody(value), brand);
      if (brand && brand.products > 0 && (hides || stricter)) {
        setQuestion({ input: value, hides, stricter });
      } else await send(value);
    }
  });
  const { mayLeave, guardLink } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !form.state.isSubmitting && mayLeave());

  async function send(input: BrandInput) {
    try {
      const saved = brand
        ? await update.mutateAsync({ brand, input })
        : await create.mutateAsync(input);
      toast.success(brand ? 'Changes saved' : `${saved.name} added`);
      if (onSaved) onSaved(saved);
      else router.push(BRANDS_PATH);
    } catch (error) {
      setQuestion(null);
      problems.show(form, error);
      if (!(error instanceof ApiError)) return;
      const other = await findTaken(
        error.fieldErrors.name,
        /^(.+) is already in the list/,
        searchBrands
      );
      if (other && canEdit) {
        problems.setNotice({
          kind: 'taken',
          text: `${other.name} is already in the list.`,
          other: { name: other.name, href: editBrandHref(other.id) }
        });
      }
    }
  }

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={brand ? `Edit ${brand.name}` : 'Add brand'}
        className='flex max-w-5xl flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='brand'
            onOpenOther={guardLink}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}

        <div className='grid items-start gap-x-8 gap-y-6 lg:grid-cols-[1.3fr_1fr]'>
          {/* A disabled fieldset locks every input and button inside it. */}
          <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
            <form.AppField
              name='name'
              children={(field) => (
                <field.TextField
                  label='Name'
                  required
                  autoFocus
                  autoComplete='off'
                  maxLength={60}
                  placeholder='e.g. Amul'
                  description='As printed on the pack'
                />
              )}
            />
            <form.AppField
              name='priceRule'
              children={() => (
                <ChoiceCardsField legend='Selling price' options={RULES} disabled={locked} />
              )}
            />
            <form.Subscribe selector={({ values }) => values.priceRule}>
              {(rule) =>
                rule === 'max_discount' && (
                  <form.AppField
                    name='maxDiscount'
                    children={(field) => (
                      <field.TextField
                        label='Highest discount'
                        required
                        type='number'
                        inputMode='numeric'
                        min={1}
                        max={90}
                        step={1}
                        placeholder='10'
                        className='w-28'
                        description='% below MRP, 1 to 90'
                      />
                    )}
                  />
                )
              }
            </form.Subscribe>
          </fieldset>

          <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
            <form.AppField
              name='logo'
              children={() => <ImageField label='Logo' usedFor='brand' disabled={locked} />}
            />
            <form.AppField
              name='registered'
              children={(field) => (
                <field.CheckboxField
                  label='Registered brand'
                  disabled={locked}
                  description="Tick after checking the trademark. For staff only, customers don't see it."
                />
              )}
            />
            <form.AppField
              name='status'
              children={() => (
                <ChoiceCardsField legend='Status' options={STATUSES} disabled={locked} />
              )}
            />
            {brand && (
              <UsedByCard
                title='Used by'
                rows={[['Products', brand.products.toLocaleString('en-IN')]]}
                record={brand}
                canViewHistory={canViewHistory}
                onLeave={guardLink}
              />
            )}
          </fieldset>
        </div>

        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
              <Button
                type='submit'
                loading={saving}
                disabled={locked || uploading || (brand !== undefined && unchanged)}
              >
                {brand
                  ? saving
                    ? 'Saving…'
                    : 'Save changes'
                  : saving
                    ? 'Creating…'
                    : 'Create brand'}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() => {
                  if (!mayLeave()) return;
                  if (onCancel) onCancel();
                  else router.push(BRANDS_PATH);
                }}
              >
                Cancel
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>

      {brand && (
        <ConfirmDialog
          open={question !== null}
          title={question ? questionTitle(brand, question) : ''}
          confirmLabel={question?.hides ? 'Hide brand' : 'Save rule'}
          destructive={question?.hides}
          saving={saving}
          onConfirm={() => question && void send(question.input)}
          onCancel={() => setQuestion(null)}
        >
          {question?.hides && <span className='block'>{hideText(brand)}</span>}
          {question?.stricter && (
            <span className='mt-2 block first:mt-0'>
              Prices that give more discount today stay as they are until someone edits them. New
              prices must follow the rule.
            </span>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

function questionTitle({ name }: Brand, { input, hides }: Question): string {
  if (hides) return `Hide ${name}?`;
  return input.priceRule === 'mrp_only'
    ? `Sell ${name} at MRP only?`
    : `Allow at most ${input.maxDiscount}% discount on ${name}?`;
}
