'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { FormNoticeBanner } from '@/features/catalog-masters/shared/components/form-notice';
import { useLeaveQuestion } from '@/features/catalog-masters/shared/hooks/use-leave-question';
import { refuseField } from '@/features/catalog-masters/shared/lib/refuse-field';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { rememberStore } from '@/features/pricing/price-list/lib/remembered-store';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { editPurchaseOrderHref, purchaseOrderHref } from '../../shared/lib/paths';
import { useSupplier } from '../../suppliers/api/use-supplier';
import { termsText } from '../../suppliers/lib/supplier-text';
import type {
  BuyingAbilities,
  ProductToOrder,
  PurchaseOrderDetail,
  SendOrderBody,
  Store,
  Supplier
} from '../../types';
import { fetchProductsToOrder } from '../api/fetch-products-to-order';
import { useAskForApproval } from '../api/use-ask-for-approval';
import { useCreateOrder } from '../api/use-create-order';
import { useSendOrder } from '../api/use-send-order';
import { useUpdateOrder } from '../api/use-update-order';
import { useOrderProblems } from '../hooks/use-order-problems';
import { dayAhead, MAX_DAYS_AHEAD } from '../lib/dates';
import { factsById, type FactsById } from '../lib/line-facts';
import { orderSum } from '../lib/order-money';
import {
  emptyOrder,
  newLine,
  NOTE_MAX,
  orderSchema,
  orderToInput,
  toOrderBody,
  type OrderInput
} from '../schemas/order';
import { LinesSection } from './lines-section';
import { MoneyBox } from './money-box';
import { OrderBanners } from './order-banners';
import { OrderSaveBar } from './order-save-bar';
import { SendDialog } from './send-dialog';
import { StoreField } from './store-field';
import { SupplierField } from './supplier-field';

/** Only until the first save; every saved order brings the limit of the backend. */
const LIMIT_PAISE = 2_500_000;

/**
 * A new order and a draft share this one form (INV-W2.3). The first save gives the order its number;
 * the form then goes on with that draft, so nothing that was typed moves.
 */
