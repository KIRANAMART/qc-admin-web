import type { PackSize, PriceStore } from '../../types';

/** "500 ml, Kesar". */
export const sizeName = ({ label, detail }: Pick<PackSize, 'label' | 'detail'>) =>
  detail ? `${label}, ${detail}` : label;

/** "Amul Toned Milk, 500 ml". */
export const packSizeName = (
  packSize: Pick<PackSize, 'label' | 'detail'> & { product: { name: string } }
) => `${packSize.product.name}, ${sizeName(packSize)}`;

/** "Indiranagar, BLR-01". */
export const storeName = ({ name, code }: Pick<PriceStore, 'name' | 'code'>) => `${name}, ${code}`;

/** Loose items have no printed MRP, only a highest price. */
export const mrpWord = ({ loose }: Pick<PackSize, 'loose'>) => (loose ? 'Highest price' : 'MRP');
