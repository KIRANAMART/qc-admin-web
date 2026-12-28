/** Which prices a download has. Empty = all. */
export interface DownloadFilters {
  storeId: string | null;
  cityId: string | null;
  categoryId: string | null;
  brandId: string | null;
  only: 'no_price' | 'hand' | null;
}
