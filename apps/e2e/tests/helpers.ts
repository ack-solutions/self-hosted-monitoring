import { expect, type Page } from '@playwright/test';
import { E2E } from '../e2e-env.ts';

export async function signIn(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(E2E.adminEmail);
  await page.getByLabel('Password').fill(E2E.adminPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function setFixture(key: string, state: 'up' | 'down'): Promise<void> {
  const response = await fetch(`http://127.0.0.1:${E2E.fixturePort}/toggle/${key}/${state}`, {
    method: 'POST',
  });
  expect(response.ok).toBe(true);
}

export async function waitForStatus(
  page: Page,
  status: 'Up' | 'Down' | 'Pending' | 'Paused',
  timeout = 60_000,
) {
  await expect(async () => {
    await page.reload();
    await expect(page.locator('header').getByText(status, { exact: true }).first()).toBeVisible({
      timeout: 2_000,
    });
  }).toPass({ timeout, intervals: [1_000, 2_000, 3_000] });
}
