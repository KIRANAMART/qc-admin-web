import type { ReactNode } from 'react';
import { SkeletonCards } from '../../shared/components/list-skeletons';
import { MasterCard } from '../../shared/components/master-card';
import { answerLabel, usedInText, valuesText } from '../lib/format';
import type { Attribute } from '../types';
import { AttributeBadge } from './attribute-badge';

/** CAT-W1.3 below 768 px: one card per attribute. */
export function AttributeCards({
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
  if (loading) return <SkeletonCards label='Loading attributes' />;
  return (
    <ul aria-label='Attributes' className='flex flex-col gap-2'>
      {attributes.map((attribute) => (
        <MasterCard
          key={attribute.id}
          title={
            <button
              type='button'
              className='min-h-9 text-left font-semibold'
              onClick={() => onOpen(attribute)}
            >
              {attribute.name}
            </button>
          }
          aside={
            (attribute.built_in || attribute.status === 'hidden') && (
              <AttributeBadge attribute={attribute} />
            )
          }
          menu={menu(attribute)}
          lines={[`${answerLabel(attribute)} · ${usedInText(attribute)}`, valuesText(attribute)]}
        />
      ))}
    </ul>
  );
}
