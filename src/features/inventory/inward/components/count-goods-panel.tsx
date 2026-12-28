import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import type { CountGoodsBody, GoodsReceiptLine } from '../../types';
import { CountGoodsForm } from './count-goods-form';

export function CountGoodsPanel({
  line,
  note,
  onSave,
  onClose
}: {
  /** Null while the panel is closed. */
  line: GoodsReceiptLine | null;
  note?: string;
  onSave: (body: CountGoodsBody) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={line !== null}
      title='Count this product'
      description='Read batch and date on the pack.'
      onClose={onClose}
    >
      {line && (
        <CountGoodsForm key={line.id} line={line} note={note} onSave={onSave} onClose={onClose} />
      )}
    </MasterPanel>
  );
}
