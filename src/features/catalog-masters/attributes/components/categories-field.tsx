'use client';

import {
  Checkbox,
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Skeleton,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCategoryList } from '../../categories/api/use-category-list';
import type { Attribute } from '../types';

/** Which main categories ask for the attribute. Everything below them follows. */
export function CategoriesField({
  saved,
  disabled
}: {
  /** Categories the attribute has now: still shown when the tree can't be loaded. */
  saved: Attribute['categories'];
  disabled: boolean;
}) {
  const field = useFieldContext<string[]>();
  const isInvalid = useFieldInvalid();
  const list = useCategoryList();
  const main = list.data?.data.filter(({ parent_id: parent }) => parent === null);
  const options = main ?? saved;
  const picked = field.state.value;

  return (
    <FieldSet>
      <FieldLegend variant='label'>
        Main categories<span aria-hidden='true'> *</span>
      </FieldLegend>
      {list.isPending && (
        <div role='status' aria-label='Loading categories' className='flex flex-col gap-2'>
          <Skeleton className='h-5 w-48' />
          <Skeleton className='h-5 w-40' />
        </div>
      )}
      {!list.isPending && options.length > 0 && (
        <div className='grid gap-x-4 gap-y-1 sm:grid-cols-2'>
          {options.map(({ id, name }) => (
            <Field key={id} orientation='horizontal' data-disabled={disabled || undefined}>
              <Checkbox
                id={`category-${id}`}
                checked={picked.includes(id)}
                disabled={disabled}
                aria-invalid={isInvalid || undefined}
                onCheckedChange={(checked) =>
                  field.handleChange(checked ? [...picked, id] : picked.filter((one) => one !== id))
                }
              />
              <FieldLabel htmlFor={`category-${id}`} className='min-h-9 flex-1 font-normal'>
                {name}
              </FieldLabel>
            </Field>
          ))}
        </div>
      )}
      {main?.length === 0 && (
        <p className='text-muted-foreground text-sm'>
          There are no categories yet. Add one first, or pick All categories.
        </p>
      )}
      {list.isError && !list.data && (
        <LoadError what='the categories' error={list.error} onRetry={() => void list.refetch()} />
      )}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
