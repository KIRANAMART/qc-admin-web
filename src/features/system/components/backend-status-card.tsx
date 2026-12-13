'use client';

import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { ApiError } from '@/lib/api/api-error';
import { useBackendHealth } from '../api/use-backend-health';

/** Sample screen for the data layer (KAN-58): backend health via TanStack Query + typed client. */
export function BackendStatusCard() {
  const { data, error, isPending, dataUpdatedAt } = useBackendHealth();
  const online = data?.status === 'ok';

  return (
    <Card data-testid='backend-status' className='self-start'>
      <CardHeader>
        <CardDescription>Backend</CardDescription>
        <CardTitle className='flex items-center gap-2 text-xl'>
          {isPending ? (
            'Checking...'
          ) : online ? (
            <Badge variant='success'>Online</Badge>
          ) : (
            <Badge variant='destructive'>Offline</Badge>
          )}
        </CardTitle>
        <p className='text-muted-foreground text-xs'>
          {online && dataUpdatedAt
            ? `Last checked ${new Date(dataUpdatedAt).toLocaleTimeString('en-IN')}`
            : error instanceof ApiError
              ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ''}`
              : null}
        </p>
      </CardHeader>
    </Card>
  );
}
