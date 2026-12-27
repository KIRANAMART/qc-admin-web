import { circlePoints } from '@/features/maps/lib/area-geometry';
import type { MapPoint } from '@/features/maps/types';
import { parseRadius, radiusText, SUGGESTED_RADIUS_KM } from '../schemas/radius';
import type { SavedArea } from '../types';

export const MIN_POINTS = 3;
export const MAX_POINTS = 100;
/** Corners a circle gets when it turns into a shape: few enough to drag. */
const CORNERS_OF_CIRCLE = 12;

/** The area on the screen: a radius as typed, or a shape that is open while it is being drawn. */
export type AreaDraft =
  | { mode: 'radius'; radius: string }
  | {
      mode: 'shape';
      points: MapPoint[];
      closed: boolean;
      /** The circle it came from, as long as nothing was changed: then going back loses nothing. */
      circle?: string;
    };

export interface AreaEditorState {
  draft: AreaDraft;
  /** Earlier drafts, for Undo. */
  history: AreaDraft[];
  selected: number | null;
  /** The corner that is being moved: a whole drag is one step for Undo. */
  moving: number | null;
}

export type AreaAction =
  | { type: 'radius'; radius: string }
  | { type: 'to-shape'; pin: MapPoint }
  | { type: 'to-radius'; radius: string }
  | { type: 'add'; point: MapPoint }
  | { type: 'close' }
  | { type: 'select'; index: number }
  | { type: 'move'; index: number; point: MapPoint }
  | { type: 'insert'; index: number; point: MapPoint }
  | { type: 'remove'; index: number }
  | { type: 'trim'; points: MapPoint[] }
  | { type: 'draw-new' }
  | { type: 'undo' }
  /** Back to the saved area. */
  | { type: 'reset'; area: SavedArea | null };

/** The saved area, or the suggested circle on the first visit. */
export function draftOf(area: SavedArea | null): AreaDraft {
  if (area?.mode === 'shape') {
    return {
      mode: 'shape',
      closed: true,
      points: area.points.map(({ latitude, longitude }) => ({ latitude, longitude }))
    };
  }
  return { mode: 'radius', radius: radiusText(area?.radius_km ?? SUGGESTED_RADIUS_KM) };
}

export const startState = (area: SavedArea | null): AreaEditorState => ({
  draft: draftOf(area),
  history: [],
  selected: null,
  moving: null
});

/** What going back to Radius starts with. */
export const radiusToGoBackTo = (state: AreaEditorState, saved: SavedArea | null): string => {
  if (state.draft.mode === 'radius') return state.draft.radius;
  const last = state.history.findLast((draft) => draft.mode === 'radius');
  const circle = state.draft.circle ?? (last?.mode === 'radius' ? last.radius : undefined);
  return circle ?? radiusText(saved?.radius_km ?? SUGGESTED_RADIUS_KM);
};

const shape = (points: MapPoint[], closed = true): AreaDraft => ({
  mode: 'shape',
  points,
  closed
});

export function areaReducer(state: AreaEditorState, action: AreaAction): AreaEditorState {
  if (action.type === 'reset') return startState(action.area);
  const { draft, history } = state;
  const next = (changed: AreaDraft, selected: number | null = null): AreaEditorState => ({
    draft: changed,
    history: [...history, draft],
    selected,
    moving: null
  });

  if (action.type === 'undo') {
    const last = history.at(-1);
    return last
      ? { draft: last, history: history.slice(0, -1), selected: null, moving: null }
      : state;
  }
  if (action.type === 'trim') return next(shape(action.points));

  if (draft.mode === 'radius') {
    switch (action.type) {
      case 'radius':
        return { ...state, draft: { mode: 'radius', radius: action.radius } };
      case 'to-shape': {
        const km = parseRadius(draft.radius) ?? SUGGESTED_RADIUS_KM;
        const points = circlePoints(action.pin, km, CORNERS_OF_CIRCLE);
        return next({ mode: 'shape', points, closed: true, circle: radiusText(km) });
      }
      default:
        return state;
    }
  }

  const { points, closed } = draft;
  switch (action.type) {
    case 'to-radius':
      // A new start: Undo is only offered for shapes.
      return {
        draft: { mode: 'radius', radius: action.radius },
        history: [],
        selected: null,
        moving: null
      };
    case 'draw-new':
      return next(shape([], false));
    case 'add':
      return closed || points.length >= MAX_POINTS
        ? state
        : next(shape([...points, action.point], false));
    case 'close':
      return closed || points.length < MIN_POINTS ? state : next(shape(points));
    case 'select':
      return { ...state, selected: action.index, moving: null };
    case 'move': {
      const moved = shape(points.with(action.index, action.point));
      return state.moving === action.index
        ? { ...state, draft: moved }
        : { ...next(moved, action.index), moving: action.index };
    }
    case 'insert': {
      if (points.length >= MAX_POINTS) return state;
      const at = action.index + 1;
      // The new corner is dragged right away, still the same step.
      return { ...next(shape(points.toSpliced(at, 0, action.point)), at), moving: at };
    }
    case 'remove':
      return points.length > MIN_POINTS ? next(shape(points.toSpliced(action.index, 1))) : state;
    default:
      return state;
  }
}

const samePoint = (a: MapPoint, b: MapPoint) =>
  a.latitude === b.latitude && a.longitude === b.longitude;

export function sameArea(a: AreaDraft, b: AreaDraft): boolean {
  if (a.mode === 'radius' || b.mode === 'radius') {
    return a.mode === 'radius' && b.mode === 'radius' && Number(a.radius) === Number(b.radius);
  }
  return (
    a.closed === b.closed &&
    a.points.length === b.points.length &&
    a.points.every((point, i) => samePoint(point, b.points[i]!))
  );
}
