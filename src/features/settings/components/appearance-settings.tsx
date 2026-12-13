'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { Icons } from '@/components/icons';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle
} from '@kiranamart/ui-web';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useSidebar } from '@/components/ui/sidebar';
import { SettingsSection } from './settings-section';

const MODES = [
  { value: 'light', label: 'Light', icon: Icons.sun },
  { value: 'dark', label: 'Dark', icon: Icons.moon },
  { value: 'system', label: 'System', icon: Icons.laptop }
] as const;

// next-themes only knows the mode in the browser; render no selection on the server
const subscribeNoop = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

/** Applies instantly, like the header's theme picker: there is nothing to save. */
export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const { open, setOpen } = useSidebar();
  const mounted = useMounted();

  return (
    <SettingsSection
      title='Appearance'
      description='Pick light or dark mode. Colours and fonts come from the KiranaMart design system. Changes apply right away and are remembered on this device.'
    >
      <FieldSet>
        <FieldLegend variant='label'>Mode</FieldLegend>
        <RadioGroup
          value={mounted ? (theme ?? 'system') : ''}
          onValueChange={(value) => setTheme(String(value))}
          className='grid-cols-3'
        >
          {MODES.map(({ value, label, icon: Icon }) => (
            <FieldLabel key={value} htmlFor={`mode-${value}`}>
              <Field orientation='horizontal'>
                <FieldContent className='flex-row items-center gap-2'>
                  <Icon className='text-muted-foreground size-4' />
                  <FieldTitle>{label}</FieldTitle>
                </FieldContent>
                <RadioGroupItem id={`mode-${value}`} value={value} />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend variant='label'>Sidebar</FieldLegend>
        <FieldDescription>
          How the sidebar starts on desktop. ⌘B toggles it any time.
        </FieldDescription>
        <RadioGroup
          value={open ? 'expanded' : 'collapsed'}
          onValueChange={(value) => setOpen(value === 'expanded')}
          className='grid-cols-2'
        >
          {[
            { value: 'expanded', label: 'Expanded', hint: 'Icons and labels' },
            { value: 'collapsed', label: 'Collapsed', hint: 'Icons only' }
          ].map((option) => (
            <FieldLabel key={option.value} htmlFor={`sidebar-${option.value}`}>
              <Field orientation='horizontal'>
                <FieldContent>
                  <FieldTitle>{option.label}</FieldTitle>
                  <FieldDescription>{option.hint}</FieldDescription>
                </FieldContent>
                <RadioGroupItem id={`sidebar-${option.value}`} value={option.value} />
              </Field>
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>
    </SettingsSection>
  );
}
