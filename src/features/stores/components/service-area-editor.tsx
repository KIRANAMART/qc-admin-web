'use client';

import { useEffect, useMemo, useReducer, useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { snapToAreas, trimToFit } from '@/features/maps/lib/area-geometry';
import type { AreaTool, MapPoint } from '@/features/maps/types';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useSaveServiceArea } from '../api/use-save-service-area';
import { checkArea, formatKm2, lostKm2 } from '../lib/area-check';
import {
  areaReducer,
  draftOf,
  MAX_POINTS,
  MIN_POINTS,
  radiusToGoBackTo,
  sameArea,
  startState,
  type AreaAction,
  type AreaDraft
} from '../lib/area-draft';
import { otherAreas, overlapText } from '../lib/area-text';
import {
  MAX_RADIUS_KM,
  MIN_RADIUS_KM,
  nearestRadius,
  parseRadius,
  RADIUS_STEP_KM,
  radiusText,
  SUGGESTED_RADIUS_KM
} from '../schemas/radius';
import type { SavedArea, StoreServiceArea } from '../types';
import { AreaLegend } from './area-legend';
import { AreaMapMissing } from './area-map-missing';
import { AreaModeToggle } from './area-mode-toggle';
import { ConfirmDialog } from './confirm-dialog';
import { RadiusField } from './radius-field';
import { ShapeTools } from './shape-tools';

type Notice =
  | { kind: 'conflict' }
  | { kind: 'problem'; text: string; requestId?: string }
  | { kind: 'trimmed' };

