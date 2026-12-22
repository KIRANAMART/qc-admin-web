import type { QueryClient } from '@tanstack/react-query';
import type { VendorApplication } from '../types';
import { applicationKeys } from './keys';

/** Every write answers with the whole application: show it at once and refresh the lists. */
export function applyApplication(queryClient: QueryClient, application: VendorApplication) {
  queryClient.setQueryData(applicationKeys.detail(application.id), application);
  void queryClient.invalidateQueries({ queryKey: applicationKeys.lists });
}
