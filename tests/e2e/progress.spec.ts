import { expect, test, type Page } from '@playwright/test';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
const hotspots = (page: Page) => page.locator('.clue-hotspot');

async function openCase1(page: Page) {
  await page.locator('button', { hasText: 'CASE 01' }).click();
  await press(page, /Open Case File/i);
  await press(page, /Skip briefing/i);
  await expect(hotspots(page).first()).toBeAttached();
}

async function examine(page: Page, indices: number[]) {
  for (const i of indices) {
    await hotspots(page).nth(i).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
}

async function solveCase1(page: Page) {
  await press(page, 'Make Accusation');
  await page.getByRole('button', { name: /smishing/i }).first().click();
  await press(page, /Submit Accusation/);
  await expect(page.getByText('CASE CLOSED')).toBeVisible();
}

test('clues of a case left halfway are still there, also after a reload', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Quick Start');
  await examine(page, [0, 1, 2]);
  await press(page, /Return to office/i);
  await page.getByRole('button', { name: /Return to office/i }).last().click();

  await openCase1(page);
  await expect(page.getByText(/^3\/5/)).toBeVisible();
  await page.reload();
  await openCase1(page);
  await expect(page.getByText(/^3\/5/)).toBeVisible();

  // Solved and opened again, the case starts from the beginning
  await examine(page, [3, 4]);
  await solveCase1(page);
  await press(page, /Skip to office/i);
  await openCase1(page);
  await expect(page.getByText(/^0\/5/)).toBeVisible();
});

for (const [what, saved] of Object.entries({
  'an empty object': '{}',
  'a list': '[]',
  'no solved cases and an unknown rank': '{"name":"Ada","xp":250,"rank":"Boss"}',
  'broken text': '{"name":"Ada"',
})) {
  test(`a save with ${what} still opens the game`, async ({ page }) => {
    await page.goto('/');
    await page.evaluate((detective) => {
      localStorage.setItem('ciu-detective-v1', detective);
      localStorage.setItem('ciu-intro-v1', 'true');
      localStorage.setItem('ciu-detective-language', 'fr');
    }, saved);
    await page.reload();
    if (saved.includes('xp')) {
      await expect(page.getByText('Det. Ada')).toBeVisible();
      await expect(page.getByText('CYBER DETECTIVE')).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: 'Quick Start' })).toBeVisible();
    }
  });
}

test('solving a case again gives no XP', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Quick Start');
  await examine(page, [0, 1, 2, 3, 4]);
  await solveCase1(page);
  const xp = () => page.evaluate(() => JSON.parse(localStorage.getItem('ciu-detective-v1')!).xp);
  const first = await xp();
  expect(first).toBeGreaterThan(0);

  await press(page, /Skip to office/i);
  await openCase1(page);
  await page.getByText('Skip Tutorial').click();
  await examine(page, [0, 1, 2, 3, 4]);
  await solveCase1(page);
  expect(await xp()).toBe(first);
  await expect(page.getByText('+0', { exact: true })).toBeVisible();
  await expect(page.getByText(`${first} XP total`)).toBeVisible();
});
