import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Architecture rule (KAN-57): every admin page is guarded on the server, by itself or by a
// layout between it and the dashboard root. Hiding a sidebar link is not access control.
const ROOT = join(process.cwd(), 'src/app/(admin)/dashboard');
const GUARD = /requireAccess\(|requireEntryAccess\(/;
// Pages that only redirect to another (guarded) page
const REDIRECT_ONLY = ['page.tsx'];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe('admin route guards', () => {
  const pages = files(ROOT).filter(
    (file) =>
      file.endsWith(`${sep}page.tsx`) &&
      !relative(ROOT, file)
        .split(sep)
        .some((part) => part.startsWith('@'))
  );

  it('finds the admin pages', () => {
    expect(pages.length).toBeGreaterThan(3);
  });

  it.each(pages.map((file) => [relative(ROOT, file), file]))('%s is guarded', (_name, file) => {
    if (REDIRECT_ONLY.includes(relative(ROOT, file))) return;
    const dirs = relative(ROOT, file).split(sep).slice(0, -1);
    const candidates = [file];
    for (let i = dirs.length; i >= 1; i--)
      candidates.push(join(ROOT, ...dirs.slice(0, i), 'layout.tsx'));
    const guarded = candidates.some((path) => {
      try {
        return GUARD.test(readFileSync(path, 'utf8'));
      } catch {
        return false;
      }
    });
    expect(guarded).toBe(true);
  });
});
