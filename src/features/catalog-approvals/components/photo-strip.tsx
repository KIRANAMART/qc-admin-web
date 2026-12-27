import { PhotoThumb } from './photo-thumb';

/** Small photos in a row; a click opens the large view when there is one. */
export function PhotoStrip({
  photos,
  onOpen
}: {
  photos: { id: string; url: string | null; label: string }[];
  onOpen?: (index: number) => void;
}) {
  if (photos.length === 0) return '-';
  return (
    <ul className='flex flex-wrap gap-2'>
      {photos.map(({ id, url, label }, index) => (
        <li key={id}>
          {onOpen ? (
            <button
              type='button'
              aria-label={`Open ${label}`}
              className='focus-visible:ring-ring/50 rounded-md outline-none focus-visible:ring-3'
              onClick={() => onOpen(index)}
            >
              <PhotoThumb url={url} className='size-16' />
            </button>
          ) : (
            <PhotoThumb url={url} alt={label} className='size-16' />
          )}
        </li>
      ))}
    </ul>
  );
}
