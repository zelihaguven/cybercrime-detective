import { expect, test, type Browser, type Page } from '@playwright/test';

// Phones held upright and sideways, whatever the project's own screen size is
const UPRIGHT = { width: 375, height: 667 };
const SIDEWAYS = { width: 667, height: 375 };

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();

async function openMenu(page: Page) {
  await page.goto('/');
  await press(page, /CLICK TO BEGIN/);
}

async function openOffice(page: Page, completedCases: number[] = []) {
  await page.addInitScript((completed) => {
    if (localStorage.getItem('ciu-detective-v1')) return;
    localStorage.setItem('ciu-detective-v1', JSON.stringify({
      name: 'Ada', avatar: 0, badge: 0, specialty: 0, photo: 'woman1',
      xp: 0, rank: 'Junior Investigator', completedCases: completed, earnedBadges: [],
    }));
    localStorage.setItem('ciu-intro-v1', 'true');
  }, completedCases);
  await page.goto('/');
}

async function openCase1(page: Page) {
  await page.goto('/');
  await press(page, 'Quick Start');
  await expect(page.locator('.clue-hotspot').first()).toBeAttached();
}

/** Playwright also scrolls boxes a finger cannot scroll, so look for a box that cuts its content off */
const cutOff = (page: Page) => page.evaluate(() => {
  const scrolls = (el: Element | null): boolean =>
    !!el && (/auto|scroll/.test(getComputedStyle(el).overflowY) || scrolls(el.parentElement));
  return [...document.querySelectorAll('button, input, h1')]
    .filter((el) => {
      const { top, bottom, width } = el.getBoundingClientRect();
      return width > 0 && (top < 0 || bottom > innerHeight) && !scrolls(el.parentElement);
    })
    .map((el) => el.textContent || el.tagName);
});

const tooSmall = (page: Page) => page.getByRole('button').evaluateAll((els) => els
  .filter((el) => el.tagName === 'BUTTON' && !el.closest('[inert]'))
  .map((el) => ({ name: el.textContent!.trim().slice(0, 30), ...el.getBoundingClientRect().toJSON() }))
  .filter(({ width, height }) => width > 0 && Math.min(width, height) < 43.5)
  .map(({ name, width, height }) => `${name} ${Math.round(width)}x${Math.round(height)}`));

async function openLobby(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL, viewport: SIDEWAYS });
  const page = await context.newPage();
  await openMenu(page);
  await press(page, 'Detective Room');
  return { page, close: () => context.close() };
}

test('the team screens can be scrolled on a phone held sideways', async ({ browser, baseURL }) => {
  const { page, close } = await openLobby(browser, baseURL);
  expect(await cutOff(page)).toEqual([]);
  await press(page, /Create/i);
  await page.getByRole('textbox').fill('Ada');
  await press(page, /Create/i);
  await expect(page.getByText('Detectives in Room · 1/4')).toBeVisible();
  expect(await cutOff(page)).toEqual([]);
  await close();
});

test('every button on a phone is large enough for a finger', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await page.goto('/');
  expect(await tooSmall(page)).toEqual([]);
  await openCase1(page);
  for (let i = 0; i < 7; i++) {
    await page.locator('.clue-hotspot').nth(i).focus();
    await page.keyboard.press('Enter');
    if (i === 0) expect(await tooSmall(page)).toEqual([]);
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
  await press(page, 'Evidence Board');
  expect(await tooSmall(page)).toEqual([]);
  await press(page, /Close/);
  await press(page, 'Handbook');
  expect(await tooSmall(page)).toEqual([]);
  await press(page, /Close/);
  await press(page, 'Make Accusation');
  expect(await tooSmall(page)).toEqual([]);
});

test('an explanation on the accusation screen opens without choosing the answer', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await openCase1(page);
  for (let i = 0; i < 5; i++) {
    await page.locator('.clue-hotspot').nth(i).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
  await press(page, 'Make Accusation');
  await page.getByRole('button', { name: /^\?/ }).first().click();
  const bubble = page.getByRole('tooltip');
  await expect(bubble).toBeVisible();
  const box = (await bubble.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(UPRIGHT.width);
  await expect(page.getByRole('button', { name: /Submit Accusation/ })).toBeDisabled();
});

test('a new detective sees the name field and the start button without scrolling', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await openMenu(page);
  await press(page, /Begin Investigation/);
  await expect(page.getByRole('heading')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('textbox')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: /Begin Investigation/ })).toBeInViewport({ ratio: 1 });
});

test('the office offers the next case to open', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await openOffice(page, [1, 2, 3]);
  await expect(page.locator('button', { hasText: 'CASE 04' })).toBeInViewport({ ratio: 0.9 });
  await press(page, /Open Case File/i);
  await expect(page.getByText('CASE 04').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Receive Briefing/i })).toBeInViewport({ ratio: 1 });
});

test('the scene shows where clues wait outside the screen', async ({ page }) => {
  await page.setViewportSize(UPRIGHT);
  await openCase1(page);
  const seen = () => page.locator('.clue-hotspot circle').evaluateAll((dots) => dots.filter((dot) => {
    const { left, right } = dot.getBoundingClientRect();
    return left >= 0 && right <= innerWidth;
  }).length);

  const left = page.getByRole('button', { name: 'Look left' });
  const right = page.getByRole('button', { name: 'Look right' });
  expect(await seen()).toBeLessThan(await page.locator('.clue-hotspot').count());

  // One side to its end: its button goes, the other one leads back
  await expect(async () => {
    if (await left.count()) await left.click({ timeout: 500 });
    await expect(left).toHaveCount(0, { timeout: 500 });
  }).toPass();
  await right.click();
  await expect(left).toBeVisible();
});

test('a long line of dialogue fits its box on the smallest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openOffice(page, [1, 2, 3, 4, 5]);
  await press(page, /Open Case File/i);
  await press(page, /Receive Briefing/i);
  const text = page.locator('p.font-serif');
  while (await text.count()) {
    await page.getByText('CLICK TO SKIP').click();
    // The bottom edge belongs to the sign that leads to the next line
    const free = await text.evaluate((p) => {
      const box = p.closest('.cursor-pointer')!.getBoundingClientRect();
      const { top, bottom } = p.getBoundingClientRect();
      return { above: top - box.top, below: box.bottom - bottom };
    });
    expect(free.above).toBeGreaterThan(0);
    expect(free.below).toBeGreaterThan(20);
    const line = await text.textContent();
    await text.click();
    await expect(text.filter({ hasText: line! })).toHaveCount(0);
  }
});
