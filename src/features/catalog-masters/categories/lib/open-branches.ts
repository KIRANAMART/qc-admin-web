import { useMemo, useSyncExternalStore } from 'react';

// Which branches of the tree are open is a habit of one person on one computer, so it stays in the
// browser and not in the URL (CAT-W1.1).
const KEY = 'qc-admin.catalog.open-categories';
const listeners = new Set<() => void>();
/** Used when the browser has no storage (private window). */
let memory = '[]';

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? '[]';
  } catch {
    return memory;
  }
}

function write(ids: Iterable<string>) {
  memory = JSON.stringify([...ids]);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // Storage is full or blocked: the memory above is enough for this visit.
  }
  for (const listener of listeners) listener();
}

function parse(raw: string): Set<string> {
  try {
    const ids: unknown = JSON.parse(raw);
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

/** Opens branches from another screen, so a new category is visible in the tree. */
export const openBranches = (ids: string[]) => write(new Set([...parse(read()), ...ids]));

export function useOpenBranches() {
  const raw = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => '[]'
  );
  const open = useMemo(() => parse(raw), [raw]);
  return {
    open,
    toggle: (id: string) => {
      const next = new Set(open);
      if (!next.delete(id)) next.add(id);
      write(next);
    },
    closeAll: () => write([])
  };
}
