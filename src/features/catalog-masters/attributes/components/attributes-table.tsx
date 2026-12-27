'use client';

import type { ReactNode } from 'react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { SkeletonRows } from '../../shared/components/list-skeletons';
import { answerLabel, OWNER_LABELS, usedInText, valuesText } from '../lib/format';
import type { Attribute } from '../types';
import { AttributeBadge } from './attribute-badge';

/** CAT-W1.3 rows from 768 px up. */
export function AttributesTable({
  attributes,
  loading,
  onOpen,
  menu
}: {
  attributes: Attribute[];
  loading: boolean;
  onOpen: (attribute: Attribute) => void;
  menu: (attribute: Attribute) => ReactNode;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Attributes' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <TableHead>Attribute</TableHead>
            <TableHead>Answer</TableHead>
            <TableHead>Values</TableHead>
            <TableHead>Belongs to</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={6} rows={8} />
          ) : (
            attributes.map((attribute) => (
              <TableRow key={attribute.id}>
                <TableCell>
                  <div className='flex flex-col items-start'>
                    <Button
                      variant='link'
                      className='h-auto px-0 text-left whitespace-normal'
                      onClick={() => onOpen(attribute)}
                    >
                      {attribute.name}
                    </Button>
                    <span
                      className='text-muted-foreground text-xs'
                      title={attribute.categories.map(({ name }) => name).join(', ') || undefined}
                    >
                      {usedInText(attribute)}
                    </span>
                  </div>
                </TableCell>
                <TableCell>{answerLabel(attribute)}</TableCell>
                <TableCell className='max-w-72 whitespace-normal'>
                  {valuesText(attribute)}
                </TableCell>
                <TableCell>{OWNER_LABELS[attribute.belongs_to]}</TableCell>
                <TableCell>
                  <AttributeBadge attribute={attribute} />
                </TableCell>
                <TableCell className='text-right'>{menu(attribute)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
