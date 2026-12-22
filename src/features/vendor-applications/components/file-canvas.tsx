'use client';

import { useEffect, useRef, useState } from 'react';
import type { FileView } from '../hooks/use-file-view';
import type { OpenedFile } from '../lib/open-file';

/** Space around the page, in pixels (p-3 on both sides). */
const PADDING = 24;

/** One page of the file, drawn to fit; scrolls when zoomed in. */
export function FileCanvas({
  file,
  view,
  label,
  onBroken
}: {
  file: OpenedFile;
  view: FileView;
  label: string;
  onBroken: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  // The box, not the page inside it: turning a phone or resizing the window draws again.
  useEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setBox({ width: element.offsetWidth, height: element.offsetHeight })
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { page, zoom, rotation } = view;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || box.width <= PADDING || box.height <= PADDING) return;
    let live = true;
    file
      .draw(canvas, {
        page,
        zoom,
        rotation,
        boxWidth: box.width - PADDING,
        boxHeight: box.height - PADDING
      })
      .catch(() => {
        if (live) onBroken();
      });
    return () => {
      live = false;
    };
  }, [file, page, zoom, rotation, box, onBroken]);

  return (
    <div
      ref={boxRef}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focusable, so a zoomed page can be scrolled with the arrow keys
      tabIndex={0}
      role='group'
      aria-label={`${label}, scroll to see all of it`}
      className='focus-visible:ring-ring/50 absolute inset-0 grid overflow-auto rounded-lg p-3 outline-none focus-visible:ring-3'
    >
      <canvas
        ref={canvasRef}
        role='img'
        aria-label={`${label}, page ${page} of ${file.pages}`}
        className='m-auto max-w-none shadow-sm'
      />
    </div>
  );
}
