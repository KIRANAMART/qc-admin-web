import { toast } from '@kiranamart/ui-web';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { Supplier } from '../../types';
import { useSwitchSupplierOn } from '../api/use-switch-supplier-on';

/** Switching on harms nobody, so it asks nothing. */
export function useSwitchOn() {
  const switchOn = useSwitchSupplierOn();
  return {
    pending: switchOn.isPending,
    switchOn: async ({ id, name }: Pick<Supplier, 'id' | 'name'>) => {
      try {
        await switchOn.mutateAsync(id);
        toast.success(`${name} is on again`);
      } catch (error) {
        toast.error(toProblem(error, `${name} was not switched on. Try again.`).message);
      }
    }
  };
}
