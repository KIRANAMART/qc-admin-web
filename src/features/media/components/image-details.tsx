'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { DeleteDialog } from '@/features/catalog-masters/shared/components/delete-dialog';
import type { CatalogAbilities } from '@/features/catalog-masters/shared/types';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatWhen } from '@/features/audit-log/lib/format';
import { useDeleteImage } from '../api/use-delete-image';
import { fileFacts } from '../lib/format';
import type { MediaImage, MediaImageDetail } from '../types';
import { AltTextForm } from './alt-text-form';
import { MediaPicture } from './media-picture';
import { ReplaceDialog } from './replace-dialog';
import { UploadButton } from './upload-button';
import { UsedByList } from './used-by-list';

/** Everything about one picture of the library, and what can be done with it. */
export function ImageDetails({
  image,
  abilities: { canEdit, canDelete },
  onCrop,
  onReplaced,
  onReload,
  onClose
}: {
  image: MediaImageDetail;
  abilities: CatalogAbilities;
  onCrop: () => void;
  onReplaced: (image: MediaImage) => void;
  onReload: () => void;
  onClose: () => void;
}) {
  const remove = useDeleteImage();
  const [newFile, setNewFile] = useState<File | null>(null);
  const [asksDelete, setAsksDelete] = useState(false);
  const failed = image.status === 'failed';
  const used = image.uses > 0;

  return (
    <div className='flex flex-col gap-5'>
      {failed && (
        <AuthBanner tone='error'>
          <strong>This file could not be read.</strong> It may be damaged. Replace it
          {used ? '.' : ' or delete it.'}
        </AuthBanner>
      )}
      <MediaPicture image={image} size='full' className='mx-auto w-full max-w-72 border' />

      {(canEdit || canDelete) && (
        <div className='flex flex-col gap-1.5'>
          <div className='flex flex-wrap gap-2'>
            {canEdit && !failed && (
              <Button type='button' variant='outline' onClick={onCrop}>
                Crop
              </Button>
            )}
            {canEdit && (
              <UploadButton
                variant='outline'
                multiple={false}
                inputLabel='Choose the new image'
                onFiles={([file]) => setNewFile(file ?? null)}
              >
                Replace
              </UploadButton>
            )}
            {canDelete && (
              <Button
                type='button'
                variant='outline'
                disabled={used}
                onClick={() => setAsksDelete(true)}
              >
                Delete
              </Button>
            )}
          </div>
          {canDelete && used && (
            <p className='text-muted-foreground text-xs'>Delete is off while something uses it.</p>
          )}
        </div>
      )}

      {canEdit && !failed ? (
        <AltTextForm image={image} onReload={onReload} />
      ) : (
        <InfoCard title='Alt text'>
          <p className='text-sm'>{image.alt_text ?? 'None yet'}</p>
        </InfoCard>
      )}
      <InfoCard title='Used by'>
        <UsedByList uses={image.used_by} />
      </InfoCard>
      <InfoCard title='File'>
        <InfoList
          rows={[
            ['Original', fileFacts(image)],
            ['Crop', image.crop ? `${image.crop.size} x ${image.crop.size} px` : 'Whole picture'],
            ['Added', byWhom(image.created_at, image.created_by)],
            ['Changed', byWhom(image.updated_at, image.updated_by)]
          ]}
        />
      </InfoCard>

      <ReplaceDialog
        image={image}
        file={newFile}
        onClose={() => setNewFile(null)}
        onDone={(changed) => {
          setNewFile(null);
          onReplaced(changed);
        }}
      />
      <DeleteDialog
        what='image'
        target={
          asksDelete
            ? {
                name: image.file_name,
                question: 'Nothing uses it. The original and all shop sizes are removed for good.',
                blocked: null,
                products: null
              }
            : null
        }
        onDelete={async () => {
          await remove.mutateAsync(image.id);
          onClose();
        }}
        onClose={() => {
          setAsksDelete(false);
          // After a refusal the uses on the screen are old.
          if (remove.isError) onReload();
        }}
      />
    </div>
  );
}

const byWhom = (at: string, by: string | null) =>
  by ? `${formatWhen(at)}, by ${by}` : formatWhen(at);
