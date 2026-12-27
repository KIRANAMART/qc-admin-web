import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  columnsProblem,
  fileProblem,
  fileSize,
  MAX_FILE_BYTES,
  openCsv,
  readCsv
} from './lib/csv-file';
import { fileResult, fileStatus } from './lib/file-status';
import { isCheckTooOld, notStarted } from './lib/import-state';
import { importMessage } from './lib/import-text';
import { importAbilities } from './lib/permissions';
import { uploadImport } from './server/upload-import';
import { exportJob, fileJob, importJob } from './test-utils';

const csv = (text: BlobPart, name = 'products.csv') => {
  const file = new File([text], name, { type: 'text/csv' });
  // jsdom's File has no arrayBuffer.
  file.arrayBuffer = () => new Response(text as BodyInit).arrayBuffer();
  return file;
};

describe('readCsv', () => {
  it('reads quotes, separators and line breaks inside a cell', () => {
    expect(readCsv('name,text\r\n"Nuts, salted","He said ""hi""\nand left"\n\n,,\n')).toEqual([
      ['name', 'text'],
      ['Nuts, salted', 'He said "hi"\nand left']
    ]);
  });
  it('takes the semicolons of Excel', () => {
    expect(readCsv('name;size\nMilk, toned;500')).toEqual([
      ['name', 'size'],
      ['Milk, toned', '500']
    ]);
  });
});

describe('openCsv', () => {
  it('gives the columns as the backend names them and counts the filled rows', async () => {
    const file = csv('\uFEFFProduct Number,Name,image-files\nPR-1,Milk,a.jpg\n\nPR-2,Curd,\n');
    expect(await openCsv(file)).toMatchObject({
      columns: ['product_number', 'name', 'image_files'],
      rows: 2
    });
  });
  it.each([
    ['another kind of file', csv('x', 'products.xlsx'), /Pick a CSV file/],
    ['an empty file', csv(''), /empty/],
    ['only column names', csv('name,size\n'), /no products/],
    ['not UTF-8', csv(new Uint8Array([110, 10, 0xe9, 0x28])), /CSV UTF-8/],
    ['too many rows', csv(`name\n${'a\n'.repeat(5001)}`), /5,001 rows, the limit is 5,000/]
  ])('refuses %s', async (_, file, text) => {
    expect(await openCsv(file)).toEqual({ problem: expect.stringMatching(text) });
  });
  it('knows the limit of 10 MB', () => {
    expect(fileProblem({ name: 'A.CSV', size: MAX_FILE_BYTES })).toBeNull();
    expect(fileProblem({ name: 'a.csv', size: MAX_FILE_BYTES + 1 })).toMatch(/10 MB/);
    expect([fileSize(10), fileSize(241_664), fileSize(1_468_006)]).toEqual([
      '1 KB',
      '236 KB',
      '1.4 MB'
    ]);
  });
});

describe('columnsProblem', () => {
  it('asks for more columns when products are added than when they change', () => {
    const file = { columns: ['sku', 'mrp'] };
    expect(columnsProblem(file, 'add_new')).toMatch(/missing: name, category, size, unit/);
    expect(columnsProblem(file, 'add_and_change')).toBeNull();
    expect(columnsProblem({ columns: ['mrp'] }, 'add_and_change')).toMatch(/at least/);
    const template = { columns: ['name', 'category', 'size', 'unit'] };
    expect(columnsProblem(template, 'add_new')).toBeNull();
  });
});

describe('fileStatus and fileResult', () => {
  it.each([
    [fileJob(), 'Waiting for you', '512 rows checked, not imported yet'],
    [fileJob({ status: 'running', waiting_in_queue: true }), 'In queue', '512 rows'],
    [fileJob({ status: 'done', products: 1 }), 'Done, some left out', '1 product saved'],
    [fileJob({ status: 'done', products: 9, has_error_file: false }), 'Done', '9 products saved'],
    [fileJob({ status: 'cancelled' }), 'Cancelled', 'Nothing was saved'],
    [fileJob({ status: 'failed', problem: 'No name column.' }), 'Failed', 'No name column.'],
    [exportJob(), 'Ready', '88 products, 171 rows'],
    [exportJob({ has_file: false }), 'Expired', '88 products, 171 rows'],
    [exportJob({ status: 'running', products: null }), 'Preparing', '171 rows']
  ])('%#: %s', (job, label, result) => {
    expect(fileStatus(job).label).toBe(label);
    expect(fileResult(job)).toBe(result);
  });
});

