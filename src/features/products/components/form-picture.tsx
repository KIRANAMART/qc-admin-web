'use client';

import { Badge } from '@kiranamart/ui-web';
import type { CatalogImage } from '@/features/catalog-masters/shared/types';
import { useMediaImage } from '@/features/media/api/use-media-image';
import { MediaPicture } from '@/features/media/components/media-picture';

interface Props {
  image: CatalogImage;
  preview?: string;
  alt?: string;
  className?: string;
}

/** A picture of the form. While its shop sizes are being made it looks again by itself. */
export function FormPicture(props: Props) {
  return props.image.status === 'processing' ? <Live {...props} /> : <Picture {...props} />;
}

function Live(props: Props) {
  const { data } = useMediaImage(props.image.id);
  return <Picture {...props} image={data ?? props.image} />;
}

const Picture = ({ image, preview, alt, className }: Props) => (
  <span className='relative block'>
    <MediaPicture image={image} preview={preview} alt={alt} className={className} />
    {image.status !== 'ready' && (
      <Badge
        variant={image.status === 'failed' ? 'destructive' : 'secondary'}
        className='absolute top-1.5 left-1.5'
      >
        {image.status === 'failed' ? 'Failed' : 'Working on it'}
      </Badge>
    )}
  </span>
);
