import { expect, test } from '@playwright/test';
import { E2E } from '../e2e-env.ts';
import { setFixture, waitForStatus } from './helpers.ts';

test('monitor lifecycle: create, detect failure, open and resolve an incident, delete', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const key = `e2e-${Date.now()}`;
  const name = `Checkout API ${key}`;
  await setFixture(key, 'up');
  await page.goto('/monitors/new');

  await page.getByLabel('Name').fill(name);
  await page.getByLabel('URL').fill(`http://127.0.0.1:${E2E.fixturePort}/toggle/${key}`);
  await page.getByLabel('Check interval (seconds)').fill('30');
  await page.getByLabel('Timeout (milliseconds)').fill('2000');
  await page.getByRole('button', { name: 'Create monitor' }).click();

  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await waitForStatus(page, 'Up');

  await setFixture(key, 'down');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText(`Paused "${name}".`)).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).click();
  await waitForStatus(page, 'Down');
  await expect(page.getByText('Expected HTTP 200 but received HTTP 503.').first()).toBeVisible();

  await page.goto('/incidents?status=open');
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('Ongoing');
  await expect(row).toContainText('Unexpected status');

  await setFixture(key, 'up');
  await page.goto('/incidents?status=resolved');
  await expect(async () => {
    await page.reload();
    await expect(page.getByRole('row').filter({ hasText: name })).toContainText('Resolved', {
      timeout: 2_000,
    });
  }).toPass({ timeout: 60_000, intervals: [2_000] });

  await page.goto('/monitors');
  await page.getByRole('link', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete monitor?' });
  await expect(dialog).toContainText('This cannot be undone.');
  await dialog.getByRole('button', { name: 'Delete monitor' }).click();
  await expect(page).toHaveURL(/\/monitors$/);
  await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0);
});

test('blocks monitors that target internal addresses', async ({ page }) => {
  await page.goto('/monitors/new');
  await page.getByLabel('Name').fill('Metadata service');
  await page.getByLabel('URL').fill('http://169.254.169.254/latest/meta-data');
  await page.getByRole('button', { name: 'Create monitor' }).click();
  await expect(page.getByRole('alert')).toContainText('private or reserved network address');
});

test('switches between light and dark themes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Change theme/ }).click();
  await page.getByRole('menuitem', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-dark', '');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-dark', '');
  await page.getByRole('button', { name: /Change theme/ }).click();
  await page.getByRole('menuitem', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-light', '');
});
