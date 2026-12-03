import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = 'd:\\AGROVERSE\\pitch-video';
const OUT_MP4 = path.join(ROOT, 'output', 'AgroVerse_Pitch_Video_1080p.mp4');
const MASTER_AUDIO = path.join(ROOT, 'assets', 'audio', 'master_audio.wav');
const SUBS_JSON = path.join(ROOT, 'assets', 'audio', 'subtitles.json');
const FPS = 30;
const DURATION = 180;
const TOTAL_FRAMES = FPS * DURATION; // 5400 exact frames

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'stage/index.html' : cleanUrl.replace(/^\/+/, '');
      const fullPath = path.join(ROOT, rel);
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(fullPath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!fs.existsSync(MASTER_AUDIO)) throw new Error(`Missing master audio: ${MASTER_AUDIO}`);
  const { subtitles } = JSON.parse(fs.readFileSync(SUBS_JSON, 'utf8'));
  const { server, port } = await startStaticServer();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'av-render-'));
  const debugPort = 9244;

  const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${tmpDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    let targets = null;
    for (let i = 0; i < 30; i++) {
      try {
        targets = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
        if (targets.length) break;
      } catch {}
      await sleep(250);
    }
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));

    let msgId = 1;
    const pending = new Map();
    ws.addEventListener('message', (e) => {
      const d = JSON.parse(e.data);
      if (d.id && pending.has(d.id)) {
        const { resolve, reject } = pending.get(d.id);
        pending.delete(d.id);
        if (d.error) reject(new Error(d.error.message));
        else resolve(d.result);
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/stage/index.html` });
    await sleep(2500);

    // Wait for all images & fonts to finish loading
    await send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `(async () => {
        await document.fonts.ready;
        const imgs = Array.from(document.querySelectorAll('img'));
        await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; })));
        return imgs.map(i => ({ id: i.id, w: i.naturalWidth, h: i.naturalHeight }));
      })()`,
    });

    // Inject synced subtitles
    await send('Runtime.evaluate', {
      expression: `window.setSubtitles(${JSON.stringify(subtitles)}); window.renderAt(0);`,
    });

    // Launch FFmpeg reading near-lossless JPEG-99 frames piped to stdin + mastering audio (High-bitrate CRF 15 Full HD)
    const ff = spawn(ffmpegPath, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-i', MASTER_AUDIO,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '15',
      '-pix_fmt', 'yuv420p',
      '-profile:v', 'high',
      '-level:v', '4.2',
      '-r', String(FPS),
      '-c:a', 'aac',
      '-b:a', '256k',
      '-ar', '48000',
      '-movflags', '+faststart',
      '-t', '180',
      OUT_MP4,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });

    const startTime = Date.now();
    for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
      const t = frame / FPS;
      await send('Runtime.evaluate', { expression: `window.renderAt(${t.toFixed(4)});` });
      const { data } = await send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 99,
        fromSurface: true,
      });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
      if (frame % 300 === 0 || frame === TOTAL_FRAMES - 1) {
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        const pct = (((frame + 1) / TOTAL_FRAMES) * 100).toFixed(1);
        console.log(`Rendered frame ${frame + 1}/${TOTAL_FRAMES} (${pct}%) t=${t.toFixed(1)}s elapsed=${elapsed}s`);
      }
    }

    ff.stdin.end();
    await new Promise((resolve, reject) => {
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited with code ${code}`))));
    });
    ws.close();
    console.log('SUCCESS! Rendered:', OUT_MP4);
  } finally {
    chrome.kill();
    server.close();
    await sleep(400);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
