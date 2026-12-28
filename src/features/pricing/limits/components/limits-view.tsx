'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import {
  Button,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast
} from '@kiranamart/ui-web';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import type { PricingAbilities, VendorLimit } from '../../types';
import { useDeleteLimit } from '../api/use-delete-limit';
import { LimitPanel } from './limit-panel';

/** PRC-W1.3 limits for vendors: how far below MRP they may go. Changed only for all cities at once. */
export function LimitsView({
  limits,
  abilities,
  selected,
  onSelect
}: {
  limits: UseQueryResult<VendorLimit[]>;
  abilities: PricingAbilities;
  /** Id, "new" or null. */
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const remove = useDeleteLimit();
  const [toDelete, setToDelete] = useState<VendorLimit | null>(null);
  const { allCities } = abilities;
  const canEdit = allCities && abilities.canEditRules;
  const canDelete = allCities && abilities.canDeleteRules;

  if (limits.isError && !limits.data) {
    return (
      <LoadError what='the limits' error={limits.error} onRetry={() => void limits.refetch()} />
    );
  }
  return (
    <>
      <p className='text-muted-foreground max-w-3xl text-sm'>
        How far below MRP a vendor may go. It keeps wrong prices and dumping out of the shop. The
        closest category counts. Our own stores are not limited here.
      </p>
      {!limits.data ? (
        <Skeleton role='status' aria-label='Loading limits' className='h-40' />
      ) : (
        <div className='overflow-hidden rounded-lg border'>
          <Table aria-label='Limits for vendors'>
            <TableHeader className='bg-muted'>
              <TableRow>
                <TableHead>For</TableHead>
                <TableHead>Largest discount</TableHead>
                <TableHead>
                  <span className='sr-only'>Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {limits.data.map((limit) => (
                <TableRow key={limit.id}>
                  <TableCell className='whitespace-normal'>
                    <span className='block font-medium'>{limitName(limit)}</span>
                    <span className='text-muted-foreground text-xs'>
                      {limit.category_id === null ? 'Our default' : 'Category'}
                    </span>
                  </TableCell>
                  <TableCell>At most {limit.max_discount_percent}% off</TableCell>
                  <TableCell>
                    <div className='flex flex-wrap justify-end gap-2'>
                      {canEdit && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          aria-label={`Edit the limit for ${limitName(limit)}`}
                          onClick={() => onSelect(limit.id)}
                        >
                          Edit
                        </Button>
                      )}
                      {canDelete && limit.category_id !== null && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          aria-label={`Delete the limit for ${limitName(limit)}`}
                          onClick={() => setToDelete(limit)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <InfoCard title='Rules of the brands'>
        <p className='text-sm'>
          A brand can be sold at MRP only, or with a largest discount of its own. That counts for
          vendors and for our own stores, and the stricter one wins.{' '}
          {abilities.canViewBrands && (
            <Link
              href='/dashboard/catalog/brands'
              className='text-primary font-medium hover:underline'
            >
              Open brands
            </Link>
          )}
        </p>
      </InfoCard>
      <LimitPanel
        selected={limits.data ? selected : null}
        limits={limits.data ?? []}
        readOnly={selected === 'new' ? !(allCities && abilities.canCreateRules) : !canEdit}
        onReload={() => limits.refetch()}
        onClose={() => onSelect(null)}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title='Delete this limit?'
        confirmLabel='Delete limit'
        destructive
        saving={remove.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() =>
          toDelete &&
          remove.mutate(toDelete.id, {
            onSuccess: () => toast.success(`The limit for ${limitName(toDelete)} was deleted`),
            onSettled: () => setToDelete(null)
          })
        }
      >
        {toDelete &&
          `${limitName(toDelete)} then follows the limit of the category above it, or our default. Prices that vendors have now stay as they are.`}
      </ConfirmDialog>
    </>
  );
}

export const limitName = ({ category_id: id, category_name: name }: VendorLimit) =>
  id === null ? 'All categories' : name;
