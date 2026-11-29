import { expect, test } from '@playwright/test';

test('mobile navigation and layout', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

  for (const path of ['/', '/monitors', '/incidents', '/settings', '/monitors/new']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }

  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: /Incidents/ })
    .click();
  await expect(page).toHaveURL(/\/incidents$/);
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
});
