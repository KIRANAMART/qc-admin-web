'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { PRODUCT_LABELS } from '@/features/vendor-applications/lib/labels';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { useIsUploadingImage } from '../../shared/api/use-upload-image';
import { ChoiceCardsField, type Choice } from '../../shared/components/choice-cards-field';
import { FormNoticeBanner } from '../../shared/components/form-notice';
import { ImageField } from '../../shared/components/image-field';
import { UsedByCard } from '../../shared/components/used-by-card';
import { useSaveProblems } from '../../shared/hooks/use-save-problems';
import { leaveGuard } from '../../shared/lib/leave-guard';
import type { CatalogStatus } from '../../shared/types';
import { useCreateCategory } from '../api/use-create-category';
import { useUpdateCategory } from '../api/use-update-category';
import { hideText, subCategoriesCount, toSlug } from '../lib/format';
import { openBranches } from '../lib/open-branches';
import { CATEGORIES_PATH, editCategoryHref } from '../lib/paths';
import { canHaveChildren, childrenOf, MAIN, parentOptions } from '../lib/tree';
import {
  categorySchema,
  categoryToInput,
  emptyCategory,
  PRODUCT_GROUPS,
  SERVER_FIELDS,
  type CategoryInput
} from '../schemas/category';
import type { Category } from '../types';
import { FoodField } from './food-field';

const GROUPS = PRODUCT_GROUPS.map((value) => ({ value, label: PRODUCT_LABELS[value] }));
const STATUSES: Choice<CatalogStatus>[] = [
  { value: 'active', title: 'Active', hint: 'Customers see it' },
  { value: 'hidden', title: 'Hidden', hint: 'Staff only, also hides everything below it' }
];

