import Link from 'next/link';
import type { InventoryAbilities, Movement } from '../../types';
import { referenceHref } from '../lib/movement-text';

/** The adjustment, count or order behind a movement. */
export function ReferenceLink({
  reference,
  abilities
}: {
  reference: Movement['reference'];
  abilities: InventoryAbilities;
}) {
  const href = referenceHref(reference, abilities);
  return href ? (
    <Link href={href} className='break-all underline underline-offset-4'>
      {reference.number}
    </Link>
  ) : (
    <span className='break-all'>{reference.number}</span>
  );
}
