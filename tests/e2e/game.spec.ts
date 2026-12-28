import { expect, test, type Page } from '@playwright/test';

const CASE_1_CLUES = 7;
const CASE_7_CORRECT = /^Emma Berger/;

const hotspots = (page: Page) => page.locator('.clue-hotspot');

async function quickStart(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quick Start' }).click();
  await expect(hotspots(page).first()).toBeAttached();
}

async function examineClues(page: Page, indices: number[]) {
  for (const i of indices) {
    await hotspots(page).nth(i).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
}

const examineAllClues = (page: Page) => examineClues(page, [0, 1, 2, 3, 4, 5, 6]);

async function accuse(page: Page, option: RegExp) {
  await page.getByRole('button', { name: 'Make Accusation' }).click();
  await page.getByRole('button', { name: option }).first().click();
  await page.getByRole('button', { name: /Submit Accusation/ }).click();
}

test('quick start opens case 1 in one click, without name entry or tutorial', async ({ page }) => {
  await quickStart(page);

  await expect(page.getByText('The Morning Message')).toBeVisible();
  await expect(page.getByText('Skip Tutorial')).toHaveCount(0);
  await expect(page.locator('input')).toHaveCount(0);
});

test('the DOM holds one screen at a time and no duplicate ids', async ({ page }) => {
  await quickStart(page);

  const ids = await page.locator('[id]').evaluateAll((els) => els.map((el) => el.id));
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  await expect(hotspots(page)).toHaveCount(CASE_1_CLUES);
  await expect(page.getByText('CLICK TO BEGIN')).toHaveCount(0);
});

test('the kitchen window glow uses the bright kitchen gradient', async ({ page }) => {
  await quickStart(page);

  const firstStop = await page.locator('ellipse[fill*="windowGlow"]').evaluate((el) => {
    const id = el.getAttribute('fill')!.slice(5, -1);
    return document.getElementById(id)!.querySelector('stop')!.getAttribute('stop-color');
  });
  expect(firstStop).toBe('#FFFBE8');
});

test('clues can be examined with the keyboard and focus returns to the hotspot', async ({ page }) => {
  await quickStart(page);
  const first = hotspots(page).first();
  const label = await first.getAttribute('aria-label');

  await expect(first).toHaveRole('button');
  await first.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog', { name: label! })).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(first).toBeFocused();
  await expect(first).toHaveAccessibleName(`${label}, already examined`);
});

test('the hint does not swallow a click on the clue below it', async ({ page }) => {
  await quickStart(page);
  await expect(page.getByText(/glowing objects/i)).toBeVisible();

  const box = (await hotspots(page).first().locator('circle').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('closing the evidence board returns focus to its button', async ({ page }) => {
  await quickStart(page);
  const boardButton = page.getByRole('button', { name: 'Evidence Board' });
  await boardButton.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /Close/ }).click();
  await expect(boardButton).toBeFocused();
});

test('going back to the title shows the menu, not the splash', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /CLICK TO BEGIN/ }).click();
  await page.getByRole('button', { name: 'Detective Room' }).click();
  await page.getByRole('button', { name: /Back/ }).click();
  await expect(page.getByRole('button', { name: 'Detective Room' })).toBeVisible();
});

test('every clue can be brought on screen', async ({ page }) => {
  await quickStart(page);
  const count = await hotspots(page).count();
  for (let i = 0; i < count; i++) {
    const dot = hotspots(page).nth(i).locator('circle');
    await dot.scrollIntoViewIfNeeded();
    await expect(dot).toBeInViewport({ ratio: 1 });
  }
});

test('clicking the dot of a clue opens that clue', async ({ page }) => {
  await quickStart(page);
  for (const hotspot of await hotspots(page).all()) {
    const label = (await hotspot.getAttribute('aria-label'))!;
    const dot = hotspot.locator('circle');
    await dot.scrollIntoViewIfNeeded();
    const box = (await dot.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole('dialog', { name: label })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
});

test('scene text is at least 13px', async ({ page }) => {
  await quickStart(page);
  await hotspots(page).first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();

  const tooSmall = await page.locator('.app-root *:not(svg *)').evaluateAll((els) => els
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()))
    .map((el) => ({ text: el.textContent!.slice(0, 40), px: parseFloat(getComputedStyle(el).fontSize) }))
    .filter(({ text, px }) => px < 13 && text !== '?'));
  expect(tooSmall).toEqual([]);
});

