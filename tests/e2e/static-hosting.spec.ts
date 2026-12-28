import { createReadStream, existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

// A plain file host that serves the build from a subfolder, like GitHub Pages, without a room server
const FOLDER = '/some-folder/';
const MIME: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
};

let server: Server;
let siteUrl: string;

test.beforeAll(async () => {
  server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const file = join('dist', pathname.slice(FOLDER.length) || 'index.html');
    if (!pathname.startsWith(FOLDER) || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  siteUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}${FOLDER}`;
});

test.afterAll(() => {
  server.close();
});

test('solo play works from a subfolder on a static host', async ({ page }) => {
  await page.goto(siteUrl);
  await page.getByRole('button', { name: 'Quick Start' }).click();
  await expect(page.locator('.clue-hotspot').first()).toBeVisible();

  // The first button opens the confirmation, the second one confirms it
  const leave = page.getByRole('button', { name: 'Return to Office' });
  await leave.click();
  await leave.last().click();
  const portrait = page.locator('img[src*="characters/"]').first();
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('the game asks no other server for anything, fonts included', async ({ page }) => {
  const others: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^http/.test(url) && !url.startsWith(siteUrl)) others.push(url);
  });
  await page.goto(siteUrl);
  await page.getByRole('button', { name: 'TR', exact: true }).click();
  await page.getByRole('button', { name: 'Hızlı Başlat' }).click();
  await expect(page.locator('.clue-hotspot').first()).toBeVisible();

  const loaded = await page.evaluate(async () => {
    const faces = ['1em "Special Elite"', '1em "Crimson Text"', 'italic 1em "Crimson Text"', '1em "Inter"'];
    return Promise.all(faces.map(async (face) => (await document.fonts.load(face, 'ağşİ')).length));
  });
  expect(loaded).toEqual([2, 2, 2, 2]);
  expect(others).toEqual([]);
});

test('multiplayer says when no room server can be reached', async ({ page }) => {
  await page.goto(siteUrl);
  await page.getByRole('button', { name: /CLICK TO BEGIN/ }).click();
  await page.getByRole('button', { name: 'Detective Room' }).click();
  await page.getByRole('button', { name: /Create/i }).click();
  await page.getByRole('textbox').fill('Ada');
  await page.getByRole('button', { name: /Create/i }).click();
  await expect(page.getByText(/multiplayer server/)).toBeVisible();
});
