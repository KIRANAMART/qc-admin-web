'use client';

import { revalidateLogic } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { formatPaise } from '@/features/products/lib/money';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { RuleCategoryField } from '../../rules/components/target-fields';
import type { VendorLimit } from '../../types';
import { useCreateLimit } from '../api/use-create-limit';
import { useUpdateLimit } from '../api/use-update-limit';
import { limitSchema, limitToInput, readLimit } from '../schemas/limit';

interface Props {
  /** Id, "new" or null while it is closed. */
  selected: string | null;
  limits: VendorLimit[];
  readOnly: boolean;
  onReload: () => Promise<unknown>;
  onClose: () => void;
}

/** MRP of the example, in paise. */
const EXAMPLE_MRP = 10_000;

export function LimitPanel({ selected, limits, ...rest }: Props) {
  const isNew = selected === 'new';
  const limit = limits.find(({ id }) => id === selected);
  const [reloads, setReloads] = useState(0);
  return (
    <MasterPanel
      open={selected !== null}
      title={isNew ? 'Add limit' : 'Edit limit'}
      description='The largest discount off the MRP for vendors.'
      onClose={rest.onClose}
    >
      {isNew || limit ? (
        <LimitForm
          key={`${selected} ${reloads}`}
          limit={limit}
          limits={limits}
          {...rest}
          onReload={async () => {
            await rest.onReload();
            setReloads((n) => n + 1);
          }}
        />
      ) : (
        <PanelProblem
          what='limit'
          error={null}
          onRetry={() => void rest.onReload()}
          onClose={rest.onClose}
        />
      )}
    </MasterPanel>
  );
}

function LimitForm({
  limit: loaded,
  limits,
  readOnly,
  onReload,
  onClose
}: Omit<Props, 'selected'> & { limit: VendorLimit | undefined }) {
  // A background refresh must not move the version under the form.
  const [limit] = useState(loaded);
  const create = useCreateLimit();
  const update = useUpdateLimit();
  const formRef = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState<(Problem & { outdated?: boolean }) | null>(null);
  const saving = create.isPending || update.isPending;
  const locked = readOnly || saving || problem?.outdated === true;
  const [defaultValues] = useState(() => limitToInput(limit));
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: limitSchema },
    onSubmitInvalid: () => focusFirstError(formRef.current),
    onSubmit: async ({ value }) => {
      const percent = readLimit(value.percent);
      if (percent === null) return;
      setProblem(null);
      try {
        if (limit) await update.mutateAsync({ limit, percent });
        else await create.mutateAsync({ categoryId: value.category, percent });
      } catch (error) {
        return setProblem({
          ...toProblem(error, 'The limit was not saved. Try again.'),
          outdated: error instanceof ApiError && error.code === 'PRICE_LIMIT_VERSION_CONFLICT'
        });
      }
      toast.success('The limit is saved');
      onClose();
    }
  });
  const { mayLeave } = leaveGuard(() => form.state.isDefaultValue);
  usePanelGuard(() => !saving && mayLeave());
  return (
    <form
      ref={formRef}
      noValidate
      aria-label={limit ? 'Edit limit' : 'Add limit'}
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {problem && (
        <AuthBanner tone={problem.outdated ? 'warning' : 'error'} requestId={problem.requestId}>
          <p>
            {problem.message}{' '}
            {problem.outdated && (
              <button
                type='button'
                className='font-medium underline'
                onClick={() => void onReload()}
              >
                Reload
              </button>
            )}
          </p>
        </AuthBanner>
      )}
      {limit?.category_id === null ? (
        <p className='text-sm'>
          <strong className='block'>All categories</strong>
          Our default, for every category without a limit of its own.
        </p>
      ) : (
        <form.AppField
          name='category'
          children={() => (
            <RuleCategoryField
              disabled={locked || limit !== undefined}
              savedName={limit?.category_name}
              taken={limit ? [] : limits.flatMap(({ category_id: id }) => id ?? [])}
            />
          )}
        />
      )}
      <form.AppField
        name='percent'
        children={(field) => {
          const percent = readLimit(field.state.value);
          return (
            <field.TextField
              label='Largest discount, %'
              required
              inputMode='numeric'
              autoComplete='off'
              maxLength={4}
              disabled={locked}
              placeholder='e.g. 20'
              description={
                percent === null
                  ? 'Off the MRP'
                  : `With an MRP of ${formatPaise(EXAMPLE_MRP)}, a vendor can go down to ${formatPaise((EXAMPLE_MRP * (100 - percent)) / 100)}`
              }
            />
          );
        }}
      />
      <AuthBanner tone='info'>
        Prices below a new limit stay on sale. The vendor has to follow the limit at the next
        change.
      </AuthBanner>
      <form.Subscribe selector={(state) => state.isDefaultValue}>
        {(unchanged) => (
          <PanelActions
            label='Save limit'
            savingLabel='Saving…'
            saving={saving}
            disabled={locked || unchanged}
            readOnly={readOnly}
            onCancel={() => mayLeave() && onClose()}
          />
        )}
      </form.Subscribe>
    </form>
  );
}
