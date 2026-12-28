import { expect, type Browser, type BrowserContext } from '@playwright/test';
import { E2E_ADMIN } from '../../playwright.config';

type Cookies = Awaited<ReturnType<BrowserContext['cookies']>>;
let cookies: Cookies | undefined;

/**
 * The cookies of a signed-in super admin. One sign-in for all specs of a worker, because the login
 * page allows only 5 a minute per account. Don't sign out in a test that uses them.
 */
export async function adminCookies(browser: Browser): Promise<Cookies> {
  if (cookies) return cookies;
  const page = await browser.newPage();
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(E2E_ADMIN.phone);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
  cookies = await page.context().cookies();
  await page.close();
  return cookies;
}
