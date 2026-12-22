'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { revalidateLogic } from '@tanstack/react-form';
import { Button, FieldGroup, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { findTakenCity } from '../api/find-taken-city';
import { useCreateCity } from '../api/use-create-city';
import { useUpdateCity } from '../api/use-update-city';
import { CITIES_PATH, cityStoresHref, editCityHref } from '../lib/paths';
import { INDIAN_STATES } from '../lib/states';
import {
  citySchema,
  cityToInput,
  emptyCity,
  SERVER_FIELD,
  toDay,
  type CityInput
} from '../schemas/city';
import type { City } from '../types';
import { CityStatusDialog } from './city-status-dialog';
import { CityStatusField } from './city-status-field';

const STATE_OPTIONS = INDIAN_STATES.map((state) => ({ value: state, label: state }));

/** Create and edit share this one form (STR-W1.2). Pass `city` to edit. */
export function CityForm(
  props: { city?: undefined; canEdit: boolean } | { city: City; onReload: () => void }
) {
  return 'onReload' in props ? (
    <EditCity city={props.city} onReload={props.onReload} />
  ) : (
    <CreateCity canEdit={props.canEdit} />
  );
}

function CreateCity({ canEdit }: { canEdit: boolean }) {
  const create = useCreateCity();
  return (
    <CityFields
      canOpenOthers={canEdit}
      saving={create.isPending}
      save={async (input) => {
        const city = await create.mutateAsync(input);
        toast.success(`${city.name} added`);
      }}
    />
  );
}

function EditCity({ city, onReload }: { city: City; onReload: () => void }) {
  const update = useUpdateCity(city);
  return (
    <CityFields
      city={city}
      canOpenOthers
      onReload={onReload}
      saving={update.isPending}
      save={async (input) => {
        const saved = await update.mutateAsync(input);
        if (saved.status === city.status) toast.success('Changes saved');
        else if (saved.status === 'live') toast.success(`${saved.name} is live`);
        else toast.success(`New orders stopped in ${saved.name}`);
      }}
    />
  );
}

type Notice =
  | { kind: 'taken'; text: string; other: City | null }
  | { kind: 'conflict' }
  | { kind: 'problem'; text: string; requestId?: string };

function CityFields({
  city,
  canOpenOthers,
  onReload,
  saving,
  save
}: {
  city?: City;
  /** May open the city that already uses a name or code. */
  canOpenOthers: boolean;
  onReload?: () => void;
  saving: boolean;
  save: (input: CityInput) => Promise<void>;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Values waiting for "Go live" / "Stop new orders" in the dialog. */
  const [toConfirm, setToConfirm] = useState<CityInput | null>(null);
  // Both can change while the form is open; the backend then answers 409 on save.
  const [storeReady, setStoreReady] = useState(city?.can_go_live ?? false);
  const [codeLocked, setCodeLocked] = useState(city?.code_locked ?? false);

  const [defaultValues] = useState(() => (city ? cityToInput(city) : emptyCity));
  const [schema] = useState(() => citySchema(city?.expected_launch_on));
  const canBeLive = city !== undefined && (city.status === 'live' || storeReady);

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    );

  const form = useAppForm({
    defaultValues,
    // Checked on submit, then on every change.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmitInvalid: focusFirstError,
    onSubmit: async ({ value }) => {
      if (city && value.status !== city.status) setToConfirm(value);
      else await send(value);
    }
  });

  async function send(value: CityInput) {
    try {
      await save(value);
      router.push(CITIES_PATH);
    } catch (error) {
      setToConfirm(null);
      await showProblem(error, value);
    }
  }

  async function showProblem(error: unknown, value: CityInput) {
    if (!(error instanceof ApiError)) return handleApiError(error, undefined, 'mutation');
    if (Object.keys(error.fieldErrors).length > 0) return showFieldErrors(error, value);
    switch (error.code) {
      case 'CITY_NOT_READY':
        setStoreReady(false);
        form.setFieldValue('status', 'coming_soon');
        return setNotice({ kind: 'problem', text: `No store in ${city?.name} is ready.` });
      case 'CITY_CODE_LOCKED':
        setCodeLocked(true);
        form.setFieldValue('code', defaultValues.code);
        return setNotice({ kind: 'problem', text: error.message });
      case 'CITY_VERSION_CONFLICT':
        return setNotice({ kind: 'conflict' });
      default:
        // 403 (role changed meanwhile), 5xx...: toast with the request id, the form stays filled.
        return handleApiError(error, undefined, 'mutation');
    }
  }

  async function showFieldErrors(error: ApiError, value: CityInput) {
    const unknown: string[] = [];
    for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
      const field = SERVER_FIELD[serverField];
      const message = messages[0] ?? 'Check this field';
      if (field) setServerError(field, { message });
      else unknown.push(message);
    }
    focusFirstError();
    if (unknown[0]) setNotice({ kind: 'problem', text: unknown[0], requestId: error.requestId });

    const nameTaken = /already exists/i.test(error.fieldErrors.name?.[0] ?? '');
    const codeTaken = /is used by/i.test(error.fieldErrors.code?.[0] ?? '');
    if (!nameTaken && !codeTaken) return;
    const text = nameTaken ? 'This city is already added.' : 'Another city uses this code.';
    setNotice({ kind: 'taken', text, other: null });
    if (!canOpenOthers) return;
    const other = await findTakenCity(nameTaken ? 'name' : 'code', value);
    // Only add the link if this notice is still the one on the screen.
    if (other)
      setNotice((now) => (now?.kind === 'taken' && now.text === text ? { ...now, other } : now));
  }

  function setServerError(field: keyof CityInput, error: { message: string } | undefined) {
    form.setFieldMeta(field, (meta) => ({
      ...meta,
      isTouched: true,
      errorMap: { ...meta.errorMap, onSubmit: error }
    }));
  }

  function onSubmit() {
    setNotice(null);
    // An old "already exists" may be solved by another field (the state), so don't let it block.
    for (const field of Object.values(SERVER_FIELD)) {
      if (field && form.getFieldMeta(field)?.errorMap.onSubmit) setServerError(field, undefined);
    }
    void form.handleSubmit();
  }

  const mayLeave = () => form.state.isDefaultValue || window.confirm('Discard changes?');
  const guardLink = (e: MouseEvent) => {
    if (!mayLeave()) e.preventDefault();
  };

  return (
    <>
      <form
        ref={formRef}
        noValidate
        aria-label={city ? `Edit ${city.name}` : 'Add city'}
        className='max-w-3xl'
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <FieldGroup>
          {city && city.status !== 'live' && !storeReady && (
            <AuthBanner tone='warning'>
              <p>
                <strong>Not ready to go live.</strong> At least one store needs a service area,
                timings and to be open.{' '}
                <NoticeLink href={cityStoresHref(city.id)} onClick={guardLink}>
                  View {city.name} stores
                </NoticeLink>
              </p>
            </AuthBanner>
          )}
          {notice && (
            <NoticeBanner
              notice={notice}
              onOpenOther={guardLink}
              onReload={() => mayLeave() && onReload?.()}
            />
          )}

          {/* A disabled fieldset locks every input and button inside it while saving. */}
          <fieldset disabled={saving} className='flex min-w-0 flex-col gap-5'>
            <div className='grid items-start gap-5 md:grid-cols-3 md:gap-4'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label='City name'
                    required
                    autoFocus
                    autoComplete='off'
                    maxLength={60}
                    placeholder='e.g. Kolkata'
                    description='As customers see it'
                  />
                )}
              />
              <form.AppField
                name='state'
                children={(field) => (
                  <field.ComboboxField
                    label='State'
                    required
                    options={STATE_OPTIONS}
                    placeholder='Pick a state'
                    searchPlaceholder='Search states'
                    emptyMessage='No state found.'
                  />
                )}
              />
              <form.AppField
                name='code'
                children={(field) => (
                  <field.TextField
                    label='Code'
                    required
                    autoComplete='off'
                    maxLength={3}
                    disabled={codeLocked}
                    placeholder='e.g. CCU'
                    className='uppercase placeholder:normal-case'
                    description={
                      codeLocked ? 'Locked, stores use it' : '3 letters, for store codes'
                    }
                  />
                )}
              />
            </div>

            <form.AppField
              name='status'
              children={() => <CityStatusField canBeLive={canBeLive} disabled={saving} />}
            />

            <div className='grid items-start gap-5 md:grid-cols-3 md:gap-4'>
              <form.AppField
                name='expectedLaunch'
                children={(field) => (
                  <div className='flex flex-col items-start gap-1'>
                    <field.DatePickerField
                      label='Expected launch (optional)'
                      description='Shown to customers while Coming soon'
                      disabledDates={(date) => toDay(date) < todayInIst()}
                    />
                    {field.state.value && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => field.handleChange(undefined)}
                      >
                        Clear date
                      </Button>
                    )}
                  </div>
                )}
              />
              <form.AppField
                name='latitude'
                children={(field) => (
                  <field.TextField
                    label='Map centre: latitude'
                    required
                    inputMode='decimal'
                    autoComplete='off'
                    placeholder='e.g. 22.5726'
                    description='Where store maps open'
                  />
                )}
              />
              <form.AppField
                name='longitude'
                children={(field) => (
                  <field.TextField
                    label='Map centre: longitude'
                    required
                    inputMode='decimal'
                    autoComplete='off'
                    placeholder='e.g. 88.3639'
                  />
                )}
              />
            </div>
          </fieldset>

          <form.Subscribe selector={(state) => state.isDefaultValue}>
            {(unchanged) => (
              <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row'>
                <Button
                  type='submit'
                  loading={saving}
                  disabled={saving || (city !== undefined && unchanged)}
                >
                  {city
                    ? saving
                      ? 'Saving…'
                      : 'Save changes'
                    : saving
                      ? 'Creating…'
                      : 'Create city'}
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  disabled={saving}
                  onClick={() => mayLeave() && router.push(CITIES_PATH)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </form.Subscribe>
        </FieldGroup>
      </form>

      {city && (
        <CityStatusDialog
          city={city}
          nextStatus={toConfirm?.status ?? null}
          saving={saving}
          onConfirm={() => toConfirm && void send(toConfirm)}
          onCancel={() => setToConfirm(null)}
        />
      )}
    </>
  );
}

function NoticeBanner({
  notice,
  onOpenOther,
  onReload
}: {
  notice: Notice;
  onOpenOther: (e: MouseEvent) => void;
  onReload: () => void;
}) {
  switch (notice.kind) {
    case 'taken':
      return (
        <AuthBanner tone='error'>
          <p>
            {notice.text}{' '}
            {notice.other && (
              <NoticeLink href={editCityHref(notice.other.id)} onClick={onOpenOther}>
                Open {notice.other.name}
              </NoticeLink>
            )}
          </p>
        </AuthBanner>
      );
    case 'conflict':
      return (
        <AuthBanner tone='error'>
          <p>
            This city was updated by someone else.{' '}
            <button type='button' className='font-medium underline' onClick={onReload}>
              Reload
            </button>
          </p>
        </AuthBanner>
      );
    case 'problem':
      return (
        <AuthBanner tone='error' requestId={notice.requestId}>
          {notice.text}
        </AuthBanner>
      );
  }
}

function NoticeLink({
  href,
  onClick,
  children
}: {
  href: string;
  onClick: (e: MouseEvent) => void;
  children: ReactNode;
}) {
  return (
    <Link href={href} onClick={onClick} className='font-medium underline underline-offset-4'>
      {children}
    </Link>
  );
}
