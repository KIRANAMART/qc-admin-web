'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, FieldError, FieldGroup, buttonVariants, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { useCreateRole } from '../api/use-create-role';
import { useUpdateRole } from '../api/use-update-role';
import { SCOPE_LEVEL_LABELS, SCOPE_LEVELS } from '../lib/format';
import { duplicateHref, ROLES_PATH, roleHref } from '../lib/paths';
import { roleSchema, roleToInput, SERVER_FIELD, type RoleInput } from '../schemas/role';
import type { PermissionModule, Role, RoleViewer } from '../types';
import { PermissionMatrix } from './permission-matrix';
import { RoleTypeBadge } from './role-type-badge';

export type RoleFormMode =
  | { kind: 'create'; initial: RoleInput }
  | { kind: 'edit'; role: Role }
  | { kind: 'readonly'; role: Role; reason: 'system' | 'no-edit' };

interface Props {
  mode: RoleFormMode;
  catalog: PermissionModule[];
  viewer: RoleViewer;
  canCreate: boolean;
}

const SCOPE_OPTIONS = SCOPE_LEVELS.map((level) => ({
  value: level,
  label: SCOPE_LEVEL_LABELS[level]
}));

/** Create, edit and read-only role share this one form (IAM-W3.2). */
export function RoleForm({ mode, catalog, viewer, canCreate }: Props) {
  if (mode.kind === 'readonly') {
    return (
      <ReadOnlyRole role={mode.role} reason={mode.reason} catalog={catalog} canCreate={canCreate} />
    );
  }
  return mode.kind === 'create' ? (
    <CreateRole initial={mode.initial} catalog={catalog} viewer={viewer} />
  ) : (
    <EditRole role={mode.role} catalog={catalog} viewer={viewer} />
  );
}

function CreateRole({
  initial,
  catalog,
  viewer
}: {
  initial: RoleInput;
  catalog: PermissionModule[];
  viewer: RoleViewer;
}) {
  const create = useCreateRole();
  return (
    <RoleFields
      title='New role'
      defaultValues={initial}
      catalog={catalog}
      viewer={viewer}
      submitLabel='Create role'
      cancelHref={ROLES_PATH}
      save={async (input) => {
        const role = await create.mutateAsync(input);
        toast.success(`Role "${role.name}" created`);
        return role.id;
      }}
    />
  );
}

function EditRole({
  role,
  catalog,
  viewer
}: {
  role: Role;
  catalog: PermissionModule[];
  viewer: RoleViewer;
}) {
  const update = useUpdateRole(role.id);
  return (
    <RoleFields
      title={role.name}
      defaultValues={roleToInput(role)}
      catalog={catalog}
      viewer={viewer}
      editing
      submitLabel='Save changes'
      cancelHref={ROLES_PATH}
      banner={
        role.users_count > 0
          ? `Used by ${role.users_count} staff ${role.users_count === 1 ? 'user' : 'users'}. Changes apply to them within 1 minute and are written to the audit log.`
          : undefined
      }
      save={async (input) => {
        await update.mutateAsync(input);
        toast.success('Changes saved');
        return role.id;
      }}
    />
  );
}

interface Problem {
  message: string;
  requestId?: string;
}

