'use client';

import {
  Checkbox,
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  useFieldContext
} from '@kiranamart/ui-web';

/** Main categories only: is it food? Then its product forms ask for food type and shelf life. */
export function FoodField({ isMedicine, disabled }: { isMedicine: boolean; disabled: boolean }) {
  const field = useFieldContext<boolean>();
  return (
    <Field orientation='horizontal' data-disabled={disabled || isMedicine || undefined}>
      <Checkbox
        id={field.name}
        checked={field.state.value && !isMedicine}
        disabled={disabled || isMedicine}
        aria-describedby={`${field.name}-hint`}
        onCheckedChange={(checked) => field.handleChange(checked)}
      />
      <FieldContent>
        <FieldLabel htmlFor={field.name}>This is food</FieldLabel>
        <FieldDescription id={`${field.name}-hint`}>
          {isMedicine
            ? 'Medicines are not food'
            : 'Its products need a veg or non-veg mark. Switch it off for cleaning or pet care'}
        </FieldDescription>
      </FieldContent>
    </Field>
  );
}
