import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = 'https://agroverse.iamriyad.xyz';
const outDir = 'd:\\AGROVERSE\\presentation\\assets';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'av-shots-'));
const proc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--no-sandbox', '--window-size=1440,900', '--remote-debugging-port=9239', `--user-data-dir=${tmp}`, 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

try {
  let targets;
  for (let i = 0; i < 20; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9239/json')).json(); if (targets.length) break; } catch {}
    await sleep(300);
  }
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 1;
  const send = (m, p = {}) => new Promise(res => {
    const mid = id++;
    const fn = e => { const d = JSON.parse(e.data); if (d.id === mid) { ws.removeEventListener('message', fn); res(d); } };
    ws.addEventListener('message', fn);
    ws.send(JSON.stringify({ id: mid, method: m, params: p }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // 1. Landing page screenshot
  await send('Page.navigate', { url: `${base}/` });
  await sleep(3500);
  const s1 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, fromSurface: true });
  fs.writeFileSync(path.join(outDir, 'live_landing.jpg'), Buffer.from(s1.result.data, 'base64'));
  console.log('Saved live_landing.jpg');

  // 2. Farms & Leaflet map screenshot (Customer login)
  const login = await (await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'tanvir@agroverse.bd', password: 'Password123!' }),
  })).json();
  await send('Runtime.evaluate', { expression: `localStorage.setItem('agroverse_token', ${JSON.stringify(login.token)})` });
  await send('Page.navigate', { url: `${base}/farms` });
  await sleep(4000);
  const s2 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, fromSurface: true });
  fs.writeFileSync(path.join(outDir, 'live_farms.jpg'), Buffer.from(s2.result.data, 'base64'));
  console.log('Saved live_farms.jpg');

  ws.close();
} finally {
  proc.kill();
  await sleep(300);
  fs.rmSync(tmp, { recursive: true, force: true });
}
