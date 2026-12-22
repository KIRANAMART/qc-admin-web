import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';

/** One filter above a list: "City: All", then every choice. Null = no filter. */
export function FilterSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  className
}: {
  label: string;
  value: Value | null;
  options: { value: Value; label: string }[];
  onChange: (value: Value | null) => void;
  className?: string;
}) {
  return (
    <NativeSelect
      aria-label={label}
      className={className}
      value={value ?? ''}
      onChange={(e) =>
        onChange(options.find((option) => option.value === e.target.value)?.value ?? null)
      }
    >
      <NativeSelectOption value=''>{label}: All</NativeSelectOption>
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {label}: {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
