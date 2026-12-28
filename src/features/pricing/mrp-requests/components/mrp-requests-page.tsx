'use client';

import Link from 'next/link';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import {
  Button,
  buttonVariants,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { formatWhen } from '@/features/audit-log/lib/format';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { formatPaise } from '@/features/products/lib/money';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { LineTabs } from '../../shared/components/line-tabs';
import { PackSizeCell } from '../../shared/components/pack-size-cell';
import { packSizeName } from '../../shared/lib/pack-size';
import { PRICES_PATH } from '../../shared/lib/paths';
import type { MrpRequest } from '../../types';
import { useMrpRequestList } from '../api/use-mrp-request-list';
import { MrpRequestPanel } from './mrp-request-panel';

const TABS = [
  { value: 'waiting', label: 'Waiting' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' }
] as const satisfies { value: MrpRequest['status']; label: string }[];

const urlState = {
  status: parseAsStringLiteral(TABS.map(({ value }) => value)).withDefault('waiting'),
  page: parseAsInteger.withDefault(1),
  /** Id of the open request. */
  id: parseAsString
};

/** PRC-W1.1 MRP requests: vendors have packs with a higher printed MRP than our catalog. */
export function MrpRequestsPage() {
  const [url, setUrl] = useQueryStates(urlState, { history: 'replace' });
  const list = useMrpRequestList(url.status, url.page);
  const requests = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const waiting = url.status === 'waiting';
  const open = (request: MrpRequest) => void setUrl({ id: request.id });

  return (
    <PageContainer
      pageTitle='MRP requests'
      pageDescription='A vendor has packs with a higher printed MRP than our catalog.'
      pageHeaderAction={
        <Link href={PRICES_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
          Store price list
        </Link>
      }
    >
      <LineTabs
        label='Status'
        tabs={TABS.map((tab) => ({
          ...tab,
          count:
            tab.value === url.status && !list.isPlaceholderData ? list.data?.meta.total : undefined
        }))}
        value={url.status}
        onChange={(status) => void setUrl({ status, page: null })}
      >
        {results()}
      </LineTabs>
      <MrpRequestPanel id={url.id} onClose={() => void setUrl({ id: null })} />
    </PageContainer>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the requests' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (list.data && !list.isPlaceholderData && total === 0) {
      return (
        <EmptyPanel
          title={waiting ? 'No MRP requests' : `Nothing ${url.status} yet`}
          text='When a vendor has packs with a higher printed MRP, the request shows here.'
        />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden overflow-hidden rounded-lg border md:block'>
            <Table aria-label='MRP requests' aria-busy={list.isPending || undefined}>
              <TableHeader className='bg-muted'>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>MRP before</TableHead>
                  <TableHead>MRP asked</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>
                    <span className='sr-only'>Action</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isPending ? (
                  <SkeletonRows columns={6} rows={5} />
                ) : (
                  requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <Product request={request} />
                      </TableCell>
                      <TableCell>{formatPaise(request.old_mrp_paise)}</TableCell>
                      <TableCell className='font-semibold'>
                        {formatPaise(request.mrp_paise)}
                      </TableCell>
                      <TableCell className='whitespace-normal'>
                        <span className='block'>{request.vendor?.name ?? 'Vendor not known'}</span>
                        <span className='text-muted-foreground text-xs'>{alsoText(request)}</span>
                      </TableCell>
                      <TableCell>{formatWhen(request.sent_at)}</TableCell>
                      <TableCell className='text-right'>
                        <OpenButton request={request} onOpen={open} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <div className='md:hidden'>
            {list.isPending ? (
              <SkeletonCards label='Loading requests' />
            ) : (
              <ul aria-label='MRP requests' className='flex flex-col gap-2'>
                {requests.map((request) => (
                  <li
                    key={request.id}
                    className='flex flex-col gap-2 rounded-lg border p-3 text-sm'
                  >
                    <Product request={request} />
                    <span>
                      {formatPaise(request.old_mrp_paise)} →{' '}
                      <strong>{formatPaise(request.mrp_paise)}</strong>
                    </span>
                    <span className='text-muted-foreground text-xs'>
                      {[request.vendor?.name, alsoText(request), formatWhen(request.sent_at)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <div>
                      <OpenButton request={request} onOpen={open} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <ListFooter
          summary={
            list.isPending
              ? 'Loading…'
              : `${countOf(total, 'request')}, ${waiting ? 'oldest' : 'newest'} first`
          }
          total={total}
          page={url.page}
          size={DEFAULT_PAGE_SIZE}
          sizes={[DEFAULT_PAGE_SIZE]}
          onChange={({ page }) => void setUrl({ page })}
        />
      </>
    );
  }
}

const Product = ({ request: { pack_size: size } }: { request: MrpRequest }) =>
  size ? <PackSizeCell packSize={size} /> : <span>Deleted product</span>;

const alsoText = ({ also_asked_by: also }: MrpRequest) =>
  also.length > 0 ? `and ${countOf(also.length, 'more vendor')}` : null;

const OpenButton = ({
  request,
  onOpen
}: {
  request: MrpRequest;
  onOpen: (request: MrpRequest) => void;
}) => {
  const label = request.status === 'waiting' ? 'Check' : 'Open';
  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      aria-label={`${label} ${request.pack_size ? packSizeName(request.pack_size) : request.number}`}
      onClick={() => onOpen(request)}
    >
      {label}
    </Button>
  );
};
