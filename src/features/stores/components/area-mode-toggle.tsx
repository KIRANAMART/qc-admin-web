import { Button } from '@kiranamart/ui-web';
import type { AreaDraft } from '../lib/area-draft';

const MODES: { mode: AreaDraft['mode']; label: string }[] = [
  { mode: 'radius', label: 'Radius' },
  { mode: 'shape', label: 'Draw shape' }
];

/** A circle around the store, or a shape drawn by hand. */
export function AreaModeToggle({
  mode,
  canDraw,
  onChange
}: {
  mode: AreaDraft['mode'];
  /** Drawing needs the map. */
  canDraw: boolean;
  onChange: (mode: AreaDraft['mode']) => void;
}) {
  return (
    <div role='group' aria-label='How to draw' className='grid grid-cols-2 gap-2'>
      {MODES.map((option) => (
        <Button
          key={option.mode}
          type='button'
          variant={mode === option.mode ? 'secondary' : 'outline'}
          aria-pressed={mode === option.mode}
          disabled={option.mode === 'shape' && !canDraw}
          onClick={() => mode !== option.mode && onChange(option.mode)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
