// Photos of the products test (KAN-381): made up on every run, and what the shop gets of them.
import { expect, type Page } from '@playwright/test';
import { call } from './admin';

export interface Photo {
  name: string;
  mimeType: string;
  buffer: Buffer;
}
export interface Sizes {
  thumb: string;
  card: string;
  full: string;
}
interface LibraryImage {
  id: string;
  file_name: string;
  status: string;
  sizes: Sizes | null;
}

/** Every run needs its own files: the library knows a file it already has. */
export const photoName = (run: string, what: string) =>
  `test-photo-${run}-${what}.jpg`.toLowerCase();

/**
 * A JPG drawn by the browser. `noise` makes it as heavy as a photo of a good camera: about 9 MB for
 * 4600 x 4600 px (21 megapixels, the limit is 25).
 */
export async function drawPhoto(
  page: Page,
  name: string,
  {
    width,
    height,
    color,
    noise = false
  }: { width: number; height: number; color: string; noise?: boolean }
): Promise<Photo> {
  const base64 = await page.evaluate(
    ({ width, height, color, noise, name }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d')!;
      if (noise) {
        const pixels = context.createImageData(width, height);
        const values = new Uint32Array(pixels.data.buffer);
        for (let i = 0; i < values.length; i++) values[i] = 0xff000000 | (Math.random() * 0xffffff);
        context.putImageData(pixels, 0, 0);
      }
      context.fillStyle = color;
      context.fillRect(width * 0.2, height * 0.2, width * 0.6, height * 0.6);
      context.fillStyle = 'white';
      context.font = `${Math.round(height / 20)}px sans-serif`;
      context.fillText(name, width * 0.22, height * 0.5, width * 0.56);
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]!;
    },
    { width, height, color, noise, name }
  );
  return { name, mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}

async function library(page: Page, search: string): Promise<LibraryImage[]> {
  const { status, body } = await call(
    page,
    'GET',
    `/catalog/media?search=${encodeURIComponent(search)}&per_page=48`
  );
  expect(status, 'media library').toBe(200);
  return body.data as LibraryImage[];
}

/** Waits until the queue worker has made the shop sizes; `not` = the addresses before the change. */
export async function readyPhoto(page: Page, name: string, not?: Sizes) {
  let found: LibraryImage | undefined;
  await expect
    .poll(
      async () => {
        found = (await library(page, name)).find(({ file_name: file }) => file === name);
        return found?.status === 'ready' && found.sizes?.card !== not?.card;
      },
      {
        message: `${name} has no shop sizes. Is the worker running (Horizon queue "media")?`,
        timeout: 60_000,
        intervals: [2000]
      }
    )
    .toBe(true);
  return { id: found!.id, sizes: found!.sizes! };
}

/** Deletes the pictures of this test and of broken runs. Products that use them must be gone. */
export async function deleteTestPhotos(page: Page) {
  for (const { id, file_name: name } of await library(page, 'test-photo-')) {
    if (!name.startsWith('test-photo-')) continue;
    const { status } = await call(page, 'DELETE', `/catalog/media/${id}`);
    expect([200, 204], `delete ${name}`).toContain(status);
  }
}

/** Side of a picture as the browser shows it. */
export const sideOf = (page: Page, url: string) =>
  page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, url);

/** Without a CDN the backend gives signed links to the bucket, which end after an hour. */
export const isSignedLink = (url: string) => new URL(url).searchParams.has('X-Amz-Signature');
