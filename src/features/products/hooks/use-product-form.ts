import { useTypedAppFormContext } from '@/lib/form';
import type { ProductInput } from '../schemas/product';

/** The product form around a section, with its field names typed. */
export const useProductForm = () => useTypedAppFormContext({ defaultValues: {} as ProductInput });

export type ProductFormApi = ReturnType<typeof useProductForm>;
