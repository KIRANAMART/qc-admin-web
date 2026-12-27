import { Button } from '@kiranamart/ui-web';

/** In place of the map: it failed to load, or this environment has none yet (KAN-268). */
export function AreaMapMissing({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className='flex h-44 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-4 text-center md:h-120'>
      <p className='font-semibold'>{onRetry ? "The map didn't load" : 'No map here yet'}</p>
      <p className='text-muted-foreground text-sm'>
        You can still set a radius. Drawing a shape needs the map.
      </p>
      {onRetry && (
        <Button type='button' variant='outline' onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
