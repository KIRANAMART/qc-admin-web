import { countOf } from '@/features/catalog-masters/shared/lib/format';

/** Lies over the page while files are dragged above it. */
export function DropHint({ files }: { files: number }) {
  return (
    <div
      role='status'
      className='bg-background/90 border-primary pointer-events-none absolute inset-0 z-20 flex min-h-48 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-center'
    >
      <strong>Drop to upload {countOf(files, 'file')}</strong>
      <span className='text-muted-foreground text-sm'>
        JPG, PNG or WebP, at least 800 x 800 px, up to 10 MB each
      </span>
    </div>
  );
}
