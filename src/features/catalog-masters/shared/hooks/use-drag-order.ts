import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

interface Drag {
  from: number;
  /** The gap the item would land in: 0 = before the first one, count = after the last one. */
  gap: number;
  x: number;
  y: number;
}

export interface DragOrder {
  /** Index of the item that is being dragged. */
  dragging: number | null;
  pointer: { x: number; y: number } | null;
  /** Where to draw the "it lands here" line; null when it would stay where it is. */
  lineAt: (index: number) => 'before' | 'after' | null;
  itemRef: (id: string) => (element: HTMLElement | null) => void;
  handleProps: (index: number) => {
    onPointerDown: (e: PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: PointerEvent<HTMLElement>) => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  };
}

/**
 * Changing the order of a short list by its handles: with a mouse or finger, or with the arrow keys
 * while a handle has the focus. Escape stops a drag. Works on neighbours only, so an item can never
 * land in another list. `grid` = tiles in rows (KAN-375) instead of one below the other.
 */
export function useDragOrder({
  ids,
  grid = false,
  disabled = false,
  onMove,
  onDragging
}: {
  ids: string[];
  grid?: boolean;
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  /** Tells the screen around the list that a drag started or ended. */
  onDragging?: (active: boolean) => void;
}): DragOrder {
  const elements = useRef(new Map<string, HTMLElement>());
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The handle that keeps the focus after an arrow key; moving a row in the page drops it. */
  const refocus = useRef<string | null>(null);

  useEffect(() => {
    const id = refocus.current;
    if (id === null) return;
    const handle = elements.current.get(id)?.querySelector<HTMLElement>('[data-drag-handle]');
    if (handle && document.activeElement === document.body) handle.focus();
  });

  const gapAt = (x: number, y: number) =>
    ids.filter((id) => {
      const box = elements.current.get(id)?.getBoundingClientRect();
      if (!box) return false;
      if (!grid) return y > box.top + box.height / 2;
      return y > box.bottom || (y >= box.top && x > box.left + box.width / 2);
    }).length;

  const stop = () => {
    setDrag(null);
    onDragging?.(false);
  };
  const landsAt = ({ from, gap }: Drag) => (gap > from ? gap - 1 : gap);

  return {
    dragging: drag?.from ?? null,
    pointer: drag && { x: drag.x, y: drag.y },
    lineAt: (index) => {
      if (!drag || landsAt(drag) === drag.from) return null;
      if (drag.gap === index) return 'before';
      return drag.gap === ids.length && index === ids.length - 1 ? 'after' : null;
    },
    itemRef: (id) => (element) => {
      if (element) elements.current.set(id, element);
      else elements.current.delete(id);
    },
    handleProps: (index) => ({
      onPointerDown: (e) => {
        if (disabled || e.button !== 0) return;
        refocus.current = null;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setDrag({ from: index, gap: index, x: e.clientX, y: e.clientY });
        onDragging?.(true);
      },
      onPointerMove: (e) => {
        if (drag)
          setDrag({ ...drag, gap: gapAt(e.clientX, e.clientY), x: e.clientX, y: e.clientY });
      },
      onPointerUp: () => {
        if (!drag) return;
        const to = landsAt(drag);
        stop();
        if (to !== drag.from) onMove(drag.from, to);
      },
      onPointerCancel: stop,
      onKeyDown: (e) => {
        if (e.key === 'Escape' && drag) {
          e.stopPropagation();
          return stop();
        }
        const step = STEPS[e.key] ?? 0;
        if (step === 0 || drag) return;
        e.preventDefault();
        const to = index + step;
        if (disabled || to < 0 || to >= ids.length) return;
        refocus.current = ids[index]!;
        onMove(index, to);
      }
    })
  };
}

const STEPS: Record<string, number> = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };

/** The list with one item moved to another place. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
