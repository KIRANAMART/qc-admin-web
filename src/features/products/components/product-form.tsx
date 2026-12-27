'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import {
  ChoiceCardsField,
  type Choice
} from '@/features/catalog-masters/shared/components/choice-cards-field';
import { FormNoticeBanner } from '@/features/catalog-masters/shared/components/form-notice';
import { useLeaveQuestion } from '@/features/catalog-masters/shared/hooks/use-leave-question';
import { CropDialog } from '@/features/media/components/crop-dialog';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { useAppForm } from '@/lib/form';
import { useCreateProduct } from '../api/use-create-product';
import { useUpdateProduct } from '../api/use-update-product';
import type { FormMasters } from '../hooks/use-form-masters';
import { useFormImages } from '../hooks/use-form-images';
import { useProductProblems } from '../hooks/use-product-problems';
import type { ProductFormTask } from '../form-task';
import { askedFor, type Asked } from '../lib/asked-attributes';
import { focusField, focusFirstProblem } from '../lib/focus-field';
import { hideText } from '../lib/format';
import { productGaps } from '../lib/gaps';
import { productHref, PRODUCTS_PATH } from '../lib/paths';
import { formField } from '../lib/server-fields';
import {
  copyToInput,
  emptyProduct,
  MAX_DESCRIPTION,
  productSchema,
  productToInput
} from '../schemas/product';
import type { ProductInput } from '../schemas/product';
import { sentRows, toProductBody } from '../schemas/product-body';
import type { Product, ProductAbilities, ProductStatus } from '../types';
import { AddBrandPanel, AddTaxClassPanel } from './add-master-panels';
import { AttributesSection } from './attributes-section';
import { BrandField } from './brand-field';
import { CategoryField } from './category-field';
import { ImageDialog } from './image-dialog';
import { ImagesSection } from './images-section';
import { LabelSection } from './label-section';
import { LibraryDialog } from './library-dialog';
import { NeededCard } from './needed-card';
import { PackSizesSection } from './pack-sizes-section';
import { ProductStatusBadge } from './product-status-badge';

const ACTIVE: Choice<ProductStatus> = {
  value: 'active',
  title: 'Active',
  hint: 'Stores and vendors can sell it'
};
/** A product that was on sale can't be a draft again. */
const NOT_SOLD_YET: Choice<ProductStatus>[] = [
  { value: 'draft', title: 'Draft', hint: 'Being prepared, nobody can buy it' },
  ACTIVE
];
const WAS_ON_SALE: Choice<ProductStatus>[] = [
  ACTIVE,
  { value: 'hidden', title: 'Hidden', hint: 'Off sale everywhere' }
];

/**
 * Add, edit and "Make a copy" share this one form (CAT-W2.2). Pass `product` to edit, `copyOf` to
 * start from another product. `task` gives it another job: approving a product request (CAT-W3.3).
 */
