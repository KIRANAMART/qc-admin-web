import type { CsvFile } from '@/features/catalog-import/lib/csv-file';

const NEEDED = ['store_code', 'sku', 'selling_price'];

/** Told before the file is sent. The backend reads the first row the same way. */
export function columnsProblem({ columns }: Pick<CsvFile, 'columns'>): string | null {
  const missing = NEEDED.filter((name) => !columns.includes(name));
  if (missing.length === 0) return null;
  return `${missing.length === 1 ? `The column ${missing[0]} is` : `The columns ${missing.join(', ')} are`} missing. Download the prices and change that file.`;
}