/** STR-W3.1 service area editor: a radius or a drawn shape, checked while drawing. */
export function ServiceAreaEditor({
  saved,
  store,
  neighbours,
  onDirty,
  onSaved,
  onReload,
  onNeighboursChanged
}: {
  /** The area the editor started with; null before the first save. */
  saved: SavedArea | null;
  store: StoreServiceArea['store'];
  neighbours: StoreServiceArea['neighbours'];
  onDirty: (dirty: boolean) => void;
  onSaved: (view: StoreServiceArea) => void;
  onReload: () => Promise<void>;
  /** The backend knows an overlap that is not on this map: load the areas around again. */
  onNeighboursChanged: () => void;
}) {
  const adapter = useMapAdapter();
  const [mapFailed, setMapFailed] = useState(false);
  const [state, setState] = useReducer(areaReducer, saved, startState);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [question, setQuestion] = useState<'smaller' | 'leave-shape' | null>(null);
  const save = useSaveServiceArea(store.id);

  const { draft } = state;
  const check = useMemo(() => checkArea(draft, store, neighbours), [draft, store, neighbours]);
  const changed = !sameArea(draft, draftOf(saved));
  const saving = save.isPending;
  const hasOverlap = check.overlaps.length > 0;
  // A moved pin: the same radius around the new place is a new area.
  const hasNews = changed || saved === null || saved.store_moved;
  const canSave = hasNews && check.points !== null && !check.problem && !hasOverlap;
  const lost = saved && check.points && canSave ? lostKm2(saved.points, check.points) : 0;

  useEffect(() => onDirty(changed), [changed, onDirty]);

  /** Every change on the screen makes an old message wrong. */
  const dispatch = (action: AreaAction) => {
    setNotice(null);
    setState(action);
  };
  const reset = () => dispatch({ type: 'reset', area: saved });

  const isDrawing = draft.mode === 'shape' && !draft.closed;
  useEffect(() => {
    if (!isDrawing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setState({ type: 'reset', area: saved });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isDrawing, saved]);

  async function send() {
    setNotice(null);
    try {
      const view = await save.mutateAsync({ draft, version: saved?.version ?? null });
      toast.success('Service area saved');
      onSaved(view);
    } catch (error) {
      setQuestion(null);
      showProblem(error);
    }
  }

  function showProblem(error: unknown) {
    if (error instanceof ApiError) {
      if (error.code === 'SERVICE_AREA_VERSION_CONFLICT') return setNotice({ kind: 'conflict' });
      const field = Object.values(error.fieldErrors)[0]?.[0];
      if (error.code === 'SERVICE_AREA_OVERLAP' || field) {
        if (!field) onNeighboursChanged();
        return setNotice({ kind: 'problem', text: field ?? error.message });
      }
    }
    // 403, 5xx...: toast with the request id, the drawing stays.
    void handleApiError(error, undefined, 'mutation');
  }

  const onSave = () => (store.status === 'open' && lost > 0 ? setQuestion('smaller') : void send());

  function onMode(mode: AreaDraft['mode']) {
    if (mode === 'shape') return dispatch({ type: 'to-shape', pin: store });
    // The circle was only turned into corners: nothing to lose.
    if (draft.mode === 'shape' && draft.circle) return toRadius();
    setQuestion('leave-shape');
  }
  function toRadius() {
    setQuestion(null);
    dispatch({ type: 'to-radius', radius: radiusToGoBackTo(state, saved) });
  }

  const trimmed = useMemo(
    () =>
      hasOverlap && check.points && !check.problem && !check.insideOf
        ? trimToFit({
            points: check.points,
            pin: store,
            others: neighbours.map((other) => other.points),
            maxPoints: MAX_POINTS,
            round: draft.mode === 'radius'
          })
        : null,
    [hasOverlap, check, store, neighbours, draft.mode]
  );

  const others = useMemo(() => otherAreas(neighbours), [neighbours]);
  const snap = (point: MapPoint, withinMetres: number) =>
    snapToAreas(
      point,
      others.map((other) => other.points),
      withinMetres
    );
  const hasMap = adapter !== null && !mapFailed;
  const { title: overlapTitle, text: overlapDetails } = overlapText(check);

  return (
    <div className='flex flex-col gap-4'>
      {saved?.store_moved && (
        <AuthBanner tone='warning'>
          The store moved after this area was saved. Check that the area still fits, then save it.
        </AuthBanner>
      )}
      <div className='grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_18rem]'>
        {hasMap ? (
          <div className='flex min-w-0 flex-col gap-2'>
            <adapter.AreaEditorMap
              label={`Map of the service area of ${store.name}`}
              pin={store}
              area={check.points}
              savedArea={saved && (changed || saved.store_moved) ? saved.points : null}
              others={others}
              overlaps={check.overlaps.flatMap(({ pieces }) => pieces)}
              invalid={check.problem !== null}
              tool={saving ? null : toolFor(draft)}
              hint={hintFor(draft)}
              onFail={() => setMapFailed(true)}
            />
            <AreaLegend
              showsOverlap={hasOverlap}
              showsSaved={saved !== null && (changed || saved.store_moved)}
            />
          </div>
        ) : (
          <AreaMapMissing onRetry={mapFailed ? () => setMapFailed(false) : undefined} />
        )}

        <section aria-label='Service area' className='flex min-w-0 flex-col gap-4'>
          <h2 className='font-semibold'>Service area</h2>
          {/* A disabled fieldset locks every input and button inside it while saving. */}
          <fieldset disabled={saving} className='flex min-w-0 flex-col gap-4'>
            <AreaModeToggle mode={draft.mode} canDraw={hasMap} onChange={onMode} />
            {draft.mode === 'radius' ? (
              <RadiusField
                value={draft.radius}
                invalid={hasOverlap}
                onChange={(radius) => dispatch({ type: 'radius', radius })}
              />
            ) : (
              hasMap && <ShapeTools state={state} dispatch={dispatch} onCancelDrawing={reset} />
            )}

            {notice?.kind === 'conflict' && (
              <AuthBanner tone='error'>
                <p>
                  This area was updated by someone else.{' '}
                  <button
                    type='button'
                    className='font-medium underline'
                    onClick={() => void onReload()}
                  >
                    Reload
                  </button>
                </p>
              </AuthBanner>
            )}
            {check.problem && <AuthBanner tone='error'>{check.problem}</AuthBanner>}
            {hasOverlap && (
              <AuthBanner tone='error'>
                <p>
                  <strong>{overlapTitle}</strong> {overlapDetails}
                  {!check.insideOf &&
                    (trimmed && hasMap
                      ? ' Make the area smaller, or cut off the overlap.'
                      : ' Make the area smaller.')}
                </p>
              </AuthBanner>
            )}
            {trimmed && hasMap && (
              <Button
                type='button'
                variant='outline'
                onClick={() => {
                  dispatch({ type: 'trim', points: trimmed });
                  setNotice({ kind: 'trimmed' });
                }}
              >
                Trim to fit
              </Button>
            )}
            {/* The live check says it better once it sees the same problem. */}
            {notice?.kind === 'problem' && !check.problem && !hasOverlap && (
              <AuthBanner tone='error'>{notice.text}</AuthBanner>
            )}
            {notice?.kind === 'trimmed' && !hasOverlap && (
              <AuthBanner tone='success'>Overlap removed. Check the shape, then save.</AuthBanner>
            )}

            <p className='text-muted-foreground text-sm'>{infoText()}</p>
            <div className='flex gap-2 border-t pt-4'>
              <Button
                type='button'
                className='flex-1'
                loading={saving}
                disabled={!canSave}
                onClick={onSave}
              >
                {saving ? 'Saving…' : 'Save area'}
              </Button>
              {saved && changed && (
                <Button type='button' variant='outline' onClick={reset}>
                  Discard
                </Button>
              )}
            </div>
          </fieldset>
        </section>
      </div>

      <ConfirmDialog
        open={question === 'smaller'}
        title='Make the area smaller?'
        confirmLabel='Save smaller area'
        saving={saving}
        onConfirm={() => void send()}
        onCancel={() => setQuestion(null)}
      >
        About {formatKm2(lost)} of the saved area will be outside the new one. Customers there can
        no longer order from this store. Orders in progress will still be delivered.
      </ConfirmDialog>
      <ConfirmDialog
        open={question === 'leave-shape'}
        title='Go back to a radius?'
        confirmLabel='Use a radius'
        onConfirm={toRadius}
        onCancel={() => setQuestion(null)}
      >
        The shape you see now is replaced by a circle of {radiusToGoBackTo(state, saved)} km around
        the store. Nothing changes for customers until you save.
      </ConfirmDialog>
    </div>
  );

  function toolFor(current: AreaDraft): AreaTool {
    if (current.mode === 'radius') {
      return {
        kind: 'radius',
        radiusKm: parseRadius(current.radius) ?? MIN_RADIUS_KM,
        min: MIN_RADIUS_KM,
        max: MAX_RADIUS_KM,
        step: RADIUS_STEP_KM,
        onChange: (km) => dispatch({ type: 'radius', radius: radiusText(nearestRadius(km)) })
      };
    }
    if (!current.closed) {
      return {
        kind: 'draw',
        points: current.points,
        onAdd: (point, within) => dispatch({ type: 'add', point: snap(point, within) }),
        onClose: () => dispatch({ type: 'close' })
      };
    }
    return {
      kind: 'edit',
      points: current.points,
      selected: state.selected,
      onSelect: (index) => setState({ type: 'select', index }),
      onMove: (index, point, within) =>
        dispatch({ type: 'move', index, point: snap(point, within) }),
      onInsert: (index, point) => dispatch({ type: 'insert', index, point }),
      onRemove: (index) => dispatch({ type: 'remove', index })
    };
  }

  function infoText(): string {
    if (draft.mode === 'shape' && !draft.closed) {
      const placed = `${draft.points.length} ${draft.points.length === 1 ? 'point' : 'points'} placed.`;
      return saved ? `${placed} The saved area is the dotted line.` : placed;
    }
    const size = [
      draft.mode === 'shape' && `${draft.points.length} points`,
      check.points && !check.problem && formatKm2(check.km2)
    ]
      .filter(Boolean)
      .join(', ');
    const about = size ? `${size}. ` : '';
    if (!saved) {
      return draft.mode === 'radius' && parseRadius(draft.radius) === SUGGESTED_RADIUS_KM
        ? `${about}Suggested: ${SUGGESTED_RADIUS_KM} km around the store. Change it, or draw your own shape.`
        : `${about}Not saved yet.`;
    }
    if (changed) return `${about}Not saved yet. The saved area is the dotted line.`;
    const by = saved.updated_by ? ` by ${saved.updated_by}` : '';
    return `${about}Saved ${formatDateTime(saved.updated_at)}${by}.`;
  }
}

function hintFor(draft: AreaDraft): string | undefined {
  if (draft.mode === 'radius') return undefined;
  if (draft.closed) return 'Drag a point to move it. Click an edge to add one.';
  return draft.points.length < MIN_POINTS
    ? 'Click to add points.'
    : 'Click to add points. Click the first point to close the shape.';
}
