import { expect, test as setup } from '@playwright/test';
import { ADMIN_STATE } from '../e2e-env.ts';
import { signIn } from './helpers.ts';

setup('sign in as administrator', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await page.context().storageState({ path: ADMIN_STATE });
});
