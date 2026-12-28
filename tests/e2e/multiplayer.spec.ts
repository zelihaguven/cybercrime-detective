import { randomBytes } from 'node:crypto';
import { connect } from 'node:net';
import { expect, test } from '@playwright/test';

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