function RoleFields({
  title,
  defaultValues,
  catalog,
  viewer,
  editing = false,
  submitLabel,
  cancelHref,
  banner,
  save
}: {
  title: string;
  defaultValues: RoleInput;
  catalog: PermissionModule[];
  viewer: RoleViewer;
  editing?: boolean;
  submitLabel: string;
  cancelHref: string;
  banner?: string;
  /** Saves and returns the role id to open next. */
  save: (input: RoleInput) => Promise<string>;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState<Problem | null>(null);

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: roleSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        const id = await save(value);
        router.push(roleHref(id));
      } catch (error) {
        if (error instanceof ApiError && error.status === 422) {
          showFieldErrors(error);
          return;
        }
        // 409 (own role, permission you don't hold...), 403, 5xx: the edits stay in the form.
        setProblem(
          error instanceof ApiError
            ? {
                message:
                  error.status === 409
                    ? error.message
                    : "Couldn't save. Your changes are kept, try again.",
                requestId: error.requestId
              }
            : { message: "Couldn't save. Your changes are kept, try again." }
        );
      }
    }
  });

  function showFieldErrors(error: ApiError) {
    const unknown: string[] = [];
    for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
      const field = SERVER_FIELD[serverField.split('.')[0] ?? ''];
      const message = messages[0] ?? 'Check this field';
      if (!field) {
        unknown.push(message);
        continue;
      }
      form.setFieldMeta(field, (meta) => ({
        ...meta,
        isTouched: true,
        errorMap: { ...meta.errorMap, onSubmit: { message: nameTakenText(field, message) } }
      }));
    }
    if (unknown.length > 0 || Object.keys(error.fieldErrors).length === 0) {
      setProblem({ message: unknown[0] ?? error.message, requestId: error.requestId });
    }
  }

  const onCancel = () => {
    if (form.state.isDirty && !window.confirm('Discard changes?')) return;
    router.push(cancelHref);
  };

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => [state.isSubmitting, state.isDirty] as const}>
        {([isSubmitting, isDirty]) => (
          <>
            <Header
              title={title}
              isSystem={false}
              actions={
                <>
                  <Button type='button' variant='outline' onClick={onCancel}>
                    Cancel
                  </Button>
                  <Button type='submit' loading={isSubmitting} disabled={editing && !isDirty}>
                    {submitLabel}
                  </Button>
                </>
              }
            />
            {banner && <AuthBanner tone='info'>{banner}</AuthBanner>}
            {problem && (
              <AuthBanner tone='warning' requestId={problem.requestId}>
                {problem.message}
              </AuthBanner>
            )}
            <FieldGroup className='grid gap-4 md:grid-cols-[2fr_3fr_1.4fr]'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label='Role name'
                    required
                    maxLength={40}
                    autoComplete='off'
                    placeholder='e.g. Inventory auditor'
                    description='3-40 characters, unique'
                  />
                )}
              />
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextField
                    label='Description'
                    maxLength={120}
                    autoComplete='off'
                    placeholder='Optional, shown in the roles list'
                  />
                )}
              />
              <form.AppField
                name='scopeLevel'
                children={(field) => (
                  <field.SelectField
                    label='Scope level'
                    required
                    options={SCOPE_OPTIONS}
                    description='Widest scope a user with this role can get'
                  />
                )}
              />
            </FieldGroup>
            <h3 className='text-base font-semibold'>Permissions</h3>
            <form.Field
              name='permissions'
              children={(field) => {
                const errors = field.state.meta.errors;
                return (
                  <div className='flex flex-col gap-2'>
                    <PermissionMatrix
                      catalog={catalog}
                      value={field.state.value}
                      onChange={(next) => field.handleChange(next)}
                      viewerPermissions={viewer.permissions}
                      invalid={errors.length > 0}
                    />
                    {errors.length > 0 && <FieldError errors={errors as { message?: string }[]} />}
                    <p className='text-muted-foreground text-xs'>
                      Ticking any action also ticks View. Unticking View clears the row. Greyed
                      boxes are permissions you don&apos;t hold yourself, so you can&apos;t grant
                      them.
                    </p>
                  </div>
                );
              }}
            />
          </>
        )}
      </form.Subscribe>
    </form>
  );
}

function ReadOnlyRole({
  role,
  reason,
  catalog,
  canCreate
}: {
  role: Role;
  reason: 'system' | 'no-edit';
  catalog: PermissionModule[];
  canCreate: boolean;
}) {
  return (
    <div className='flex flex-col gap-4'>
      <Header
        title={role.name}
        isSystem={role.is_system}
        actions={
          <>
            <Link href={ROLES_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
              Back
            </Link>
            {canCreate && (
              <Link href={duplicateHref(role.id)} className={cn(buttonVariants())}>
                Duplicate to customise
              </Link>
            )}
          </>
        }
      />
      <AuthBanner tone='info'>
        {reason === 'system'
          ? "System roles come with the platform and can't be changed. Duplicate it to make your own version."
          : 'You can view this role but not change it (needs the Roles Edit permission).'}
      </AuthBanner>
      <dl className='grid gap-4 text-sm md:grid-cols-[2fr_3fr_1.4fr]'>
        <ReadOnlyField label='Role name' value={role.name} />
        <ReadOnlyField label='Description' value={role.description ?? '-'} />
        <ReadOnlyField label='Scope level' value={SCOPE_LEVEL_LABELS[role.scope_level]} />
      </dl>
      <h3 className='text-base font-semibold'>Permissions</h3>
      <PermissionMatrix catalog={catalog} value={role.permissions ?? []} readOnly />
    </div>
  );
}

function Header({
  title,
  isSystem,
  actions
}: {
  title: string;
  isSystem: boolean;
  actions: React.ReactNode;
}) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <div className='flex items-center gap-2'>
        <h2 className='text-xl font-semibold'>{title}</h2>
        <RoleTypeBadge isSystem={isSystem} />
      </div>
      <div className='flex flex-wrap gap-2'>{actions}</div>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex flex-col gap-1'>
      <dt className='font-medium'>{label}</dt>
      <dd className='bg-muted text-muted-foreground rounded-md border px-3 py-2'>{value}</dd>
    </div>
  );
}

/** 422 "already taken" gets the wireframe text; other server messages pass through. */
function nameTakenText(field: keyof RoleInput, message: string): string {
  if (field !== 'name' || !/taken|exists/i.test(message)) return message;
  return 'A role with this name already exists.';
}
