'use client';

import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { FormNoticeBanner } from '@/features/catalog-masters/shared/components/form-notice';
import { useLeaveQuestion } from '@/features/catalog-masters/shared/hooks/use-leave-question';
import { useSaveProblems } from '@/features/catalog-masters/shared/hooks/use-save-problems';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { NoteField } from '../../settings/components/note-field';
import { toNote } from '../../settings/schemas/note';
import { storeName } from '../../shared/lib/pack-size';
import { couponsHref } from '../../shared/lib/paths';
import type { Coupon, CouponAbilities, CouponBody, PriceStore } from '../../types';
import { useCreateCoupon } from '../api/use-create-coupon';
import { useUpdateCoupon } from '../api/use-update-coupon';
import { inPlaces, tabOf } from '../lib/coupon-text';
import { DAY_START, isAhead, longMoment } from '../lib/ist';
import { citiesOf } from '../lib/own-places';
import {
  COUPON_FIELDS,
  copyToInput,
  couponSchema,
  couponToInput,
  emptyCoupon,
  readOffer,
  toCouponBody,
  type CouponInput
} from '../schemas/coupon';
import { CouponPreview } from './coupon-preview';
import { CouponSaveBar } from './coupon-save-bar';
import { DiscountSection } from './discount-section';
import { HighDiscountBanner, SavedCouponBanner } from './form-banners';
import { GoLiveDialog } from './go-live-dialog';
import { LimitsSection } from './limits-section';
import { MomentField } from './moment-field';
import { PlacesSection } from './places-section';
import { VisibilitySection } from './visibility-section';

/** The API sends one list of places; the form has one for cities and one for stores. */
const FIELDS = { ...COUPON_FIELDS, scope_type: 'scope', place_ids: 'scope' } as const;

/**
 * Add, "Make a copy" and edit share this one form (PRC-W3.2). Pass `coupon` to edit, `copyOf` to
 * start from another coupon.
 */
