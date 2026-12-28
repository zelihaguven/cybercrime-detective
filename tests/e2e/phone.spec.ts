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
