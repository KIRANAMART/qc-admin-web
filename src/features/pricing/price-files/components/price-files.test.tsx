import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryList, paged } from '@/features/catalog-masters/test-utils';
import { fakeXhr } from '@/features/media/fake-xhr';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { fileCounts, fileRow, mayAll, mayLook, priceFile, sampleStores } from '../../test-utils';
import type { PriceFile } from '../../types';
import { FilePage } from './file-page';
import { FilesPage } from './files-page';
import { NewFilePage } from './new-file-page';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const show = (page: ReactElement, search = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      {page}
    </NuqsTestingAdapter>
  );
const started = { started_at: '2026-12-22T04:50:00Z' };

describe('NewFilePage (PRC-W1.2)', () => {
  beforeEach(() => router.push.mockClear());
  const csv = (text: string, name = 'prices.csv') => {
    const file = new File([text], name, { type: 'text/csv' });
    file.arrayBuffer = () => new Response(text).arrayBuffer();
    return file;
  };
  const choose = (file: File) =>
    userEvent.upload(screen.getByLabelText('Choose a CSV file'), file, { applyAccept: false });
  const check = () => screen.getByRole('button', { name: 'Check file' });

  it('names a missing column before anything is sent', async () => {
    const xhr = fakeXhr();
    show(<NewFilePage />);
    await choose(csv('sku,mrp\nA,1\n', 'products.csv'));
    expect(await screen.findByText(/store_code, selling_price are missing/)).toBeInTheDocument();
    expect(check()).toBeDisabled();
    expect(xhr.open).toHaveLength(0);
  });

  it('sends the file and opens the check', async () => {
    const xhr = fakeXhr();
    show(<NewFilePage />);
    await choose(csv('store_code,sku,selling_price\nBLR-01,PR-000233-2,32.50\n'));
    expect(await screen.findByText(/^1 row, 1 KB$/)).toBeInTheDocument();
    await userEvent.click(check());
    expect(xhr.open[0]!.url).toBe('/api/pricing/price-files');
    act(() => void xhr.answer(200, { data: priceFile({ status: 'checking', counts: null }) }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith('/dashboard/pricing/import/PF-000018')
    );
  });
});

describe('FilePage (PRC-W1.2)', () => {
  const open = (file: PriceFile, routes = {}, search = '') => {
    const sent = fakeBackend({
      'GET /pricing/price-files/PF-000018': { body: { data: file } },
      'GET /pricing/price-files/f18/rows': ({ search: query }) => ({
        body: paged(
          query.get('show') === 'problems'
            ? [
                fileRow({
                  status: 'left_out',
                  problem_column: 'selling_price',
                  written: '92.00',
                  problem: 'More than the MRP of ₹88.00'
                })
              ]
            : [fileRow({ look_again: 'below_cost', cost_paise: 8500 })],
          23
        )
      }),
      ...routes
    });
    show(<FilePage id='PF-000018' abilities={mayAll} />, search);
    return sent;
  };

  it('starts with the problems, and saves only after the tick', async () => {
    const sent = open(priceFile(), {
      'POST /pricing/price-files/f18/start': {
        body: { data: priceFile({ status: 'running', ...started }) }
      }
    });
    const problems = within(await screen.findByRole('table', { name: 'Problems' }));
    expect(problems.getByText('More than the MRP of ₹88.00')).toBeInTheDocument();
    expect(problems.getByText('92.00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save 431 prices' }));
    const question = within(await screen.findByRole('dialog', { name: 'Save 431 prices?' }));
    expect(question.getByText('268 go down, 163 go up.')).toBeInTheDocument();
    await userEvent.click(question.getByRole('button', { name: 'Save 431 prices' }));
    expect(await question.findByRole('alert')).toBeInTheDocument();
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
    await userEvent.click(question.getByRole('checkbox'));
    await userEvent.click(question.getByRole('button', { name: 'Save 431 prices' }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'POST')?.body).toEqual({
        confirm_look_again: true
      })
    );
    expect(await screen.findByText('Saving 431 prices…')).toBeInTheDocument();
  });

  it('shows old and new price side by side', async () => {
    open(priceFile(), {}, '?tab=changes');
    const table = within(await screen.findByRole('table', { name: 'All changes' }));
    expect(table.getByText('₹86.00')).toBeInTheDocument();
    expect(table.getByText('Below the buying cost of ₹85.00')).toBeInTheDocument();
  });

  it('goes on after a stop', async () => {
    const sent = open(
      priceFile({
        status: 'stopped',
        ...started,
        counts: fileCounts({ change: 221, saved: 210 })
      }),
      { 'POST /pricing/price-files/f18/start': { body: { data: priceFile() } } }
    );
    expect(await screen.findByText(/210 prices are saved and stay/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save the other 221' }));
    await waitFor(() => expect(sent.some(({ method }) => method === 'POST')).toBe(true));
  });

  it('asks to check an old file again', async () => {
    open(priceFile({ checked_at: '2026-01-01T00:00:00Z' }));
    expect(await screen.findByRole('button', { name: 'Check again' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Save/ })).not.toBeInTheDocument();
  });

  it('tells when the file is not there', async () => {
    fakeBackend({});
    show(<FilePage id='PF-000099' abilities={mayAll} />);
    expect(await screen.findByText('Price file not found')).toBeInTheDocument();
  });
});

describe('FilesPage (PRC-W1.2)', () => {
  const open = (abilities = mayAll, search = '', size = {}) =>
    [
      fakeBackend({
        'GET /pricing/price-files': { body: paged([priceFile()]) },
        'GET /stores': { body: paged(sampleStores) },
        'GET /catalog/categories': { body: categoryList() },
        'GET /pricing/prices/download-size': {
          body: { data: { rows: 640, pack_sizes: 128, stores: 5, max_rows: 5000, ...size } }
        }
      }),
      show(<FilesPage abilities={abilities} />, search)
    ][0] as ReturnType<typeof fakeBackend>;

  it('lists the files of the team', async () => {
    open();
    const table = within(await screen.findByRole('table', { name: 'Price files' }));
    expect(
      await table.findByRole('link', { name: 'Continue prices-bengaluru.csv' })
    ).toHaveAttribute('href', '/dashboard/pricing/import/PF-000018');
    expect(table.getByText('512 rows checked, not saved yet')).toBeInTheDocument();
  });

  it('offers only the download to staff who may look', async () => {
    const sent = open(mayLook);
    expect(await screen.findByRole('button', { name: 'Download prices' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upload a file' })).not.toBeInTheDocument();
    expect(sent.some(({ path }) => path === '/pricing/price-files')).toBe(false);
  });

  it('counts the rows of the chosen store, and stops at the limit', async () => {
    const sent = open(mayAll, '?panel=download&store=BLR-01', { rows: 16576 });
    expect(await screen.findByText(/16,576 rows, too many for one file/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
    const asked = sent.filter(({ path }) => path.endsWith('download-size'));
    expect(asked.map(({ search }) => search.get('store_id'))).toEqual(['s1']);
  });
});
