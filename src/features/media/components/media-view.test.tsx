import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allAbilities, viewOnly } from '@/features/catalog-masters/test-utils';
import type { CatalogAbilities } from '@/features/catalog-masters/shared/types';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { fakeXhr } from '../fake-xhr';
import { imageDetail, mediaImage, mediaPage } from '../test-utils';
import { MediaView } from './media-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const LIST = 'GET /catalog/media';
const list = { [LIST]: { body: mediaPage() } };
const detail = (id: string, overrides = {}) => ({
  [`GET /catalog/media/${id}`]: { body: { data: imageDetail({ id, ...overrides }) } }
});
const show = (searchParams = '', abilities: CatalogAbilities = allAbilities) =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <MediaView abilities={abilities} />
    </NuqsTestingAdapter>
  );
const png = (name: string) => new File(['x'], name, { type: 'image/png' });

describe('MediaView (CAT-W2.3)', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:photo');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the pictures and filters them', async () => {
    const sent = fakeBackend({
      [LIST]: ({ search }) => ({ body: mediaPage(search.get('show') ? [] : undefined) })
    });
    show();
    expect(await screen.findByRole('button', { name: /amul-toned-500/ })).toHaveTextContent(
      'No alt text'
    );
    expect(screen.getByRole('button', { name: /IMG_2044/ })).toHaveTextContent('Failed');
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'unused');
    expect(await screen.findByText('No images match')).toBeInTheDocument();
    expect(sent.at(-1)!.search.get('show')).toBe('unused');
  });

  it('uploads three at a time, refuses wrong files here and offers the crop tool', async () => {
    const xhr = fakeXhr();
    const wide = mediaImage({ id: 'wide', file_name: 'a.png', width: 1600, height: 900 });
    fakeBackend({ ...list, ...detail('wide', wide) });
    show();
    await screen.findByRole('button', { name: /amul-toned-500/ });
    const pdf = new File(['%PDF'], 'poster.pdf', { type: 'application/pdf' });
    // The file chooser filters by kind, dropping files does not.
    const files = [png('a.png'), png('b.png'), pdf, png('c.png'), png('d.png')];
    fireEvent.drop(window, {
      dataTransfer: { files, items: files.map(() => ({ kind: 'file' })) }
    });
    const uploads = within(await screen.findByRole('region', { name: 'Uploads' }));
    expect(await uploads.findByText(/Use a JPG, PNG or WebP|JPG, PNG or WebP/)).toBeVisible();
    await waitFor(() => expect(xhr.open).toHaveLength(3));
    const first = xhr.answer(201, { data: wide });
    expect(first.url).toBe('/api/catalog/images');
    expect(first.body!.get('used_for')).toBe('product');
    // The next one takes the free place.
    await waitFor(() => expect(xhr.open).toHaveLength(3));
    expect(await screen.findByText('Crop a.png')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Skip' }));
    xhr.answer(502, { status: 502, code: 'STORAGE_UNAVAILABLE', detail: 'Please try again.' });
    await userEvent.click(await screen.findByRole('button', { name: 'Try b.png again' }));
    await waitFor(() => expect(xhr.open).toHaveLength(3));
    expect(uploads.getByText('1 of 4 uploaded, 1 not possible')).toBeInTheDocument();
    await userEvent.click(uploads.getByRole('button', { name: 'Cancel rest' }));
    expect(xhr.open).toHaveLength(0);
  });

  it('crops with the keyboard and sends whole pixels with the version', async () => {
    const wide = { width: 1600, height: 900, crop: null, version: 5 };
    const sent = fakeBackend({
      ...list,
      ...detail('carton', wide),
      'POST /catalog/media/carton/crop': { body: { data: mediaImage(wide) } }
    });
    show('?image=carton');
    await userEvent.click(await screen.findByRole('button', { name: 'Crop' }));
    const frame = await screen.findByTestId('crop-frame');
    frame.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.click(screen.getByRole('button', { name: 'Use this crop' }));
    await waitFor(() => expect(sent.some(({ method }) => method === 'POST')).toBe(true));
    const body = sent.find(({ method }) => method === 'POST')!.body as {
      crop: { x: number; size: number };
      version: number;
    };
    expect(body.version).toBe(5);
    expect(body.crop.size).toBe(900);
    expect(body.crop.x).toBeLessThan(350);
    expect(Number.isInteger(body.crop.x)).toBe(true);
  });

  it('a picture on a product needs an alt text; a used one can not be deleted', async () => {
    const sent = fakeBackend({
      ...list,
      ...detail('carton'),
      'PATCH /catalog/media/carton': { body: { data: mediaImage() } }
    });
    show('?image=carton');
    const alt = await screen.findByRole('textbox', { name: /^Alt text/ });
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
    expect(screen.getByText('Image 2, shown for 1 l')).toBeInTheDocument();
    await userEvent.clear(alt);
    await userEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    expect(
      await screen.findByText('Say in a few words what the picture shows')
    ).toBeInTheDocument();
    await userEvent.type(alt, 'Blue carton');
    await userEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'PATCH')?.body).toEqual({
        alt_text: 'Blue carton',
        version: 2
      })
    );
  });

  it('replaces the file after telling where it is used', async () => {
    const xhr = fakeXhr();
    fakeBackend({ ...list, ...detail('carton') });
    show('?image=carton');
    await userEvent.upload(await screen.findByLabelText('Choose the new image'), png('new.png'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Replace this image?' }));
    expect(dialog.getByText('1 product')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Replace image' }));
    await waitFor(() => expect(xhr.open).toHaveLength(1));
    const request = xhr.answer(200, { data: mediaImage({ status: 'processing' }) });
    expect(request.url).toBe('/api/catalog/images/carton/replace');
    expect(request.body!.get('version')).toBe('2');
    await waitFor(() => expect(screen.queryByText('Replace this image?')).not.toBeInTheDocument());
  });

  it('deletes an unused picture, or says who started to use it', async () => {
    const unused = { uses: 0, used_by: [], file_name: 'butter-old.jpg' };
    fakeBackend({
      ...list,
      ...detail('butter', unused),
      'DELETE /catalog/media/butter': {
        status: 409,
        body: { status: 409, code: 'IMAGE_IN_USE', detail: 'Amul Butter uses it now.' }
      }
    });
    show('?image=butter');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete image' }));
    expect(await screen.findByText(/Amul Butter uses it now/)).toBeInTheDocument();
  });

  it('empty, error and view only', async () => {
    fakeBackend({ [LIST]: { body: mediaPage([]) } });
    const empty = show();
    expect(await screen.findByText('No images yet')).toBeInTheDocument();
    empty.unmount();
    fakeBackend({ [LIST]: { status: 500, body: { status: 500 } } });
    const error = show();
    expect(await screen.findByText(/Couldn't load images/)).toBeInTheDocument();
    error.unmount();
    fakeBackend({ ...list, ...detail('carton') });
    show('?image=carton', viewOnly);
    expect(await screen.findByText('Amul Toned Milk, 1 l carton, front')).toBeInTheDocument();
    for (const name of ['Upload images', 'Crop', 'Replace', 'Delete', 'Save alt text']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });
});
