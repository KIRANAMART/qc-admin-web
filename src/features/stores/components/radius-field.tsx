import { useId } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel, Input } from '@kiranamart/ui-web';
import { radiusSchema } from '../schemas/radius';

/** The radius in km. The handle on the map writes the same value. */
export function RadiusField({
  value,
  invalid,
  onChange
}: {
  value: string;
  /** Wrong for another reason than the number itself, for example an overlap. */
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const result = radiusSchema.safeParse(value);
  const error = result.success ? undefined : result.error.issues[0]!.message;
  const isInvalid = invalid || error !== undefined;
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id}>Radius in km</FieldLabel>
      <Input
        id={id}
        inputMode='decimal'
        autoComplete='off'
        maxLength={5}
        placeholder='0.5 to 10'
        value={value}
        aria-invalid={isInvalid}
        aria-describedby={`${id}-help`}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <FieldError id={`${id}-help`}>{error}</FieldError>
      ) : (
        <FieldDescription id={`${id}-help`}>
          0.5 to 10 km, straight line from the pin
        </FieldDescription>
      )}
    </Field>
  );
}