export function CouponForm({
  coupon,
  copyOf,
  stores,
  abilities,
  onReload
}: {
  coupon?: Coupon;
  copyOf?: Coupon;
  stores: PriceStore[];
  abilities: CouponAbilities;
  onReload?: () => void;
}) {
  const router = useRouter();
  const create = useCreateCoupon();
  const update = useUpdateCoupon();
  const saving = create.isPending || update.isPending;
  const readOnly = coupon !== undefined && !(coupon.can_change && abilities.canEdit);
  const formRef = useRef<HTMLFormElement>(null);
  const problems = useSaveProblems<keyof CouponInput>({
    formRef,
    fields: FIELDS,
    codes: { COUPON_OFFER_LOCKED: null }
  });
  /** A new coupon that waits for a yes, because customers can use it at once. */
  const [toGoLive, setToGoLive] = useState<CouponBody | null>(null);
  const done = useRef(false);

  const [defaultValues] = useState(() =>
    coupon ? couponToInput(coupon) : allowed(copyOf ? copyToInput(copyOf) : emptyCoupon())
  );
  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: couponSchema(coupon) },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const body = toCouponBody(value);
      if (!body) return;
      if (!coupon && !isAhead(body.starts_at)) return setToGoLive(body);
      await send(body, value.changeNote);
    }
  });
  const offer = useSelector(form.store, ({ values }) => readOffer(values));
  const { leave, question } = useLeaveQuestion({
    isDirty: () => !readOnly && !done.current && !saving && !form.state.isDefaultValue,
    children: coupon ? `Your changes to ${coupon.code} are lost.` : 'The coupon is not added.'
  });

  const disabled = readOnly || saving || problems.outdated;
  const offerDisabled = disabled || (coupon?.offer_locked ?? false);
  const names = new Map([
    ...[...((coupon ?? copyOf)?.places ?? [])].map(({ id, name }) => [id, name] as const),
    ...citiesOf(stores).map(({ id, name }) => [id, name] as const),
    ...stores.map((store) => [store.id, storeName(store)] as const)
  ]);

  return (
    <form.AppForm>
      <form
        ref={formRef}
        noValidate
        aria-label={coupon ? `Coupon ${coupon.code}` : 'Add coupon'}
        className='flex max-w-6xl flex-col gap-4'
        onSubmit={(e) => {
          e.preventDefault();
          if (readOnly) return;
          problems.clear(form);
          void form.handleSubmit();
        }}
      >
        {problems.notice && (
          <FormNoticeBanner
            notice={problems.notice}
            what='coupon'
            onOpenOther={() => {}}
            onReload={() => onReload?.()}
          />
        )}
        {coupon && !readOnly && <SavedCouponBanner coupon={coupon} canCopy={abilities.canCreate} />}
        {!offerDisabled && <HighDiscountBanner offer={offer} />}
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
          <div className='flex min-w-0 flex-col gap-4'>
            <DiscountSection disabled={offerDisabled} used={coupon?.offer_locked ?? false} />
            <InfoCard title='When'>
              <div className='grid gap-4 sm:grid-cols-2'>
                <form.AppField name='starts'>
                  {() => (
                    <MomentField
                      label='Starts'
                      description='Goes live by itself'
                      min={todayInIst()}
                      disabled={offerDisabled}
                    />
                  )}
                </form.AppField>
                <form.AppField name='ends'>
                  {() => (
                    <MomentField
                      label='Ends'
                      description='Ends by itself. At most 1 year'
                      min={todayInIst()}
                      disabled={disabled}
                    />
                  )}
                </form.AppField>
              </div>
            </InfoCard>
            <LimitsSection disabled={disabled} />
            <PlacesSection
              stores={stores}
              names={names}
              saved={coupon}
              abilities={abilities}
              disabled={disabled}
            />
            <VisibilitySection disabled={disabled} />
            {coupon && !readOnly && (
              <InfoCard title='Why this change'>
                <form.AppField name='changeNote'>
                  {() => <NoteField disabled={disabled} />}
                </form.AppField>
              </InfoCard>
            )}
          </div>
          <CouponPreview names={names} saved={coupon} />
        </div>
        {!readOnly && (
          <CouponSaveBar
            saved={coupon}
            isCopy={copyOf !== undefined}
            saving={saving}
            outdated={problems.outdated}
            onCancel={() => leave(couponsHref())}
          />
        )}
      </form>
      {toGoLive && offer && (
        <GoLiveDialog
          body={toGoLive}
          offer={offer}
          places={inPlaces(
            toGoLive.scope_type,
            (toGoLive.place_ids ?? []).map((id) => names.get(id) ?? '')
          )}
          saving={saving}
          onConfirm={() => void send(toGoLive, '')}
          onCancel={() => setToGoLive(null)}
        />
      )}
      {question}
    </form.AppForm>
  );

  async function send(body: CouponBody, changeNote: string) {
    try {
      const saved = coupon
        ? await update.mutateAsync({
            id: coupon.id,
            body: { ...body, version: coupon.version, change_note: toNote(changeNote) }
          })
        : await create.mutateAsync(body);
      done.current = true;
      toast.success(savedText(saved));
      router.push(couponsHref({ status: listTab(saved) }));
    } catch (error) {
      setToGoLive(null);
      if (error instanceof ApiError && error.isRetryable) {
        return problems.setNotice({
          kind: 'problem',
          text: 'The coupon was not saved. Try again.',
          requestId: error.requestId
        });
      }
      problems.show(form, error);
    }
  }

  function savedText({ code, status, starts_at: start }: Coupon) {
    if (coupon) return `${code} is saved`;
    return status === 'starts_later'
      ? `${code} is added and starts on ${longMoment(start, DAY_START)}`
      : `${code} is added and live now`;
  }

  /** Staff of one city or store can't start with "All cities". */
  function allowed(input: CouponInput): CouponInput {
    if (abilities.allCities || input.scope === 'store') return input;
    const own = citiesOf(stores);
    const cities = input.cities.filter((id) => own.some((city) => city.id === id));
    if (!abilities.wholeCities) return { ...input, scope: 'store', cities: [] };
    return { ...input, scope: 'city', cities: own.length === 1 ? [own[0]!.id] : cities };
  }
}

/** Live is where the list opens, so it is not in the address. */
const listTab = ({ status }: Coupon) => (tabOf(status) === 'live' ? null : tabOf(status));
