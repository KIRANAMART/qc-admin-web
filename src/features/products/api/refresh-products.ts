import type { QueryClient } from '@tanstack/react-query';
import { brandKeys } from '@/features/catalog-masters/brands/api/keys';
import { categoryKeys } from '@/features/catalog-masters/categories/api/keys';
import { taxClassKeys } from '@/features/catalog-masters/tax-classes/api/keys';
import { mediaKeys } from '@/features/media/api/keys';
import { productKeys } from './keys';

/** After a product changed: its lists, the product counts of the masters and the uses of images. */
export const refreshProducts = (queryClient: QueryClient) =>
  Promise.all(
    [productKeys.all, brandKeys.lists, categoryKeys.list, taxClassKeys.lists, mediaKeys.all].map(
      (queryKey) => queryClient.invalidateQueries({ queryKey })
    )
  );
