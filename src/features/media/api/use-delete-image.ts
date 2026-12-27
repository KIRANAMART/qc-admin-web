'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { mediaKeys } from './keys';

/** DELETE /catalog/media/{id}: only a picture nothing uses, else 409. */
export function useDeleteImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(browserApi().DELETE('/catalog/media/{image}', { params: { path: { image: id } } })),
    meta: { handlesOwnErrors: true },
    onSuccess: (_, id) => queryClient.removeQueries({ queryKey: mediaKeys.detail(id) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: mediaKeys.all })
  });
}
