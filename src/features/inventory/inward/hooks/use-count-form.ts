import { useTypedAppFormContext } from '@/lib/form';
import type { CountGoodsInput } from '../schemas/count-goods';

/** The counting form around a section, with its field names typed. */
export const useCountForm = () => useTypedAppFormContext({ defaultValues: {} as CountGoodsInput });
