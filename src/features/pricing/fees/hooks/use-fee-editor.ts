import { useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import type { FeeKind, PlaceFees } from '../../types';
import { isDefault, placeName } from '../lib/places';
import type { FeeSource, SaveFees } from '../types';

export const FEE_NAMES: Record<FeeKind, string> = { delivery: 'Delivery fee', charges: 'Fees' };

/**
 * What both fee forms do around their fields: start own fees with a copy, ask before saving, and
 * after a conflict load the new values below what was typed.
 */
export function useFeeEditor<Fees>({
  place,
  kind,
  source,
  save,
  reload
}: {
  place: PlaceFees;
  kind: FeeKind;
  source: FeeSource<Fees>;
  save: { mutateAsync: (change: SaveFees<Fees>) => Promise<FeeSource<Fees>>; isPending: boolean };
  /** The newest fees of this place; null when they can't be loaded. */
  reload: () => Promise<FeeSource<Fees> | null>;
}) {
  // A background refresh must not move the version under the form.
  const [saved, setSaved] = useState(source);
  const [starting, setStarting] = useState(false);
  const [asked, setAsked] = useState<Fees | null>(null);
  const [loading, setLoading] = useState(false);
  const problem = useSettingProblem(`${FEE_NAMES[kind]} ${kind === 'delivery' ? 'was' : 'were'}`);
  const inherited = !isDefault(place) && !saved.own;

  return {
    saved,
    /** The place uses the fees of its city or the default. */
    inherited,
    starting,
    editing: place.may_edit && (!inherited || starting),
    saving: save.isPending,
    loading,
    problem: problem.problem,
    /** Nothing can be saved until the new values are loaded. */
    outdated: problem.problem?.kind === 'conflict',
    asked,
    ask: (fees: Fees) => {
      problem.clear();
      setAsked(fees);
    },
    back: () => setAsked(null),
    start: () => setStarting(true),
    stop: () => {
      problem.clear();
      setStarting(false);
    },
    /** The fees as they are saved now, or null when they were refused. */
    confirm: async (note: string | null): Promise<Fees | null> => {
      if (!asked) return null;
      try {
        const next = await save.mutateAsync({ place, fees: asked, version: saved.version, note });
        setSaved(next);
        setStarting(false);
        toast.success(
          `${FEE_NAMES[kind]} saved for ${isDefault(place) ? 'all cities' : placeName(place)}`
        );
        return next.fees;
      } catch (error) {
        problem.show(error);
        return null;
      } finally {
        setAsked(null);
      }
    },
    load: async () => {
      setLoading(true);
      const next = await reload();
      setLoading(false);
      if (!next) return;
      setSaved(next);
      problem.loaded();
    }
  };
}

export type FeeEditor<Fees> = ReturnType<typeof useFeeEditor<Fees>>;
