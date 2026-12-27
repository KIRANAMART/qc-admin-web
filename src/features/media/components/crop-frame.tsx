'use client';

import Image from 'next/image';
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { moveCrop, turned } from '../lib/crop';
import type { Crop, MediaImageDetail } from '../types';

/** Arrow keys move the frame by this part of its size; with Shift by a tenth of that. */
const KEY_STEP = 0.05;
const ARROWS: Record<string, [x: number, y: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
};
/** The picture never gets higher than this, so the buttons stay on the screen. */
const STAGE_HEIGHT = 330;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The original with the square on it. Drag the square, or use the keyboard. */
export function CropFrame({
  image,
  crop,
  onChange,
  onZoom
}: {
  image: MediaImageDetail;
  crop: Crop;
  onChange: (crop: Crop) => void;
  onZoom: (closer: boolean) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop; scale: number } | null>(null);
  const { width, height } = turned(image, crop.rotate);

  const down = (e: PointerEvent<HTMLElement>) => {
    const shown = stage.current?.getBoundingClientRect().width;
    if (e.button !== 0 || !shown) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, crop, scale: width / shown };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const from = drag.current;
    if (!from) return;
    const { x, y, scale } = from;
    onChange(moveCrop(image, from.crop, (e.clientX - x) * scale, (e.clientY - y) * scale));
  };
  const stop = () => {
    drag.current = null;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === '+' || e.key === '=' || e.key === '-') {
      e.preventDefault();
      return onZoom(e.key !== '-');
    }
    const arrow = ARROWS[e.key];
    if (!arrow) return;
    e.preventDefault();
    const step = Math.max(1, crop.size * KEY_STEP * (e.shiftKey ? 0.1 : 1));
    onChange(moveCrop(image, crop, arrow[0] * step, arrow[1] * step));
  };

  const top = percent(crop.y, height);
  const bottom = percent(height - crop.y - crop.size, height);
  return (
    <div className='bg-muted flex justify-center rounded-lg p-3'>
      <div
        ref={stage}
        className='relative w-full overflow-hidden'
        style={{ aspectRatio: `${width} / ${height}`, maxWidth: (STAGE_HEIGHT * width) / height }}
      >
        <Image
          src={image.original_url}
          alt=''
          width={image.width}
          height={image.height}
          unoptimized
          draggable={false}
          className='absolute top-1/2 left-1/2 max-w-none'
          style={{
            width: percent(image.width, width),
            height: percent(image.height, height),
            transform: `translate(-50%, -50%) rotate(${crop.rotate}deg)`
          }}
        />
        {/* What falls away is dimmed: above, below, left and right of the square. */}
        <Shade style={{ inset: `0 0 auto 0`, height: top }} />
        <Shade style={{ inset: `auto 0 0 0`, height: bottom }} />
        <Shade style={{ top, bottom, left: 0, width: percent(crop.x, width) }} />
        <Shade
          style={{ top, bottom, right: 0, width: percent(width - crop.x - crop.size, width) }}
        />
        <button
          type='button'
          aria-label='Crop frame. Arrow keys move it, plus and minus zoom.'
          data-testid='crop-frame'
          className='border-primary focus-visible:ring-ring/50 absolute cursor-move touch-none border-2 outline-none focus-visible:ring-3'
          style={{
            top,
            left: percent(crop.x, width),
            width: percent(crop.size, width),
            height: percent(crop.size, height)
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
          onKeyDown={key}
          onWheel={(e) => onZoom(e.deltaY < 0)}
        />
      </div>
    </div>
  );
}

const Shade = ({ style }: { style: React.CSSProperties }) => (
  <span
    aria-hidden='true'
    className='bg-background/70 pointer-events-none absolute'
    style={style}
  />
);
