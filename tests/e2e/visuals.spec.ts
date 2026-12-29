import { expect, test, type Page } from '@playwright/test';
import { UI } from '../../src/i18n/ui';
import { LEVELS, getLevelById } from '../../src/data/levels';

const hotspots = (page: Page) => page.locator('.clue-hotspot');

async function openCase(page: Page, id: number, open = /Open Case File/i, caseWord = 'CASE') {
  await page.addInitScript((completedCases) => {
    localStorage.setItem('ciu-detective-v1', JSON.stringify({
      name: 'Ada', avatar: 0, badge: 0, specialty: 0, photo: 'woman1',
      xp: 0, rank: 'Junior Investigator', completedCases, earnedBadges: [],
    }));
    localStorage.setItem('ciu-intro-v1', 'true');
  }, Array.from({ length: id - 1 }, (_, i) => i + 1));
  await page.goto('/');
  await page.locator('button', { hasText: `${caseWord} 0${id}` }).first().click();
  await page.getByRole('button', { name: open }).click();
}

async function examineAllClues(page: Page) {
  await expect(hotspots(page).first()).toBeAttached();
  for (let i = 0; i < await hotspots(page).count(); i++) {
    await hotspots(page).nth(i).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  }
}

test('all evidence of case 2 fits on the board without overlapping', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCase(page, 2);
  await page.getByRole('button', { name: /Skip briefing/i }).click();
  await examineAllClues(page);
  await page.getByRole('button', { name: /Evidence Board/ }).first().click();

  const cards = page.locator('.evidence-card');
  await expect(cards).toHaveCount(7);
  for (let i = 0; i < 7; i++) await expect(cards.nth(i)).toBeInViewport({ ratio: 1 });

  const overlaps = await cards.evaluateAll((els) => {
    const boxes = els.map((el) => el.getBoundingClientRect());
    return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
  });
  expect(overlaps).toBe(0);
});

test('the briefing shows a picture of the victim, and no age for an organisation', async ({ page }) => {
  await openCase(page, 5);

  await expect(page.getByRole('img', { name: /Gymnasium Lichtenberg/ })).toBeVisible();
  await expect(page.getByText(/\b0 yrs|, 0\b/)).toHaveCount(0);
});

test('the verdict fits the width of the screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quick Start' }).click();
  await examineAllClues(page);
  await page.getByRole('button', { name: 'Make Accusation' }).click();
  await page.getByRole('button', { name: /smishing/i }).first().click();
  await page.getByRole('button', { name: /Submit Accusation/ }).click();
  await expect(page.locator('.verdict-stamp')).toBeVisible();

  // The stamp lands from a larger size, so measure once it has settled
  const cutOff = await page.locator('.verdict-stamp').evaluate(async (stamp) => {
    await Promise.all(stamp.getAnimations().map((animation) => animation.finished));
    const screen = stamp.closest('.overflow-y-auto')!;
    return screen.scrollWidth - screen.clientWidth;
  });
  expect(cutOff).toBe(0);
});

test('the briefing does not name the attack', async ({ page }) => {
  await openCase(page, 1);

  await expect(page.getByText('Financial Fraud · Digital')).toBeVisible();
  await expect(page.getByText(/smishing/i)).toHaveCount(0);
});

test('no solo case label gives the answer away in any language', () => {
  const attackNames = /phishing|smishing|stuffing|ransomware|ddos|usb|kimlik avı|fidye|doldurma/i;
  for (const lang of ['en', 'de', 'tr'] as const) {
    for (const id of [1, 2, 3, 4, 5, 6]) {
      expect(getLevelById(id, lang)!.investigationLabel, `case ${id}, ${lang}`).not.toMatch(attackNames);
    }
  }
});

test('a wrong answer in a solo case gives a hint, not the solution', () => {
  const attackNames = /phishing|smishing|stuffing|ransomware|ddos|usb|booter|kimlik avı|fidye|doldurma/i;
  for (const lang of ['en', 'de', 'tr'] as const) {
    for (const id of [1, 2, 3, 4, 5, 6]) {
      const level = getLevelById(id, lang)!;
      const solution = level.accusationOptions.find((option) => option.id === level.correctAnswer)!;
      expect(level.failureOutcome, `case ${id}, ${lang}`).not.toMatch(attackNames);
      expect(level.failureOutcome, `case ${id}, ${lang}`).not.toContain(solution.label);
    }
  }
});

test('German and Turkish have a text for every label', () => {
  const keys = Object.keys(UI.en).sort();
  expect(Object.keys(UI.de).sort()).toEqual(keys);
  expect(Object.keys(UI.tr).sort()).toEqual(keys);
});

test('the office and briefing are fully Turkish, with a dotted capital I', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ciu-detective-language', 'tr'));
  await openCase(page, 5, /Dava Dosyasını Aç/i, 'DAVA');

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByText('Lichtenberg Lisesi BT Birimi')).toBeVisible();
  await expect(page.getByText(/\b(case|clues|yrs|victim|closed)\b/i)).toHaveCount(0);

  await page.getByRole('button', { name: /Panoya Dön/ }).click();
  await expect(page.getByText('KAPANDI', { exact: true })).toHaveCount(4);
  await expect(page.getByText('ACEMİ SORUŞTURMACI')).toBeVisible();
  await expect(page.getByText(/\b(case|clues|closed|specialty|badges)\b/i)).toHaveCount(0);
});

test('every case is translated and can be won in every language', () => {
  for (const { id } of LEVELS) {
    const english = getLevelById(id, 'en')!;
    for (const lang of ['de', 'tr'] as const) {
      const level = getLevelById(id, lang)!;
      // Players in one room can use different languages, so the answers must be the same everywhere
      const answers = (l: typeof level) => l.accusationOptions.map((option) => option.id).sort();
      expect(answers(level), `case ${id} ${lang}`).toEqual(answers(english));
      expect(level.correctAnswer, `case ${id} ${lang}`).toBe(english.correctAnswer);

      const clues = [...level.clues, ...level.bonusClues];
      const untranslated = [...english.clues, ...english.bonusClues].filter((clue, i) => clue.detail === clues[i].detail);
      expect(untranslated.map((clue) => clue.id), `case ${id} ${lang}`).toEqual([]);
    }
  }
});
