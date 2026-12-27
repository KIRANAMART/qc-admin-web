import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeXhr } from '@/features/media/fake-xhr';
import { renderWithQuery } from '@/features/staff-users/test-utils';
import { importJob } from '../test-utils';
import { NewImportPage } from './new-import-page';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const csv = (text: string, name = 'products.csv') => {
  const file = new File([text], name, { type: 'text/csv' });
  file.arrayBuffer = () => new Response(text).arrayBuffer();
  return file;
};
const good = () => csv('name,category,size,unit\nMilk,Milk,500,ml\nCurd,Milk,400,g\n');
const choose = (file: File) =>
  userEvent.upload(screen.getByLabelText('Choose a CSV file'), file, { applyAccept: false });
const check = () => screen.getByRole('button', { name: 'Check file' });

describe('NewImportPage (CAT-W3.5)', () => {
  beforeEach(() => router.push.mockClear());

  it('sends the file and opens the import', async () => {
    const xhr = fakeXhr();
    renderWithQuery(<NewImportPage />);
    expect(check()).toBeDisabled();
    await choose(good());
    expect(await screen.findByText(/^2 rows, 1 KB$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Add and change products' }));
    await userEvent.click(check());
    const [request] = xhr.open;
    expect(request!.url).toBe('/api/catalog/imports');
    expect(request!.body!.get('mode')).toBe('add_and_change');
    act(() => {
      request!.upload.dispatchEvent(
        new ProgressEvent('progress', { lengthComputable: true, loaded: 40, total: 100 })
      );
    });
    expect(screen.getByText('Uploading, 40%')).toBeInTheDocument();
    act(() => void xhr.answer(200, { data: importJob({ status: 'checking' }) }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/import/IM-000031')
    );
  });

  it('tells about a wrong file before anything is sent, and looks again when the choice changes', async () => {
    const xhr = fakeXhr();
    renderWithQuery(<NewImportPage />);
    await choose(csv('x', 'products.xlsx'));
    expect(await screen.findByText(/Pick a CSV file/)).toBeInTheDocument();
    await choose(csv('sku,mrp\nA-1,20\n', 'prices.csv'));
    expect(await screen.findByText(/missing: name, category, size, unit/)).toBeInTheDocument();
    expect(check()).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: 'Add and change products' }));
    expect(screen.queryByText(/missing: name/)).not.toBeInTheDocument();
    expect(check()).toBeEnabled();
    expect(xhr.open).toHaveLength(0);
  });

  it('can be cancelled, and shows why the server refused it', async () => {
    const xhr = fakeXhr();
    renderWithQuery(<NewImportPage />);
    await choose(good());
    await waitFor(() => expect(check()).toBeEnabled());
    await userEvent.click(check());
    await userEvent.click(screen.getByRole('button', { name: 'Cancel upload' }));
    expect(xhr.open).toHaveLength(0);
    await userEvent.click(check());
    const errors = [{ field: 'file', message: 'The column "mrp" is there twice.' }];
    act(() => void xhr.answer(400, { status: 400, code: 'VALIDATION_FAILED', errors }));
    expect(await screen.findByText(/is there twice/)).toBeInTheDocument();
    expect(check()).toBeEnabled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
