'use client';

import { parseAsString, useQueryState } from 'nuqs';
import { useState } from 'react';
import { Button, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { LoadError } from '@/features/staff-users/components/load-error';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { useIsMobile } from '@/hooks/use-mobile';
import { useComparedProduct } from '../api/use-compared-product';
import { mergeProblem } from '../lib/compare';
import type { ProductRequest, RequestAbilities } from '../types';
import { CompareCard } from './compare-card';
import { DecisionButtons } from './decision-buttons';
import { HistoryCard } from './history-card';
import { MatchesCard } from './matches-card';
import { MergeDialog } from './merge-dialog';
import { PhotoViewer } from './photo-viewer';
import { RejectDialog } from './reject-dialog';
import { RequestStatusBadge } from './request-status-badge';
import { ReviewBanner } from './review-banner';
import { SearchDialog } from './search-dialog';
import { VendorCard } from './vendor-card';

/** CAT-W3.2: look, compare with the catalog, then approve, add to an existing product or reject. */
export function ReviewPage({
  request,
  abilities,
  reloading,
  onReload
}: {
  request: ProductRequest;
  abilities: RequestAbilities;
  reloading: boolean;
  onReload: () => void;
}) {
  const isMobile = useIsMobile();
  const [picked, setPicked] = useQueryState('product', parseAsString);
  const [dialog, setDialog] = useState<'search' | 'merge' | 'reject' | null>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  /** Set when the backend is ahead of this page; locks every button until it is loaded again. */
  const [outdated, setOutdated] = useState<string | null>(null);

  const open = request.status === 'waiting';
  const canDecide = open && abilities.canDecide;
  const { matches } = request;
  // After a decision: the product it became, or was added to.
  const comparedId = open ? (picked ?? matches[0]?.product_id ?? null) : request.product?.id;
  const compared = useComparedProduct(comparedId ?? null);
  const product = compared.data ?? null;
  // The address has the number or the id; the match list has only ids.
  const isMatch = matches.some(({ product_id: id }) => id === product?.id || id === comparedId);
  const problem = open && product ? mergeProblem(request, product) : null;

  const close = () => setDialog(null);
  const onOutdated = (text: string) => {
    setOutdated(text);
    close();
  };
  const search = canDecide && !outdated ? () => setDialog('search') : undefined;
  const buttons = canDecide && (
    <DecisionButtons
      request={request}
      canMerge={product !== null && problem === null}
      locked={outdated !== null}
      stacked={isMobile}
      onReject={() => setDialog('reject')}
      onMerge={() => setDialog('merge')}
    />
  );

  return (
    <PageContainer
      pageTitle={request.name}
      pageDescription={[request.number, request.vendor.name, formatDate(request.sent_at)].join(
        ' · '
      )}
      pageHeaderAction={!isMobile && buttons ? buttons : undefined}
    >
      <div className='flex flex-col gap-4'>
        <div>
          <RequestStatusBadge request={request} />
        </div>
        {outdated ? (
          <AuthBanner tone='warning'>
            <strong>{outdated}</strong> Nothing you did was saved.{' '}
            <Button
              variant='link'
              size='sm'
              className='h-auto px-0'
              loading={reloading}
              onClick={onReload}
            >
              Reload
            </Button>
          </AuthBanner>
        ) : (
          <ReviewBanner request={request} abilities={abilities} onSearch={search} />
        )}

        {open && (matches.length > 0 || comparedId) && (
          <MatchesCard
            matches={matches}
            found={isMatch ? null : product}
            selectedId={product?.id ?? comparedId ?? null}
            onSelect={(id) => void setPicked(id)}
            onSearch={search}
          />
        )}
        {canDecide && problem && (
          <AuthBanner tone='info'>{`Only for comparing: ${problem}`}</AuthBanner>
        )}
        {comparedId && compared.isError && (
          <LoadError
            what='the catalog product'
            error={compared.error}
            onRetry={() => void compared.refetch()}
          />
        )}
        {comparedId && compared.isPending ? (
          <Skeleton role='status' aria-label='Loading catalog product' className='h-96' />
        ) : (
          <CompareCard
            request={request}
            product={product}
            linkProduct={abilities.canViewProducts}
            onOpenPhoto={setPhoto}
          />
        )}
        <div className='grid items-start gap-4 lg:grid-cols-2'>
          <VendorCard request={request} linkVendor={abilities.canViewVendors} />
          <HistoryCard request={request} />
        </div>
        {isMobile && buttons}
      </div>

      <PhotoViewer
        request={request}
        product={product}
        index={photo}
        onMove={setPhoto}
        onClose={() => setPhoto(null)}
      />
      {canDecide && (
        <>
          <SearchDialog
            open={dialog === 'search'}
            startWith={request.name}
            onPick={(id) => {
              void setPicked(id);
              close();
            }}
            onClose={close}
          />
          <RejectDialog
            open={dialog === 'reject'}
            request={request}
            onClose={close}
            onOutdated={onOutdated}
          />
          {product && (
            <MergeDialog
              // Its choices belong to this product.
              key={product.id}
              open={dialog === 'merge'}
              request={request}
              product={product}
              onClose={close}
              onOutdated={onOutdated}
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
