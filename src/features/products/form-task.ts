import type { ReactNode } from 'react';
import type { Asked } from './lib/asked-attributes';
import type { ProductInput } from './schemas/product';

/**
 * Another job for the product form than add, edit or copy: "Finish and approve" of a product request
 * (catalog-approvals, KAN-376). The status is always Active then, so there is no draft.
 */
export interface ProductFormTask {
  initial: ProductInput;
  /** Name of the form for screen readers. */
  name: string;
  /** Above the fields. */
  banner?: ReactNode;
  /** No more saving, e.g. because someone else was first. */
  locked: boolean;
  submitLabel: string;
  savingLabel: string;
  /** Beside the fixed status. */
  statusText: string;
  /** A brand the vendor typed that is not in Brands. */
  unknownBrand: string | null;
  /** Sends the form and goes on to the next page. Throws when it was refused. */
  save: (input: ProductInput, asked: Asked) => Promise<void>;
  /** True = the error was dealt with, the form shows nothing. */
  onError: (error: unknown) => boolean;
  /** Where to go when the product turns out to exist already. */
  takenLink: (number: string, name: string) => { href: string; label: string };
  cancelHref: string;
  leaveTitle: string;
  leaveText: string;
  /** Pictures that are not in the media library yet can't be cropped. */
  canCrop: (imageId: string) => boolean;
}
