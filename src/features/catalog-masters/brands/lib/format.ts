import { productsCount } from '../../shared/lib/format';
import type { Brand } from '../types';

/** Asked before hiding a brand with products. */
export const hideText = ({ products }: Pick<Brand, 'products'>) =>
  `Its ${productsCount(products)} ${products === 1 ? 'disappears' : 'disappear'} from the shop for customers in all cities. Orders already placed are not changed.`;
