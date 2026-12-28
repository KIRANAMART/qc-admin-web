import { useEffect, type RefObject } from 'react';

/** Tells the page if something would be lost, at the moment it asks. */
export function useDirtyRef(ref: RefObject<() => boolean>, isDirty: () => boolean) {
  useEffect(() => {
    ref.current = isDirty;
    return () => {
      ref.current = () => false;
    };
  });
}
