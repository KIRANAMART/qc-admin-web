// The signed-in admin of a dev test (KAN-323).
import { expect, type Page } from '@playwright/test';

export async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** Same-origin call through the admin BFF; answers status and body, also for a refused call. */
export const call = (page: Page, method: string, path: string, body?: unknown) =>
  page.evaluate(
    async ({ method, path, body }) => {
      const res = await fetch(`/api/backend/admin/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      // 204: a delete has no body.
      return { status: res.status, body: res.status === 204 ? null : await res.json() };
    },
    { method, path, body }
  );
