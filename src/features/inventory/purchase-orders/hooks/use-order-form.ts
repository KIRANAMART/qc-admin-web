import { useTypedAppFormContext } from '@/lib/form';
import type { OrderInput } from '../schemas/order';

/** The order form around a section, with its field names typed. */
export const useOrderForm = () => useTypedAppFormContext({ defaultValues: {} as OrderInput });
