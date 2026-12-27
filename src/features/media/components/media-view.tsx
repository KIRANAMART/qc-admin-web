'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import type { CatalogAbilities } from '@/features/catalog-masters/shared/types';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useMediaList } from '../api/use-media-list';
import { useCropQueue } from '../hooks/use-crop-queue';
import { useFileDrop } from '../hooks/use-file-drop';
import { useUploads } from '../hooks/use-uploads';
import { useWarnBeforeUnload } from '../hooks/use-warn-before-unload';
import { MIN_PRODUCT_PIXELS, MIN_TILE_PIXELS } from '../lib/crop';
import { SHOW_LABELS } from '../lib/format';
import { MEDIA_PAGE_SIZE, mediaUrlState } from '../lib/url-state';
import { CropDialog } from './crop-dialog';
import { DropHint } from './drop-hint';
import { ImagePanel } from './image-panel';
import { MediaGrid, MediaGridSkeleton } from './media-grid';
import { UploadButton } from './upload-button';
import { UploadList } from './upload-list';

const MAX_FILES = 30;
type Filter = keyof typeof SHOW_LABELS;
const SHOW_OPTIONS = (Object.keys(SHOW_LABELS) as Filter[]).map((value) => ({
  value,
  label: SHOW_LABELS[value]
}));

/** CAT-W2.3 media library: every picture once, with upload, crop, alt text, replace and delete. */
export function MediaView({ abilities }: { abilities: CatalogAbilities }) {
  const [url, setUrl] = useQueryStates(mediaUrlState, { history: 'replace' });
  const list = useMediaList({ search: url.q, show: url.show, page: url.page });
  const crops = useCropQueue();
  const uploads = useUploads({
    onSent: ({ image }) => abilities.canEdit && crops.addIfNeeded(image)
  });
  useWarnBeforeUnload(uploads.busy);

  const { canCreate } = abilities;
  const addFiles = (files: File[]) => {
    if (files.length > MAX_FILES) {
      toast.error(`Up to ${MAX_FILES} files at once. The first ${MAX_FILES} are uploaded.`);
    }
    uploads.add(files.slice(0, MAX_FILES));
  };
  const over = useFileDrop({
    disabled: !canCreate || url.image !== null || crops.current !== null,
    onDrop: addFiles
  });

  const images = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || url.show !== 'all';
  const noneAtAll = loaded && total === 0 && !filtered;

  // A shared link, or deleting the last picture of a page, can point past the end.
  const pastTheEnd = loaded && images.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, show: null, page: null });
  const uploadButton = (
    <UploadButton data-mobile-full='' className='max-md:w-full' onFiles={addFiles}>
      Upload images
    </UploadButton>
  );

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='images' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (list.isPending) return <MediaGridSkeleton />;
    if (loaded && total === 0) {
      return (
        <EmptyPanel title='No images match' text='Try another word or clear the filter.'>
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <MediaGrid images={images} onOpen={({ id }) => void setUrl({ image: id })} />
        </div>
        <ListFooter
          summary={
            url.show === 'unused' ? `${countOf(total, 'image')} not used` : countOf(total, 'image')
          }
          total={total}
          page={url.page}
          size={MEDIA_PAGE_SIZE}
          sizes={[MEDIA_PAGE_SIZE]}
          defaultSize={MEDIA_PAGE_SIZE}
          onChange={({ page }) => void setUrl({ page })}
        />
      </>
    );
  };

  const cropped = images.find(({ id }) => id === crops.current);
  return (
    <PageContainer
      pageTitle='Media library'
      pageDescription='Every picture of products, brands and categories, saved once.'
      pageHeaderAction={canCreate && !noneAtAll ? uploadButton : undefined}
    >
      <div className='relative flex flex-1 flex-col gap-4'>
        <UploadList uploads={uploads} />
        {noneAtAll ? (
          <EmptyPanel
            title='No images yet'
            text='Upload product pictures here, or straight in the product form.'
          >
            {canCreate && uploadButton}
          </EmptyPanel>
        ) : (
          <>
            <ListFilters
              what='images'
              placeholder='Search file name, alt text or product'
              search={url.q}
              active={url.show === 'all' ? 0 : 1}
              onSearch={onSearch}
              onClear={clear}
            >
              {(className) => (
                <FilterSelect
                  label='Show'
                  value={url.show === 'all' ? null : url.show}
                  options={SHOW_OPTIONS}
                  onChange={(show) => void setUrl({ show, page: null })}
                  className={className}
                />
              )}
            </ListFilters>
            {results()}
          </>
        )}
        {over !== null && <DropHint files={over} />}
      </div>

      <ImagePanel
        id={url.image}
        name={images.find(({ id }) => id === url.image)?.file_name}
        abilities={abilities}
        onCrop={crops.open}
        onReplaced={crops.addIfNeeded}
        onClose={() => void setUrl({ image: null })}
      />
      <CropDialog
        imageId={crops.current}
        left={crops.left}
        // Small pictures of brands and categories can be cropped too.
        min={
          cropped && Math.min(cropped.width, cropped.height) < MIN_PRODUCT_PIXELS
            ? MIN_TILE_PIXELS
            : MIN_PRODUCT_PIXELS
        }
        onSkipAll={crops.skipAll}
        onClose={crops.next}
      />
    </PageContainer>
  );
}
