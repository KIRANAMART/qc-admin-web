import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allImportAbilities, importJob, importProducts, importViewOnly } from '../test-utils';
import type { ImportJob } from '../types';
import { ImportPage } from './import-page';

const openLink = vi.hoisted(() => vi.fn());
vi.mock('../lib/open-link', () => ({ openLink }));

const PATH = '/catalog/imports/f-31';
const backend = (job: ImportJob, more: Parameters<typeof fakeBackend>[0] = {}) =>
  fakeBackend({
    'GET /catalog/imports/IM-000031': { body: { data: job } },
    [`GET ${PATH}/products`]: ({ search }) => ({
      body: paged(importProducts[search.get('show') as keyof typeof importProducts])
    }),
    ...more
  });
const show = (abilities = allImportAbilities) =>
  renderWithQuery(
    <NuqsTestingAdapter hasMemory>
      <ImportPage id='IM-000031' abilities={abilities} />
    </NuqsTestingAdapter>
  );
const { counts } = importJob();
const started = { started_at: '2026-12-27T06:00:00+00:00' };
const click = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole('button', { name }));

describe('ImportPage (CAT-W3.5 to W3.7)', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  it('shows every problem with its line, and gives the error file', async () => {
    backend(importJob({ ignored_columns: ['colour'] }), {
      [`GET ${PATH}/error-file`]: {
        body: { data: { url: 'https://storage.test/e', file_name: 'errors.csv', expires_at: '' } }
      }
    });
    show();
    const table = within(await screen.findByRole('table', { name: 'Problems' }));
    const rows = table.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('14Oat CookiesbrandCrispoThis brand does not exist.');
    expect(rows[2]).toHaveTextContent('15Oat Cookieswhole rowemptySame size as line 14.');
    expect(screen.getByText(/skipped: colour/)).toBeInTheDocument();
    await click('Download error file');
    await waitFor(() =>
      expect(openLink).toHaveBeenCalledWith('https://storage.test/e', 'errors.csv')
    );
  });

  it('the tabs show what changes and what comes in as a draft', async () => {
    backend(importJob());
    show();
    await userEvent.click(await screen.findByRole('tab', { name: 'Changes 25' }));
    const changes = within(await screen.findByRole('table', { name: 'Products' }));
    expect(await changes.findByText('mrp, description')).toBeInTheDocument();
    expect(changes.getByRole('link', { name: 'Amul Toned Milk' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Drafts 3' }));
    const drafts = within(await screen.findByRole('table', { name: 'Products' }));
    expect(await drafts.findByText('Tax class')).toBeInTheDocument();
  });

  it('asks once more with everything that matters, then imports', async () => {
    const running = importJob({ ...started, status: 'running', counts: { ...counts, saved: 13 } });
    const sent = backend(importJob(), { [`POST ${PATH}/start`]: { body: { data: running } } });
    show();
    await click('Import 65 products');
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('40 products will be added.')).toBeInTheDocument();
    expect(dialog.getByText(/^25 products will change\. Old values are not kept/)).toBeVisible();
    expect(dialog.getByText('1 pack size gets a lower MRP.')).toBeInTheDocument();
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
    await userEvent.click(dialog.getByRole('button', { name: 'Import' }));
    expect(await screen.findByText('Importing 13 of 65 products')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop import' })).toBeInTheDocument();
  });

  it('a stop asks first; afterwards the others can be imported', async () => {
    const half = { ...counts, saved: 13 };
    const stopped = importJob({ ...started, status: 'stopped', counts: half });
    backend(importJob({ ...started, status: 'running', counts: half }), {
      [`POST ${PATH}/stop`]: { body: { data: stopped } }
    });
    show();
    await click('Stop import');
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Stop import' }));
    expect(await screen.findByText('The import was stopped.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import the other 52' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Show imported products' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products?import=f-31'
    );
  });

  it('while it is checked or waits, it can only be cancelled', async () => {
    const checking = { ...counts, checked: 34 };
    backend(importJob({ status: 'checking', checked_at: null, counts: checking }));
    const first = show();
    expect(await screen.findByText('Checking 34 of 71 products')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel import' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    first.unmount();
    backend(importJob({ ...started, status: 'running', waiting_in_queue: true }));
    show();
    expect(await screen.findByText('Waiting for another import')).toBeInTheDocument();
  });

  it('an old check has to be done again', async () => {
    const sent = backend(importJob({ checked_at: '2026-01-01T00:00:00+00:00' }), {
      [`POST ${PATH}/check`]: {
        body: { data: importJob({ status: 'checking', checked_at: null }) }
      }
    });
    show();
    expect(await screen.findByText('This check is older than 24 hours.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Import 65/ })).not.toBeInTheDocument();
    await click('Check again');
    await waitFor(() => expect(sent.some(({ path }) => path.endsWith('/check'))).toBe(true));
  });

  it('a file with nothing new has no import', async () => {
    backend(importJob({ counts: { ...counts, new: 0, changed: 0, drafts: 0 } }));
    show();
    expect(await screen.findByText('Nothing can be imported.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import 0 products' })).toBeDisabled();
  });

  it('loads again when a colleague was faster', async () => {
    let job = importJob();
    backend(job, {
      'GET /catalog/imports/IM-000031': () => ({ body: { data: job } }),
      [`POST ${PATH}/start`]: () => {
        job = importJob({ status: 'cancelled' });
        return { status: 409, body: { status: 409, code: 'FILE_JOB_WRONG_STATUS', detail: 'No.' } };
      }
    });
    show();
    await click('Import 65 products');
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Import' })
    );
    expect(await screen.findByText('This import was cancelled.')).toBeInTheDocument();
  });

  it('who may only look can leave and see, not import', async () => {
    backend(importJob());
    show(importViewOnly);
    expect(await screen.findByRole('link', { name: 'Back to all files' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Import|Cancel)/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Choose another file' })).not.toBeInTheDocument();
  });

  it('says when the import does not exist any more', async () => {
    fakeBackend({});
    show();
    expect(await screen.findByText('Import not found')).toBeInTheDocument();
  });
});