export function OrderForm({
  detail,
  store,
  stores,
  supplier: startSupplier,
  wanted = [],
  startFacts = new Map(),
  abilities,
  onSaved,
  onReload
}: {
  /** The saved draft; without it the order is new. */
  detail: PurchaseOrderDetail | null;
  /** Where a new order starts. */
  store?: Store;
  stores: Store[];
  /** Comes from the page of a supplier. */
  supplier?: Supplier;
  /** Pack sizes from the low stock page. They wait until there is a supplier to ask for prices. */
  wanted?: string[];
  startFacts?: FactsById;
  abilities: BuyingAbilities;
  onSaved: (detail: PurchaseOrderDetail) => void;
  onReload: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const done = useRef(false);
  const dayTyped = useRef(detail !== null);
  // The same key for every try: a double click or a lost answer never makes two orders.
  const [key] = useState(() => crypto.randomUUID());
  const [facts, setFacts] = useState<FactsById>(startFacts);
  const factsNow = useRef(facts);
  const [waiting, setWaiting] = useState(wanted);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [saving, setSaving] = useState<'draft' | 'send' | null>(null);
  const [toSend, setToSend] = useState<{ detail: PurchaseOrderDetail; myself: boolean } | null>(
    null
  );
  const [emailFailed, setEmailFailed] = useState(false);
  const create = useCreateOrder();
  const update = useUpdateOrder();
  const ask = useAskForApproval();
  const sendOrder = useSendOrder();
  const problems = useOrderProblems(formRef);

  const [defaultValues, setDefaultValues] = useState<OrderInput>(() =>
    detail
      ? orderToInput(detail)
      : {
          ...emptyOrder(store?.id ?? '', startSupplier?.id),
          expectedOn: startSupplier ? dayAhead(startSupplier.lead_days) : ''
        }
  );
  const intent = useRef<'draft' | 'send'>('draft');
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      // Asked at that moment, not at the last render: prices arrive between the two.
      onDynamic: ({ formApi }) => formApi.parseValuesWithSchema(orderSchema(factsNow.current))
    },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: ({ value }) => save(value, intent.current)
  });
  const storeId = useSelector(form.store, ({ values }) => values.storeId);
  const supplierId = useSelector(form.store, ({ values }) => values.supplierId);
  const lines = useSelector(form.store, ({ values }) => values.lines);
  const supplier =
    useSupplier(abilities.canViewSuppliers && supplierId !== '' ? supplierId : null).data
      ?.supplier ?? (startSupplier?.id === supplierId ? startSupplier : undefined);
  const chosenStore = stores.find(({ id }) => id === storeId);

  const { question } = useLeaveQuestion({
    isDirty: () => !done.current && saving === null && !form.state.isDefaultValue,
    children: detail
      ? `Your changes to ${detail.order.number} are lost.`
      : 'The order is not saved.'
  });
  const busy = saving !== null || loadingPrices;
  const disabled = busy || problems.outdated;

  return (
    <form.AppForm>
      <form
        ref={formRef}
        noValidate
        aria-label={detail ? `Purchase order ${detail.order.number}` : 'New purchase order'}
        className='flex max-w-6xl flex-col gap-4'
        // Enter in a box only saves nothing by accident; the two buttons say what they do.
        onSubmit={(e) => e.preventDefault()}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='order'
            onOpenOther={() => {
              done.current = true;
            }}
            onReload={onReload}
          />
        )}
        {emailFailed && detail && (
          <button
            type='button'
            className='self-start text-sm font-medium underline'
            onClick={() => setToSend({ detail, myself: true })}
          >
            Send it yourself
          </button>
        )}
        {detail?.order.sent_back_reason && (
          <AuthBanner tone='warning'>
            <strong>Sent back:</strong> {detail.order.sent_back_reason}
          </AuthBanner>
        )}
        {detail?.order.to_approve && (
          <AuthBanner tone='info'>
            <strong>This order waits for an approval.</strong> When you save a change, the request
            is taken back and you ask again.
          </AuthBanner>
        )}
        <OrderBanners
          supplier={supplier}
          facts={facts}
          waiting={waiting.length}
          disabled={disabled}
        />
        <InfoCard title='Store and supplier'>
          <div className='grid gap-4 md:grid-cols-3'>
            <form.AppField name='storeId'>
              {() => (
                <StoreField
                  stores={stores}
                  locked={detail ? storeName(detail.order.store) : null}
                  disabled={disabled}
                  onPick={(next) => void pickStore(next)}
                />
              )}
            </form.AppField>
            <form.AppField name='supplierId'>
              {() => (
                <SupplierField
                  cityId={
                    chosenStore?.city.id ?? stores.find((s) => s.id === storeId)?.city.id ?? null
                  }
                  name={
                    supplier?.name ??
                    (detail?.order.supplier.id === supplierId ? detail.order.supplier.name : null)
                  }
                  hint={supplier ? termsText(supplier) : 'Only suppliers that deliver to this city'}
                  disabled={disabled}
                  onPick={(next) => void pickSupplier(next)}
                />
              )}
            </form.AppField>
            <form.AppField
              name='expectedOn'
              listeners={{
                onChange: () => {
                  dayTyped.current = true;
                }
              }}
            >
              {(field) => (
                <field.TextField
                  label='Delivery on'
                  required
                  type='date'
                  min={dayAhead(0)}
                  max={dayAhead(MAX_DAYS_AHEAD)}
                  disabled={disabled}
                  description={supplier ? 'Filled in from the supplier' : undefined}
                />
              )}
            </form.AppField>
          </div>
        </InfoCard>
        <LinesSection
          facts={facts}
          canUseLowStock={abilities.canViewLowStock && abilities.canCreateOrders}
          disabled={disabled}
          onAdd={addProducts}
        />
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'>
          <InfoCard title='Note'>
            <form.AppField name='note'>
              {(field) => (
                <field.TextareaField
                  label='Note for the supplier'
                  rows={2}
                  maxLength={NOTE_MAX}
                  disabled={disabled}
                  placeholder='For example: please deliver before 10:00'
                  description='Printed on the order'
                />
              )}
            </form.AppField>
          </InfoCard>
          {lines.length > 0 && <MoneyBox {...orderSum(lines, facts)} />}
        </div>
        <OrderSaveBar
          facts={facts}
          limitPaise={detail?.approval_above_paise ?? LIMIT_PAISE}
          canApprove={abilities.canApproveOrders}
          saving={saving}
          outdated={problems.outdated}
          onDraft={() => submit('draft')}
          onSend={() => submit('send')}
        />
      </form>
      {toSend && (
        <SendDialog
          order={toSend.detail.order}
          startMyself={toSend.myself}
          sending={sendOrder.isPending}
          onSend={(by) => void send(toSend.detail, by)}
          onClose={() => setToSend(null)}
        />
      )}
      {question}
    </form.AppForm>
  );

  function submit(what: 'draft' | 'send') {
    if (busy) return;
    intent.current = what;
    setEmailFailed(false);
    problems.clear(form);
    void form.handleSubmit();
  }

  async function save(input: OrderInput, what: 'draft' | 'send') {
    if (what === 'send' && input.lines.length === 0) {
      refuseField(form, 'lines', 'Add at least one product before you send the order');
      return focusFirstError(formRef.current);
    }
    setSaving(what);
    try {
      const saved = await saveChanges(input);
      if (what === 'draft') toast.success(`${saved.order.number} saved as a draft`);
      else if (saved.can_send) setToSend({ detail: saved, myself: false });
      else {
        await ask.mutateAsync({ id: saved.order.id, version: saved.order.version });
        finished(`${saved.order.number} is sent for approval`, saved);
      }
    } catch (error) {
      problems.show(form, error, detail?.order.number);
    } finally {
      setSaving(null);
    }
  }

  /** Nothing changed since the last save: then there is nothing to send. */
  async function saveChanges(input: OrderInput): Promise<PurchaseOrderDetail> {
    if (detail && form.state.isDefaultValue) return detail;
    const body = toOrderBody(input);
    const saved = detail
      ? await update.mutateAsync({
          id: detail.order.id,
          body: { ...body, version: detail.order.version }
        })
      : await create.mutateAsync({ ...body, store_id: input.storeId, idempotency_key: key });
    setDefaultValues(input);
    onSaved(saved);
    // A reload of the page opens the draft, not an empty form.
    if (!detail) window.history.replaceState(null, '', editPurchaseOrderHref(saved.order.number));
    return saved;
  }

  async function send({ order }: PurchaseOrderDetail, by: SendOrderBody['by']) {
    try {
      await sendOrder.mutateAsync({ id: order.id, version: order.version, by });
      finished(
        by === 'email'
          ? `${order.number} is sent to ${order.supplier.name}`
          : `${order.number} is marked as sent`,
        { order }
      );
    } catch (error) {
      setToSend(null);
      setEmailFailed(error instanceof ApiError && error.code === 'PURCHASE_ORDER_EMAIL_FAILED');
      problems.show(form, error, order.number);
    }
  }

  function finished(text: string, { order }: Pick<PurchaseOrderDetail, 'order'>) {
    done.current = true;
    toast.success(text);
    router.push(purchaseOrderHref(order.number));
  }

  function keepFacts(next: FactsById) {
    factsNow.current = next;
    setFacts(next);
  }

  function addProducts(products: ProductToOrder[]) {
    const more = factsById(products, supplierId);
    keepFacts(new Map([...factsNow.current, ...more]));
    form.setFieldValue('lines', (old) => [
      ...old,
      ...[...more].map(([id, one]) => newLine(id, one))
    ]);
  }

  async function pickStore(next: Store) {
    form.setFieldValue('storeId', next.id);
    rememberStore(next.code);
    const delivers = supplier?.cities.some(({ id }) => id === next.city.id) ?? false;
    if (!supplier || !delivers) return void form.setFieldValue('supplierId', '');
    await loadPrices(next.id, supplier.id);
  }

  async function pickSupplier(next: Supplier) {
    if (!dayTyped.current) {
      form.setFieldValue('expectedOn', dayAhead(next.lead_days));
      dayTyped.current = false;
    }
    const before = supplierId;
    form.setFieldValue('supplierId', next.id);
    if (!(await loadPrices(storeId, next.id))) form.setFieldValue('supplierId', before);
  }

  /** Stock belongs to the store, GST and prices to the supplier. A price typed by hand stays. */
  async function loadPrices(atStore: string, fromSupplier: string): Promise<boolean> {
    const old = form.state.values.lines;
    const ids = [...new Set([...old.map(({ id }) => id), ...waiting])];
    if (ids.length === 0) return true;
    setLoadingPrices(true);
    try {
      const products = await queryClient.query({
        queryKey: ['inventory', 'prices-to-order', atStore, fromSupplier, ids],
        queryFn: () => fetchProductsToOrder({ storeId: atStore, supplierId: fromSupplier, ids })
      });
      const before = factsNow.current;
      const next = factsById(products, fromSupplier);
      keepFacts(new Map([...before, ...next]));
      const kept = old.map((line) => {
        const now = next.get(line.id);
        const was = before.get(line.id);
        if (!now || (was && line.price !== newLine(line.id, was).price)) return line;
        return { ...line, price: newLine(line.id, now).price };
      });
      const added = waiting.flatMap((id) => {
        const one = next.get(id);
        return one && !old.some((line) => line.id === id) ? [newLine(id, one)] : [];
      });
      form.setFieldValue('lines', [...kept, ...added]);
      if (added.length < waiting.length) {
        toast.info('Products that are not active in the catalog were left out.');
      }
      setWaiting([]);
      return true;
    } catch {
      toast.error("Couldn't load the prices of this supplier. Choose it again.");
      return false;
    } finally {
      setLoadingPrices(false);
    }
  }
}
