import type { Asked } from './asked-attributes';
import { isAnswered } from './answers';
import type { PackSizeInput, ProductInput } from '../schemas/product';

/** Lines of the "Needed for Active" card. */
export const PARTS = [
  'basics',
  'brand',
  'packSizes',
  'images',
  'taxClass',
  'attributes',
  'label',
  'prescription'
] as const;
export type Part = (typeof PARTS)[number];

export interface Gap {
  part: Part;
  /** Where it is in the form. */
  path: (string | number)[];
  message: string;
}

const COUNTRY = 'country_of_origin';
const INDIA = 'in';

/** Goods from another country need the importer on the label too. */
export function isImported(input: ProductInput, asked: Asked): boolean {
  const origin = asked.product.find(({ code }) => code === COUNTRY);
  const answer = origin && input.answers[origin.id];
  if (!answer) return false;
  return origin.values.find(({ id }) => id === answer)?.code !== INDIA;
}

const isEmpty = (text: string) => text.trim() === '';

/**
 * What still has to be filled in before customers can buy it. The backend decides (ProductGaps);
 * this shows it while typing.
 */
export function productGaps(input: ProductInput, asked: Asked): Gap[] {
  const gaps: Gap[] = [];
  const need = (part: Part, path: Gap['path'], message: string, missing: boolean) => {
    if (missing) gaps.push({ part, path, message });
  };

  need('basics', ['productName'], 'Enter 2 to 120 letters', input.productName.trim().length < 2);
  need('basics', ['category'], 'Pick a category', input.category === '');
  need('brand', ['brand'], 'Pick a brand, or "No brand"', input.brand === null);
  need(
    'prescription',
    ['noPrescription'],
    'A pharmacist must confirm it',
    asked.medicine && !input.noPrescription
  );
  packSizeGaps(input, asked, need);
  need('images', ['images'], 'Add at least one image', input.images.length === 0);
  for (const { image } of input.images) {
    const broken = image.status === 'failed' && image.sizes === null;
    need(
      'images',
      ['images'],
      `${image.file_name} could not be read. Replace or remove it`,
      broken
    );
  }
  for (const attribute of asked.product) {
    const missing = attribute.required && !isAnswered(input.answers, attribute);
    need('attributes', ['answers', attribute.id], 'Needed for Active', missing);
  }
  need('taxClass', ['taxClass'], 'Pick a tax class', input.taxClass === null);
  if (input.soldAs === 'packed') labelGaps(input, asked, need);
  return gaps;
}

type Need = (part: Part, path: Gap['path'], message: string, missing: boolean) => void;

const isOnSale = (row: PackSizeInput) => row.status === 'active' && !isEmpty(row.size);

function packSizeGaps({ packSizes, soldAs }: ProductInput, asked: Asked, need: Need) {
  need('packSizes', ['packSizes'], 'Add at least one active pack size', !packSizes.some(isOnSale));
  packSizes.forEach((row, index) => {
    if (!isOnSale(row)) return;
    const price = soldAs === 'loose' ? 'Enter the highest price' : 'Needed for Active';
    need('packSizes', ['packSizes', index, 'mrp'], price, isEmpty(row.mrp));
    for (const attribute of asked.packSize) {
      const missing = attribute.required && !isAnswered(row.answers, attribute);
      need(
        'packSizes',
        ['packSizes', index, 'answers', attribute.id],
        'Needed for Active',
        missing
      );
    }
  });
}

function labelGaps(input: ProductInput, asked: Asked, need: Need) {
  const { label } = input;
  const importer = label.role !== 'importer' && isImported(input, asked);
  need('label', ['label', 'maker'], 'Copy it from the label', isEmpty(label.maker));
  need('label', ['label', 'care'], 'Copy it from the label', isEmpty(label.care));
  need(
    'label',
    ['label', 'importer'],
    'Needed for imported goods',
    importer && isEmpty(label.importer)
  );
  need('label', ['label', 'fssai'], 'Needed for food', asked.food && isEmpty(label.fssai));
  need(
    'label',
    ['label', 'ingredients'],
    'Needed for food',
    asked.food && isEmpty(label.ingredients)
  );
}

/** ['packSizes', 0, 'mrp'] -> "packSizes[0].mrp", the name of the form field. */
export const fieldName = (path: (string | number)[]) =>
  path.reduce<string>(
    (name, part) =>
      typeof part === 'number' ? `${name}[${part}]` : name ? `${name}.${part}` : part,
    ''
  );
