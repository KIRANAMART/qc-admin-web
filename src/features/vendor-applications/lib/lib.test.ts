import { describe, expect, it } from 'vitest';
import { recordHref } from '@/features/audit-log/lib/paths';
import { ApiError } from '@/lib/api/api-error';
import {
  allOk,
  application,
  changesRequested,
  event,
  kycFile,
  okDocument,
  REQUIRED
} from '../test-utils';
import {
  approveBlocker,
  eventTitle,
  firstToCheck,
  isNewFile,
  itemsToChange,
  joinNames,
  possibleChangeItems,
  requestedText
} from './application';
import { automaticChecks, compareRows, validityHint } from './compare';
import { daysUntil, daysWaiting, waitingText } from './dates';
import { addressLine, fileInfo, formatPhone } from './format';
import { applicationAbilities } from './permissions';
import { isOutdated, toProblem } from './problems';

const at = (iso: string) => Date.parse(iso);

describe('dates (India)', () => {
  it('counts calendar days in India, not blocks of 24 hours', () => {
    // 23:30 IST on the 20th, seen at 00:30 IST on the 21st.
    expect(daysWaiting('2026-12-20T18:00:00Z', at('2026-12-20T19:00:00Z'))).toBe(1);
    expect(daysWaiting('2026-12-20T18:00:00Z', at('2026-12-20T18:20:00Z'))).toBe(0);
    expect([0, 1, 5].map(waitingText)).toEqual(['Today', '1 day', '5 days']);
  });

  it('a licence: fine, ending soon or expired', () => {
    const now = at('2026-12-22T06:00:00Z');
    expect(daysUntil('2026-12-22', now)).toBe(0);
    expect(validityHint('2026-12-21', now)).toEqual({ tone: 'warning', text: 'Expired' });
    expect(validityHint('2027-01-20', now)?.text).toBe('Ends in less than 30 days');
    expect(validityHint('2027-01-21', now)).toEqual({ tone: 'ok', text: 'Not expired' });
    expect(validityHint(null, now)).toBeUndefined();
  });
});

describe('application', () => {
  it('starts at the first unchecked file', () => {
    expect(firstToCheck(application())?.type).toBe('pan_card');
    expect(firstToCheck(allOk())?.type).toBe('gst_certificate');
    expect(firstToCheck(application({ documents: [] }))).toBeUndefined();
  });

  it('says what stops Approve', () => {
    expect(approveBlocker(application())).toBe('4 files left before you can approve');
    expect(approveBlocker(allOk())).toBeNull();
    const checks = { ...application().checks, tax_ids_unused: false };
    expect(approveBlocker(allOk({ can_approve: false, checks }))).toMatch(/Another vendor/);
  });

  it('only a file sent after the last request is new', () => {
    const fresh = kycFile('fssai_licence', { uploaded_at: '2026-12-22T04:00:00Z' });
    const old = kycFile('pan_card');
    const again = application({
      submit_count: 2,
      documents: [fresh, old],
      history: [event({ submit_count: 2 }), changesRequested, event()]
    });
    expect(isNewFile(again, fresh)).toBe(true);
    expect(isNewFile(again, old)).toBe(false);
    expect(isNewFile(application(), kycFile('pan_card'))).toBe(false);
  });

  it('a change request can only name files this business must send', () => {
    const items = possibleChangeItems(application());
    expect(items).toContain('fssai_licence');
    expect(items).toContain('shop_name');
    expect(items).not.toContain('drug_licence');
    const marked = application({
      documents: [kycFile('pan_card', { mark: 'needs_change' }), okDocument('bank_proof')]
    });
    expect(itemsToChange(marked)).toEqual(['pan_card']);
  });

  it('writes history as text', () => {
    expect(eventTitle(event())).toBe('Submitted');
    expect(eventTitle(event({ submit_count: 2 }))).toBe('Resubmitted');
    expect(requestedText(changesRequested)).toBe(
      'FSSAI licence (unreadable), Shop address (details do not match)'
    );
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B and C');
  });
});

describe('compare with what was typed', () => {
  it('has rows for every kind of file', () => {
    for (const type of [...REQUIRED, 'drug_licence'] as const) {
      expect(compareRows(application(), type).length).toBeGreaterThan(1);
    }
  });

  it('warns about a wrong FSSAI number and a different account holder', () => {
    const { business } = application();
    const short = application({ business: { ...business, fssai_number: '123' } });
    expect(compareRows(short, 'fssai_licence')[0]?.hint?.text).toBe('Not 14 digits');
    const holder = compareRows(application(), 'bank_proof').find(
      (one) => one.label === 'Account holder'
    );
    expect(holder?.hint).toEqual({ tone: 'warning', text: 'Not the legal name' });
  });

  it('leaves out checks that could not run', () => {
    const checks = { ...application().checks, pan_matches_gstin: null };
    expect(automaticChecks(application({ checks }))).toHaveLength(3);
  });
});

describe('format', () => {
  it('phone, address and file', () => {
    expect(formatPhone('+919800000101')).toBe('+91 98000 00101');
    expect(formatPhone('+91 98••• ••101')).toBe('+91 98••• ••101');
    expect(addressLine(application().business)).toBe('18, 4th Cross, Jayanagar, Bengaluru 560011');
    expect(fileInfo(kycFile('pan_card'))).toBe('PDF, 1.2 MB');
    expect(fileInfo(kycFile('pan_card', { mime_type: 'image/jpeg', size_bytes: 20_480 }))).toBe(
      'JPG, 20 KB'
    );
  });
});

describe('problems, access and links', () => {
  const conflict = (code: string) => new ApiError(409, { code, detail: 'Too late' });

  it('tells an outdated page from other conflicts', () => {
    expect(isOutdated(conflict('VENDOR_APPLICATION_ALREADY_DECIDED'))).toBe(true);
    expect(isOutdated(conflict('VENDOR_LOGIN_PHONE_TAKEN'))).toBe(false);
    expect(toProblem(conflict('VENDOR_LOGIN_PHONE_TAKEN'), 'Failed').message).toBe('Too late');
    expect(toProblem(new ApiError(500), 'Failed').message).toBe('Failed');
    expect(toProblem(new TypeError('x'), 'Failed')).toEqual({ message: 'Failed' });
  });

  it('only staff of all cities get the city filter', () => {
    const permissions = ['*'];
    expect(applicationAbilities({ permissions, scopeLevel: 'platform' }).canFilterCities).toBe(
      true
    );
    expect(applicationAbilities({ permissions, scopeLevel: 'city' }).canFilterCities).toBe(false);
  });

  it('the audit log opens an application', () => {
    expect(recordHref('vendor_application', 'a1')).toBe(
      '/dashboard/partners/vendors/onboarding/a1'
    );
  });
});
