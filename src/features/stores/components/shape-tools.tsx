import { Button } from '@kiranamart/ui-web';
import { MIN_POINTS, type AreaAction, type AreaEditorState } from '../lib/area-draft';

/** Buttons for a drawn shape. While drawing, Clear goes back to the saved area. */
export function ShapeTools({
  state: { draft, history, selected },
  dispatch,
  onCancelDrawing
}: {
  state: AreaEditorState;
  dispatch: (action: AreaAction) => void;
  onCancelDrawing: () => void;
}) {
  if (draft.mode === 'radius') return null;
  const { closed, points } = draft;
  return (
    <div className='flex flex-wrap gap-2'>
      <Button
        type='button'
        variant='outline'
        size='sm'
        disabled={history.length === 0}
        onClick={() => dispatch({ type: 'undo' })}
      >
        Undo
      </Button>
      {closed && (
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={selected === null || points.length <= MIN_POINTS}
          onClick={() => selected !== null && dispatch({ type: 'remove', index: selected })}
        >
          Remove point
        </Button>
      )}
      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={() => (closed ? dispatch({ type: 'draw-new' }) : onCancelDrawing())}
      >
        Clear
      </Button>
    </div>
  );
}
