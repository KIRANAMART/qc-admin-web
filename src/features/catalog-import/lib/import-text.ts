import { countOf, productsCount } from '@/features/catalog-masters/shared/lib/format';
import type { BannerTone } from '@/features/auth/components/auth-banner';
import type { ImportJob } from '../types';
import { hasStarted, isCheckTooOld, notStarted, toImport } from './import-state';

export interface ImportMessage {
  tone: BannerTone;
  title: string;
  text?: string;
}

const draftsText = ({ drafts }: ImportJob['counts']) =>
  drafts > 0
    ? ` ${productsCount(drafts)} came in as ${drafts === 1 ? 'a draft' : 'drafts'}, because something is missing.`
    : '';

const savedText = ({ saved }: ImportJob['counts']) =>
  saved === 0
    ? 'Nothing was saved.'
    : `${productsCount(saved)} ${saved === 1 ? 'is' : 'are'} saved and stay${saved === 1 ? 's' : ''}.`;

/** The box on top of the page: what happened and what it means. Null while it is being worked on. */
export function importMessage(job: ImportJob, now = Date.now()): ImportMessage | null {
  const { counts, status } = job;
  switch (status) {
    case 'uploading':
      return {
        tone: 'warning',
        title: 'The file did not arrive.',
        text: 'The upload was broken off. Choose the file again.'
      };
    case 'checking':
    case 'running':
      return null;
    case 'checked':
      if (isCheckTooOld(job, now)) {
        return {
          tone: 'warning',
          title: 'This check is older than 24 hours.',
          text: 'The catalog may have changed since. Check the file again before you import it.'
        };
      }
      if (toImport(counts) === 0) {
        return {
          tone: 'warning',
          title: 'Nothing can be imported.',
          text:
            counts.left_out > 0
              ? 'Every product with something new has a problem. Correct the file and choose it again.'
              : 'The file says the same as the catalog.'
        };
      }
      return {
        tone: 'info',
        title: 'Nothing is saved yet.',
        text:
          counts.left_out > 0
            ? `${productsCount(counts.left_out)} (${countOf(counts.left_out_rows, 'row')}) will be left out. You can import the others now and send the corrected rows later.`
            : 'No problems found. Look at the changes and start the import.'
      };
    case 'done':
      if (counts.left_out > 0) {
        return {
          tone: 'warning',
          title: `${productsCount(counts.saved)} ${counts.saved === 1 ? 'was' : 'were'} imported, ${counts.left_out} left out.`,
          text: `Download the error file, correct the rows and import that file.${draftsText(counts)}`
        };
      }
      return {
        tone: 'success',
        title:
          counts.saved === 1
            ? 'The product was imported.'
            : `All ${productsCount(counts.saved)} were imported.`,
        text: draftsText(counts).trim() || undefined
      };
    case 'stopped':
      return {
        tone: 'warning',
        title: 'The import was stopped.',
        text: `${savedText(counts)} ${productsCount(notStarted(counts))} ${notStarted(counts) === 1 ? 'is' : 'are'} not imported.`
      };
    case 'cancelled':
      return {
        tone: 'info',
        title: 'This import was cancelled.',
        text: 'Nothing was saved.'
      };
    case 'failed':
      return hasStarted(job)
        ? {
            tone: 'error',
            title: 'The import broke off because of a problem on our side.',
            text: `${savedText(counts)} You can go on with the others.`
          }
        : {
            tone: 'error',
            title: "The file couldn't be checked.",
            text: `${job.problem ?? 'There was a problem on our side.'} Nothing was saved.`
          };
  }
}
