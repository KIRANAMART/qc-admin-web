import type { PermissionModule, Role } from './types';

export const catalog: PermissionModule[] = [
  {
    key: 'orders',
    title: 'Orders',
    actions: ['view', 'create', 'edit', 'delete', 'approve'],
    entries: [
      {
        key: 'list',
        title: 'All Orders',
        permissions: ['view', 'create', 'edit', 'delete', 'approve'].map((a) => `orders.list.${a}`)
      },
      {
        key: 'refund',
        title: 'Refund',
        permissions: ['view', 'create', 'edit', 'delete', 'approve'].map(
          (a) => `orders.refund.${a}`
        )
      }
    ]
  },
  {
    key: 'reports',
    title: 'Reports',
    actions: ['view', 'create'],
    entries: [
      { key: 'sales', title: 'Sales', permissions: ['reports.sales.view', 'reports.sales.create'] }
    ]
  }
];

export function role(overrides: Partial<Role> = {}): Role {
  return {
    id: 'r1',
    code: 'inventory_auditor',
    name: 'Inventory auditor',
    description: 'Read stock and ledger.',
    is_system: false,
    scope_level: 'city',
    users_count: 0,
    permissions: ['orders.list.view'],
    created_at: '2026-12-19T10:00:00Z',
    updated_at: '2026-12-19T10:00:00Z',
    ...overrides
  };
}
