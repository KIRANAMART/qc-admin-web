import { createContext, useContext, useEffect, type RefObject } from 'react';

/** Set by MasterPanel; the form inside puts its "may this close?" question here. */
export const PanelGuardContext = createContext<RefObject<(() => boolean) | null> | null>(null);

/** Asks the form first when its panel is closed with Escape, the cross or a click beside it. */
export function usePanelGuard(mayClose: () => boolean) {
  const guardRef = useContext(PanelGuardContext);
  useEffect(() => {
    if (!guardRef) return;
    guardRef.current = mayClose;
    return () => {
      guardRef.current = null;
    };
  });
}
