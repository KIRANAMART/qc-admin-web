'use client';

import { useId, useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldLabel,
  Input
} from '@kiranamart/ui-web';
import { NOTE_MAX, toNote } from '../schemas/note';

/** The last question before customers or vendors notice a change. The note goes to the change history. */
export function SettingDialog({
  title,
  intro,
  confirmLabel,
  savingLabel = 'Saving…',
  notePlaceholder = 'Why, for example higher rider cost',
  destructive = false,
  saving,
  onConfirm,
  onCancel,
  children
}: {
  title: string;
  /** Read out with the title. */
  intro: ReactNode;
  confirmLabel: string;
  savingLabel?: string;
  notePlaceholder?: string;
  destructive?: boolean;
  saving: boolean;
  onConfirm: (note: string | null) => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const [note, setNote] = useState('');
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !saving && onCancel()}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{intro}</DialogDescription>
        </DialogHeader>
        {children && <div className='flex flex-col gap-3 text-sm'>{children}</div>}
        <Field data-disabled={saving || undefined}>
          <FieldLabel htmlFor={id}>Note</FieldLabel>
          <Input
            id={id}
            value={note}
            maxLength={NOTE_MAX}
            disabled={saving}
            autoComplete='off'
            placeholder={notePlaceholder}
            aria-describedby={`${id}-help`}
            onChange={(e) => setNote(e.target.value)}
          />
          <FieldDescription id={`${id}-help`}>For staff, in the change history</FieldDescription>
        </Field>
        <DialogFooter>
          <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type='button'
            variant={destructive ? 'destructive' : 'default'}
            loading={saving}
            onClick={() => onConfirm(toNote(note))}
          >
            {saving ? savingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
