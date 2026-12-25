import { expect, test } from '@playwright/test';

test('the page shows that the whole system is up', async ({ page }) => {
  await page.goto('/stato');

  await expect(page.getByRole('status')).toHaveText('ok');
});
