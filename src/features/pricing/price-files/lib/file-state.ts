import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { BannerTone } from '@/features/auth/components/auth-banner';
import type { PriceFile } from '../../types';

const CHECK_HOURS = 24;
const NO_COUNTS: NonNullable<PriceFile['counts']> = {
  change: 0,
  up: 0,
  down: 0,
  first: 0,
  unchanged: 0,
  left_out: 0,
  left_out_lines: 0,
  look_again: 0,
  saved: 0
};

/** Empty before the check is done. */
export const countsOf = ({ counts }: Pick<PriceFile, 'counts'>) => counts ?? NO_COUNTS;

/** A worker is busy with it, so the page asks again. */
export const isWorking = ({ status }: Pick<PriceFile, 'status'>) =>
  status === 'checking' || status === 'running';

export const hasStarted = ({ started_at: startedAt }: Pick<PriceFile, 'started_at'>) =>
  startedAt !== null;

/** Prices may have changed since. The backend refuses it too. */
export const isCheckTooOld = (
  { status, checked_at: checkedAt }: Pick<PriceFile, 'status' | 'checked_at'>,
  now = Date.now()
) =>
  status === 'checked' &&
  checkedAt !== null &&
  now - Date.parse(checkedAt) > CHECK_HOURS * 3600 * 1000;

/** 4 = all three steps are done. */
export function currentStep(file: Pick<PriceFile, 'status' | 'started_at'>): 2 | 3 | 4 {
  if (file.status === 'done') return 4;
  return hasStarted(file) ? 3 : 2;
}

export type FileTone = 'info' | 'success' | 'warning' | 'destructive' | 'outline';

export function fileStatus(file: PriceFile): { label: string; tone: FileTone } {
  switch (file.status) {
    case 'uploading':
      return { label: 'Uploading', tone: 'info' };
    case 'checking':
      return { label: 'Checking', tone: 'info' };
    case 'checked':
      return { label: 'Waiting for you', tone: 'warning' };
    case 'running':
      return { label: 'Saving', tone: 'info' };
    case 'done':
      return countsOf(file).left_out > 0
        ? { label: 'Done, some left out', tone: 'warning' }
        : { label: 'Done', tone: 'success' };
    case 'stopped':
      return { label: 'Stopped', tone: 'outline' };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'outline' };
    case 'failed':
      return { label: 'Failed', tone: 'destructive' };
  }
}

export const pricesCount = (n: number) => countOf(n, 'price');
const saved = (n: number) => `${pricesCount(n)} saved`;

/** One line of the list. */
export function fileResult(file: PriceFile): string {
  const { change, saved: done, left_out: left } = countsOf(file);
  switch (file.status) {
    case 'uploading':
      return 'The file did not arrive yet';
    case 'checking':
      return file.rows > 0 ? countOf(file.rows, 'row') : 'Reading the file';
    case 'checked':
      return `${countOf(file.rows, 'row')} checked, not saved yet`;
    case 'running':
      return countOf(file.rows, 'row');
    case 'done':
      return left > 0 ? `${saved(done)}, ${left.toLocaleString('en-IN')} left out` : saved(done);
    case 'stopped':
      return `${saved(done)}, ${change.toLocaleString('en-IN')} not`;
    case 'cancelled':
      return 'Nothing was saved';
    case 'failed':
      return hasStarted(file)
        ? `${saved(done)}, ${change.toLocaleString('en-IN')} not`
        : (file.problem ?? "The file couldn't be checked");
  }
}

export interface FileMessage {
  tone: BannerTone;
  title: string;
  text?: string;
}

const kept = (n: number) =>
  n === 0 ? 'Nothing was saved.' : `${pricesCount(n)} ${n === 1 ? 'is' : 'are'} saved and stay.`;

/** The box on top: what happened and what it means. Null while a worker is busy. */
export function fileMessage(file: PriceFile, now = Date.now()): FileMessage | null {
  const { change, saved: done, left_out: left, left_out_lines: lines, unchanged } = countsOf(file);
  switch (file.status) {
    case 'checking':
    case 'running':
      return null;
    case 'uploading':
      return {
        tone: 'warning',
        title: 'The file did not arrive.',
        text: 'The upload was broken off. Choose the file again.'
      };
    case 'checked':
      if (isCheckTooOld(file, now)) {
        return {
          tone: 'warning',
          title: 'This check is older than 24 hours.',
          text: 'Prices may have changed. Check the file again before you save.'
        };
      }
      if (change === 0) {
        return left > 0
          ? {
              tone: 'error',
              title: 'Nothing can be saved.',
              text: `${countOf(lines, 'row has', 'rows have')} a problem${unchanged > 0 ? ', the others change nothing' : ''}. Correct the file and choose it again.`
            }
          : {
              tone: 'info',
              title: 'Nothing changes.',
              text: 'The file has the same prices as the store price list.'
            };
      }
      return {
        tone: 'info',
        title: 'Nothing is saved yet.',
        text:
          left > 0
            ? 'You can save the good rows now and correct the others in the error file. Or choose a corrected file.'
            : 'No problems found. Look at the changes and save them.'
      };
    case 'done':
      return left > 0
        ? {
            tone: 'warning',
            title: `${pricesCount(done)} ${done === 1 ? 'is' : 'are'} saved, ${countOf(lines, 'row')} left out.`,
            text: 'The old prices of those rows still count.'
          }
        : {
            tone: 'success',
            title: done === 1 ? 'The price is saved.' : `All ${pricesCount(done)} are saved.`,
            text: 'They count for new orders now.'
          };
    case 'stopped':
      return {
        tone: 'warning',
        title: 'Saving was stopped.',
        text: `${kept(done)} ${pricesCount(change)} not saved.`
      };
    case 'cancelled':
      return { tone: 'info', title: 'This file was cancelled.', text: 'Nothing was saved.' };
    case 'failed':
      return hasStarted(file)
        ? {
            tone: 'error',
            title: 'Saving broke off because of a problem on our side.',
            text: `${kept(done)} You can go on with the others.`
          }
        : {
            tone: 'error',
            title: "The file couldn't be checked.",
            text: `${file.problem ?? 'There was a problem on our side.'} Nothing was saved.`
          };
  }
}
