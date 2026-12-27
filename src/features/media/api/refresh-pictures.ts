import type { QueryClient } from '@tanstack/react-query';
import { mediaKeys } from './keys';

/** After a change of a picture: the library, and the products that show it. */
export const refreshPictures = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: mediaKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] })
  ]);
