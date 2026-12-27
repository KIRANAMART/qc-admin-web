'use client';

import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import type { ImagePurpose } from '@/features/catalog-masters/shared/types';
import { ApiError } from '@/lib/api/api-error';
import { useReplaceImage } from '../api/use-replace-image';
import { usersText } from '../lib/format';
import type { MediaImage, MediaImageDetail } from '../types';
import { MediaPicture } from './media-picture';

/** Rules of a picture depend on where it is used: product photos are bigger than small tiles. */
function purposeOf({ used_by: uses }: MediaImageDetail): ImagePurpose {
  const [first] = uses;
  return !first || uses.some(({ type }) => type === 'product') ? 'product' : first.type;
}

/** Another file in the place of this one, everywhere it is used (CAT-W2.3). */
export function ReplaceDialog({
  image,
  file,
  onDone,
  onClose
}: {
  image: MediaImageDetail;
  /** The chosen file; null keeps the dialog closed. */
  file: File | null;
  onDone: (image: MediaImage) => void;
  onClose: () => void;
}) {
  const replace = useReplaceImage();
  return (
    <Dialog
      open={file !== null}
      onOpenChange={(isOpen) => !isOpen && !replace.isPending && onClose()}
    >
      <DialogContent>
        {file && (
          <Body image={image} file={file} replace={replace} onDone={onDone} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({
  image,
  file,
  replace,
  onDone,
  onClose
}: {
  image: MediaImageDetail;
  file: File;
  replace: ReturnType<typeof useReplaceImage>;
  onDone: (image: MediaImage) => void;
  onClose: () => void;
}) {
  const [problem, setProblem] = useState<{ text: string; requestId?: string } | null>(null);
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    // The address belongs to the browser and has to be given back.
    // oxlint-disable-next-line react-hooks-js/set-state-in-effect
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const confirm = async () => {
    setProblem(null);
    try {
      const { image: changed } = await replace.mutateAsync({
        image,
        file,
        usedFor: purposeOf(image)
      });
      toast.success('Image replaced. The new picture is ready in a minute.');
      onDone(changed);
    } catch (error) {
      setProblem(
        error instanceof ApiError
          ? { text: error.message, requestId: error.requestId }
          : { text: 'Something went wrong. Please try again.' }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Replace this image?</DialogTitle>
        <DialogDescription>
          {image.uses > 0 ? (
            <>
              <strong>{usersText(image)}</strong> will show the new picture within a few minutes.
              The alt text and the place stay; a crop is removed.
            </>
          ) : (
            'Nothing uses it yet. The alt text stays; a crop is removed.'
          )}
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.text}
        </AuthBanner>
      )}
      <div className='flex items-center gap-3 text-sm'>
        <MediaPicture image={image} className='size-24 shrink-0 border' />
        <Icons.arrowRight className='size-4 shrink-0' aria-hidden='true' />
        <MediaPicture
          image={{ sizes: null, status: 'processing' }}
          preview={preview}
          className='size-24 shrink-0 border'
        />
        <span className='min-w-0 break-words'>{file.name}</span>
      </div>
      <DialogFooter>
        <Button type='button' variant='outline' disabled={replace.isPending} onClick={onClose}>
          Cancel
        </Button>
        <Button type='button' loading={replace.isPending} onClick={() => void confirm()}>
          {replace.isPending ? 'Uploading…' : 'Replace image'}
        </Button>
      </DialogFooter>
    </>
  );
}
