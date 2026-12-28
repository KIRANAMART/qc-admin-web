import { useTypedAppFormContext } from '@/lib/form';
import type { SupplierInput } from '../schemas/supplier';

/** The supplier form around a section, with its field names typed. */
export const useSupplierForm = () => useTypedAppFormContext({ defaultValues: {} as SupplierInput });
