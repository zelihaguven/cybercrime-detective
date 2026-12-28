import { randomBytes } from 'node:crypto';
import { connect } from 'node:net';
import { expect, test, type Browser, type Page } from '@playwright/test';
import WebSocket, { type ClientOptions } from 'ws';

const PHASE_BUTTON = { start: 'Start Investigation', ready: /Mark as Ready/, accuse: /Make Accusation/ };

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();

async function openDetectiveRoom(page: Page) {
  await page.goto('/');
  await press(page, /CLICK TO BEGIN/);
  await press(page, 'Detective Room');
}

async function joinRoom(page: Page, code: string, name: string) {
  await openDetectiveRoom(page);
  await press(page, /Join/i);
  await page.getByRole('textbox').nth(0).fill(code);
  await page.getByRole('textbox').nth(1).fill(name);
  await press(page, /Join/i);
}

/** A room with a host and two guests, each in an own browser context */
async function openRoom(browser: Browser, baseURL: string | undefined) {
  const newPlayer = async () => (await browser.newContext({ baseURL })).newPage();
  const [host, ada, can] = [await newPlayer(), await newPlayer(), await newPlayer()];
  await openDetectiveRoom(host);
  await press(host, /Create/i);
  await host.getByRole('textbox').fill('Host');
  await press(host, /Create/i);
  const code = (await host.getByText(/^\d{4}$/).first().textContent())!;
  await joinRoom(ada, code, 'Ada');
  await expect(ada.getByText('Detectives in Room · 2/4')).toBeVisible();
  await joinRoom(can, code, 'Can');
  await expect(host.getByText('Detectives in Room · 3/4')).toBeVisible();
  return { host, ada, can, code, close: () => Promise.all([host, ada, can].map((p) => p.context().close())) };
}

test('a guest who closes the game does not block the team', async ({ browser, baseURL }) => {
  const { host, ada, can, close } = await openRoom(browser, baseURL);
  await press(host, PHASE_BUTTON.start);
  await press(host, PHASE_BUTTON.ready);
  await press(ada, PHASE_BUTTON.ready);
  await expect(host.getByRole('button', { name: PHASE_BUTTON.accuse })).toHaveCount(0);

  await can.close();
  await expect(host.getByRole('button', { name: PHASE_BUTTON.accuse })).toBeVisible();
  await close();
});

test('the team can finish the case after the host left', async ({ browser, baseURL }) => {
  const { host, ada, can, close } = await openRoom(browser, baseURL);
  await press(host, PHASE_BUTTON.start);
  for (const p of [host, ada, can]) await press(p, PHASE_BUTTON.ready);
  await press(host, 'Leave Room');

  await press(ada, PHASE_BUTTON.accuse);
  await press(ada, /^Emma Berger/);
  await press(ada, /Submit/);
  for (const p of [ada, can]) await expect(p.locator('.verdict-stamp')).toHaveText('CASE SOLVED');
  await close();
});

test('a player who reloads the page can join the running case again', async ({ browser, baseURL }) => {
  const { host, ada, can, code, close } = await openRoom(browser, baseURL);
  await press(host, PHASE_BUTTON.start);
  await expect(ada.getByText('Your Evidence · 5')).toBeVisible();
  await joinRoom(ada, code, 'Ada');
  await expect(ada.getByText('Your Evidence · 5')).toBeVisible();

  for (const p of [host, ada, can]) await press(p, PHASE_BUTTON.ready);
  await press(host, PHASE_BUTTON.accuse);
  await joinRoom(ada, code, 'Ada');
  await expect(ada.getByText('Only the Lead Detective can submit the final accusation.')).toBeVisible();
  await close();
});

test('leaving the lobby takes the player off the list and frees the controls', async ({ browser, baseURL }) => {
  const { host, ada, can, close } = await openRoom(browser, baseURL);
  await press(can, 'Leave Room');
  await expect(host.getByText('Detectives in Room · 2/4')).toBeVisible();
  await expect(ada.getByRole('button', { name: PHASE_BUTTON.start })).toHaveCount(0);

  await press(host, 'Leave Room');
  await expect(ada.getByRole('button', { name: PHASE_BUTTON.start })).toBeVisible();
  await close();
});

test('team clues open with the keyboard', async ({ browser, baseURL }) => {
  const { host, close } = await openRoom(browser, baseURL);
  await press(host, PHASE_BUTTON.start);
  const clue = host.getByRole('button', { expanded: false }).first();
  const label = await clue.innerText();
  await clue.focus();
  await host.keyboard.press('Enter');
  await expect(host.getByRole('button', { expanded: true })).toContainText(label.split('\n')[1]);
  await close();
});

