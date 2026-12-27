import { DataTablePagination } from '@kiranamart/ui-web';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../lib/paging';

/** "7 brands" while everything fits on one page, else the pager. */
export function ListFooter({
  summary,
  total,
  page,
  size,
  onChange
}: {
  summary: string;
  total: number;
  page: number;
  size: number;
  onChange: (next: { page: number; size: number }) => void;
}) {
  if (total <= size && size === DEFAULT_PAGE_SIZE) {
    return (
      <p className='text-muted-foreground text-sm' aria-live='polite'>
        {summary}
      </p>
    );
  }
  return (
    <DataTablePagination
      query={{ pageIndex: page - 1, pageSize: size, sort: null, search: '', filters: {} }}
      rowCount={total}
      pageSizeOptions={PAGE_SIZES}
      onQueryChange={(next) => onChange({ page: next.pageIndex + 1, size: next.pageSize })}
    />
  );
}
