'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';

/**
 * Asks before a big form is left with unsaved changes: on Cancel (`leave`), on any link of the page
 * (menu, breadcrumbs) and when the tab is closed. Not on the browser's back button: Next.js has no
 * way to stop that.
 */
export function useLeaveQuestion({
  isDirty,
  title = 'Leave without saving?',
  children
}: {
  /** Asked at that moment, so the form doesn't have to report every change. */
  isDirty: () => boolean;
  title?: string;
  /** What is lost. */
  children: ReactNode;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  const dirty = useRef(isDirty);
  useEffect(() => {
    dirty.current = isDirty;
  });

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current()) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null;
      if (!link || !leavesPage(e, link) || !dirty.current()) return;
      e.preventDefault();
      // Before Next's own link handler sees it.
      e.stopPropagation();
      setTarget(`${link.pathname}${link.search}${link.hash}`);
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, { capture: true });
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, { capture: true });
    };
  }, []);

  return {
    leave: (href: string) => (dirty.current() ? setTarget(href) : router.push(href)),
    question: (
      <ConfirmDialog
        open={target !== null}
        title={title}
        confirmLabel='Leave'
        cancelLabel='Keep editing'
        destructive
        onConfirm={() => {
          if (target) router.push(target);
          setTarget(null);
        }}
        onCancel={() => setTarget(null)}
      >
        {children}
      </ConfirmDialog>
    )
  };
}

/** A plain click on a link to another page of the portal; a new tab loses nothing. */
const leavesPage = (e: MouseEvent, link: HTMLAnchorElement) =>
  e.button === 0 &&
  !e.metaKey &&
  !e.ctrlKey &&
  !e.shiftKey &&
  !e.altKey &&
  link.href !== '' &&
  link.target !== '_blank' &&
  link.origin === window.location.origin;
