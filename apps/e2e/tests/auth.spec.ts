import { expect, test } from '@playwright/test';
import { E2E } from '../e2e-env.ts';
import { signIn } from './helpers.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('redirects to sign-in and back to the requested page', async ({ page }) => {
  await signIn(page, '/incidents');
  await expect(page).toHaveURL(/\/incidents$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Incidents' })).toBeVisible();
});

test('rejects a wrong password', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(E2E.adminEmail);
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('The email or password is incorrect.');
});

test('signs out and protects pages afterwards', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Open account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/monitors');
  await expect(page).toHaveURL(/\/login$/);
});
