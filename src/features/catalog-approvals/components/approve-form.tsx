'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ProductForm } from '@/features/products/components/product-form';
import type { ProductFormTask } from '@/features/products/form-task';
import type { FormMasters } from '@/features/products/hooks/use-form-masters';
import type { ProductAbilities } from '@/features/products/types';
import { fetchNextRequest } from '../api/fetch-next-request';
import { useApproveRequest } from '../api/use-approve-request';
import { isNewBrand } from '../lib/labels';
import { APPROVALS_PATH, requestHref } from '../lib/paths';
import { isOutdated, outdatedText } from '../lib/problems';
import { requestToInput } from '../lib/request-to-input';
import { toApproveBody } from '../schemas/approve-body';
import type { ProductRequest } from '../types';

const LINK = 'font-medium underline underline-offset-4';

/** The product form of KAN-375, filled in with what the vendor sent. Nothing exists before Approve. */
export function ApproveForm({
  request,
  masters,
  abilities,
  onStart
}: {
  request: ProductRequest;
  masters: FormMasters;
  abilities: Pick<ProductAbilities, 'canCreateBrand' | 'canCreateTax'>;
  /** Right before the decision is sent. */
  onStart: () => void;
}) {
  const router = useRouter();
  const approve = useApproveRequest(request);
  const [outdated, setOutdated] = useState<string | null>(null);
  const [initial] = useState(() => requestToInput(request, masters.attributes));
  const page = requestHref(request.number);

  const task: ProductFormTask = {
    initial,
    name: `Approve ${request.name}`,
    banner: outdated ? (
      <AuthBanner tone='warning'>
        <p>
          <strong>{outdated}</strong> Nothing you did was saved.{' '}
          <Link href={page} className={LINK}>
            Open the request
          </Link>
        </p>
      </AuthBanner>
    ) : (
      <AuthBanner tone='info'>
        <p>
          Filled in from the request of <strong>{request.vendor.name}</strong>. Check it against the
          photos of the pack.{' '}
          <Link href={page} target='_blank' className={LINK}>
            Show what the vendor sent
          </Link>
        </p>
      </AuthBanner>
    ),
    locked: outdated !== null,
    submitLabel: 'Approve and create product',
    savingLabel: 'Approving…',
    statusText: 'Always, so the vendor can start selling',
    unknownBrand: isNewBrand(request) ? request.brand_name : null,
    save: async (input, asked) => {
      onStart();
      await approve.mutateAsync(toApproveBody(input, asked));
      toast.success(`${input.productName.trim()} approved`);
      const next = await fetchNextRequest();
      router.push(next ? requestHref(next) : APPROVALS_PATH);
    },
    onError: (error) => {
      if (!isOutdated(error)) return false;
      setOutdated(outdatedText(error));
      window.scrollTo({ top: 0 });
      return true;
    },
    takenLink: (number, name) => ({
      href: requestHref(request.number, number),
      label: `Go back and add the vendor to ${name}`
    }),
    cancelHref: page,
    leaveTitle: 'Leave without approving?',
    leaveText: 'Your corrections are lost. The request stays in To review.',
    canCrop: (imageId) => !request.photos.some(({ id }) => id === imageId)
  };
  return <ProductForm task={task} masters={masters} abilities={abilities} />;
}
