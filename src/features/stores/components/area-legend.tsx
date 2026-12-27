import { cn } from '@/lib/utils';

/** What the lines on the area map mean. */
export function AreaLegend({
  showsOverlap = false,
  showsSaved = false
}: {
  showsOverlap?: boolean;
  showsSaved?: boolean;
}) {
  const items = [
    { label: 'This store', line: 'border-primary' },
    { label: 'Other stores', line: 'border-muted-foreground border-dashed' },
    ...(showsOverlap ? [{ label: 'Overlap', line: 'border-destructive' }] : []),
    ...(showsSaved ? [{ label: 'Saved area', line: 'border-primary border-dotted' }] : [])
  ];
  return (
    <ul className='text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs'>
      {items.map(({ label, line }) => (
        <li key={label} className='flex items-center gap-1.5'>
          <span className={cn('h-3 w-4 rounded-sm border-2', line)} />
          {label}
        </li>
      ))}
    </ul>
  );
}
