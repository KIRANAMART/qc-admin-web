'use client';

import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import type { CatalogAbilities } from '@/features/catalog-masters/shared/types';
import { useMediaImage } from '../api/use-media-image';
import type { MediaImage } from '../types';
import { ImageDetails } from './image-details';

interface Props {
  /** Null while the panel is closed. */
  id: string | null;
  /** File name from the grid, so the title is there before the picture is loaded. */
  name: string | undefined;
  abilities: CatalogAbilities;
  onCrop: (id: string) => void;
  onReplaced: (image: MediaImage) => void;
  onClose: () => void;
}

/** CAT-W2.3 side panel of one picture. */
export function ImagePanel({ id, name, ...rest }: Props) {
  return (
    <MasterPanel
      open={id !== null}
      title={name ?? 'Image'}
      description='A change counts everywhere the picture is used.'
      onClose={rest.onClose}
    >
      {id && <Saved key={id} id={id} {...rest} />}
    </MasterPanel>
  );
}

function Saved({
  id,
  abilities,
  onCrop,
  onReplaced,
  onClose
}: Omit<Props, 'id' | 'name'> & { id: string }) {
  const query = useMediaImage(id);
  const reload = () => void query.refetch();
  if (query.data) {
    return (
      <ImageDetails
        image={query.data}
        abilities={abilities}
        onCrop={() => onCrop(id)}
        onReplaced={onReplaced}
        onReload={reload}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return <PanelProblem what='image' error={query.error} onRetry={reload} onClose={onClose} />;
  }
  return <FormSkeleton label='Loading image' fields={4} />;
}
