import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  countedLine,
  deliveryPage,
  finishedReceipt,
  inDays,
  mayBuyAll,
  orderDetail,
  receipt,
  receiptDetail,
  receiptLine,
  riceReceiptLine,
  sentOrder
} from '../../buying-test-utils';
import { FinishPage } from './finish-page';
import { InwardPage } from './inward-page';
import { ReceiptPage } from './receipt-page';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace }) }));
beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  window.localStorage.clear();
});

const PATH = '/inventory/goods-receipts';
const GR = `${PATH}/GR-000037`;

function open(page: ReactElement, routes: Parameters<typeof fakeBackend>[0] = {}) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${PATH}/expected`]: { body: deliveryPage() },
    [`GET ${GR}`]: { body: { data: receiptDetail() } },
    [`GET /inventory/purchase-orders/po1`]: { body: { data: orderDetail(sentOrder()) } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams='?store=BLR-01' hasMemory>
      {page}
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const writes = (sent: ReturnType<typeof open>) => sent.filter(({ method }) => method !== 'GET');
const counting = <ReceiptPage id='GR-000037' userId='u1' abilities={mayBuyAll} />;

/** Opens a product of the delivery by its name. */
async function count(name: RegExp) {
  const list = within(await screen.findByRole('table', { name: 'Products of this delivery' }));
  await userEvent.click(await list.findByRole('button', { name }));
  return within(await screen.findByRole('dialog'));
}
function typeDate(panel: ReturnType<typeof within>, days = 150) {
  fireEvent.change(panel.getByLabelText(/^Best before/), { target: { value: inDays(days) } });
}

describe('goods inward (INV-W2.4)', () => {
  it('starts to receive an order', async () => {
    const sent = open(<InwardPage abilities={mayBuyAll} />, {
      [`POST ${PATH}`]: { status: 201, body: { data: receiptDetail() } }
    });
    const [receive] = await screen.findAllByRole('button', { name: 'Receive, PO-000046' });
    await userEvent.click(receive!);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard/inventory/inward/GR-000037'));
    expect(writes(sent)[0]!.body).toEqual({ purchase_order_id: 'po1' });
  });

  it('refuses wrong numbers, saves the right ones and opens the next product', async () => {
    const sent = open(counting, {
      [`PUT ${GR}/lines/gl1`]: { body: { data: countedLine(receiptLine(), 18) } }
    });
    const panel = await count(/Marie Gold/);
    const came = panel.getByRole('textbox', { name: /^Pieces that came/ });
    await userEvent.clear(came);
    await userEvent.type(came, '1.5');
    await userEvent.click(panel.getByRole('button', { name: 'Save and next' }));
    expect(await panel.findByText(/Type a whole number/)).toBeVisible();
    expect(panel.getByText('Type the date on the pack')).toBeVisible();
    expect(writes(sent)).toEqual([]);

    await userEvent.clear(came);
    await userEvent.type(came, '18');
    typeDate(panel);
    await userEvent.click(panel.getByRole('button', { name: 'Save and next' }));
    expect(await screen.findByRole('form', { name: /^Count Daawat/ })).toBeVisible();
    expect(writes(sent)[0]!.body).toEqual({
      came: 18,
      refused: 0,
      refuse_reason: null,
      batches: [{ pieces: 18, batch_number: null, expires_on: inDays(150), mrp_paise: 3500 }]
    });
  });

  it('asks to refuse what is more than 10% too many', async () => {
    open(counting);
    const panel = await count(/Marie Gold/);
    const came = panel.getByRole('textbox', { name: /^Pieces that came/ });
    await userEvent.clear(came);
    await userEvent.type(came, '25');
    expect(await panel.findByText(/5 more than ordered/)).toBeVisible();
    expect(panel.getByRole('textbox', { name: /refuse/i })).toHaveValue('3');
  });

  it('keeps numbers on this device without a connection and sends them later', async () => {
    let online = false;
    const sent = open(counting, {
      [`PUT ${GR}/lines/gl1`]: () => {
        if (!online) throw new TypeError('Failed to fetch');
        return { body: { data: countedLine(receiptLine()) } };
      }
    });
    const panel = await count(/Marie Gold/);
    typeDate(panel);
    await userEvent.click(panel.getByRole('button', { name: 'Save and next' }));
    expect(await screen.findByText(/No connection/)).toBeInTheDocument();
    expect(Object.keys(window.localStorage)).toEqual(['inventory.receipt.g1.u1']);

    online = true;
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(screen.queryByText(/No connection/)).toBeNull());
    expect(window.localStorage).toHaveLength(0);
    expect(writes(sent)).toHaveLength(2);
    expect(writes(sent)[1]!.body).toEqual(writes(sent)[0]!.body);
  });

  it('saves the invoice when a field is left', async () => {
    const sent = open(counting, {
      [`PUT ${GR}/invoice`]: { body: { data: receipt({ invoice_number: 'ND/1' }) } }
    });
    const number = await screen.findByRole('textbox', { name: /^Invoice number/ });
    await userEvent.type(number, 'ND/1');
    await userEvent.tab();
    expect(writes(sent)).toEqual([]);
    const date = screen.getByLabelText(/^Invoice date/);
    fireEvent.change(date, { target: { value: inDays(0) } });
    fireEvent.blur(date);
    await waitFor(() =>
      expect(writes(sent)[0]?.body).toEqual({
        invoice_number: 'ND/1',
        invoice_date: inDays(0),
        invoice_total_paise: null
      })
    );
  });

  it('finishes: compares with the invoice and asks if the rest still comes', async () => {
    const lines = [countedLine(receiptLine(), 18), countedLine(riceReceiptLine)];
    const counted = receipt({
      counted_products: 2,
      invoice_number: 'ND/1',
      invoice_date: inDays(0),
      invoice_total_paise: 560_700
    });
    const sent = open(<FinishPage id='GR-000037' abilities={mayBuyAll} />, {
      [`GET ${GR}`]: { body: { data: receiptDetail(counted, lines) } },
      [`POST ${GR}/finish`]: { body: { data: receiptDetail(finishedReceipt(), lines) } }
    });
    expect(await screen.findByText(/The invoice says ₹5,607/)).toBeVisible();
    expect(screen.getByText(/2 pieces are still open/)).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: /don't come any more/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(await screen.findByText('28 pieces are in the stock')).toBeVisible();
    expect(writes(sent)[0]!.body).toEqual({ rest_comes_later: false });
    expect(replace).toHaveBeenCalledWith('/dashboard/inventory/inward/GR-000037');
  });

  it('does not finish before everything is counted', async () => {
    open(<FinishPage id='GR-000037' abilities={mayBuyAll} />);
    expect(await screen.findByText(/2 products are not counted yet/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Finish' })).toBeDisabled();
  });

  it('shows a finished delivery, without the counting', async () => {
    const lines = [countedLine(receiptLine(), 18), countedLine(riceReceiptLine)];
    open(counting, { [`GET ${GR}`]: { body: { data: receiptDetail(finishedReceipt(), lines) } } });
    expect(await screen.findByText(/ND\/26-27\/4418/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Stop receiving' })).toBeNull();
  });
});
