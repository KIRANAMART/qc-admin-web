'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, FieldGroup, Skeleton, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAppForm } from '@/lib/form';
import { useCreateStaffUser } from '../api/use-create-staff-user';
import { useRoleOptions } from '../api/use-role-options';
import { useUpdateStaffUser } from '../api/use-update-staff-user';
import {
  emptyStaffUser,
  SERVER_FIELD,
  staffUserSchema,
  staffUserToInput,
  type StaffUserInput
} from '../schemas/staff-user';
import type { StaffUser, Viewer } from '../types';
import { LoadError } from './load-error';
import { USERS_PATH } from '../lib/paths';

type Props = { viewer: Viewer; user?: undefined } | { viewer: Viewer; user: StaffUser };

/** Create and edit share this one form (IAM-W2.2). Pass `user` to edit. */
export function StaffUserForm(props: Props) {
  return props.user ? (
    <EditStaffUser viewer={props.viewer} user={props.user} />
  ) : (
    <CreateStaffUser viewer={props.viewer} />
  );
}

function CreateStaffUser({ viewer }: { viewer: Viewer }) {
  const create = useCreateStaffUser();
  return (
    <StaffUserFields
      viewer={viewer}
      defaultValues={emptyStaffUser}
      submitLabel='Create and send invite'
      cancelHref={USERS_PATH}
      save={async (input) => {
        const user = await create.mutateAsync(input);
        toast.success(`Staff user created. Invite sent to ${user.email}`);
        return user.id;
      }}
    />
  );
}

function EditStaffUser({ viewer, user }: { viewer: Viewer; user: StaffUser }) {
  const isSelf = user.id === viewer.id;
  const update = useUpdateStaffUser(user, { isSelf });
  return (
    <StaffUserFields
      viewer={viewer}
      defaultValues={staffUserToInput(user)}
      submitLabel='Save changes'
      cancelHref={`${USERS_PATH}/${user.id}`}
      editing
      isSelf={isSelf}
      save={async (input) => {
        await update.mutateAsync(input);
        toast.success('Changes saved');
        return user.id;
      }}
    />
  );
}

function StaffUserFields({
  viewer,
  defaultValues,
  submitLabel,
  cancelHref,
  editing = false,
  isSelf = false,
  save
}: {
  viewer: Viewer;
  defaultValues: StaffUserInput;
  submitLabel: string;
  cancelHref: string;
  editing?: boolean;
  isSelf?: boolean;
  /** Saves and returns the user id to open next. */
  save: (input: StaffUserInput) => Promise<string>;
}) {
  const router = useRouter();
  const roles = useRoleOptions();
  const [problem, setProblem] = useState<string | null>(null);

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: staffUserSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        const id = await save(value);
        router.push(`${USERS_PATH}/${id}`);
      } catch (error) {
        if (error instanceof ApiError && error.status === 422) {
          showFieldErrors(error);
          return;
        }
        // 403 (role changed meanwhile), 5xx...: toast with request id, the form stays filled.
        void handleApiError(error);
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
        errorMap: { ...meta.errorMap, onSubmit: { message: duplicateText(serverField, message) } }
      }));
    }
    if (unknown.length > 0 || Object.keys(error.fieldErrors).length === 0) {
      setProblem(unknown[0] ?? error.message);
    }
  }

  const onCancel = () => {
    if (form.state.isDirty && !window.confirm('Discard changes?')) return;
    router.push(cancelHref);
  };

  const roleOptions = (roles.data ?? []).map((role) => ({
    value: role.id,
    label: role.description ? `${role.name} (${role.description})` : role.name,
    disabled: isSelf
  }));

  return (
    <form
      noValidate
      className='max-w-2xl'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => [state.isSubmitting, state.isDirty] as const}>
        {([isSubmitting, isDirty]) => (
          <FieldGroup>
            {problem && <AuthBanner tone='error'>{problem}</AuthBanner>}
            <form.AppField
              name='name'
              children={(field) => (
                <field.TextField label='Full name' required autoFocus autoComplete='off' />
              )}
            />
            <form.AppField
              name='email'
              children={(field) => (
                <field.TextField
                  label='Work email'
                  type='email'
                  required
                  autoComplete='off'
                  disabled={editing && !viewer.isSuperAdmin}
                  description={
                    editing
                      ? viewer.isSuperAdmin
                        ? 'Changing the email sends a new invite.'
                        : 'Only a super admin can change the email.'
                      : 'The set-password link goes here.'
                  }
                />
              )}
            />
            <form.AppField
              name='mobile'
              children={(field) => (
                <field.TextField
                  label='Mobile (+91)'
                  type='tel'
                  inputMode='numeric'
                  maxLength={10}
                  required
                  placeholder='98XXXXXXXX'
                  autoComplete='off'
                />
              )}
            />
            {roles.isError ? (
              <LoadError what='roles' error={roles.error} onRetry={() => void roles.refetch()} />
            ) : roles.isPending ? (
              <div role='status' aria-label='Loading roles' className='flex flex-col gap-2'>
                <Skeleton className='h-5 w-40' />
                <Skeleton className='h-5 w-56' />
                <Skeleton className='h-5 w-48' />
              </div>
            ) : (
              <form.AppField
                name='roleIds'
                mode='array'
                children={(field) => (
                  <field.CheckboxGroupField
                    label='Roles (pick one or more)'
                    required
                    description={
                      isSelf
                        ? "You can't change your own roles."
                        : 'Scope: a new user gets your scope (city and store pickers come with the Stores module).'
                    }
                    options={roleOptions}
                  />
                )}
              />
            )}
            <div className='flex flex-wrap gap-3'>
              <Button type='submit' loading={isSubmitting} disabled={editing && !isDirty}>
                {submitLabel}
              </Button>
              <Button type='button' variant='outline' onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </FieldGroup>
        )}
      </form.Subscribe>
    </form>
  );
}

/** 422 "already taken" gets the wireframe text; other server messages pass through. */
function duplicateText(field: string, message: string): string {
  if (!/taken|exists/i.test(message)) return message;
  return field === 'phone'
    ? 'A staff user with this mobile number already exists.'
    : 'A staff user with this email already exists.';
}
