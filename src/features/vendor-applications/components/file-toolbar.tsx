import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import type { FileViewControls } from '../hooks/use-file-view';

/** Page, zoom and rotate. There is no Download button on purpose. */
export function FileToolbar({
  controls,
  pages,
  onFullScreen
}: {
  controls: FileViewControls;
  pages: number;
  /** Left out in the full screen view itself. */
  onFullScreen?: () => void;
}) {
  const { view } = controls;
  return (
    <div className='flex flex-wrap items-center gap-1.5'>
      {pages > 1 && (
        <>
          <Button
            variant='outline'
            size='icon'
            aria-label='Previous page'
            disabled={view.page === 1}
            onClick={controls.previousPage}
          >
            <Icons.chevronLeft aria-hidden='true' />
          </Button>
          <span className='text-sm tabular-nums' aria-live='polite'>
            Page {view.page} of {pages}
          </span>
          <Button
            variant='outline'
            size='icon'
            aria-label='Next page'
            disabled={view.page === pages}
            onClick={controls.nextPage}
          >
            <Icons.chevronRight aria-hidden='true' />
          </Button>
        </>
      )}
      <Button
        variant='outline'
        size='icon'
        aria-label='Zoom out'
        disabled={!controls.canZoomOut}
        onClick={controls.zoomOut}
      >
        <Icons.minus aria-hidden='true' />
      </Button>
      <span className='w-11 text-center text-sm tabular-nums' aria-live='polite'>
        {view.zoom * 100}%
      </span>
      <Button
        variant='outline'
        size='icon'
        aria-label='Zoom in'
        disabled={!controls.canZoomIn}
        onClick={controls.zoomIn}
      >
        <Icons.add aria-hidden='true' />
      </Button>
      <Button variant='outline' onClick={controls.rotate}>
        Rotate
      </Button>
      {onFullScreen && (
        <Button variant='outline' onClick={onFullScreen}>
          Full screen
        </Button>
      )}
    </div>
  );
}
