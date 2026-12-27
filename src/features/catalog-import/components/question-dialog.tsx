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

/** A question with two answers. It stays open while the answer is being carried out. */
export function QuestionDialog({
  open,
  title,
  description,
  yes,
  no,
  busy,
  destructive = false,
  children,
  onYes,
  onNo
}: {
  open: boolean;
  title: string;
  description: string;
  yes: string;
  no: string;
  busy: boolean;
  destructive?: boolean;
  children?: ReactNode;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !busy && onNo()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button type='button' variant='outline' disabled={busy} onClick={onNo}>
            {no}
          </Button>
          <Button
            type='button'
            variant={destructive ? 'destructive' : 'default'}
            loading={busy}
            onClick={onYes}
          >
            {yes}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
