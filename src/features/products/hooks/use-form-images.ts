import { useEffect, useRef, useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import type { CatalogImage } from '@/features/catalog-masters/shared/types';
import { useCropQueue } from '@/features/media/hooks/use-crop-queue';
import { useUploads } from '@/features/media/hooks/use-uploads';
import { MAX_IMAGES, type ProductInput } from '../schemas/product';

interface ImagesForm {
  state: { values: ProductInput };
  setFieldValue: (
    field: 'images',
    update: (images: ProductInput['images']) => ProductInput['images']
  ) => void;
}

/**
 * The images of the form and the files on their way to it. Uploads go straight to the media library
 * while the rest is typed; nothing is on the product before the form is saved.
 */
export function useFormImages(form: ImagesForm) {
  const crops = useCropQueue();
  /** The files themselves, shown until the shop sizes are made. */
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const made = useRef<string[]>([]);
  useEffect(() => {
    const urls = made.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function put(images: CatalogImage[]) {
    form.setFieldValue('images', (current) => {
      const known = new Set(current.map(({ image }) => image.id));
      const added = images.filter(({ id }) => !known.has(id));
      return [
        ...current,
        ...added.map((image) => ({ image, packSizeKey: null, altText: image.alt_text ?? '' }))
      ].slice(0, MAX_IMAGES);
    });
  }

  const uploads = useUploads({
    onSent: ({ image, known }, file) => {
      if (form.state.values.images.some((one) => one.image.id === image.id)) {
        toast.info(`${file.name} is already on this product`);
        return;
      }
      if (!known) {
        const url = URL.createObjectURL(file);
        made.current.push(url);
        setPreviews((all) => ({ ...all, [image.id]: url }));
      }
      put([image]);
      crops.addIfNeeded(image);
    }
  });

  /** Files that did not make it stay as tiles, but take no place. */
  const onTheirWay = uploads.uploads.filter(
    ({ state }) => state === 'waiting' || state === 'sending'
  ).length;

  const room = () => Math.max(0, MAX_IMAGES - form.state.values.images.length - onTheirWay);

  return {
    uploads,
    crops,
    previews,
    room,
    addFiles: (files: File[]) => {
      if (files.length > room()) toast.error(`A product has up to ${MAX_IMAGES} images`);
      uploads.add(files.slice(0, room()));
    },
    addFromLibrary: put,
    /** After a crop the old picture and the file itself are out of date. */
    changed: (image: CatalogImage) => {
      setPreviews(({ [image.id]: _old, ...rest }) => rest);
      form.setFieldValue('images', (images) =>
        images.map((one) => (one.image.id === image.id ? { ...one, image } : one))
      );
    }
  };
}

export type FormImages = ReturnType<typeof useFormImages>;
