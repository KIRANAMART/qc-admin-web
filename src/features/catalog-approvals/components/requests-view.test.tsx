import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { categoryList } from '@/features/catalog-masters/test-utils';
import { formCategories } from '@/features/products/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allRequestAbilities, requestPage, sampleRequests } from '../test-utils';
import { RequestsView } from './requests-view';

const LIST = 'GET /catalog/product-requests';
const show = (searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <RequestsView abilities={allRequestAbilities} />
    </NuqsTestingAdapter>
  );
const backend = (list: Parameters<typeof fakeBackend>[0][string]) =>
  fakeBackend({
    [LIST]: list,
    'GET /catalog/categories': { body: categoryList(formCategories) }
  });

describe('RequestsView (CAT-W3.1)', () => {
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

  it('opens on the work that waits, oldest first', async () => {
    const sent = backend({ body: requestPage(sampleRequests) });
    show();
    const table = within(screen.getByRole('table', { name: 'Product requests' }));
    expect(await table.findByRole('link', { name: 'Nilgiri Banana Chips' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/approvals/NP-000215'
    );
    expect(table.getByText(/Nilgiri Kitchen, new brand/)).toBeInTheDocument();
    expect(table.getByText('Same barcode')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'To review 3' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    const first = sent.find(({ path }) => path === '/catalog/product-requests')!;
    expect(Object.fromEntries(first.search)).toMatchObject({ status: 'waiting', direction: 'asc' });
  });

  it('other tabs are newest first, and a filter without a result can be cleared', async () => {
    const sent = backend(({ search }) => ({
      body: requestPage(search.get('match') ? [] : sampleRequests, sampleRequests)
    }));
    show();
    await userEvent.click(await screen.findByRole('tab', { name: 'All 3' }));
    await userEvent.selectOptions(screen.getByLabelText('In catalog'), 'none');
    expect(await screen.findByText('No requests match')).toBeInTheDocument();
    const last = sent.at(-1)!.search;
    expect(last.get('status')).toBeNull();
    expect([last.get('match'), last.get('direction')]).toEqual(['none', 'desc']);
    await userEvent.click(screen.getAllByRole('button', { name: /Clear/ }).at(-1)!);
    expect(await screen.findAllByRole('link', { name: 'Nilgiri Banana Chips' })).not.toHaveLength(
      0
    );
  });

  it('says when there is nothing to do, nothing at all, and when it cannot be loaded', async () => {
    const done = sampleRequests.map((one) => ({ ...one, status: 'approved' as const }));
    backend({ body: requestPage([], done) });
    const first = show();
    expect(await screen.findByText('Nothing to review')).toBeInTheDocument();
    first.unmount();
    backend({ body: requestPage([]) });
    const second = show();
    expect(await screen.findByText('No product requests yet')).toBeInTheDocument();
    second.unmount();
    backend({ status: 400, body: { status: 400, code: 'BAD', detail: 'No.' } });
    show();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
