'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { revalidateLogic } from '@tanstack/react-form';
import { Button, toast } from '@kiranamart/ui-web';
import type { City } from '@/features/cities/types';
import { AddressSearch } from '@/features/maps/components/address-search';
import { useCanSearchAddress } from '@/features/maps/components/map-adapter-provider';
import { metresBetween, parsePoint } from '@/features/maps/lib/coordinates';
import type { FoundPlace, MapPoint } from '@/features/maps/types';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { findTakenStore } from '../api/find-taken-store';
import { useCreateStore } from '../api/use-create-store';
import { useUpdateStore } from '../api/use-update-store';
import { storeHref, STORES_PATH } from '../lib/paths';
import {
  emptyStore,
  SERVER_FIELD,
  storeSchema,
  storeToInput,
  type StoreInput
} from '../schemas/store';
import type { Store } from '../types';
import { MoveStoreDialog } from './move-store-dialog';
import { StoreFormNotice, type StoreNotice } from './store-form-notice';
import { StorePinField } from './store-pin-field';
import { StoreTypeField } from './store-type-field';

/** A pin that moves farther than this asks first, when the store has a service area. */
const ASK_ABOVE_METRES = 100;

/** Create and edit share this one form (STR-W2.2). Pass `store` to edit. */
export function StoreForm(
  props:
    | { store?: undefined; cities: City[]; cityLocked: boolean }
    | { store: Store; cities: City[]; onReload: () => void }
) {
  return props.store ? (
    <EditStore store={props.store} cities={props.cities} onReload={props.onReload} />
  ) : (
    <CreateStore cities={props.cities} cityLocked={props.cityLocked} />
  );
}

function CreateStore({ cities, cityLocked }: { cities: City[]; cityLocked: boolean }) {
  const create = useCreateStore();
  // With one city there is nothing to choose.
  const only = cities.length === 1 ? cities[0]!.id : '';
  return (
    <StoreFields
      initial={{ ...emptyStore, cityId: only }}
      cities={cities}
      cityLocked={cityLocked && only !== ''}
      saving={create.isPending}
      save={async (input) => {
        const store = await create.mutateAsync(input);
        toast.success(`${store.name} added as ${store.code}`);
        return store;
      }}
    />
  );
}

function EditStore({
  store,
  cities,
  onReload
}: {
  store: Store;
  cities: City[];
  onReload: () => void;
}) {
  const update = useUpdateStore(store);
  return (
    <StoreFields
      store={store}
      initial={storeToInput(store)}
      cities={cities}
      cityLocked
      onReload={onReload}
      saving={update.isPending}
      save={async (input) => {
        const saved = await update.mutateAsync(input);
        toast.success('Changes saved');
        return saved;
      }}
    />
  );
}

