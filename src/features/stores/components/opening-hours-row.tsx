import { useId } from 'react';
import { Checkbox, FieldError } from '@kiranamart/ui-web';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { dayProblem, QUARTER_HOURS, type DayInput } from '../schemas/opening-hours';

// Midnight closes the day, so it comes last there.
const CLOSING_TIMES = [...QUARTER_HOURS.slice(1), QUARTER_HOURS[0]!];

/** One weekday: open or closed, from, to, or 24 hours. */
export function OpeningHoursRow({
  name,
  day,
  error,
  disabled,
  onChange
}: {
  name: string;
  day: DayInput;
  /** Shown after the first try to save. */
  error: string | undefined;
  disabled: boolean;
  onChange: (day: DayInput) => void;
}) {
  const id = useId();
  const wrong = error ? dayProblem(day) : null;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div role='group' aria-label={name} className='flex flex-col gap-1.5 py-2.5'>
      <div className='grid min-h-8 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[5.5rem_auto_1fr_auto]'>
        <span className='text-sm font-medium'>{name}</span>
        <Switch
          aria-label={`${name} open`}
          checked={day.open}
          disabled={disabled}
          onCheckedChange={(open) => onChange({ ...day, open })}
        />
        {!day.open || day.allDay ? (
          <span className='text-muted-foreground text-sm'>
            {day.open ? 'Open 24 hours' : 'Closed all day'}
          </span>
        ) : (
          <div className='flex items-center gap-2 text-sm'>
            <TimeSelect
              label={`${name} opens`}
              placeholder='From'
              times={QUARTER_HOURS}
              value={day.opensAt}
              invalid={wrong?.opensAt ?? false}
              describedBy={errorId}
              onChange={(opensAt) => onChange({ ...day, opensAt })}
            />
            to
            <TimeSelect
              label={`${name} closes`}
              placeholder='To'
              times={CLOSING_TIMES}
              value={day.closesAt}
              invalid={wrong?.closesAt ?? false}
              describedBy={errorId}
              onChange={(closesAt) => onChange({ ...day, closesAt })}
            />
          </div>
        )}
        {day.open && (
          <label htmlFor={`${id}-24h`} className='flex items-center gap-2 text-sm'>
            <Checkbox
              id={`${id}-24h`}
              aria-label={`${name} 24 hours`}
              checked={day.allDay}
              disabled={disabled}
              onCheckedChange={(allDay) => onChange({ ...day, allDay })}
            />
            24 h
          </label>
        )}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

function TimeSelect({
  label,
  placeholder,
  times,
  value,
  invalid,
  describedBy,
  onChange
}: {
  label: string;
  placeholder: string;
  times: string[];
  value: string;
  invalid: boolean;
  describedBy: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <NativeSelect
      aria-label={label}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className='w-24'
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <NativeSelectOption value='' disabled>
        {placeholder}
      </NativeSelectOption>
      {times.map((time) => (
        <NativeSelectOption key={time} value={time}>
          {time}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
