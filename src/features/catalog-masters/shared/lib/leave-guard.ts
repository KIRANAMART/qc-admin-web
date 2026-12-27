import type { MouseEvent } from 'react';

/** Asks before unsaved changes are lost: by a button (`mayLeave`) or by a link (`guardLink`). */
export function leaveGuard(isUnchanged: () => boolean) {
  const mayLeave = () => isUnchanged() || window.confirm('Discard changes?');
  return {
    mayLeave,
    guardLink: (e: MouseEvent) => {
      if (!mayLeave()) e.preventDefault();
    }
  };
}
