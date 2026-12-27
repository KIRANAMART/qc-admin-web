import { z } from 'zod';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import type { CatalogImage, CatalogStatus } from '@/features/catalog-masters/shared/types';
import { answerProblem, fromSavedAnswers, type Answers } from '../lib/answers';
import type { Asked } from '../lib/asked-attributes';
import { isBarcode } from '../lib/barcode';
import { productGaps } from '../lib/gaps';
import { MAX_MRP_PAISE, toPaise, toRupees } from '../lib/money';
import { sizeKey, sizeLabel, toSize } from '../lib/pack-size';
import type { LabelRole, PackUnit, Product, ProductStatus, SoldAs } from '../types';

export const MAX_PACK_SIZES = 20;
export const MAX_IMAGES = 8;
export const MAX_DESCRIPTION = 1000;

/** A record picked from a list, with the name it shows. */
export interface Picked {
  id: string;
  name: string;
}

/** One row of the pack sizes. Everything is text, as typed. */
export interface PackSizeInput {
  /** Stays the same while rows move; images point to it. */
  key: string;
  /** The size of a product request it was filled in from (approvals, KAN-376). */
  requestSizeId?: string;
  /** Null until it is saved. A saved one can be hidden, not removed. */
  id: string | null;
  size: string;
  unit: PackUnit;
  mrp: string;
  sku: string;
  barcode: string;
  status: CatalogStatus;
  answers: Answers;
}

export interface ImageInput {
  image: CatalogImage;
  /** Key of the pack size it is shown for; null = all. */
  packSizeKey: string | null;
  /** Empty = keep the saved one, or the backend makes one from the product name. */
  altText: string;
}

export interface LabelInput {
  role: LabelRole;
  maker: string;
  care: string;
  importer: string;
  fssai: string;
  ingredients: string;
  nutrition: string;
}

/**
 * Everything the form holds (CAT-W2.2). Create, edit and copy share it. A field name is also the id
 * on the page: the panels "Add brand" and "Add tax class" have a `name` and `status` of their own.
 */
export interface ProductInput {
  productName: string;
  /** Null = not picked yet; NO_BRAND_PICKED = "No brand". */
  brand: Picked | null;
  category: string;
  taxClass: Picked | null;
  description: string;
  productStatus: ProductStatus;
  soldAs: SoldAs;
  /** Medicines only. */
  noPrescription: boolean;
  packSizes: PackSizeInput[];
  images: ImageInput[];
  answers: Answers;
  label: LabelInput;
}

export const NO_BRAND_PICKED: Picked = { id: '', name: 'No brand' };

let made = 0;
export const newPackSize = (): PackSizeInput => ({
  key: `new-${++made}`,
  id: null,
  size: '',
  unit: 'g',
  mrp: '',
  sku: '',
  barcode: '',
  status: 'active',
  answers: {}
});

export const emptyProduct = (): ProductInput => ({
  productName: '',
  brand: null,
  category: '',
  taxClass: null,
  description: '',
  productStatus: 'draft',
  soldAs: 'packed',
  noPrescription: false,
  packSizes: [newPackSize()],
  images: [],
  answers: {},
  label: {
    role: 'manufacturer',
    maker: '',
    care: '',
    importer: '',
    fssai: '',
    ingredients: '',
    nutrition: ''
  }
});

export function productToInput(product: Product): ProductInput {
  const { brand, unbranded, label } = product;
  return {
    productName: product.name,
    brand: brand ? { id: brand.id, name: brand.name } : unbranded ? NO_BRAND_PICKED : null,
    category: product.category.id,
    taxClass: product.tax_class && { id: product.tax_class.id, name: product.tax_class.name },
    description: product.description ?? '',
    productStatus: product.status,
    soldAs: product.sold_as,
    noPrescription: product.no_prescription_needed,
    packSizes: product.pack_sizes.map((pack) => ({
      key: pack.id,
      id: pack.id,
      size: String(pack.size),
      unit: pack.unit,
      mrp: pack.mrp_paise === null ? '' : toRupees(pack.mrp_paise),
      sku: pack.sku,
      barcode: pack.barcode ?? '',
      status: pack.status,
      answers: fromSavedAnswers(pack.attributes)
    })),
    images: product.images.map(({ image, pack_size_id: packSizeKey }) => ({
      image,
      packSizeKey,
      altText: image.alt_text ?? ''
    })),
    answers: fromSavedAnswers(product.attributes),
    label: {
      role: label?.role ?? 'manufacturer',
      maker: label?.maker ?? '',
      care: label?.care ?? '',
      importer: label?.importer ?? '',
      fssai: label?.fssai ?? '',
      ingredients: label?.ingredients ?? '',
      nutrition: label?.nutrition ?? ''
    }
  };
}

/**
 * "Make a copy": without what belongs to one product only (SKU, barcode, images). The tick for
 * medicines goes too: a pharmacist has to check the new product.
 */
