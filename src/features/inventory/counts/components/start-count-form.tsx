'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import {
  ChoiceCardsField,
  type Choice
} from '@/features/catalog-masters/shared/components/choice-cards-field';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { useAppForm } from '@/lib/form';
import { countHref } from '../../shared/lib/paths';
import type { CountScope, InventoryAbilities, Store } from '../../types';
import { useCountSize } from '../api/use-count-size';
import { useCreateCount } from '../api/use-create-count';
import { isChosen, startSchema, toChoice, type StartInput } from '../schemas/start';
import { CategoriesField } from './categories-field';
import { CountSizeNote } from './count-size-note';
import { ProductsField } from './products-field';

const SCOPES: Choice<CountScope>[] = [
  { value: 'store', title: 'Whole store', hint: 'Everything the store keeps' },
  { value: 'categories', title: 'One or more categories', hint: 'Good for a daily count' },
  { value: 'products', title: 'Chosen products', hint: 'For example after a complaint' }
];

export function StartCountForm({
  store,
  abilities,
  onClose
}: {
  store: Store;
  abilities: InventoryAbilities;
  onClose: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const create = useCreateCount();
  // The names of the categories come from the catalog, which not every role may open.
  const scopes = abilities.canViewCategories
    ? SCOPES
    : SCOPES.filter(({ value }) => value !== 'categories');
  const [defaultValues] = useState<StartInput>(() => ({
    scope: abilities.canViewCategories ? 'categories' : 'products',
    categories: [],
    products: []
  }));
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: startSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => start(value)
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  const input = useSelector(form.store, ({ values }) => values);
  const choice = toChoice(store.id, input);
  const chosen = isChosen(choice);
  const size = useCountSize(choice, chosen);
  const shown = chosen && !size.isPlaceholderData ? size.data : undefined;
  const refused =
    shown !== undefined &&
    (shown.overlap !== null || shown.products === 0 || shown.open_counts >= shown.max_open_counts);
  const [leaving, setLeaving] = useState(false);
  const locked = create.isPending || leaving;
  usePanelGuard(() => !locked && mayLeave());

  async function start(value: StartInput) {
    setProblem(null);
    const { storeId, scope, categoryIds, packSizeIds } = toChoice(store.id, value);
    try {
      const { number } = await create.mutateAsync({
        store_id: storeId,
        scope,
        ...(scope === 'categories' ? { category_ids: categoryIds } : {}),
        ...(scope === 'products' ? { pack_size_ids: packSizeIds } : {})
      });
      setLeaving(true);
      router.push(countHref(number));
    } catch (error) {
      setProblem(toProblem(error, 'The count did not start. Try again.'));
      // Somebody else may have started one with the same products.
      void size.refetch();
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label='Start a count'
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <p className='text-sm'>{storeName(store)}</p>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
        <form.AppField name='scope'>
          {() => (
            <ChoiceCardsField
              legend='What do you count?'
              options={scopes}
              disabled={locked}
              required
            />
          )}
        </form.AppField>
        {input.scope === 'categories' && (
          <form.AppField name='categories'>
            {() => <CategoriesField disabled={locked} />}
          </form.AppField>
        )}
        {input.scope === 'products' && (
          <form.AppField name='products'>
            {() => <ProductsField storeId={store.id} disabled={locked} />}
          </form.AppField>
        )}
      </fieldset>
      {shown && <CountSizeNote size={shown} />}
      {input.scope === 'store' && (
        <AuthBanner tone='info'>
          <p>
            <strong>Best at night or when the store is closed.</strong> Orders can go on, but
            shelves are easier to count when nobody packs.
          </p>
        </AuthBanner>
      )}
      <p className='text-muted-foreground text-sm'>
        The people who count don&apos;t see how many there should be. That way they really count.
      </p>
      <PanelActions
        label='Start counting'
        savingLabel='Starting…'
        saving={locked}
        disabled={locked || refused}
        readOnly={false}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );
}
