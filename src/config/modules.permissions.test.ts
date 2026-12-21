import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { AUDIT_PERMISSIONS } from '@/features/audit-log/lib/permissions';
import { ROLE_PERMISSIONS } from '@/features/roles/lib/permissions';
import { STAFF_USER_PERMISSIONS } from '@/features/staff-users/lib/permissions';
import { MOCK_ROLE_PERMISSIONS } from '@/lib/rbac/roles.mock';
import { adminModules } from './modules';

// KAN-172 (IAM-I3.1): the module registry and the backend permission seed must match.
// The backend publishes its seed (PermissionCatalog) as the OpenAPI schema `PermissionCode`
// inside @kiranamart/api-admin, so this CI test fails when a registry entry has no permission
// in the backend (or the backend still has one the registry dropped).
// Fix: add the entry to qc-backend PermissionCatalog, release api-admin, `pnpm add @kiranamart/api-admin@latest`.

/** Modules that are deliberately not in the role matrix (backend PermissionCatalog). */
const NOT_IN_ROLE_MATRIX: Record<string, string> = {
  delivery: 'M10 arrives with Release 2 (permissions are added with it)',
  account: 'M16 My Account is open to every signed-in staff member (account.*)'
};

function backendPermissionCodes(): string[] {
  const require = createRequire(import.meta.url);
  const spec = JSON.parse(
    readFileSync(require.resolve('@kiranamart/api-admin/openapi.json'), 'utf8')
  ) as { components?: { schemas?: Record<string, { enum?: string[] }> } };
  const codes = spec.components?.schemas?.PermissionCode?.enum;
  if (!codes?.length) {
    throw new Error(
      'The installed @kiranamart/api-admin has no PermissionCode schema: update it (pnpm add @kiranamart/api-admin@latest).'
    );
  }
  return codes;
}

const backendCodes = backendPermissionCodes();
const backendEntries = new Set(backendCodes.map((code) => code.slice(0, code.lastIndexOf('.'))));
const matrixModules = adminModules.filter((m) => !(m.key in NOT_IN_ROLE_MATRIX));
const registryEntries = matrixModules.flatMap((m) => m.entries.map((entry) => entry.permission));

describe('module registry = backend permission seed (KAN-172)', () => {
  it('only exempts modules that exist in the registry', () => {
    const keys = adminModules.map((m) => m.key);
    for (const key of Object.keys(NOT_IN_ROLE_MATRIX)) expect(keys).toContain(key);
    expect(matrixModules).toHaveLength(14);
  });

  it('has a backend permission for every registry entry', () => {
    const missing = registryEntries.filter((code) => !backendEntries.has(code));
    expect(missing, `registry codes missing in the backend seed: ${missing.join(', ')}`).toEqual(
      []
    );
  });

  it('has no backend permission for an entry the registry does not have', () => {
    const registry = new Set(registryEntries);
    const stale = [...backendEntries].filter((code) => !registry.has(code));
    expect(stale, `backend codes not in the registry: ${stale.join(', ')}`).toEqual([]);
  });

  it('every entry can be viewed (any action implies view)', () => {
    const viewless = registryEntries.filter((code) => !backendCodes.includes(`${code}.view`));
    expect(viewless).toEqual([]);
  });

  it('uses only backend action codes in screens and mock roles', () => {
    const used = [
      ...Object.values(AUDIT_PERMISSIONS),
      ...Object.values(ROLE_PERMISSIONS),
      ...Object.values(STAFF_USER_PERMISSIONS),
      ...Object.values(MOCK_ROLE_PERMISSIONS).flat()
    ];
    const actionCodes = [...new Set(used)].filter(
      (code) => !code.includes('*') && code.split('.').length === 3
    );
    const pageCodes = [...new Set(used)].filter(
      (code) => !code.includes('*') && code.split('.').length === 2
    );
    const all = new Set(adminModules.flatMap((m) => m.entries.map((e) => e.permission)));

    expect(actionCodes.filter((code) => !backendCodes.includes(code))).toEqual([]);
    expect(pageCodes.filter((code) => !all.has(code))).toEqual([]);
  });
});
