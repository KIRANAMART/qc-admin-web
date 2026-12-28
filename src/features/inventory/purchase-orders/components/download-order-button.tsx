'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { PurchaseOrder } from '../../types';
import { useDownloadOrder } from '../api/use-download-order';

export function DownloadOrderButton({
  order: { id, number }
}: {
  order: Pick<PurchaseOrder, 'id' | 'number'>;
}) {
  const download = useDownloadOrder();
  return (
    <Button
      type='button'
      variant='outline'
      loading={download.isPending}
      onClick={() =>
        download.mutate(
          { id, number },
          {
            onError: (error) =>
              toast.error(toProblem(error, "The PDF couldn't be made. Try again.").message)
          }
        )
      }
    >
      Download PDF
    </Button>
  );
}