export function copyToInput(product: Product): ProductInput {
  const input = productToInput(product);
  return {
    ...input,
    productStatus: 'draft',
    noPrescription: false,
    images: [],
    packSizes: input.packSizes.map(({ size, unit, mrp, answers }) => ({
      ...newPackSize(),
      size,
      unit,
      mrp,
      answers
    }))
  };
}

const normalCode = (code: string) => code.replace(/\s+/g, '').toUpperCase();
/** Scanners and copy-paste leave spaces. */
export const cleanCode = (code: string): string | null => normalCode(code) || null;

/** A new row that was left empty doesn't count. */
export const isEmptyRow = (row: PackSizeInput) =>
  row.id === null &&
  [row.size, row.mrp, row.sku, row.barcode, ...Object.values(row.answers)].every(
    (text) => text.trim() === ''
  );

type Report = (path: (string | number)[], message: string) => void;

/** Each row by itself: size, price, codes. */
function checkRow(row: PackSizeInput, soldAs: SoldAs, asked: Attribute[], report: Report) {
  if (toSize(row.size) === null) report(['size'], 'Enter a size above 0, up to 3 decimals');
  if (row.mrp.trim() !== '') {
    const paise = toPaise(row.mrp);
    if (paise === 0) report(['mrp'], 'More than ₹0');
    else if (paise === null || paise > MAX_MRP_PAISE) report(['mrp'], '₹0.01 to ₹99,999.99');
  }
  const sku = normalCode(row.sku);
  if (sku && row.id === null && !/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(sku)) {
    report(['sku'], '3 to 32: A-Z, 0-9 and hyphens');
  }
  const barcode = normalCode(row.barcode);
  if (barcode && soldAs === 'packed' && !isBarcode(barcode)) {
    report(
      ['barcode'],
      /^(?:\d{8}|\d{12,14})$/.test(barcode)
        ? 'Check the number, the last digit does not fit'
        : '8, 12, 13 or 14 digits'
    );
  }
  for (const attribute of asked) {
    const problem = answerProblem(row.answers, attribute);
    if (problem) report(['answers', attribute.id], problem);
  }
}

/** The rows together: the same size or code twice. */
function checkSame(rows: PackSizeInput[], asked: Attribute[], report: Report) {
  const sizes = new Map<string, string>();
  const codes = new Set<string>();
  rows.forEach((row, index) => {
    if (isEmptyRow(row)) return;
    const size = toSize(row.size);
    if (size !== null) {
      const answers = asked.map(({ id }) => (row.answers[id] ?? '').trim().toLowerCase());
      const key = [sizeKey(size, row.unit), ...answers].join('|');
      const same = sizes.get(key);
      if (same) report([index, 'size'], `Same as ${same}`);
      else sizes.set(key, sizeLabel(size, row.unit));
    }
    for (const field of ['sku', 'barcode'] as const) {
      const code = normalCode(row[field]);
      if (!code) continue;
      if (codes.has(`${field}${code}`)) report([index, field], 'Used twice in this list');
      codes.add(`${field}${code}`);
    }
  });
}

/**
 * One schema for create and edit, with the same rules as the backend. Wrong values stop a draft
 * too; empty ones only stop an active product.
 */
export const productSchema = (asked: Asked): z.ZodType<ProductInput, ProductInput> =>
  z
    .looseObject({
      productName: z
        .string()
        .trim()
        .min(2, 'Enter 2 to 120 letters')
        .max(120, 'Enter 2 to 120 letters'),
      category: z.string().min(1, 'Pick a category'),
      description: z.string().max(MAX_DESCRIPTION, `Enter up to ${MAX_DESCRIPTION} letters`),
      label: z.looseObject({
        fssai: z
          .string()
          .trim()
          .regex(/^(?:\d{14})?$/, 'The FSSAI number has 14 digits')
      })
    })
    .superRefine((value, context) => {
      const input = value as unknown as ProductInput;
      const report: Report = (path, message) => context.addIssue({ code: 'custom', path, message });

      input.packSizes.forEach((row, index) => {
        if (isEmptyRow(row)) return;
        checkRow(row, input.soldAs, asked.packSize, (path, message) =>
          report(['packSizes', index, ...path], message)
        );
      });
      checkSame(input.packSizes, asked.packSize, (path, message) =>
        report(['packSizes', ...path], message)
      );
      for (const attribute of asked.product) {
        const problem = answerProblem(input.answers, attribute);
        if (problem) report(['answers', attribute.id], problem);
      }
      if (input.productStatus === 'active') {
        for (const { path, message } of productGaps(input, asked)) report(path, message);
      }
    }) as unknown as z.ZodType<ProductInput, ProductInput>;

/** "500 ml" or "200 ml, Mango"; empty while there is no size yet. */
export function packSizeName(row: PackSizeInput, asked: Attribute[]): string {
  const size = toSize(row.size);
  if (size === null) return '';
  const answers = asked.map(({ id, values }) => {
    const answer = row.answers[id] ?? '';
    return values.find((value) => value.id === answer)?.label ?? answer;
  });
  return [sizeLabel(size, row.unit), ...answers.filter(Boolean)].join(', ');
}