describe('an import', () => {
  const counts = importJob().counts;
  it('must be checked again after 24 hours', () => {
    const job = importJob({ checked_at: '2026-12-26T10:00:00Z' });
    expect(isCheckTooOld(job, Date.parse('2026-12-27T09:59:00Z'))).toBe(false);
    expect(isCheckTooOld(job, Date.parse('2026-12-27T10:01:00Z'))).toBe(true);
    expect(importMessage(job, Date.parse('2026-12-27T10:01:00Z'))?.title).toMatch(/older than 24/);
  });
  it('says what was saved and what was not', () => {
    const stopped = importJob({
      status: 'stopped',
      started_at: '2026-12-27T10:00:00Z',
      counts: { ...counts, saved: 1 }
    });
    expect(notStarted(stopped.counts)).toBe(64);
    expect(importMessage(stopped)?.text).toBe(
      '1 product is saved and stays. 64 products are not imported.'
    );
    expect(importMessage(importJob({ status: 'failed', problem: 'No name column.' }))).toEqual({
      tone: 'error',
      title: "The file couldn't be checked.",
      text: 'No name column. Nothing was saved.'
    });
    expect(
      importMessage(importJob({ status: 'done', counts: { ...counts, left_out: 0, saved: 65 } }))
    ).toEqual({
      tone: 'success',
      title: 'All 65 products were imported.',
      text: '3 products came in as drafts, because something is missing.'
    });
  });
});

describe('importAbilities', () => {
  const permissions = ['catalog.import.create', 'catalog.products.create', 'catalog.products.edit'];
  it('an import needs the rights of the product form and "All cities"', () => {
    expect(importAbilities({ permissions, scopeLevel: 'platform' }).canImport).toBe(true);
    expect(importAbilities({ permissions, scopeLevel: 'city' }).canImport).toBe(false);
    expect(
      importAbilities({ permissions: permissions.slice(0, 2), scopeLevel: 'platform' }).canImport
    ).toBe(false);
  });
});

describe('uploadImport', () => {
  beforeEach(() => vi.stubEnv('ADMIN_API_URL', 'http://api.test'));
  afterEach(() => vi.unstubAllEnvs());

  const request = (fields: Record<string, string | File>) =>
    ({
      url: 'http://localhost:3000/api/catalog/imports',
      headers: new Headers({ cookie: 'qc_admin_at=tok', 'content-length': '999' }),
      formData: async () => {
        const body = new FormData();
        for (const [name, value] of Object.entries(fields)) body.set(name, value);
        // jsdom copies the File, so give back ours.
        return { get: (name: string) => fields[name] ?? body.get(name) };
      }
    }) as unknown as Request;
  const link = {
    id: 'f-31',
    number: 'IM-000031',
    method: 'PUT',
    url: 'https://storage.test/put?signature=abc',
    headers: { 'Content-Type': 'text/csv' }
  };
  const servers = (storage: Response | Error, check = Response.json({ data: importJob() })) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetcher = vi.fn(async (url: URL | string, init: RequestInit = {}) => {
      calls.push({ url: String(url), init });
      if (String(url).startsWith('https://storage.test')) {
        if (storage instanceof Error) throw storage;
        return storage;
      }
      return String(url).endsWith('/check')
        ? check
        : Response.json({ data: link }, { status: 201 });
    });
    return { calls, fetcher: fetcher as unknown as typeof fetch };
  };

  it('asks for a link, sends the file there without our token, then starts the check', async () => {
    const { calls, fetcher } = servers(new Response(null));
    const file = csv('name\nMilk');
    const answer = await uploadImport(request({ file, mode: 'add_new' }), fetcher);
    expect(answer.status).toBe(200);
    expect((await answer.json()).data.number).toBe('IM-000031');
    expect(calls.map(({ url }) => url)).toEqual([
      'http://api.test/admin/v1/catalog/imports',
      link.url,
      'http://api.test/admin/v1/catalog/imports/f-31/check'
    ]);
    expect(JSON.parse(new TextDecoder().decode(calls[0]!.init.body as ArrayBuffer))).toEqual({
      file_name: 'products.csv',
      size_bytes: 9,
      mode: 'add_new'
    });
    expect(calls[1]!.init).toMatchObject({ method: 'PUT', headers: link.headers });
  });

  it('gives back why the backend refused the file', async () => {
    const problem = { status: 400, code: 'VALIDATION_FAILED', detail: 'Check the fields.' };
    const { fetcher } = servers(new Response(null), Response.json(problem, { status: 400 }));
    const answer = await uploadImport(request({ file: csv('a\nb'), mode: 'add_new' }), fetcher);
    expect(answer.status).toBe(400);
    expect(await answer.json()).toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it.each([
    ['is down', new Error('refused')],
    ['refuses the file', new Response('<Error/>', { status: 403 })]
  ])(
    'answers 502 without the address and checks nothing when the storage %s',
    async (_, result) => {
      const { calls, fetcher } = servers(result);
      const answer = await uploadImport(request({ file: csv('a\nb'), mode: 'add_new' }), fetcher);
      expect(answer.status).toBe(502);
      expect(await answer.text()).not.toContain('storage.test');
      expect(calls).toHaveLength(2);
    }
  );

  it('asks nobody when the file or the choice is wrong', async () => {
    const { calls, fetcher } = servers(new Response(null));
    const wrong = [
      { file: csv('x', 'a.pdf'), mode: 'add_new' },
      { file: csv('x'), mode: 'delete_all' },
      { mode: 'add_new' }
    ];
    for (const fields of wrong) {
      expect((await uploadImport(request(fields as never), fetcher)).status).toBe(400);
    }
    expect(calls).toHaveLength(0);
  });
});
