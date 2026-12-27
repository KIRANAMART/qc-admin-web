import type { ImportMode } from '../types';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ROWS = 5000;

export interface CsvFile {
  file: File;
  /** Names of the first line, written like the backend compares them. */
  columns: string[];
  /** Lines below it that are not empty. */
  rows: number;
}

/** Without these an import can't add a product. */
const NEEDED_FOR_NEW = ['name', 'category', 'size', 'unit'];
/** One of these says which product a line is about. */
const NEEDED_FOR_CHANGE = ['product_number', 'sku', 'name'];

const count = new Intl.NumberFormat('en-IN');

/** What can be seen without opening it. Also checked by our server and the backend. */
export function fileProblem({ name, size }: Pick<File, 'name' | 'size'>): string | null {
  if (!/\.csv$/i.test(name)) {
    return 'Pick a CSV file. In Excel use "Save as" and then "CSV UTF-8 (Comma delimited)".';
  }
  if (size === 0) return 'This file is empty.';
  return size > MAX_FILE_BYTES ? 'The file is larger than 10 MB.' : null;
}

/** The lines of a CSV as cells; a quoted cell may hold separators and line breaks. */
export function readCsv(text: string): string[][] {
  const separator = separatorOf(text);
  const lines: string[][] = [];
  let line: string[] = [];
  let cell = '';
  let quoted = false;
  const endLine = () => {
    line.push(cell);
    if (line.some((one) => one.trim() !== '')) lines.push(line);
    line = [];
    cell = '';
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      line.push(cell);
      cell = '';
    } else if (char === '\n') endLine();
    else if (char !== '\r') cell += char;
  }
  endLine();
  return lines;
}

/** Excel in some languages writes semicolons. */
function separatorOf(text: string): ',' | ';' {
  const first = text.slice(0, text.search(/[\r\n]|$/));
  return first.split(';').length > first.split(',').length ? ';' : ',';
}

const columnName = (cell: string) =>
  cell
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

/** Opens the file in the browser, so a wrong one is told before anything is sent. */
export async function openCsv(file: File): Promise<CsvFile | { problem: string }> {
  const problem = fileProblem(file);
  if (problem) return { problem };
  let text: string;
  try {
    // Throws for the old "CSV" of Excel, where "é" and "₹" are lost. It takes the BOM off.
    text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return {
      problem:
        'This file can\'t be read. In Excel pick "Save as" and then "CSV UTF-8 (Comma delimited)".'
    };
  }
  const [header = [], ...rows] = readCsv(text);
  if (rows.length === 0) {
    return {
      problem: 'This file has no products. Fill in the lines below the column names.'
    };
  }
  if (rows.length > MAX_ROWS) {
    return {
      problem: `This file has ${count.format(rows.length)} rows, the limit is ${count.format(MAX_ROWS)}. Split it into smaller files.`
    };
  }
  return { file, columns: header.map(columnName), rows: rows.length };
}

/** Depends on what the file should do, so it is asked again when that changes. */
export function columnsProblem({ columns }: Pick<CsvFile, 'columns'>, mode: ImportMode) {
  const keep = 'Use the template, and keep the first row as it is.';
  if (mode === 'add_new') {
    const missing = NEEDED_FOR_NEW.filter((name) => !columns.includes(name));
    if (missing.length === 0) return null;
    return `${missing.length === 1 ? 'This column is' : 'These columns are'} missing: ${missing.join(', ')}. ${keep}`;
  }
  return NEEDED_FOR_CHANGE.some((name) => columns.includes(name))
    ? null
    : `The first row needs at least product_number, sku or name. ${keep}`;
}

/** "236 KB", "1.4 MB". */
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
