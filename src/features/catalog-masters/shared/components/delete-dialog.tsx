'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Button,
  buttonVariants,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';

export interface DeleteTarget {
  name: string;
  /** What the question says. */
  question: string;
  /** Set when something still uses it: then there is nothing to confirm, only this explanation. */
  blocked: string | null;
  /** "View 38 products", when there are any and the admin may see them. */
  products: { label: string; href: string } | null;
  /** Another way out when it can't be deleted, e.g. "Hide product". */
  instead?: { label: string; onClick: () => void };
}

/**
 * Deleting a catalog master: a question when nothing uses it, else why it can't be deleted. The
 * backend checks again, so a product added in the meantime turns the question into the explanation.
 */
export function DeleteDialog({
  target,
  what,
  onDelete,
  onClose
}: {
  /** Null keeps the dialog closed. */
  target: DeleteTarget | null;
  /** category, brand, attribute, tax class */
  what: string;
  onDelete: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen && !deleting) onClose();
      }}
    >
      <DialogContent>
        {target && (
          <Body
            key={target.name}
            target={target}
            what={what}
            deleting={deleting}
            onDelete={async () => {
              setDeleting(true);
              try {
                await onDelete();
              } finally {
                setDeleting(false);
              }
            }}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({
  target,
  what,
  deleting,
  onDelete,
  onClose
}: {
  target: DeleteTarget;
  what: string;
  deleting: boolean;
  onDelete: () => Promise<void>;
  onClose: () => void;
}) {
  const [refused, setRefused] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ text: string; requestId?: string } | null>(null);
  const blocked = target.blocked ?? refused;

  const confirm = async () => {
    setProblem(null);
    try {
      await onDelete();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setRefused(error.message);
      else if (error instanceof ApiError && error.status === 404) {
        // Someone else deleted it first: the list is loaded again, nothing left to do.
        toast.success(`${target.name} was already deleted`);
        onClose();
      } else {
        setProblem(
          error instanceof ApiError
            ? { text: error.message, requestId: error.requestId }
            : { text: 'Something went wrong. Please try again.' }
        );
      }
      return;
    }
    toast.success(`${target.name} deleted`);
    onClose();
  };

  if (blocked) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{target.name} can&apos;t be deleted</DialogTitle>
          <DialogDescription>{blocked}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            Close
          </Button>
          {target.products && (
            <Link href={target.products.href} className={buttonVariants()}>
              {target.products.label}
            </Link>
          )}
          {target.instead && (
            <Button type='button' onClick={target.instead.onClick}>
              {target.instead.label}
            </Button>
          )}
        </DialogFooter>
      </>
    );
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete {target.name}?</DialogTitle>
        <DialogDescription>{target.question}</DialogDescription>
      </DialogHeader>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.text}
        </AuthBanner>
      )}
      <DialogFooter>
        <Button type='button' variant='outline' disabled={deleting} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type='button'
          variant='destructive'
          loading={deleting}
          onClick={() => void confirm()}
        >
          {deleting ? 'Deleting…' : `Delete ${what}`}
        </Button>
      </DialogFooter>
    </>
  );
}