function StoreFields({
  store,
  initial,
  cities,
  cityLocked,
  onReload,
  saving,
  save
}: {
  store?: Store;
  initial: StoreInput;
  cities: City[];
  cityLocked: boolean;
  onReload?: () => void;
  saving: boolean;
  save: (input: StoreInput) => Promise<Store>;
}) {
  const router = useRouter();
  const canSearchAddress = useCanSearchAddress();
  const formRef = useRef<HTMLFormElement>(null);
  const [notice, setNotice] = useState<StoreNotice | null>(null);
  /** Values waiting for "Move store" in the dialog, and how far the pin moved. */
  const [toConfirm, setToConfirm] = useState<{ input: StoreInput; metres: number } | null>(null);

  const [defaultValues] = useState(initial);
  const [savedPin] = useState(() => (store ? parsePoint(initial) : null));
  const centreOf = (cityId: string): MapPoint | null =>
    cities.find((city) => city.id === cityId) ?? null;
  const cityOptions = cities.map((city) => ({ value: city.id, label: city.name }));
  // Editing without the right to list cities: the store still knows its own.
  if (store && !centreOf(store.city.id)) {
    cityOptions.push({ value: store.city.id, label: store.city.name });
  }

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-pin-invalid]')
        ?.focus()
    );

  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: storeSchema({ centreOf, savedPin }) },
    onSubmitInvalid: focusFirstError,
    onSubmit: async ({ value }) => {
      const pin = parsePoint(value);
      const metres = savedPin && pin ? metresBetween(savedPin, pin) : 0;
      if (store?.setup.service_area && metres > ASK_ABOVE_METRES) {
        setToConfirm({ input: value, metres });
      } else {
        await send(value);
      }
    }
  });

  async function send(value: StoreInput) {
    try {
      const saved = await save(value);
      router.push(storeHref(saved.id));
    } catch (error) {
      setToConfirm(null);
      await showProblem(error, value);
    }
  }

  async function showProblem(error: unknown, value: StoreInput) {
    if (error instanceof ApiError) {
      if (Object.keys(error.fieldErrors).length > 0) return showFieldErrors(error, value);
      if (error.code === 'STORE_VERSION_CONFLICT') return setNotice({ kind: 'conflict' });
    }
    // 403 (role changed meanwhile), 5xx...: toast with the request id, the form stays filled.
    return handleApiError(error, undefined, 'mutation');
  }

  async function showFieldErrors(error: ApiError, value: StoreInput) {
    const unknown: string[] = [];
    for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
      const field = SERVER_FIELD[serverField];
      const message = messages[0] ?? 'Check this field';
      if (field) setServerError(field, { message });
      else unknown.push(message);
    }
    focusFirstError();
    if (unknown[0]) setNotice({ kind: 'problem', text: unknown[0], requestId: error.requestId });

    if (!/already has a store/i.test(error.fieldErrors.name?.[0] ?? '')) return;
    const city = cityOptions.find((option) => option.value === value.cityId)?.label;
    const text = `This store name is taken${city ? ` in ${city}` : ''}.`;
    setNotice({ kind: 'taken', text, other: null });
    const other = await findTakenStore(value);
    // Only add the link if this notice is still the one on the screen.
    if (other) setNotice((now) => (now?.kind === 'taken' ? { ...now, other } : now));
  }

  function setServerError(field: keyof StoreInput, error: { message: string } | undefined) {
    form.setFieldMeta(field, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta.errorMap, onSubmit: error }
    }));
  }

  function onSubmit() {
    setNotice(null);
    // A "name is taken" may be solved by another city, so an old server error must not block.
    for (const field of Object.values(SERVER_FIELD)) {
      if (field && form.getFieldMeta(field)?.errorMap.onSubmit) setServerError(field, undefined);
    }
    void form.handleSubmit();
  }

  function movePin(point: MapPoint) {
    form.setFieldValue('latitude', String(point.latitude));
    form.setFieldValue('longitude', String(point.longitude));
  }

  /** A found address moves the pin and fills area and pincode; both can still be changed. */
  function fillFrom(place: FoundPlace) {
    movePin(place.point);
    if (place.area) form.setFieldValue('area', place.area);
    if (place.pincode) form.setFieldValue('pincode', place.pincode);
  }

  const backHref = store ? storeHref(store.id) : STORES_PATH;
  const mayLeave = () => form.state.isDefaultValue || window.confirm('Discard changes?');
  const guardLink = (e: MouseEvent) => {
    if (!mayLeave()) e.preventDefault();
  };

  const typedFields = (
    <div className='grid items-start gap-4 sm:grid-cols-2'>
      <form.AppField
        name='latitude'
        children={(field) => (
          <field.TextField
            label='Latitude'
            required
            inputMode='decimal'
            autoComplete='off'
            placeholder='e.g. 12.9698'
          />
        )}
      />
      <form.AppField
        name='longitude'
        children={(field) => (
          <field.TextField
            label='Longitude'
            required
            inputMode='decimal'
            autoComplete='off'
            placeholder='e.g. 77.7500'
          />
        )}
      />
    </div>
  );

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={store ? `Edit ${store.name}` : 'Add store'}
        className='flex max-w-5xl flex-col gap-5'
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        {notice && (
          <StoreFormNotice
            notice={notice}
            onOpenOther={guardLink}
            onReload={() => mayLeave() && onReload?.()}
          />
        )}

        {/* A disabled fieldset locks every input and button inside it while saving. */}
        <fieldset
          disabled={saving}
          className='grid min-w-0 items-start gap-x-8 gap-y-6 lg:grid-cols-[1.25fr_1fr]'
        >
          <div className='flex min-w-0 flex-col gap-6'>
            <Section title='Store'>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='name'
                  children={(field) => (
                    <field.TextField
                      label='Store name'
                      required
                      autoFocus
                      autoComplete='off'
                      maxLength={60}
                      placeholder='e.g. Whitefield'
                      description='Usually the area name'
                    />
                  )}
                />
                <form.AppField
                  name='cityId'
                  children={(field) => (
                    <field.ComboboxField
                      label='City'
                      required
                      disabled={cityLocked}
                      options={cityOptions}
                      placeholder='Pick a city'
                      searchPlaceholder='Search cities'
                      emptyMessage='No city found.'
                      description={
                        store ? 'Locked, the code uses it' : 'Sets the code, for example BLR-07'
                      }
                    />
                  )}
                />
              </div>
              <form.AppField name='type' children={() => <StoreTypeField disabled={saving} />} />
              <form.Subscribe selector={(state) => state.values.type === 'franchise'}>
                {(isFranchise) =>
                  isFranchise && (
                    <form.AppField
                      name='partner'
                      children={(field) => (
                        <field.TextField
                          label='Franchise partner'
                          required
                          autoComplete='off'
                          maxLength={120}
                          placeholder='e.g. Sharma Retail LLP'
                          description='Legal name of the partner'
                        />
                      )}
                    />
                  )
                }
              </form.Subscribe>
            </Section>

            <Section title='Address'>
              <form.AppField
                name='buildingStreet'
                children={(field) => (
                  <field.TextField
                    label='Building and street'
                    required
                    autoComplete='off'
                    maxLength={160}
                    placeholder='e.g. No. 14, ITPL Main Road'
                  />
                )}
              />
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='area'
                  children={(field) => (
                    <field.TextField
                      label='Area'
                      required
                      autoComplete='off'
                      maxLength={60}
                      placeholder='e.g. Whitefield'
                    />
                  )}
                />
                <form.AppField
                  name='pincode'
                  children={(field) => (
                    <field.TextField
                      label='Pincode'
                      required
                      inputMode='numeric'
                      autoComplete='off'
                      maxLength={6}
                      placeholder='6 digits'
                    />
                  )}
                />
              </div>
              <form.AppField
                name='landmark'
                children={(field) => (
                  <field.TextField
                    label='Landmark (optional)'
                    autoComplete='off'
                    maxLength={80}
                    placeholder='e.g. Opposite Forum mall'
                    description='Helps riders find it'
                  />
                )}
              />
            </Section>
          </div>

          <div className='flex min-w-0 flex-col gap-6'>
            <Section title='Map pin'>
              <form.Subscribe
                selector={(state) => ({
                  latitude: state.values.latitude,
                  longitude: state.values.longitude,
                  cityId: state.values.cityId,
                  error: firstMessage(
                    state.fieldMeta.latitude?.errors,
                    state.fieldMeta.longitude?.errors
                  )
                })}
              >
                {({ error, cityId, ...typed }) => (
                  <StorePinField
                    search={
                      canSearchAddress && (
                        <AddressSearch near={centreOf(cityId)} onPick={fillFrom} />
                      )
                    }
                    pin={parsePoint(typed)}
                    savedPin={savedPin}
                    centre={centreOf(cityId)}
                    error={error}
                    onMove={movePin}
                    typedFields={typedFields}
                  />
                )}
              </form.Subscribe>
            </Section>

            <Section title='Contact' hint='For staff and riders. Customers never see it.'>
              <form.AppField
                name='contactName'
                children={(field) => (
                  <field.TextField
                    label='Contact person'
                    required
                    autoComplete='off'
                    maxLength={120}
                    placeholder='Full name'
                  />
                )}
              />
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='phone'
                  children={(field) => (
                    <field.TextField
                      label='Phone (+91)'
                      required
                      type='tel'
                      inputMode='numeric'
                      autoComplete='off'
                      maxLength={10}
                      placeholder='10 digit mobile'
                    />
                  )}
                />
                <form.AppField
                  name='email'
                  children={(field) => (
                    <field.TextField
                      label='Email (optional)'
                      type='email'
                      autoComplete='off'
                      maxLength={191}
                      placeholder='name@example.com'
                    />
                  )}
                />
              </div>
            </Section>
          </div>
        </fieldset>

        <form.Subscribe selector={(state) => state.isDefaultValue}>
          {(unchanged) => (
            <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
              <Button
                type='submit'
                loading={saving}
                disabled={saving || (store !== undefined && unchanged)}
              >
                {store
                  ? saving
                    ? 'Saving…'
                    : 'Save changes'
                  : saving
                    ? 'Creating…'
                    : 'Create store'}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={saving}
                onClick={() => mayLeave() && router.push(backHref)}
              >
                Cancel
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>

      <MoveStoreDialog
        metres={toConfirm?.metres ?? null}
        saving={saving}
        onConfirm={() => toConfirm && void send(toConfirm.input)}
        onCancel={() => setToConfirm(null)}
      />
    </>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-4'>
      <div>
        <h2 className='font-semibold'>{title}</h2>
        {hint && <p className='text-muted-foreground text-sm'>{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Text of the first error of the pin; validators give issues with a message. */
function firstMessage(...lists: (unknown[] | undefined)[]): string | undefined {
  for (const error of lists.flatMap((list) => list ?? [])) {
    if (typeof error === 'object' && error && 'message' in error) return String(error.message);
  }
  return undefined;
}
