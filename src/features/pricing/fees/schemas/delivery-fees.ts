import { z } from 'zod';
import { wholeRupees } from '../../settings/lib/text';
import { readWholeRupees, toWholeRupees } from '../../shared/schemas/rupees';
import type { DeliveryFees } from '../../types';

export const MAX_STEPS = 5;
/** Largest amounts the backend takes, in paise. */
const MAX_FROM = 1_000_000;
const MAX_FEE = 20_000;

export interface StepInput {
  /** Rupees, as typed. */
  from: string;
  fee: string;
}

export interface DeliveryInput {
  steps: StepInput[];
  /** Empty = never free. */
  freeFrom: string;
}

/** Same rules as the backend's SaveDeliveryFeesRequest. All problems at once. */
export const deliverySchema = z
  .object({
    steps: z
      .array(z.object({ from: z.string(), fee: z.string() }))
      .min(1)
      .max(MAX_STEPS),
    freeFrom: z.string()
  })
  .superRefine(({ steps, freeFrom }, check) => {
    const issue = (path: (string | number)[], message: string) =>
      check.addIssue({ code: 'custom', path, message });
    // The last amount that could be read, so one wrong box doesn't hide the next problem.
    let before = 0;
    steps.forEach(({ from, fee }, i) => {
      const amount = readWholeRupees(from);
      if (i > 0) {
        if (amount === null || amount > MAX_FROM) {
          issue(['steps', i, 'from'], 'Enter an amount from 1 to 10,000, whole rupees');
        } else if (amount <= before) {
          issue(['steps', i, 'from'], `Must be more than ${wholeRupees(before)}, the step before`);
        } else {
          before = amount;
        }
      }
      const paise = readWholeRupees(fee);
      if (paise === null || paise > MAX_FEE) {
        issue(['steps', i, 'fee'], 'Enter a fee from 0 to 200, whole rupees');
      }
    });
    if (freeFrom.trim() === '') return;
    const free = readWholeRupees(freeFrom);
    if (free === null || free === 0 || free > MAX_FROM) {
      issue(['freeFrom'], 'Enter 1 to 10,000, whole rupees, or leave it empty');
    } else if (free <= before) {
      issue(['freeFrom'], `Must be more than ${wholeRupees(before)}, the last step`);
    }
  });

export const deliveryToInput = ({ slabs, free_from_paise: free }: DeliveryFees): DeliveryInput => ({
  steps: slabs.map(({ from_paise: from, fee_paise: fee }) => ({
    from: toWholeRupees(from),
    fee: toWholeRupees(fee)
  })),
  freeFrom: free === null ? '' : toWholeRupees(free)
});

/** Null while something in the form is wrong. */
export function readDelivery(input: DeliveryInput): DeliveryFees | null {
  if (!deliverySchema.safeParse(input).success) return null;
  return {
    slabs: input.steps.map(({ from, fee }, i) => ({
      from_paise: i === 0 ? 0 : (readWholeRupees(from) ?? 0),
      fee_paise: readWholeRupees(fee) ?? 0
    })),
    free_from_paise: readWholeRupees(input.freeFrom)
  };
}
