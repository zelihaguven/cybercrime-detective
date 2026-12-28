import { expect, test, type Page } from '@playwright/test';

async function playCase1(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quick Start' }).click();
  await expect(page.locator('.clue-hotspot').first()).toBeAttached();
}

test('a room can be opened on a plain http address, like a laptop in the class network', async ({ page }) => {
  // Browsers offer randomUUID only on https and localhost
  await page.addInitScript(() => { delete (Crypto.prototype as Partial<Crypto>).randomUUID; });
  await page.goto('/');
  await page.getByRole('button', { name: /CLICK TO BEGIN/ }).click();
  await page.getByRole('button', { name: 'Detective Room' }).click();
  await page.getByRole('button', { name: /Create/i }).click();
  await page.getByRole('textbox').fill('Ayşe');
  await page.getByRole('button', { name: /Create/i }).click();
  await expect(page.getByText('Detectives in Room · 1/4')).toBeVisible();
});

test('the game runs in a browser that blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, { get() { throw new DOMException('denied', 'SecurityError'); } });
    }
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'TR', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await playCase1(page);
});
