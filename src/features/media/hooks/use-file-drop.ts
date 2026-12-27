import { useEffect, useRef, useState } from 'react';

const filesIn = (e: DragEvent) =>
  Array.from(e.dataTransfer?.items ?? []).filter(({ kind }) => kind === 'file').length;

/**
 * Files dragged from the computer onto the page. Gives how many are above it now, or null. The
 * browser itself would leave the page and open the file.
 */
export function useFileDrop({
  disabled = false,
  onDrop
}: {
  disabled?: boolean;
  onDrop: (files: File[]) => void;
}): number | null {
  const [over, setOver] = useState<number | null>(null);
  const callback = useRef(onDrop);
  useEffect(() => {
    callback.current = onDrop;
  });

  useEffect(() => {
    if (disabled) return;
    const dragOver = (e: DragEvent) => {
      const count = filesIn(e);
      if (count === 0) return;
      e.preventDefault();
      setOver(count);
    };
    const leave = (e: DragEvent) => {
      // Without a related element the pointer left the window, not just one element.
      if (!e.relatedTarget) setOver(null);
    };
    const drop = (e: DragEvent) => {
      const files = Array.from(e.dataTransfer?.files ?? []);
      setOver(null);
      if (files.length === 0) return;
      e.preventDefault();
      callback.current(files);
    };
    window.addEventListener('dragover', dragOver);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', dragOver);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [disabled]);

  return disabled ? null : over;
}
