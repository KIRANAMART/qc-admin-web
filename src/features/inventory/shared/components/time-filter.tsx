import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { RANGE_LABELS, type Range } from '../lib/days';

export function TimeFilter({
  value,
  ranges,
  onChange,
  className
}: {
  value: Range;
  ranges: readonly Range[];
  onChange: (range: Range) => void;
  className?: string;
}) {
  return (
    <NativeSelect
      aria-label='Time'
      className={className}
      value={value}
      onChange={(e) => onChange(ranges.find((one) => one === e.target.value) ?? value)}
    >
      {ranges.map((range) => (
        <NativeSelectOption key={range} value={range}>
          {RANGE_LABELS[range]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
