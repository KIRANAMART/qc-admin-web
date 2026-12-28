import { z } from 'zod';
import { note } from '../../settings/schemas/note';
import { readWholeRupees, toWholeRupees } from '../../shared/schemas/rupees';
import type { CodSetting } from '../../types';

export interface CodInput {
  enabled: boolean;
  /** Rupees, as typed. */
  max: string;
  note: string;
}

/** In paise, like the backend's SaveCodRequest. */
const MIN = 10_000;
const MAX = 5_000_000;

export function readMax(text: string): number | null {
  const paise = readWholeRupees(text);
  return paise !== null && paise >= MIN && paise <= MAX ? paise : null;
}

/** While cash is off the limit is not checked. */
export const codSchema = z
  .object({ enabled: z.boolean(), max: z.string(), note })
  .superRefine(({ enabled, max }, check) => {
    if (enabled && readMax(max) === null) {
      check.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'Enter 100 to 50,000, whole rupees'
      });
    }
  });

export const codToInput = ({
  enabled,
  max_order_paise: max
}: Pick<CodSetting, 'enabled' | 'max_order_paise'>): CodInput => ({
  enabled,
  max: toWholeRupees(max),
  note: ''
});
