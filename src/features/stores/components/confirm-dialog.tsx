'use client';

import type { ReactNode } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';

/** One question before a change that customers notice, or that loses work. */
export function ConfirmDialog({
  open,
  title,
  children,
  details,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  saving = false,
  onConfirm,
  onCancel
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  /** Below the question: a list or a box, which can't be part of its text. */
  details?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  saving?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{children}</DialogDescription>
        </DialogHeader>
        {details}
        <DialogFooter>
          <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type='button'
            variant={destructive ? 'destructive' : 'default'}
            loading={saving}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
