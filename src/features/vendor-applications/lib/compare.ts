import type { DocumentType, VendorApplication } from '../types';
import { daysUntil, formatDate, LICENCE_MIN_DAYS } from './dates';
import { addressLine } from './format';
import { ADDRESS_PROOF_LABELS } from './labels';

export interface CompareHint {
  tone: 'ok' | 'warning';
  text: string;
}

/** One typed value that staff compare with the file. */
export interface CompareRow {
  label: string;
  value: string | null;
  /** The full number is hidden until "Show" is pressed. */
  isAccountNumber?: boolean;
  hint?: CompareHint;
}

const ok = (text: string): CompareHint => ({ tone: 'ok', text });
const warning = (text: string): CompareHint => ({ tone: 'warning', text });

/** true / false / null (can't be checked) -> a green line, an amber line or nothing. */
const check = (result: boolean | null, good: string, bad: string) =>
  result === null ? undefined : result ? ok(good) : warning(bad);

const digits = (value: string | null, length: number) =>
  value === null
    ? undefined
    : check(new RegExp(`^\\d{${length}}$`).test(value), `${length} digits`, `Not ${length} digits`);

export function validityHint(date: string | null, now = Date.now()): CompareHint | undefined {
  if (!date) return undefined;
  const days = daysUntil(date, now);
  if (days < 0) return warning('Expired');
  if (days < LICENCE_MIN_DAYS) return warning(`Ends in less than ${LICENCE_MIN_DAYS} days`);
  return ok('Not expired');
}

const dateOrNull = (date: string | null) => (date ? formatDate(date) : null);

/** What the vendor typed that must also be on the file. */
export function compareRows(
  { business, bank_account, checks }: VendorApplication,
  type: DocumentType
): CompareRow[] {
  const legalName: CompareRow = { label: 'Legal name', value: business.legal_name };
  switch (type) {
    case 'gst_certificate':
      return [
        {
          label: 'GSTIN',
          value: business.gstin,
          hint: check(checks.pan_matches_gstin, 'Contains the PAN', 'Does not contain the PAN')
        },
        legalName,
        { label: 'Shop address', value: addressLine(business) }
      ];
    case 'pan_card':
      return [
        {
          label: 'PAN',
          value: business.pan,
          hint: check(checks.pan_matches_gstin, 'Same as in the GSTIN', 'Not the PAN in the GSTIN')
        },
        legalName
      ];
    case 'fssai_licence':
      return [
        {
          label: 'Licence number',
          value: business.fssai_number,
          hint: digits(business.fssai_number, 14)
        },
        legalName,
        {
          label: 'Valid until',
          value: dateOrNull(business.fssai_valid_until),
          hint: validityHint(business.fssai_valid_until)
        }
      ];
    case 'bank_proof':
      return [
        { label: 'Account number', value: bank_account.account_number, isAccountNumber: true },
        { label: 'IFSC', value: bank_account.ifsc },
        {
          label: 'Account holder',
          value: bank_account.name,
          hint: check(
            checks.bank_name_matches_legal_name,
            'Same as legal name',
            'Not the legal name'
          )
        }
      ];
    case 'address_proof':
      return [
        { label: 'Shop address', value: addressLine(business) },
        {
          label: 'Kind of proof',
          value: business.address_proof_type && ADDRESS_PROOF_LABELS[business.address_proof_type]
        }
      ];
    case 'drug_licence':
      return [
        { label: 'Licence number', value: business.drug_licence_number },
        legalName,
        {
          label: 'Valid until',
          value: dateOrNull(business.drug_licence_valid_until),
          hint: validityHint(business.drug_licence_valid_until)
        }
      ];
  }
}

/** The "Automatic checks" card. They only help to look closer; a used GSTIN or PAN blocks Approve. */
export function automaticChecks({ business, checks }: VendorApplication): CompareHint[] {
  const state = business.city.state ?? "the shop's state";
  return [
    check(checks.pan_matches_gstin, 'PAN matches the GSTIN', 'PAN does not match the GSTIN'),
    check(
      checks.gstin_state_matches_city,
      `GSTIN state is ${state}`,
      `GSTIN state is not ${state}`
    ),
    check(
      checks.tax_ids_unused,
      'GSTIN and PAN are not used by another vendor',
      'Another vendor already uses this GSTIN or PAN'
    ),
    check(
      checks.bank_name_matches_legal_name,
      'Bank name is the same as the legal name',
      'Bank name differs from legal name. Normal for a sole owner, check the proof'
    )
  ].filter((hint) => hint !== undefined);
}
