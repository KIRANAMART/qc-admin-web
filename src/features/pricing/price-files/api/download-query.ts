import type { DownloadFilters } from '../types';

export const downloadQuery = ({ storeId, cityId, categoryId, brandId, only }: DownloadFilters) => ({
  store_id: storeId ?? undefined,
  city_id: cityId ?? undefined,
  category_id: categoryId ?? undefined,
  brand_id: brandId ?? undefined,
  only: only ?? undefined
});
