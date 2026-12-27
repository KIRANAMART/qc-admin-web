import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { categoryList, paged, sampleBrands } from '@/features/catalog-masters/test-utils';
import { formCategories } from '@/features/products/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allImportAbilities, exportJob, importViewOnly, sampleFiles } from '../test-utils';
import { FilesPage } from './files-page';

const openLink = vi.hoisted(() => vi.fn());
vi.mock('../lib/open-link', () => ({ openLink }));

const count = (products: number, rows: number) => ({
  body: { data: { products, rows, max_rows: 50_000 } }
});
const backend = (more: Parameters<typeof fakeBackend>[0] = {}) =>
  fakeBackend({
    'GET /catalog/file-jobs': { body: paged(sampleFiles) },
    'GET /catalog/exports/count': count(88, 171),
    'GET /catalog/categories': { body: categoryList(formCategories) },
    'GET /catalog/brands': { body: paged(sampleBrands) },
    ...more
  });
const show = (searchParams = '', abilities = allImportAbilities) =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <FilesPage abilities={abilities} />
    </NuqsTestingAdapter>
  );
const table = () => within(screen.getByRole('table', { name: 'Files' }));

describe('FilesPage (CAT-W3.4)', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('each file has its status and the one next thing to do', async () => {
    const sent = backend({
      'GET /catalog/exports/f-30/file': {
        body: { data: { url: 'https://storage.test/x', file_name: 'a.csv', expires_at: '' } }
      },
      'POST /catalog/exports': { status: 201, body: { data: exportJob({ status: 'running' }) } }
    });
    show();
    expect(
      await table().findByRole('link', { name: 'Continue winter-products.csv' })
    ).toHaveAttribute('href', '/dashboard/catalog/import/IM-000031');
    expect(table().getByRole('link', { name: 'Open snacks.csv' })).toBeInTheDocument();
    const rows = table().getAllByRole('row');
    expect(within(rows[4]!).getByText('Expired')).toBeInTheDocument();
    expect(within(rows[4]!).queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(within(rows[2]!).getByRole('button', { name: /^Download/ }));
    await waitFor(() => expect(openLink).toHaveBeenCalledWith('https://storage.test/x', 'a.csv'));
    // The same choices as before.
    await userEvent.click(within(rows[3]!).getByRole('button', { name: /^Try/ }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'POST')?.body).toEqual({
        category_id: 'milk',
        brand_id: null,
        status: 'active',
        columns: 'prices'
      })
    );
  });

  it('who may only look can export, not import', async () => {
    backend();
    show('', importViewOnly);
    expect(await table().findByRole('link', { name: 'Open winter-products.csv' })).toBeVisible();
    expect(screen.queryByText('Import products')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
  });

  it('is usable without files and when the list fails', async () => {
    backend({ 'GET /catalog/file-jobs': { body: paged([]) } });
    const first = show();
    expect(await screen.findByText('No files yet')).toBeInTheDocument();
    first.unmount();
    backend({ 'GET /catalog/file-jobs': { status: 400, body: { status: 400, code: 'BAD' } } });
    show();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Import a file' })).toBeInTheDocument();
  });

  it('the export takes over the filters of the products list and counts first', async () => {
    const sent = backend({
      'POST /catalog/exports': { status: 201, body: { data: exportJob({ status: 'running' }) } }
    });
    show('?panel=export&category=milk&status=active');
    const panel = within(await screen.findByRole('dialog'));
    expect(await panel.findByText('88 products, 171 rows')).toBeInTheDocument();
    await userEvent.click(panel.getByRole('radio', { name: 'Only prices and codes' }));
    await userEvent.click(panel.getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      category_id: 'milk',
      brand_id: null,
      status: 'active',
      columns: 'prices'
    });
  });

  it.each([
    ['', count(0, 0), 'No products match'],
    ['', count(40_000, 60_000), /One file has up to 50,000 rows/],
    ['&brand=none', count(1, 1), /can't be exported on their own/]
  ])('has no export when that makes no sense (%#)', async (filter, answer, text) => {
    backend({ 'GET /catalog/exports/count': answer });
    show(`?panel=export${filter}`);
    const panel = within(await screen.findByRole('dialog'));
    expect(await panel.findByText(text)).toBeInTheDocument();
    expect(panel.getByRole('button', { name: 'Export' })).toBeDisabled();
  });

  it('a refused export keeps the panel open and says why', async () => {
    backend({
      'POST /catalog/exports': {
        status: 409,
        body: { status: 409, code: 'EXPORT_TOO_LARGE', detail: 'This is too large for one file.' }
      }
    });
    show('?panel=export');
    const panel = within(await screen.findByRole('dialog'));
    await panel.findByText('88 products, 171 rows');
    await userEvent.click(panel.getByRole('button', { name: 'Export' }));
    expect(await panel.findByText(/too large for one file/)).toBeInTheDocument();
  });
});
