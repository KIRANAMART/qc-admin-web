import { describe, expect, it } from 'vitest';
import { catalog } from '../test-utils';
import {
  canGrant,
  columnCell,
  countModulePermissions,
  entryCell,
  moduleAllCell,
  moduleCell,
  normalizePermissions,
  toggleColumn,
  toggleEntry,
  toggleModule,
  toggleModuleAll
} from './matrix';

const orders = catalog[0]!;
const reports = catalog[1]!;

describe('permission matrix rules (IAM-W3.2)', () => {
  it('ticking an action also ticks View', () => {
    const next = toggleEntry(new Set(), orders, 'refund', 'approve', true);
    expect([...next].toSorted()).toEqual(['orders.refund.approve', 'orders.refund.view']);
  });

  it('unticking View clears the whole entry, other actions stay independent', () => {
    let granted = toggleModuleAll(new Set(), orders, true);
    granted = toggleEntry(granted, orders, 'list', 'edit', false);
    expect(granted.has('orders.list.edit')).toBe(false);
    expect(granted.has('orders.list.view')).toBe(true);
    granted = toggleEntry(granted, orders, 'list', 'view', false);
    expect([...granted].filter((c) => c.startsWith('orders.list'))).toEqual([]);
  });

  it('module cell is partial when only some sub-modules have the action', () => {
    const granted = toggleEntry(new Set(), orders, 'list', 'view', true);
    expect(moduleCell(granted, orders, 'view')).toBe('partial');
    expect(entryCell(granted, orders, 'list', 'view')).toBe('on');
    expect(moduleCell(toggleModule(granted, orders, 'view', true), orders, 'view')).toBe('on');
  });

  it('actions a module does not have are n/a and ignored', () => {
    expect(moduleCell(new Set(), reports, 'delete')).toBe('na');
    expect(toggleModule(new Set(), reports, 'delete', true).size).toBe(0);
  });

  it('All and column toggles, and the module permission count', () => {
    const all = toggleColumn(new Set(), catalog, 'create', true);
    expect(columnCell(all, catalog, 'create')).toBe('on');
    expect(columnCell(all, catalog, 'approve')).toBe('off');
    // create implies view
    expect(moduleCell(all, reports, 'view')).toBe('on');
    expect(moduleAllCell(all, reports)).toBe('on');
    expect(moduleAllCell(all, orders)).toBe('partial');
    expect(countModulePermissions(all, catalog)).toEqual({ on: 4, total: 7 });
  });

  it('normalize drops unknown codes and adds the implied View', () => {
    expect(normalizePermissions(['orders.refund.edit', 'old.code.view'], catalog)).toEqual([
      'orders.refund.edit',
      'orders.refund.view'
    ]);
  });

  it('only permissions the viewer holds can be granted', () => {
    expect(canGrant(['*'], 'orders.list.edit')).toBe(true);
    expect(canGrant(['orders.list.view'], 'orders.list.edit')).toBe(false);
  });
});
