import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = 'd:\\AGROVERSE\\pitch-video';
const PREV_DIR = path.join(ROOT, 'output', 'previews');
fs.mkdirSync(PREV_DIR, { recursive: true });
const { subtitles } = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'audio', 'subtitles.json'), 'utf8'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = (req.url || '/').split('?')[0].replace(/^\/+/, '') || 'stage/index.html';
  const full = path.join(ROOT, rel);
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } else { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'av-prev-'));
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--no-sandbox', '--hide-scrollbars', '--window-size=1920,1080', '--force-device-scale-factor=1',
  '--remote-debugging-port=9245', `--user-data-dir=${tmp}`, 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

try {
  let targets;
  for (let i = 0; i < 25; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9245/json')).json(); if (targets.length) break; } catch {}
    await sleep(250);
  }
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = id++;
    const fn = e => { const d = JSON.parse(e.data); if (d.id === mid) { ws.removeEventListener('message', fn); d.error ? reject(d.error) : resolve(d.result); } };
    ws.addEventListener('message', fn);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/stage/index.html` });
  await sleep(2200);
  const imgCheck = await send('Runtime.evaluate', {
    awaitPromise: true,
    expression: `(async () => { await document.fonts.ready; const imgs = Array.from(document.querySelectorAll('img')); await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; }))); return JSON.stringify(imgs.map(i => [i.id, i.naturalWidth, i.naturalHeight])); })()`,
  });
  console.log('IMAGES:', imgCheck.result?.value);
  await send('Runtime.evaluate', { expression: `window.setSubtitles(${JSON.stringify(subtitles)});` });

  const points = [
    ['p1_scene1_problem', 14.0],
    ['p2_scene2_sdgs', 45.0],
    ['p3_scene3_product', 70.0],
    ['p4_scene4_splitscreen', 115.5],
    ['p5_scene5_business', 149.5],
    ['p6_scene6_endscreen', 175.5],
  ];
  for (const [name, t] of points) {
    await send('Runtime.evaluate', { expression: `window.renderAt(${t});` });
    await sleep(60);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88, fromSurface: true });
    fs.writeFileSync(path.join(PREV_DIR, `${name}.jpg`), Buffer.from(data, 'base64'));
    console.log('Captured', name, 'at t=' + t);
  }
  ws.close();
} finally {
  chrome.kill();
  server.close();
  await sleep(300);
  fs.rmSync(tmp, { recursive: true, force: true });
}
