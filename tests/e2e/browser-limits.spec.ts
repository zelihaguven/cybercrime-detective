import { expect, test } from '@playwright/test';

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
