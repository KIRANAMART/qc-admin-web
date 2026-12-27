'use client';

import { useState } from 'react';
import { Button, DialogFooter } from '@kiranamart/ui-web';
import { Slider } from '@/components/ui/slider';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { useCropImage } from '../api/use-crop-image';
import { biggest, resizeCrop, startCrop, turnCrop } from '../lib/crop';
import type { Crop, MediaImage, MediaImageDetail } from '../types';
import { CropFrame } from './crop-frame';

/** Each step of the plus and minus keys and of the slider. */
const STEP = 1.1;

/** The frame, zoom and turn, and saving it. */
export function CropTool({
  image,
  min,
  onReload,
  onDone,
  onCancel
}: {
  image: MediaImageDetail;
  min: number;
  onReload: () => void;
  onDone: (changed: MediaImage) => void;
  onCancel: () => void;
}) {
  const save = useCropImage();
  const [crop, setCrop] = useState(() => startCrop(image));
  const [problem, setProblem] = useState<{ text: string; requestId?: string } | null>(null);

  const most = biggest(image);
  const tooSmall = most < min;
  /** 1 = the biggest square. */
  const mostZoom = Math.max(1, most / min);
  const zoom = most / crop.size;
  const zoomTo = (next: number) => setCrop((now) => resizeCrop(image, now, most / next, min));

  const send = async (next: Crop | null) => {
    setProblem(null);
    try {
      onDone(await save.mutateAsync({ image, crop: next }));
    } catch (error) {
      if (!(error instanceof ApiError)) return setProblem({ text: 'Something went wrong.' });
      if (error.code === 'IMAGE_VERSION_CONFLICT') onReload();
      setProblem({ text: error.message, requestId: error.requestId });
    }
  };

  return (
    <>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.text}
        </AuthBanner>
      )}
      <CropFrame
        image={image}
        crop={crop}
        onChange={setCrop}
        onZoom={(closer) => zoomTo(closer ? zoom * STEP : zoom / STEP)}
      />
      <div className='flex items-center gap-4'>
        <span className='text-sm' aria-hidden='true'>
          Zoom
        </span>
        <Slider
          aria-label='Zoom'
          min={1}
          max={mostZoom}
          step={0.01}
          value={[Math.min(zoom, mostZoom)]}
          disabled={mostZoom === 1 || save.isPending}
          onValueChange={(value) => zoomTo(Array.isArray(value) ? value[0]! : (value as number))}
        />
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={save.isPending}
          onClick={() => setCrop((now) => turnCrop(image, now))}
        >
          Rotate
        </Button>
      </div>
      <p className='text-sm' aria-live='polite'>
        {tooSmall
          ? `This image is too small to crop: at least ${min} x ${min} px are needed.`
          : `Result: ${crop.size} x ${crop.size} px. The original is kept.`}
      </p>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={save.isPending} onClick={onCancel}>
          {image.crop ? 'Cancel' : 'Skip'}
        </Button>
        {image.crop && (
          <Button
            type='button'
            variant='outline'
            disabled={save.isPending}
            onClick={() => void send(null)}
          >
            Show whole picture
          </Button>
        )}
        <Button
          type='button'
          loading={save.isPending}
          disabled={tooSmall}
          onClick={() => void send(crop)}
        >
          Use this crop
        </Button>
      </DialogFooter>
    </>
  );
}