export function ProductForm({
  product,
  copyOf,
  task,
  masters: { categories, attributes },
  abilities,
  startAt,
  onReload
}: {
  product?: Product;
  copyOf?: Product;
  task?: ProductFormTask;
  masters: FormMasters;
  abilities: Pick<ProductAbilities, 'canCreateBrand' | 'canCreateTax'>;
  /** Backend name of the field that gets the focus, from "Still missing: ..." links. */
  startAt?: string | null;
  onReload?: () => void;
}) {
  const router = useRouter();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const [taskRuns, setTaskRuns] = useState(false);
  const saving = create.isPending || update.isPending || taskRuns;
  const formRef = useRef<HTMLFormElement>(null);
  const problems = useProductProblems(formRef, task?.takenLink);
  const locked = saving || problems.outdated || (task?.locked ?? false);
  const canBeDraft = !task && (!product || product.status === 'draft');

  const [panel, setPanel] = useState<'brand' | 'taxClass' | 'library' | null>(null);
  const [openImage, setOpenImage] = useState<string | null>(null);
  /** Values that wait for a yes, because the product goes off sale. */
  const [toHide, setToHide] = useState<ProductInput | null>(null);

  const askedIn = (category: string) => askedFor(attributes, categories, category);
  const [defaultValues] = useState(() =>
    task
      ? task.initial
      : product
        ? productToInput(product)
        : copyOf
          ? copyToInput(copyOf)
          : emptyProduct()
  );
  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: ({ value, formApi }) =>
        formApi.parseValuesWithSchema(productSchema(askedIn(value.category)))
    },
    onSubmitInvalid: () => focusFirstProblem(formRef.current),
    onSubmit: async ({ value }) => {
      if (product?.status === 'active' && value.productStatus === 'hidden') setToHide(value);
      else await send(value);
    }
  });
  const images = useFormImages(form);
  const uploading = images.uploads.busy;
  const { leave, question } = useLeaveQuestion({
    isDirty: () => !saving && !task?.locked && (uploading || !form.state.isDefaultValue),
    title: task?.leaveTitle,
    children:
      task?.leaveText ??
      `Your changes${product ? ` to ${product.name}` : ''} are lost. New images stay in the Media library.`
  });

  useEffect(() => {
    if (!startAt) return;
    const { values } = form.state;
    const rows = values.packSizes.map((_, index) => index);
    const name = formField(startAt, askedFor(attributes, categories, values.category), rows);
    if (name) focusField(name);
    // Only when the form opens.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(input: ProductInput) {
    const asked = askedIn(input.category);
    if (task) return runTask(task, input, asked);
    const body = toProductBody(input, asked);
    try {
      const saved = product
        ? await update.mutateAsync({ product, body })
        : await create.mutateAsync(body);
      const goesOnSale = saved.status === 'active' && product?.status !== 'active';
      toast.success(product ? 'Changes saved' : `${saved.name} added`, {
        description: goesOnSale ? 'On sale now where it has a price and stock.' : undefined
      });
      router.push(productHref(saved.number));
    } catch (error) {
      setToHide(null);
      problems.show(form, error, asked, sentRows(input));
    }
  }

  async function runTask(job: ProductFormTask, input: ProductInput, asked: Asked) {
    setTaskRuns(true);
    try {
      // It leaves the page, so the form stays locked.
      await job.save(input, asked);
    } catch (error) {
      setTaskRuns(false);
      if (!job.onError(error)) problems.show(form, error, asked, sentRows(input));
    }
  }

  function submit() {
    problems.clear(form);
    void form.handleSubmit();
  }

  const labels = task
    ? { submit: task.submitLabel, saving: task.savingLabel }
    : product
      ? { submit: 'Save changes', saving: 'Saving…' }
      : { submit: 'Create product', saving: 'Creating…' };

  return (
    <form.AppForm>
      <form
        ref={formRef}
        noValidate
        aria-label={task?.name ?? (product ? `Edit ${product.name}` : 'Add product')}
        className='flex max-w-6xl flex-col gap-6'
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {task?.banner}
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='product'
            // The question before leaving comes from useLeaveQuestion.
            onOpenOther={() => {}}
            onReload={() => onReload?.()}
          />
        )}
        <form.Subscribe
          selector={({ values, submissionAttempts }) =>
            submissionAttempts > 0 && values.productStatus === 'active'
              ? productGaps(values, askedIn(values.category)).length
              : 0
          }
        >
          {(missing) =>
            missing > 0 &&
            !problems.notice && (
              <NotReady
                missing={missing}
                before={task ? 'it can be approved' : 'customers can buy it'}
                then={task ? 'approve' : 'save'}
                onDraft={
                  canBeDraft && !locked && !uploading
                    ? () => {
                        form.setFieldValue('productStatus', 'draft');
                        submit();
                      }
                    : undefined
                }
              />
            )
          }
        </form.Subscribe>

        <form.Subscribe selector={({ values }) => values.category}>
          {(category) => {
            const asked = askedIn(category);
            return (
              // A disabled fieldset locks every input and button inside it.
              <fieldset disabled={locked} className='flex min-w-0 flex-col gap-6'>
                <div className='grid items-start gap-x-8 gap-y-6 lg:grid-cols-[1.9fr_1fr]'>
                  <div className='flex min-w-0 flex-col gap-5'>
                    <form.AppField name='productName'>
                      {(field) => (
                        <field.TextField
                          label='Name'
                          required
                          autoFocus={!startAt}
                          autoComplete='off'
                          maxLength={120}
                          placeholder='e.g. Amul Toned Milk'
                          description='With the brand, without the size'
                        />
                      )}
                    </form.AppField>
                    <div className='grid items-start gap-x-6 gap-y-5 sm:grid-cols-2'>
                      <form.AppField name='brand'>
                        {() => (
                          <BrandField
                            disabled={locked}
                            unknown={task?.unknownBrand}
                            onAdd={abilities.canCreateBrand ? () => setPanel('brand') : undefined}
                          />
                        )}
                      </form.AppField>
                      <form.AppField name='category'>
                        {() => (
                          <CategoryField
                            categories={categories}
                            disabled={locked}
                            onPicked={(id) => {
                              // Medicines are never sold loose.
                              if (askedIn(id).medicine && !product) {
                                form.setFieldValue('soldAs', 'packed');
                              }
                            }}
                          />
                        )}
                      </form.AppField>
                    </div>
                    <form.AppField name='description'>
                      {(field) => (
                        <field.TextareaField
                          label='Description'
                          rows={3}
                          maxLength={MAX_DESCRIPTION}
                          placeholder='What is it, and what is it good for?'
                          description={`${field.state.value.length.toLocaleString('en-IN')} of ${MAX_DESCRIPTION.toLocaleString('en-IN')}`}
                        />
                      )}
                    </form.AppField>
                    {asked.medicine && (
                      <form.AppField name='noPrescription'>
                        {(field) => (
                          <field.CheckboxField
                            label='No prescription needed'
                            disabled={locked}
                            description='A pharmacist has checked that it may be sold without one. Prescription medicines are not allowed here.'
                          />
                        )}
                      </form.AppField>
                    )}
                  </div>
                  <div className='flex min-w-0 flex-col gap-5'>
                    {task ? (
                      <div className='flex flex-col items-start gap-1.5 text-sm'>
                        <span className='font-medium'>Status</span>
                        <ProductStatusBadge status='active' />
                        <span className='text-muted-foreground'>{task.statusText}</span>
                      </div>
                    ) : (
                      <form.AppField name='productStatus'>
                        {() => (
                          <ChoiceCardsField
                            legend='Status'
                            options={canBeDraft ? NOT_SOLD_YET : WAS_ON_SALE}
                            disabled={locked}
                          />
                        )}
                      </form.AppField>
                    )}
                    <NeededCard asked={asked} />
                  </div>
                </div>

                <PackSizesSection
                  asked={asked.packSize}
                  medicine={asked.medicine}
                  // The vendor's sizes come with "Packed" or "Loose".
                  isNew={!product && !task}
                  locked={locked}
                />
                <ImagesSection
                  images={images}
                  asked={asked.packSize}
                  locked={locked}
                  dropDisabled={
                    panel !== null || openImage !== null || images.crops.current !== null
                  }
                  onOpen={setOpenImage}
                  onLibrary={() => setPanel('library')}
                />
                <AttributesSection
                  asked={asked.product}
                  locked={locked}
                  onAddTaxClass={abilities.canCreateTax ? () => setPanel('taxClass') : undefined}
                />
                <form.Subscribe selector={({ values }) => values.soldAs}>
                  {(soldAs) =>
                    soldAs === 'packed' && <LabelSection asked={asked} locked={locked} />
                  }
                </form.Subscribe>
              </fieldset>
            );
          }}
        </form.Subscribe>

        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <div className='bg-background sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t py-4'>
              <Button
                type='submit'
                loading={saving}
                disabled={locked || uploading || (product !== undefined && unchanged)}
              >
                {saving ? labels.saving : labels.submit}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() =>
                  leave(task?.cancelHref ?? (product ? productHref(product.number) : PRODUCTS_PATH))
                }
              >
                Cancel
              </Button>
              {uploading && (
                <span role='status' className='text-muted-foreground text-sm'>
                  Waiting for the images to finish uploading.
                </span>
              )}
            </div>
          )}
        </form.Subscribe>
      </form>

      {/* Outside the form: a submit in a panel would also reach the form around it. */}
      <form.Subscribe selector={({ values }) => values.category}>
        {(category) => (
          <ImageDialog
            // The crop tool takes its place and gives it back.
            imageId={images.crops.current ? null : openImage}
            previews={images.previews}
            asked={askedIn(category).packSize}
            canCrop={task?.canCrop}
            onCrop={images.crops.open}
            onClose={() => setOpenImage(null)}
          />
        )}
      </form.Subscribe>
      <CropDialog
        imageId={images.crops.current}
        left={images.crops.left}
        onSkipAll={images.crops.skipAll}
        onClose={(changed) => {
          if (changed) images.changed(changed);
          images.crops.next();
        }}
      />
      <form.Subscribe selector={({ values }) => values.images}>
        {(current) => (
          <LibraryDialog
            open={panel === 'library'}
            room={images.room()}
            used={current.map(({ image }) => image.id)}
            onAdd={images.addFromLibrary}
            onClose={() => setPanel(null)}
          />
        )}
      </form.Subscribe>
      {abilities.canCreateBrand && (
        <AddBrandPanel
          open={panel === 'brand'}
          name={task?.unknownBrand ?? undefined}
          onAdded={(brand) => form.setFieldValue('brand', brand)}
          onClose={() => setPanel(null)}
        />
      )}
      {abilities.canCreateTax && (
        <AddTaxClassPanel
          open={panel === 'taxClass'}
          onAdded={(taxClass) => form.setFieldValue('taxClass', taxClass)}
          onClose={() => setPanel(null)}
        />
      )}
      {product && (
        <ConfirmDialog
          open={toHide !== null}
          title={`Hide ${product.name}?`}
          confirmLabel='Hide product'
          destructive
          saving={saving}
          onConfirm={() => toHide && void send(toHide)}
          onCancel={() => setToHide(null)}
        >
          {hideText(product.pack_sizes.length)}
        </ConfirmDialog>
      )}
      {question}
    </form.AppForm>
  );
}

function NotReady({
  missing,
  before,
  then,
  onDraft
}: {
  missing: number;
  /** What has to wait: "customers can buy it". */
  before: string;
  /** save, approve */
  then: string;
  onDraft?: () => void;
}) {
  return (
    <AuthBanner tone='error'>
      <p>
        <strong>
          {missing === 1 ? '1 thing is' : `${missing} things are`} missing before {before}.
        </strong>{' '}
        {onDraft ? (
          <>
            Fill {missing === 1 ? 'it' : 'them'} in, or{' '}
            <button type='button' className='font-medium underline' onClick={onDraft}>
              save it as a draft
            </button>
            .
          </>
        ) : (
          `Fill ${missing === 1 ? 'it' : 'them'} in to ${then}.`
        )}
      </p>
    </AuthBanner>
  );
}
