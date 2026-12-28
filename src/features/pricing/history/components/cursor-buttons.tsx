import { Button } from '@kiranamart/ui-web';

/** The history grows all the time, so there are no page numbers. */
export function CursorButtons({
  meta,
  onMove
}: {
  meta: { next_cursor: string | null; prev_cursor: string | null } | undefined;
  onMove: (cursor: string) => void;
}) {
  if (!meta?.next_cursor && !meta?.prev_cursor) return null;
  return (
    <div className='flex gap-2'>
      <Button
        type='button'
        variant='outline'
        size='sm'
        disabled={!meta.prev_cursor}
        onClick={() => meta.prev_cursor && onMove(meta.prev_cursor)}
      >
        Previous
      </Button>
      <Button
        type='button'
        variant='outline'
        size='sm'
        disabled={!meta.next_cursor}
        onClick={() => meta.next_cursor && onMove(meta.next_cursor)}
      >
        Next
      </Button>
    </div>
  );
}
