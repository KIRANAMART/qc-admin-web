import type { PlaceFees } from '../types';

/** One set of fees of one place, and where it comes from. */
export interface FeeSource<Fees> {
  own: boolean;
  from_scope_type: PlaceFees['scope_type'];
  version: number;
  fees: Fees;
  without_own: Fees | null;
}

export interface SaveFees<Fees> {
  place: PlaceFees;
  fees: Fees;
  /** The one that was loaded; 0 = the place has no own fees yet. */
  version: number;
  note: string | null;
}
