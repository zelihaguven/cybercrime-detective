import { expect, test, type Page } from '@playwright/test';

async function openCase1(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quick Start' }).click();
  await expect(page.locator('.clue-hotspot').first()).toBeAttached();
}

test('Escape closes the evidence board and the handbook', async ({ page }) => {
  await openCase1(page);
  for (const name of ['Evidence Board', 'Handbook']) {
    const opener = page.getByRole('button', { name });
    await opener.focus();
    await page.keyboard.press('Enter');
    const close = page.getByRole('button', { name: /^Close/ });
    await expect(close).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(close).toHaveCount(0);
  }
});

test('the explanation of a term opens and closes with the keyboard', async ({ page }) => {
  await openCase1(page);
  await page.locator('.clue-hotspot').nth(1).focus();
  await page.keyboard.press('Enter');
  const card = page.getByRole('dialog');
  const term = card.getByRole('button', { name: /\?$/ }).first();
  await term.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tooltip')).toBeVisible();

  // The first Escape closes the explanation, the next one the clue
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});
