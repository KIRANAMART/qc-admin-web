import { describe, expect, it } from 'vitest';
import { auditEntry } from '../test-utils';
import {
  actionLabel,
  actorLabel,
  changeKind,
  describeUserAgent,
  formatValue,
  formatWhen,
  formatWhenFull,
  recordLabel,
  toChanges
} from './format';
import { recordHref } from './paths';

describe('audit log formatting (IAM-W4)', () => {
  it('labels actions with a tone by their last part', () => {
    expect(actionLabel('staff_user.access_changed')).toEqual({
      label: 'Role changed',
      tone: 'updated'
    });
    expect(actionLabel('auth.login_failed')).toEqual({ label: 'Sign-in failed', tone: 'warning' });
    expect(actionLabel('role.deleted').tone).toBe('removed');
    expect(actionLabel('orders.refund_issued')).toEqual({
      label: 'Refund issued',
      tone: 'neutral'
    });
  });

  it('names vendor events and links to the vendor (KAN-319)', () => {
    expect(actionLabel('vendor.suspended')).toEqual({ label: 'Suspended', tone: 'removed' });
    expect(actionLabel('vendor_location.switched_on').label).toBe('Switched on');
    expect(recordLabel({ subject_type: 'vendor_location', subject_id: 'l1' })).toBe(
      'Vendor location · l1'
    );
    expect(recordHref('vendor', 'v1')).toBe('/dashboard/partners/vendors/v1');
  });

  it('shows System for jobs and Unknown for failed sign-ins', () => {
    expect(actorLabel(auditEntry()).name).toBe('Anish Rai');
    expect(actorLabel(auditEntry({ actor: null, action: 'role.updated' })).name).toBe('System');
    expect(actorLabel(auditEntry({ actor: null, action: 'auth.login_failed' })).name).toBe(
      'Unknown'
    );
  });

  it('formats times in IST', () => {
    expect(formatWhen('2026-12-21T03:42:31Z')).toBe('21 Dec, 09:12');
    expect(formatWhenFull('2026-12-21T03:42:31Z')).toBe('21 Dec 2026, 09:12:31 IST');
  });

  it('shortens long record ids', () => {
    expect(recordLabel({ subject_type: 'role', subject_id: '01JF8ZQ4N3K2QXABCD' })).toBe(
      'Role · 01JF8Z…ABCD'
    );
  });

  it('never shows secrets and formats values', () => {
    expect(formatValue('[redacted]')).toBe('Changed (hidden)');
    expect(formatValue(null)).toBe('-');
    expect(formatValue(['a', 'b'])).toBe('a, b');
    expect(formatValue(true)).toBe('Yes');
  });

  it('tells created, removed and updated changes apart', () => {
    expect(changeKind(toChanges({ name: { from: null, to: 'X' } }))).toBe('created');
    expect(changeKind(toChanges({ name: { from: 'X', to: null } }))).toBe('removed');
    expect(changeKind(toChanges({ name: { from: 'X', to: 'Y' } }))).toBe('updated');
    expect(changeKind(toChanges({}))).toBe('none');
  });

  it('describes the device', () => {
    expect(describeUserAgent(auditEntry().user_agent)).toBe('Chrome 131 on Windows');
    expect(describeUserAgent(null)).toBe('-');
  });

  it('names and links catalog masters (KAN-374)', () => {
    expect(actionLabel('category.reordered').label).toBe('Order changed');
    expect(recordLabel({ subject_type: 'tax_class', subject_id: 't1' })).toBe('Tax class · t1');
    expect(recordHref('category', 'c1')).toBe('/dashboard/catalog/categories/c1/edit');
    expect(recordHref('category', 'main')).toBeNull();
    expect(actionLabel('product.hidden')).toEqual({ label: 'Hidden', tone: 'removed' });
    expect(recordHref('product', 'p1')).toBe('/dashboard/catalog/products/p1');
    expect(recordHref('image', 'i1')).toBe('/dashboard/catalog/media?image=i1');
    expect(recordHref('brand', 'b1')).toBe('/dashboard/catalog/brands/b1/edit');
    expect(recordHref('tax_class', 't1')).toBe('/dashboard/catalog/tax?class=t1');
    // The panel opens by code, the audit log only knows the id.
    expect(recordHref('attribute', 'a1')).toBeNull();
  });
});
