import type { Choice } from '@/features/catalog-masters/shared/components/choice-cards-field';
import type { ExportColumns } from '../types';
import { RadioCards } from './radio-cards';

const COLUMNS: Choice<ExportColumns>[] = [
  {
    value: 'all',
    title: 'Everything',
    hint: 'All columns of the template, ready to import again'
  },
  {
    value: 'prices',
    title: 'Only prices and codes',
    hint: 'Product number, name, size, MRP, SKU, barcode, status'
  }
];

export const ColumnsChoice = (props: {
  value: ExportColumns;
  onChange: (value: ExportColumns) => void;
}) => <RadioCards legend='Columns' options={COLUMNS} {...props} />;
