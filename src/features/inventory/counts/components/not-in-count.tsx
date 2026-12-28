'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { useAddCountProduct } from '../api/use-add-count-product';

/** A barcode was scanned that this count doesn't have. */
export function NotInCount({
  countId,
  barcode,
  readOnly,
  onAdded
}: {
  countId: string;
  barcode: string;
  readOnly: boolean;
  onAdded: () => void;
}) {
  const add = useAddCountProduct(countId);
  const [problem, setProblem] = useState<Problem | null>(null);
  return (
    <>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <EmptyPanel
        title='Not part of this count'
        text={`No product of this count has the barcode ${barcode}. You can add it, if no other open count has it.`}
      >
        {!readOnly && (
          <Button
            type='button'
            loading={add.isPending}
            onClick={() => {
              setProblem(null);
              add.mutate(barcode, {
                onSuccess: onAdded,
                onError: (error) => setProblem(toProblem(error, 'It was not added. Try again.'))
              });
            }}
          >
            Add it to this count
          </Button>
        )}
      </EmptyPanel>
    </>
  );
}
