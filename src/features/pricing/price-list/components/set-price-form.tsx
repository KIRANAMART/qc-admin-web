'use client';

import { revalidateLogic } from '@tanstack/react-form';
import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { Button, FieldError, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { refuseField, clearRefusal } from '@/features/catalog-masters/shared/lib/refuse-field';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { productHref } from '@/features/products/lib/paths';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { mrpWord, packSizeName, storeName } from '../../shared/lib/pack-size';
import { newRuleHref } from '../../shared/lib/paths';
import { PackSizePicture } from '../../shared/components/pack-size-cell';
import { offText } from '../../shared/lib/percent-off';
import { readRupees } from '../../shared/schemas/rupees';
import type { PackSizePrices, PricingAbilities, SetPriceBody } from '../../types';
import { useSetPrice } from '../api/use-set-price';
import { useUndoPrice } from '../api/use-undo-price';
import { changesText, costText, isUnusual, moveText } from '../lib/price-text';
import { undoSteps } from '../lib/undo';
import {
  alsoStores,
  isMrpOnly,
  NOTE_MAX,
  setPriceSchema,
  toSetPriceBody,
  toSetPriceInput,
  type SetPriceInput
} from '../schemas/set-price';
import { BackToRuleDialog } from './back-to-rule-dialog';
import { StoreChecks } from './store-checks';

type Notice = { kind: 'conflict'; text: string } | ({ kind: 'problem' } & Problem);

/** Codes whose message belongs under the price. */
const PRICE_CODES = new Set(['PRICE_ABOVE_MRP', 'PRICE_BELOW_LIMIT', 'PRICE_WITHOUT_MRP']);

/** Price by hand and buying cost. The price of the rule is one click away. */
export function SetPriceForm({
  loaded,
  storeId,
  abilities,
  onReload,
  onClose
}: {
  loaded: PackSizePrices;
  storeId: string;
  abilities: PricingAbilities;
  /** The prices of now, or null when they can't be loaded. */
  onReload: () => Promise<PackSizePrices | null>;
  onClose: () => void;
}) {
  // What the price was when it was looked at. It only moves on when the person says so.
  const [base, setBase] = useState(loaded);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Waits for "yes, that is right". */
  const [unusual, setUnusual] = useState<SetPriceBody | null>(null);
  const [toRule, setToRule] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const checksId = useId();
  const save = useSetPrice(base.pack_size.id);
  const undo = useUndoPrice(base.pack_size.id);

  const { pack_size: size, stores } = base;
  const here = stores.find(({ store }) => store.id === storeId)!;
  const mrpOnly = isMrpOnly(size);
  const name = packSizeName(size);
  const inCity = stores.filter(({ store }) => store.city === here.store.city);
  const others = stores.filter(({ store }) => store.id !== storeId);
  const outdated = notice?.kind === 'conflict';
  const locked = save.isPending || outdated;

  const [defaultValues] = useState(() => toSetPriceInput(size, here));
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: setPriceSchema(size, here) },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => send(toSetPriceBody(value, { size, here, all: stores }))
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !form.state.isSubmitting && mayLeave());

  async function send(body: SetPriceBody) {
    setNotice(null);
    clearRefusal(form, 'price');
    clearRefusal(form, 'cost');
    const ids = [body.store_id, ...(body.also_store_ids ?? [])];
    const before = stores.filter(({ store }) => ids.includes(store.id));
    try {
      const saved = await save.mutateAsync(body);
      const changed = body.price_paise
        ? before.filter((one) => one.price_paise !== body.price_paise)
        : [];
      const steps = 'cost_paise' in body ? null : undoSteps(changed, saved.stores);
      toast.success(
        body.price_paise
          ? `${name} is ${formatPaise(body.price_paise)}${ids.length > 1 ? ` in ${countOf(ids.length, 'store')}` : ''}`
          : `The buying cost of ${name} is saved`,
        steps && changed.length > 0
          ? { action: { label: 'Undo', onClick: () => void undo(steps) } }
          : undefined
      );
      onClose();
    } catch (error) {
      setUnusual(null);
      refused(error, body);
    }
  }

  function refused(error: unknown, body: SetPriceBody) {
    if (error instanceof ApiError) {
      if (error.code === 'PRICE_NEEDS_CONFIRMATION') return setUnusual(body);
      if (error.code === 'PRICE_VERSION_CONFLICT') {
        return setNotice({ kind: 'conflict', text: error.message });
      }
      const [price] = error.fieldErrors.price_paise ?? [];
      const [cost] = error.fieldErrors.cost_paise ?? [];
      if (price || PRICE_CODES.has(error.code)) refuseField(form, 'price', price ?? error.message);
      if (cost) refuseField(form, 'cost', cost);
      if (price || cost || PRICE_CODES.has(error.code)) return focusFirstError(formRef.current);
    }
    setNotice({ kind: 'problem', ...toProblem(error, 'The price was not saved. Try again.') });
  }

  async function reload() {
    const fresh = await onReload();
    if (fresh?.stores.some(({ store }) => store.id === storeId)) {
      setBase(fresh);
      setNotice(null);
    } else setNotice({ kind: 'problem', message: "Couldn't load the new price. Try again." });
  }

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={`Set the price of ${name}`}
        className='flex flex-1 flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <div className='flex items-center gap-3'>
          <PackSizePicture packSize={size} className='size-14' />
          <div className='flex min-w-0 flex-col text-sm'>
            <strong className='break-words'>{name}</strong>
            <span className='text-muted-foreground'>{storeName(here.store)}</span>
            <span>
              {size.mrp_paise === null
                ? 'No MRP yet'
                : `${mrpWord(size)} ${formatPaise(size.mrp_paise)}`}
              {', '}
              {here.price_paise === null ? 'no price' : `now ${formatPaise(here.price_paise)}`}
            </span>
          </div>
        </div>

        {notice?.kind === 'conflict' && (
          <AuthBanner tone='warning'>
            <p>
              {notice.text}{' '}
              <button type='button' className='font-medium underline' onClick={() => void reload()}>
                Load the new price
              </button>
            </p>
          </AuthBanner>
        )}
        {notice?.kind === 'problem' && (
          <AuthBanner tone='error' requestId={notice.requestId}>
            {notice.message}
          </AuthBanner>
        )}
        {mrpOnly && (
          <AuthBanner tone='info'>
            <p>
              <strong>{size.product.brand ?? 'This brand'} is sold at MRP only.</strong> The price
              follows the MRP by itself. This comes from the brand, in Catalog.
            </p>
          </AuthBanner>
        )}
        {size.mrp_paise === null && (
          <AuthBanner tone='warning'>
            <p>
              <strong>This size has no MRP yet.</strong> Add it to the product first.{' '}
              {abilities.canViewProducts && (
                <Link
                  href={productHref(size.product.number)}
                  className='font-medium underline underline-offset-4'
                >
                  Open product
                </Link>
              )}
            </p>
          </AuthBanner>
        )}

        <fieldset disabled={locked} className='flex min-w-0 flex-col gap-5'>
          <form.AppField
            name='price'
            children={(field) => (
              <field.TextField
                label='Selling price, ₹'
                required={!mrpOnly}
                autoFocus={!mrpOnly}
                inputMode='decimal'
                autoComplete='off'
                maxLength={12}
                disabled={mrpOnly}
                description={
                  offText(size.mrp_paise, readRupees(field.state.value)) ??
                  'With GST, as customers pay it'
                }
              />
            )}
          />
          {!mrpOnly && (
            <div className='bg-muted flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm'>
              {here.by_rule ? (
                <span>
                  The rule gives <strong>{formatPaise(here.by_rule.price_paise)}</strong>
                </span>
              ) : (
                <span>No price rule fits this product here.</span>
              )}
              {here.by_rule && here.set_by === 'hand' && (
                <Button
                  type='button'
                  variant='link'
                  className='h-auto p-0'
                  onClick={() => setToRule(true)}
                >
                  Use the rule
                </Button>
              )}
              {!here.by_rule && abilities.canCreateRules && (
                <Link
                  href={newRuleHref()}
                  className='text-primary font-medium hover:underline'
                  onClick={(e) => !mayLeave() && e.preventDefault()}
                >
                  Add a price rule
                </Link>
              )}
            </div>
          )}
          <form.Subscribe selector={({ values }) => readRupees(values.price)}>
            {(price) => (
              <form.AppField
                name='cost'
                children={(field) => {
                  const cost = readRupees(field.state.value);
                  const text = costText(price, cost);
                  return (
                    <>
                      {price !== null && cost !== null && price < cost && (
                        <AuthBanner tone='warning'>
                          <p>
                            <strong>{formatPaise(cost - price)} below the buying cost.</strong> You
                            can still save it.
                          </p>
                        </AuthBanner>
                      )}
                      <field.TextField
                        label='Buying cost, ₹'
                        inputMode='decimal'
                        autoComplete='off'
                        maxLength={12}
                        description={`With GST. Staff only.${text ? ` ${text}` : ''}`}
                      />
                    </>
                  );
                }}
              />
            )}
          </form.Subscribe>
          {others.length > 0 && (
            <>
              <form.AppField
                name='where'
                children={() => (
                  <ChoiceCardsField
                    legend='Where'
                    disabled={locked}
                    options={[
                      { value: 'this', title: 'This store only', hint: here.store.name },
                      ...(inCity.length > 1
                        ? [
                            {
                              value: 'city' as const,
                              title: `All ${inCity.length} stores in ${here.store.city}`,
                              hint: 'Each keeps its own price later'
                            }
                          ]
                        : []),
                      { value: 'choose', title: 'Choose stores' }
                    ]}
                  />
                )}
              />
              <form.Subscribe selector={({ values }) => values.where}>
                {(where) =>
                  where === 'choose' && (
                    <form.AppField
                      name='stores'
                      children={(field) => {
                        const wrong = field.state.meta.errors.length > 0;
                        return (
                          <div className='flex flex-col gap-2'>
                            <StoreChecks
                              idPrefix={checksId}
                              label='Other stores'
                              stores={others.map((one) => ({
                                id: one.store.id,
                                name: storeName(one.store),
                                hint:
                                  one.price_paise === null
                                    ? 'No price yet'
                                    : `Now ${formatPaise(one.price_paise)}`
                              }))}
                              chosen={field.state.value}
                              disabled={locked}
                              invalid={wrong}
                              onChange={field.handleChange}
                            />
                            {wrong && <FieldError errors={field.state.meta.errors} />}
                          </div>
                        );
                      }}
                    />
                  )
                }
              </form.Subscribe>
              <form.Subscribe selector={({ values }) => values}>
                {(values) => changes(values)}
              </form.Subscribe>
            </>
          )}
          <form.AppField
            name='note'
            children={(field) => (
              <field.TextField
                label='Note'
                autoComplete='off'
                maxLength={NOTE_MAX}
                placeholder='Why, for example an offer nearby'
                description='Shown in the price history'
              />
            )}
          />
        </fieldset>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => {
            const body = toSetPriceBody(values, { size, here, all: stores });
            const nothing =
              body.price_paise === undefined &&
              !('cost_paise' in body) &&
              // A wrong amount has to get its message.
              (readRupees(values.price) !== null || mrpOnly) &&
              (values.cost.trim() === '' || readRupees(values.cost) !== null);
            return (
              <PanelActions
                label={buttonLabel(values)}
                savingLabel='Saving…'
                saving={save.isPending}
                disabled={locked || nothing}
                readOnly={false}
                onCancel={() => mayLeave() && onClose()}
              />
            );
          }}
        </form.Subscribe>
      </form>
      {unusual?.price_paise && (
        <ConfirmDialog
          open
          title={`Is ${formatPaise(unusual.price_paise)} right?`}
          confirmLabel={`Yes, save ${formatPaise(unusual.price_paise)}`}
          cancelLabel='Change it'
          destructive
          saving={save.isPending}
          onConfirm={() => void send({ ...unusual, confirm_unusual: true })}
          onCancel={() => setUnusual(null)}
        >
          {unusualText(unusual.price_paise)}
        </ConfirmDialog>
      )}
      <BackToRuleDialog
        items={toRule ? [{ ...here, pack_size: size }] : null}
        onClose={() => setToRule(false)}
        onDone={onClose}
      />
    </>
  );

  function buttonLabel(values: SetPriceInput) {
    const price = readRupees(values.price);
    const cost = readRupees(values.cost);
    if (mrpOnly) return 'Save';
    if (price !== null && cost !== null && price < cost) return 'Save below cost';
    const count = alsoStores(values, here, stores).length + 1;
    return count > 1 ? `Save in ${count} stores` : 'Save price';
  }

  function changes(values: SetPriceInput) {
    const price = readRupees(values.price);
    const also = alsoStores(values, here, stores);
    if (price === null || mrpOnly || also.length === 0) return null;
    return <AuthBanner tone='info'>{changesText([here, ...also], price)}</AuthBanner>;
  }

  function unusualText(paise: number) {
    const cost = readRupees(form.state.values.cost);
    const below = cost !== null && paise < cost;
    return (
      <>
        <span className='block'>
          {here.price_paise !== null && isUnusual(here.price_paise, paise)
            ? `${name} goes from ${formatPaise(here.price_paise)} to ${formatPaise(paise)}. That is ${moveText(here.price_paise, paise)}${below ? ` and ${formatPaise(cost - paise)} below the buying cost` : ''}.`
            : `${name} moves by more than half in one of the other stores.`}
        </span>
        <span className='mt-2 block'>Customers can order at this price at once.</span>
      </>
    );
  }
}
