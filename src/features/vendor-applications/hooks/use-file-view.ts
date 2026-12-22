import { useState } from 'react';
import type { PageView } from '../lib/open-file';

const ZOOMS = [1, 1.5, 2, 3, 4];

export type FileView = Pick<PageView, 'page' | 'zoom' | 'rotation'>;

const START: FileView = { page: 1, zoom: ZOOMS[0], rotation: 0 };

/** Page, zoom and rotation of the file on screen; another file starts from the beginning. */
export function useFileView(documentId: string, pages: number) {
  const [view, setView] = useState(START);
  const [shownId, setShownId] = useState(documentId);
  if (shownId !== documentId) {
    setShownId(documentId);
    setView(START);
  }
  const step = ZOOMS.indexOf(view.zoom);
  return {
    view,
    canZoomIn: step < ZOOMS.length - 1,
    canZoomOut: step > 0,
    zoomIn: () => setView((v) => ({ ...v, zoom: ZOOMS[ZOOMS.indexOf(v.zoom) + 1] ?? v.zoom })),
    zoomOut: () => setView((v) => ({ ...v, zoom: ZOOMS[ZOOMS.indexOf(v.zoom) - 1] ?? v.zoom })),
    rotate: () =>
      setView((v) => ({ ...v, rotation: ((v.rotation + 90) % 360) as FileView['rotation'] })),
    nextPage: () => setView((v) => ({ ...v, page: Math.min(pages, v.page + 1) })),
    previousPage: () => setView((v) => ({ ...v, page: Math.max(1, v.page - 1) }))
  };
}

export type FileViewControls = ReturnType<typeof useFileView>;
