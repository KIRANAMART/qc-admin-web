import type { ImportMode } from '../types';
import { uploadCsv } from './upload-csv';

const isMode = (value: unknown): value is ImportMode =>
  value === 'add_new' || value === 'add_and_change';

/** POST /api/catalog/imports (KAN-376, backend KAN-370): the import, being checked. */
export const uploadImport = (req: Request, fetcher: typeof fetch = fetch): Promise<Response> =>
  uploadCsv(
    req,
    ['catalog', 'imports'],
    (form) => {
      const mode = form.get('mode');
      return isMode(mode) ? { mode } : null;
    },
    fetcher
  );
