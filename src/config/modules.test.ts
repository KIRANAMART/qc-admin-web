import { describe, expect, it } from 'vitest';
import { adminModules, allEntries } from './modules';

// KAN-57 AC 1: all 16 modules from doc 13 are in the registry, with clean routes.
describe('admin module registry', () => {
  it('has the 16 modules M01..M16 with the 107 sub-modules of doc 13 and suppliers (KAN-501)', () => {
    expect(adminModules.map((m) => m.code)).toEqual(
      Array.from({ length: 16 }, (_, i) => `M${String(i + 1).padStart(2, '0')}`)
    );
    expect(allEntries).toHaveLength(108);
    for (const adminModule of adminModules) {
      for (const entry of adminModule.entries)
        expect(entry.code.startsWith(`${adminModule.code}.`)).toBe(true);
    }
  });

  it('uses unique codes, routes and permissions', () => {
    const codes = allEntries.map(({ entry }) => entry.code);
    const paths = allEntries.flatMap(({ entry }) => (entry.path ? [entry.path] : []));
    const permissions = allEntries.map(({ entry }) => entry.permission);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(permissions).size).toBe(permissions.length);
  });

  it('follows the route convention: /dashboard/<kebab-case or [id]>..., actions have no route', () => {
    for (const { entry } of allEntries) {
      if (entry.kind === 'action') {
        expect(entry.path).toBeUndefined();
        continue;
      }
      expect(entry.path).toBeDefined();
      if (entry.kind === 'public') continue;
      const [root, ...segments] = entry.path!.split('/').filter(Boolean);
      expect(root).toBe('dashboard');
      for (const segment of segments) expect(segment).toMatch(/^([a-z0-9]+(-[a-z0-9]+)*|\[id\])$/);
      expect(entry.path!.includes('[id]')).toBe(entry.kind === 'detail');
    }
  });

  it('names permissions <module>.<entry>', () => {
    for (const { module, entry } of allEntries) {
      expect(entry.permission).toBe(`${module.key}.${entry.key}`);
    }
  });
});
