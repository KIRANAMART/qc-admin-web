import { afterEach, describe, expect, it, vi } from 'vitest';
import { imageDetail, mediaImage } from '../test-utils';
import { isSquare, moveCrop, resizeCrop, startCrop, turnCrop, turned, usablePixels } from './crop';
import { fileFacts, fileSize, placeText, usersText, usesText } from './format';
import { photoProblem } from './photo-file';

describe('crop', () => {
  const wide = { width: 1600, height: 900 };
  const start = startCrop({ ...wide, crop: null });
  it('starts with the biggest square in the middle, or with the saved one', () => {
    expect(start).toEqual({ x: 350, y: 0, size: 900, rotate: 0 });
    const saved = { x: 5, y: 6, size: 800, rotate: 90 };
    expect(startCrop({ ...wide, crop: saved })).toEqual(saved);
  });
  it('never leaves the picture', () => {
    expect(moveCrop(wide, start, 5000, -50)).toMatchObject({ x: 700, y: 0 });
    expect(moveCrop(wide, start, -5000, 50)).toMatchObject({ x: 0, y: 0 });
  });
  it('zooms around the middle, down to the smallest size', () => {
    const small = resizeCrop(wide, start, 100, 800);
    expect(small).toEqual({ x: 400, y: 50, size: 800, rotate: 0 });
    expect(resizeCrop(wide, small, 9999, 800).size).toBe(900);
  });
  it('keeps the same part after a turn; four turns end where they began', () => {
    const corner = moveCrop(wide, resizeCrop(wide, start, 800, 800), -5000, -5000);
    const once = turnCrop(wide, corner);
    // The top left corner is now top right.
    expect(once).toEqual({ x: 100, y: 0, size: 800, rotate: 90 });
    expect(turned(wide, 90)).toEqual({ width: 900, height: 1600 });
    const round = [1, 2, 3].reduce((crop) => turnCrop(wide, crop), once);
    expect(round).toEqual(corner);
  });
  it('counts the pixels customers can zoom into', () => {
    expect(isSquare(wide)).toBe(false);
    expect(usablePixels({ ...wide, crop: null })).toBe(900);
    expect(usablePixels({ ...wide, crop: { x: 0, y: 0, size: 810, rotate: 0 } })).toBe(810);
  });
});

describe('texts', () => {
  it('describes a file', () => {
    expect(fileSize(2_516_582)).toBe('2.4 MB');
    expect(fileFacts(mediaImage())).toBe('1400 x 1400 px, 640 KB, JPG');
  });
  it('says where a picture is used', () => {
    expect([0, 1, 3].map(usesText)).toEqual(['Not used', 'Used once', 'Used in 3 places']);
    const [use] = imageDetail().used_by;
    expect(placeText(use!)).toBe('Image 2, shown for 1 l');
    const both = imageDetail({
      used_by: [use!, { ...use!, position: 1 }, { ...use!, type: 'brand', id: 'b' }]
    });
    expect(usersText(both)).toBe('1 product and 1 brand');
  });
});

describe('photoProblem', () => {
  const photo = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
  const measures = (width: number, height: number) =>
    vi.stubGlobal('createImageBitmap', async () => ({ width, height, close: () => {} }));
  afterEach(() => vi.unstubAllGlobals());

  it('checks the kind and the pixels before anything is sent', async () => {
    const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    expect(await photoProblem(pdf)).toMatch(/JPG, PNG or WebP/);
    measures(420, 300);
    expect(await photoProblem(photo)).toBe('Only 420 x 300 px. Use at least 800 x 800.');
    measures(9000, 1000);
    expect(await photoProblem(photo)).toMatch(/too big/);
    measures(1400, 1400);
    expect(await photoProblem(photo)).toBeNull();
  });
  it('a damaged file says so', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('bad')));
    expect(await photoProblem(photo)).toMatch(/damaged/);
  });
});
