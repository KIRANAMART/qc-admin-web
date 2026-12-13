'use client';

/**
 * Form contexts come from the design system, so ui-web's fields (Text, Textarea, Select, Checkbox,
 * SubmitButton) and the admin-only fields in src/components/forms/fields share one form state.
 */
export {
  fieldContext,
  formContext,
  useFieldContext,
  useFormContext,
  useFieldInvalid,
  type BaseFieldProps
} from '@kiranamart/ui-web';