/** Add and edit share this one form (CAT-W1.1). Pass `category` to edit. */
export function CategoryForm({
  categories,
  category,
  parentId,
  canEdit,
  canViewHistory = false,
  onReload
}: {
  /** The whole tree, for the parent list. */
  categories: Category[];
  category?: Category;
  /** Add only: the parent from "Add sub-category". */
  parentId?: string;
  /** May open the category that already uses a name. */
  canEdit: boolean;
  canViewHistory?: boolean;
  onReload?: () => void;
}) {
  const router = useRouter();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const saving = create.isPending || update.isPending;
  const uploading = useIsUploadingImage();
  const formRef = useRef<HTMLFormElement>(null);
  /** Values that wait for "Hide category" in the dialog. */
  const [toConfirm, setToConfirm] = useState<CategoryInput | null>(null);
  /** The web address follows the name until someone types in it. */
  const [ownSlug, setOwnSlug] = useState(false);
  const problems = useSaveProblems<keyof CategoryInput>({
    formRef,
    fields: SERVER_FIELDS,
    codes: {
      CATEGORY_HAS_PRODUCTS: 'parentId',
      CATEGORY_TOO_DEEP: 'parentId',
      CATEGORY_USED_BY_ATTRIBUTES: 'parentId',
      // A sub-category has no group of its own: there the new parent brings another one.
      CATEGORY_GROUP_LOCKED: category?.parent_id === null ? 'productGroup' : 'parentId'
    }
  });
  const locked = saving || problems.outdated;

  const [defaultValues] = useState(() => {
    if (category) return categoryToInput(category);
    const parent = categories.find(({ id }) => id === parentId);
    return emptyCategory(parent && canHaveChildren(parent) ? parent.id : MAIN);
  });

  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: categorySchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const hides = category?.status === 'active' && value.status === 'hidden';
      if (hides && category.products > 0) setToConfirm(value);
      else await send(value);
    }
  });

  async function send(input: CategoryInput) {
    try {
      const saved = category
        ? await update.mutateAsync({ category, input })
        : await create.mutateAsync(input);
      toast.success(category ? 'Changes saved' : `${saved.name} added`);
      // So the category is visible in the tree.
      const parent = categories.find(({ id }) => id === saved.parent_id);
      openBranches([parent?.parent_id, parent?.id].filter((id) => typeof id === 'string'));
      router.push(CATEGORIES_PATH);
    } catch (error) {
      setToConfirm(null);
      problems.show(form, error);
      if (error instanceof ApiError) linkTaken(error, input);
    }
  }

  /** "Open Toned milk" when the name or address belongs to a category that still exists. */
  function linkTaken(error: ApiError, input: CategoryInput) {
    const { name, slug } = error.fieldErrors;
    const taken = [...(name ?? []), ...(slug ?? [])].some((text) => /already|taken/.test(text));
    if (!taken) return;
    const siblings = childrenOf(categories, input.parentId === MAIN ? null : input.parentId);
    const other =
      siblings.find((sibling) => sibling.name.toLowerCase() === input.name.trim().toLowerCase()) ??
      categories.find((one) => one.slug === input.slug.trim());
    problems.setNotice({
      kind: 'taken',
      text: other ? 'This category already exists.' : 'Pick another name or web address.',
      other: other && canEdit ? { name: other.name, href: editCategoryHref(other.id) } : undefined
    });
  }

  const { mayLeave, guardLink } = leaveGuard(() => form.state.isDefaultValue);

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={category ? `Edit ${category.name}` : 'Add category'}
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
            what='category'
            onOpenOther={guardLink}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}

        <div className='grid items-start gap-x-8 gap-y-6 lg:grid-cols-[1.3fr_1fr]'>
          {/* A disabled fieldset locks every input and button inside it. */}
          <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
            <form.AppField
              name='name'
              listeners={{
                onChange: ({ value }) => {
                  if (!category && !ownSlug) form.setFieldValue('slug', toSlug(value));
                }
              }}
              children={(field) => (
                <field.TextField
                  label='Name'
                  required
                  autoFocus
                  autoComplete='off'
                  maxLength={60}
                  placeholder='e.g. Fruits and vegetables'
                  description='As customers see it'
                />
              )}
            />
            <form.AppField
              name='parentId'
              children={(field) => (
                <field.ComboboxField
                  label='Parent category'
                  required
                  options={parentOptions(categories, category)}
                  disabled={locked}
                  placeholder='Pick a parent'
                  searchPlaceholder='Search categories'
                  emptyMessage='No category found.'
                  description='None makes it a main category. Up to 3 levels'
                />
              )}
            />
            <form.Subscribe selector={({ values }) => [values.parentId, values.productGroup]}>
              {([parent, group]) =>
                parent === MAIN && (
                  <>
                    <form.AppField
                      name='productGroup'
                      children={(field) => (
                        <field.SelectField
                          label='Product group'
                          required
                          options={GROUPS}
                          disabled={locked}
                          placeholder='Pick a group'
                          description='Decides which vendors may sell here. Sub-categories follow it'
                        />
                      )}
                    />
                    <form.AppField
                      name='food'
                      children={() => (
                        <FoodField isMedicine={group === 'basic_medicines'} disabled={locked} />
                      )}
                    />
                  </>
                )
              }
            </form.Subscribe>
            <form.AppField
              name='slug'
              listeners={{
                onChange: ({ value }) => {
                  // Emptied: it follows the name again. The value set above is not typed.
                  if (value !== toSlug(form.state.values.name)) setOwnSlug(value !== '');
                }
              }}
              children={(field) => (
                <field.TextField
                  label='Web address'
                  required
                  autoComplete='off'
                  maxLength={80}
                  disabled={category !== undefined}
                  placeholder='fruits-and-vegetables'
                  description={
                    category
                      ? 'Locked, customers may have saved the link'
                      : "Made from the name. Can't change after you create it"
                  }
                />
              )}
            />
            <form.AppField
              name='status'
              children={() => (
                <ChoiceCardsField
                  legend='Status'
                  options={STATUSES}
                  disabled={locked}
                  className='sm:grid-cols-2'
                />
              )}
            />
          </fieldset>

          <div className='flex min-w-0 flex-col gap-5'>
            <fieldset disabled={locked} className='min-w-0'>
              <form.AppField
                name='image'
                children={() => <ImageField label='Image' usedFor='category' disabled={locked} />}
              />
            </fieldset>
            <form.Subscribe selector={({ values }) => values}>
              {(values) => <WhereCard categories={categories} input={values} />}
            </form.Subscribe>
            {category && (
              <UsedByCard
                title='Inside'
                rows={[
                  ['Products', category.products.toLocaleString('en-IN')],
                  [
                    'Below it',
                    category.sub_categories > 0
                      ? subCategoriesCount(category.sub_categories)
                      : 'None'
                  ]
                ]}
                record={category}
                canViewHistory={canViewHistory}
                onLeave={guardLink}
              />
            )}
          </div>
        </div>

        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
              <Button
                type='submit'
                loading={saving}
                disabled={locked || uploading || (category !== undefined && unchanged)}
              >
                {category
                  ? saving
                    ? 'Saving…'
                    : 'Save changes'
                  : saving
                    ? 'Creating…'
                    : 'Create category'}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() => mayLeave() && router.push(CATEGORIES_PATH)}
              >
                Cancel
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>

      {category && (
        <ConfirmDialog
          open={toConfirm !== null}
          title={`Hide ${category.name}?`}
          confirmLabel='Hide category'
          destructive
          saving={saving}
          onConfirm={() => toConfirm && void send(toConfirm)}
          onCancel={() => setToConfirm(null)}
        >
          {hideText(category)}
        </ConfirmDialog>
      )}
    </>
  );
}

/** The place in the shop, as it will be after saving. */
function WhereCard({ categories, input }: { categories: Category[]; input: CategoryInput }) {
  const parent = categories.find(({ id }) => id === input.parentId);
  const path = ['KiranaMart', ...(parent?.path ?? []), input.name.trim() || 'New category'];
  return (
    <InfoCard title='Where customers find it'>
      <p className='text-sm break-words'>{path.join(' › ')}</p>
      <p className='text-muted-foreground mt-1 text-xs break-all'>
        /category/{input.slug || 'fruits-and-vegetables'}
      </p>
    </InfoCard>
  );
}
