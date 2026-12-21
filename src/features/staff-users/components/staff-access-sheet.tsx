'use client';

import { useId, useState } from 'react';
import {
  Button,
  Checkbox,
  Input,
  Label,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
  toast
} from '@kiranamart/ui-web';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { SCOPE_LEVEL_LABELS } from '@/features/roles/lib/format';
import { ApiError } from '@/lib/api/api-error';
import { useRoleOptions } from '../api/use-role-options';
import { useUpdateStaffAccess } from '../api/use-update-staff-access';
import {
  accessSummary,
  draftFrom,
  levelBlockedReason,
  maxLevel,
  SCOPE_CHOICES,
  toScope,
  validateAccess,
  type AccessDraft,
  type AccessErrors
} from '../lib/access';
import type { StaffUser } from '../types';
import { LoadError } from './load-error';

/**
 * IAM-W3.3 "Roles and access" side panel on the staff user detail (M11.4, needs
 * access.scope.edit). Replaces the user's roles and data scope in one PUT.
 */
export function StaffAccessSheet({
  user,
  open,
  onOpenChange
}: {
  user: StaffUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full gap-0 sm:max-w-lg'>
        {open && <AccessForm user={user} close={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function AccessForm({ user, close }: { user: StaffUser; close: () => void }) {
  const roles = useRoleOptions();
  const save = useUpdateStaffAccess(user.id);
  const initial = draftFrom(
    user.roles.map((role) => role.id),
    user.scope
  );
  const [draft, setDraft] = useState<AccessDraft>(initial);
  const [errors, setErrors] = useState<AccessErrors>({});
  const [problem, setProblem] = useState<{ message: string; requestId?: string } | null>(null);
  const ids = { cities: useId(), stores: useId(), scope: useId() };
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const allRoles = roles.data ?? [];
  const max = maxLevel(allRoles, draft.roleIds);

  const update = (patch: Partial<AccessDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setErrors({});
  };

  const toggleRole = (id: string, checked: boolean) =>
    update({
      roleIds: checked ? [...draft.roleIds, id] : draft.roleIds.filter((r) => r !== id)
    });

  const onCancel = () => {
    if (dirty && !window.confirm('Discard changes?')) return;
    close();
  };

  const onSave = async () => {
    setProblem(null);
    const found = validateAccess(draft, allRoles);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await save.mutateAsync({ roleIds: draft.roleIds, scope: toScope(draft) });
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const fieldErrors = error.fieldErrors;
        const pick = (prefix: string) =>
          Object.entries(fieldErrors).find(([key]) => key.startsWith(prefix))?.[1]?.[0];
        setErrors({
          roles: pick('role_ids'),
          cities: pick('scope.city_ids'),
          stores: pick('scope.store_ids')
        });
        if (!pick('role_ids') && !pick('scope.city_ids') && !pick('scope.store_ids')) {
          setProblem({ message: error.message, requestId: error.requestId });
        }
        return;
      }
      setProblem(
        error instanceof ApiError
          ? { message: error.message, requestId: error.requestId }
          : { message: "Couldn't save. Your changes are kept, try again." }
      );
      return;
    }
    toast.success(`Access saved for ${user.name}`);
    close();
  };

  return (
    <form
      noValidate
      className='flex h-full flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        void onSave();
      }}
    >
      <SheetHeader>
        <SheetTitle>Roles and access: {user.name}</SheetTitle>
        <SheetDescription>What they can do (roles) and where (scope).</SheetDescription>
      </SheetHeader>
      <div className='flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4'>
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        )}

        <fieldset className='flex flex-col gap-2'>
          <legend className='mb-2 text-sm font-semibold'>Roles *</legend>
          {roles.isError ? (
            <LoadError what='roles' error={roles.error} onRetry={() => void roles.refetch()} />
          ) : roles.isPending ? (
            <div role='status' aria-label='Loading roles' className='flex flex-col gap-2'>
              <Skeleton className='h-5 w-48' />
              <Skeleton className='h-5 w-40' />
            </div>
          ) : (
            allRoles.map((role) => {
              const id = `role-${role.id}`;
              return (
                <div key={role.id} className='flex items-center gap-2 text-sm'>
                  <Checkbox
                    id={id}
                    checked={draft.roleIds.includes(role.id)}
                    onCheckedChange={(checked) => toggleRole(role.id, checked === true)}
                    aria-invalid={errors.roles ? true : undefined}
                  />
                  <Label htmlFor={id} className='flex-1 font-normal'>
                    {role.name}
                  </Label>
                  <span className='text-muted-foreground text-xs'>
                    {SCOPE_LEVEL_LABELS[role.scope_level]}
                  </span>
                </div>
              );
            })
          )}
          {errors.roles && (
            <p role='alert' className='text-destructive text-xs font-semibold'>
              {errors.roles}
            </p>
          )}
        </fieldset>

        <div className='flex flex-col gap-2'>
          <span id={ids.scope} className='text-sm font-semibold'>
            Access scope *
          </span>
          <RadioGroup
            aria-labelledby={ids.scope}
            value={draft.level}
            onValueChange={(value) => update({ level: value as AccessDraft['level'] })}
          >
            {SCOPE_CHOICES.map((choice) => {
              const blocked = levelBlockedReason(choice.level, max);
              const id = `scope-${choice.level}`;
              return (
                <div key={choice.level} className='flex items-start gap-2 text-sm'>
                  <RadioGroupItem
                    id={id}
                    value={choice.level}
                    disabled={blocked !== null}
                    className='mt-0.5'
                  />
                  <Label htmlFor={id} className='flex flex-col items-start gap-0 font-normal'>
                    <span>{choice.label}</span>
                    <span className='text-muted-foreground text-xs'>{blocked ?? choice.hint}</span>
                  </Label>
                </div>
              );
            })}
          </RadioGroup>
          {draft.level !== 'platform' && (
            <div className='flex flex-col gap-1'>
              <Label htmlFor={ids.cities}>
                {draft.level === 'stores' ? 'City code' : 'City codes'}
              </Label>
              <Input
                id={ids.cities}
                value={draft.cities}
                placeholder={draft.level === 'stores' ? 'e.g. blr' : 'e.g. blr, hyd'}
                aria-invalid={errors.cities ? true : undefined}
                onChange={(e) => update({ cities: e.target.value })}
              />
              {errors.cities && (
                <p role='alert' className='text-destructive text-xs font-semibold'>
                  {errors.cities}
                </p>
              )}
            </div>
          )}
          {draft.level === 'stores' && (
            <div className='flex flex-col gap-1'>
              <Label htmlFor={ids.stores}>Store codes</Label>
              <Input
                id={ids.stores}
                value={draft.stores}
                placeholder='e.g. blr-hsr-01, blr-btm-02'
                aria-invalid={errors.stores ? true : undefined}
                onChange={(e) => update({ stores: e.target.value })}
              />
              {errors.stores && (
                <p role='alert' className='text-destructive text-xs font-semibold'>
                  {errors.stores}
                </p>
              )}
            </div>
          )}
          {draft.level !== 'platform' && (
            <p className='text-muted-foreground text-xs'>
              Type codes separated by commas. City and store pickers come with the Stores module.
            </p>
          )}
        </div>

        <p className='bg-muted text-muted-foreground rounded-md p-3 text-sm'>
          {accessSummary(draft, allRoles)}
        </p>
      </div>
      <SheetFooter className='flex-row justify-end border-t'>
        <Button type='button' variant='outline' onClick={onCancel}>
          Cancel
        </Button>
        <Button type='submit' loading={save.isPending} disabled={!dirty}>
          {save.isPending ? 'Saving…' : 'Save access'}
        </Button>
      </SheetFooter>
    </form>
  );
}
