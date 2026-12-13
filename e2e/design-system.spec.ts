import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

/**
 * KAN-56 AC: the admin look comes from @kiranamart/tokens. The expected colours are read from the
 * installed tokens package (its generated tokens.css), so a token change + version bump changes
 * both the UI and this test. (The package's JS entry is ESM-only, so the CSS is read here.)
 */
const css = readFileSync(
  createRequire(__filename).resolve('@kiranamart/tokens/tokens.css'),
  'utf8'
);
const block = (selector: string) =>
  css.slice(css.indexOf(`${selector} {`), css.indexOf('}', css.indexOf(`${selector} {`)));
const token = (mode: 'light' | 'dark', name: string): string => {
  const match = block(mode === 'light' ? ':root' : '.dark').match(
    new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`)
  );
  if (!match?.[1]) throw new Error(`token --${name} not found for ${mode}`);
  return match[1];
};
const rgb = (hex: string): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

for (const mode of ['light', 'dark'] as const) {
  test(`login page uses the design-system tokens (${mode})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto('/login');
    const signIn = page.getByRole('button', { name: 'Sign in' });
    await expect(signIn).toHaveCSS('background-color', rgb(token(mode, 'primary')));
    await expect(signIn).toHaveCSS('color', rgb(token(mode, 'primary-foreground')));
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      rgb(token(mode, 'background'))
    );
    await expect(page.locator('body')).toHaveCSS('font-family', /Plus Jakarta Sans/);
  });
}