test('a correct accusation shows the verdict within half a second', async ({ page }) => {
  await quickStart(page);
  await examineAllClues(page);
  await page.getByRole('button', { name: 'Make Accusation' }).click();
  await page.getByRole('button', { name: /smishing/i }).first().click();

  // Timed inside the page, so test-runner latency doesn't count
  const ms = await page.evaluate(async () => {
    const submit = [...document.querySelectorAll('button')].find((b) => b.textContent!.includes('Submit Accusation'))!;
    const start = performance.now();
    submit.click();
    for (;;) {
      await new Promise(requestAnimationFrame);
      const stamp = document.querySelector('.verdict-stamp');
      let opacity = stamp ? 1 : 0;
      for (let el = stamp; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
      if (opacity > 0.95) return performance.now() - start;
      if (performance.now() - start > 5000) return Infinity;
    }
  });
  expect(ms).toBeLessThan(500);
  await expect(page.getByText('CASE CLOSED')).toBeVisible();
});

test('bonus clues do not unlock the accusation', async ({ page }) => {
  await quickStart(page);
  const accuseButton = page.getByRole('button', { name: 'Make Accusation' });

  // Case 1: hotspots 0-4 are required, 5-6 are bonus
  await examineClues(page, [0, 1, 2, 5, 6]);
  await expect(page.getByText(/^3\/5/)).toBeVisible();
  await expect(accuseButton).toHaveCount(0);

  await examineClues(page, [3, 4]);
  await expect(page.getByText(/^5\/5/)).toBeVisible();
  await expect(accuseButton).toBeVisible();
});

test('the first solved case counts its XP once', async ({ page }) => {
  await quickStart(page);
  await examineAllClues(page);
  await accuse(page, /smishing/i);

  // Starting from 0 XP, earned and total must match, and one case is not enough for a new rank
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ciu-detective-v1')!).xp);
  await expect(page.getByText(`+${saved}`, { exact: true })).toBeVisible();
  await expect(page.getByText(`${saved} XP total`)).toBeVisible();
  await expect(page.getByText('RANK UP')).toHaveCount(0);
});

test('reaching a new rank shows the rank-up label', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('ciu-detective-v1', JSON.stringify({
      name: 'Ada', avatar: 0, badge: 0, specialty: 0, photo: 'man1',
      xp: 190, rank: 'Junior Investigator', completedCases: [], earnedBadges: [],
    }));
  });
  await quickStart(page);
  await examineAllClues(page);
  await accuse(page, /smishing/i);

  await expect(page.getByText('Cyber Detective', { exact: true })).toBeVisible();
  await expect(page.getByText('RANK UP')).toBeVisible();
});

test('a wrong accusation can be retried without the tutorial or losing clues', async ({ page }) => {
  await quickStart(page);
  await examineAllClues(page);
  await accuse(page, /malware/i);

  await expect(page.getByText('WRONG CALL')).toBeVisible();
  await page.getByRole('button', { name: /investigate/i }).click();
  await expect(page.getByRole('button', { name: 'Make Accusation' })).toBeVisible();
  await expect(page.getByText('Skip Tutorial')).toHaveCount(0);
});

test('starting a new detective keeps the old one until the new one is made', async ({ page }) => {
  const saved = JSON.stringify({
    name: 'Ada', avatar: 0, badge: 0, specialty: 0, photo: 'man1',
    xp: 640, rank: 'Senior Investigator', completedCases: [1, 2, 3], earnedBadges: [],
  });
  await page.goto('/');
  await page.evaluate((detective) => {
    localStorage.setItem('ciu-detective-v1', detective);
    localStorage.setItem('ciu-intro-v1', 'true');
  }, saved);
  await page.reload();
  await page.getByRole('button', { name: '↺' }).click();

  await expect(page.getByRole('textbox')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ciu-detective-v1'))).toBe(saved);
  await page.reload();
  await expect(page.getByText('Det. Ada')).toBeVisible();
});

test('the normal route still asks for a name and shows the tutorial on case 1', async ({ page }) => {
  await page.goto('/?fast=1');
  await page.getByRole('button', { name: /CLICK TO BEGIN/ }).click();
  await page.getByRole('button', { name: /Begin Investigation/ }).click();
  await page.getByRole('textbox').fill('Ada');
  await page.getByRole('button', { name: /Begin Investigation/ }).click();

  await expect(page.getByText('Skip Tutorial')).toBeVisible();
});

test('two players can finish a multiplayer case and play again', async ({ page, browser, baseURL }) => {
  const guestContext = await browser.newContext({ baseURL });
  const guest = await guestContext.newPage();
  for (const p of [page, guest]) {
    await p.goto('/');
    await p.getByRole('button', { name: /CLICK TO BEGIN/ }).click();
    await p.getByRole('button', { name: 'Detective Room' }).click();
  }

  await page.getByRole('button', { name: /Create/i }).click();
  await page.getByRole('textbox').fill('Host');
  await page.getByRole('button', { name: /Create/i }).click();
  const code = (await page.getByText(/^\d{4}$/).first().textContent())!;

  await guest.getByRole('button', { name: /Join/i }).click();
  const fields = guest.getByRole('textbox');
  await fields.nth(0).fill(code);
  await fields.nth(1).fill('Guest');
  await guest.getByRole('button', { name: /Join/i }).click();

  await page.getByRole('button', { name: 'Start Investigation' }).click();
  for (const p of [page, guest]) await p.getByRole('button', { name: /Mark as Ready/ }).click();
  await page.getByRole('button', { name: /Make Accusation/ }).click();
  await page.getByRole('button', { name: CASE_7_CORRECT }).click();
  await page.getByRole('button', { name: /Submit/ }).click();

  for (const p of [page, guest]) await expect(p.locator('.verdict-stamp')).toBeVisible();
  const verdictText = 'CASE SOLVED';
  await page.getByRole('button', { name: 'Play Another Case' }).click();
  await expect(page.getByText(code).first()).toBeVisible();

  // The host's reset must not change the guest's verdict, and a new round pulls the guest in
  const verdict = guest.locator('.verdict-stamp');
  await expect(verdict).toHaveText(verdictText);
  await page.getByRole('button', { name: 'Start Investigation' }).click();
  await expect(guest.getByRole('button', { name: /Mark as Ready/ })).toBeVisible();
  await guestContext.close();
});
