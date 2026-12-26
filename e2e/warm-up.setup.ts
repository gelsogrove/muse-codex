import { expect, test as setup } from '@playwright/test';

/**
 * The test stack serves the pages with the Vite development server, which prepares them at the first
 * visit, and can reload the page halfway. On a slow machine that first visit took longer than an
 * assertion waits, and the first test failed now and then. The tests start only once the pages have
 * been shown once: the health check of the configuration proves only that the API answers.
 */
setup('the pages are ready', async ({ page }) => {
  // Longer than the wait below: the default limit of a test would cut it short.
  setup.setTimeout(90_000);
  await expect(async () => {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Accesso amministratore' })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }).toPass({ timeout: 60_000 });
});