test('a malformed message does not take the room server down', async ({ page, request, baseURL }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const ws = new WebSocket(`ws://${location.host}/ws`);
    await new Promise((resolve) => { ws.onopen = resolve; });
    const ask = (msg: object) => new Promise<{ code: string }>((resolve) => {
      ws.onmessage = (ev) => resolve(JSON.parse(ev.data).data);
      ws.send(JSON.stringify({ ...msg, _reqId: '1' }));
    });
    const { code } = await ask({ type: 'createRoom', playerId: 'host', playerName: 'Host' });
    for (const bad of [
      null,
      { type: 'getRoom', code: {} },
      { type: 'createRoom', playerName: 'Ada' },
      { type: 'startGame', code },
      { type: 'selectCase', code },
    ]) ws.send(JSON.stringify(bad));
    await ask({ type: 'getRoom', code });
    ws.close();
  });

  // A frame that breaks the WebSocket protocol, as a faulty proxy or client may send it
  const { hostname, port } = new URL(baseURL!);
  await new Promise<void>((resolve, reject) => {
    const tcp = connect(Number(port), hostname, () => tcp.write([
      'GET /ws HTTP/1.1', `Host: ${hostname}`, 'Upgrade: websocket', 'Connection: Upgrade',
      `Sec-WebSocket-Key: ${randomBytes(16).toString('base64')}`, 'Sec-WebSocket-Version: 13', '', '',
    ].join('\r\n')));
    tcp.once('data', () => tcp.write(Buffer.from([0xff, 0xff, 0xff, 0xff])));
    tcp.once('error', reject);
    tcp.once('close', () => resolve());
  });

  expect((await request.get('/health')).ok()).toBe(true);
});

/** A player without a browser, whose connection can go silent */
async function rawPlayer(baseURL: string | undefined, options?: ClientOptions) {
  const ws = new WebSocket(`${baseURL!.replace(/^http/, 'ws')}/ws`, options);
  await new Promise((resolve) => ws.once('open', resolve));
  const ask = (msg: object) => new Promise<{ code: string; room: { players: Record<string, { connected: boolean }> } }>((resolve) => {
    const onMessage = (raw: Buffer) => {
      const { type, data } = JSON.parse(raw.toString());
      if (type === '_ack') { ws.off('message', onMessage); resolve(data); }
    };
    ws.on('message', onMessage);
    ws.send(JSON.stringify({ ...msg, _reqId: '1' }));
  });
  return { ask, close: () => ws.terminate() };
}

test('a player whose connection died counts as gone, unless back on a new one', async ({ baseURL }) => {
  test.setTimeout(45_000);
  const silent = await rawPlayer(baseURL, { autoPong: false });
  const { code } = await silent.ask({ type: 'createRoom', playerId: 'ada', playerName: 'Ada' });
  const flaky = await rawPlayer(baseURL, { autoPong: false });
  await flaky.ask({ type: 'joinRoom', code, playerId: 'can', playerName: 'Can' });
  const back = await rawPlayer(baseURL);
  await back.ask({ type: 'getRoom', code, playerId: 'can' });

  const connected = async () => {
    const { room } = await back.ask({ type: 'getRoom', code });
    return { ada: room.players.ada.connected, can: room.players.can.connected };
  };
  expect(await connected()).toEqual({ ada: true, can: true });
  await expect.poll(connected, { timeout: 30_000 }).toEqual({ ada: false, can: true });
  back.close();
});

test('the room code can be copied on a plain http address', async ({ page }) => {
  // Browsers offer the clipboard only on https and localhost
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined }));
  await openDetectiveRoom(page);
  await press(page, /Create/i);
  await page.getByRole('textbox').fill('Ada');
  await press(page, /Create/i);
  const code = (await page.getByText(/^\d{4}$/).first().textContent())!;
  await press(page, 'Copy Code');
  await expect(page.getByText('Copied!')).toBeVisible();

  await press(page, 'Leave Room');
  await press(page, /Join/i);
  await page.getByRole('textbox').first().focus();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.getByRole('textbox').first()).toHaveValue(code);
});

test('joining with a one-letter name says why the button is off', async ({ page }) => {
  await openDetectiveRoom(page);
  await press(page, /Join/i);
  await page.getByRole('textbox').first().fill('1234');
  await page.getByRole('textbox').last().fill('A');
  await expect(page.getByText('Name requires at least 2 characters.')).toBeVisible();
  await page.getByRole('textbox').last().fill('Al');
  await expect(page.getByText('Name requires at least 2 characters.')).toHaveCount(0);
});

test('the server compresses the script, and still serves it plain on request', async ({ request }) => {
  const script = /src="\.\/(assets\/[^"]+\.js)"/.exec(await (await request.get('/')).text())![1];
  const packed = await request.get(`/${script}`, { headers: { 'Accept-Encoding': 'gzip' } });
  const plain = await request.get(`/${script}`, { headers: { 'Accept-Encoding': 'identity' } });

  expect(packed.headers()['content-encoding']).toBe('gzip');
  expect(plain.headers()['content-encoding']).toBeUndefined();
  expect(await packed.text()).toBe(await plain.text());
});
