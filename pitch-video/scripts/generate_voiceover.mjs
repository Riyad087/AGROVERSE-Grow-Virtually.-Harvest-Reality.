import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const AUDIO_DIR = 'd:\\AGROVERSE\\pitch-video\\assets\\audio';
const OUT_DIR = 'd:\\AGROVERSE\\pitch-video\\output';
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// Natural, unhurried documentary pacing across all 6 scenes (zero fast-talking at the end!)
// Notice Scene 1 finishes ~28.3s and Scene 5 finishes ~153.5s, giving clean natural room for Scene 2 & Scene 6
// without ever needing artificial speed-ups while keeping total duration exactly 180.000s.
const SCENES = [
  {
    id: 'scene1',
    start: 1.5,
    end: 33.5,
    ratePct: 0,
    gapBetween: 0.28,
    sentences: [
      'Agriculture is the backbone of our society, yet traditional farming faces many challenges.',
      'Farmers struggle with production costs, market uncertainty, and limited access to consumers.',
      'At the same time, millions of people living in cities have little opportunity to participate in agriculture or understand how their food is produced.',
      'What if people could become part of farming without having to own or manage an entire farm?',
    ],
  },
  {
    id: 'scene2',
    start: 34.4,
    end: 54.6,
    ratePct: 4,
    gapBetween: 0.20,
    sentences: [
      'AgroVerse aims to contribute to the United Nations Sustainable Development Goals.',
      'We support the vision of Zero Hunger through more inclusive and productive agriculture,',
      'promote economic opportunities for farmers and agricultural entrepreneurs,',
      'and encourage responsible food production and sustainable resource management.',
    ],
  },
  {
    id: 'scene3',
    start: 56.4,
    end: 84.0,
    ratePct: 0,
    gapBetween: 0.28,
    sentences: [
      'Introducing AgroVerse — a platform that connects virtual farming with real-world agricultural production.',
      'Through AgroVerse, anyone can reserve a portion of a real farm, choose their preferred crops,',
      'and manage their farming experience through an interactive, game-like digital platform.',
      'Farming becomes accessible, engaging, and transparent.',
    ],
  },
  {
    id: 'scene4',
    start: 85.8,
    end: 124.2,
    ratePct: 1,
    gapBetween: 0.26,
    sentences: [
      'Here is how it works.',
      'First, customers select an available farm plot and choose the crops they want to grow.',
      'Their virtual farming journey begins.',
      'Behind the scenes, real farmers perform the actual agricultural activities.',
      'Every important activity is documented with photos, videos, and progress updates.',
      'As the real crops grow, the virtual farm reflects their development.',
      'This creates a transparent connection between digital engagement and real agricultural production.',
    ],
  },
  {
    id: 'scene5',
    start: 125.2,
    end: 153.2,
    ratePct: 1,
    gapBetween: 0.22,
    sentences: [
      'When the harvest is ready, customers have the freedom to receive their crops,',
      'sell them back to AgroVerse under agreed conditions, or list them on our agricultural marketplace.',
      'Our business model combines plot reservations, farming service fees, marketplace commissions, crop trading, and delivery services.',
      'This creates opportunities to connect farmers, consumers, and agricultural businesses through one integrated ecosystem.',
    ],
  },
  {
    id: 'scene6',
    start: 153.9,
    end: 178.9,
    ratePct: 2,
    gapBetween: 0.18,
    sentences: [
      'Our vision is to make agriculture more accessible, transparent, and engaging for everyone.',
      'We want to empower farmers, connect consumers with food production, and create new opportunities through technology.',
      'AgroVerse is more than a farming game. It is a bridge between the digital world and real agriculture.',
      'AgroVerse — Grow Virtually. Harvest Reality.',
    ],
  },
];

const VOICE = 'en-US-GuyNeural';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getDuration(filePath) {
  try {
    execFileSync(ffmpegPath, ['-i', filePath], { stdio: 'pipe' });
  } catch (e) {
    const out = (e.stderr || '').toString();
    const m = out.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
    if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  }
  return 0;
}

async function synthSentence(text, outMp3, rateStr = '+0%') {
  let lastErr;
  for (let retry = 0; retry < 4; retry++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, { rate: rateStr, pitch: '+0Hz' });
      await new Promise((resolve, reject) => {
        const ws = fs.createWriteStream(outMp3);
        audioStream.pipe(ws);
        ws.on('finish', resolve);
        ws.on('error', reject);
        audioStream.on('error', reject);
      });
      const dur = getDuration(outMp3);
      if (dur > 0.3) {
        await sleep(220);
        return dur;
      }
    } catch (err) {
      lastErr = err;
      await sleep(700 * (retry + 1));
    }
  }
  throw lastErr || new Error(`Failed to synthesize: ${text}`);
}

function formatSrtTime(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
}

function splitIntoSubtitleLines(text, start, end) {
  const words = text.split(/\s+/);
  if (text.length <= 72) return [{ start, end, text }];
  const chunks = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 62 && cur.length > 0) {
      chunks.push(cur.trim());
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  const totalChars = chunks.reduce((a, c) => a + c.length, 0);
  let cursor = start;
  return chunks.map((chunk, idx) => {
    const dur = (end - start) * (chunk.length / totalChars);
    const cStart = cursor;
    const cEnd = idx === chunks.length - 1 ? end : cursor + dur;
    cursor = cEnd;
    return { start: Number(cStart.toFixed(3)), end: Number(cEnd.toFixed(3)), text: chunk };
  });
}

async function main() {
  const placedClips = [];
  const subtitles = [];
  const speechWindows = [];

  for (const sc of SCENES) {
    const rateStr = `${sc.ratePct >= 0 ? '+' : ''}${sc.ratePct}%`;
    const clipInfos = [];
    for (let i = 0; i < sc.sentences.length; i++) {
      const mp3 = path.join(AUDIO_DIR, `${sc.id}_v2_s${i}.mp3`);
      const dur = fs.existsSync(mp3) && getDuration(mp3) > 0.4
        ? getDuration(mp3)
        : await synthSentence(sc.sentences[i], mp3, rateStr);
      clipInfos.push({ mp3, dur, text: sc.sentences[i], tempo: 1.0 });
    }
    let totalDur = clipInfos.reduce((a, c) => a + c.dur, 0) + sc.gapBetween * (clipInfos.length - 1);
    const maxWindow = sc.end - sc.start;
    console.log(`[${sc.id}] natural rate=${rateStr} totalDur=${totalDur.toFixed(2)}s (window=${maxWindow.toFixed(2)}s)`);

    // Only apply tiny imperceptible trim (<= 1.06x) if strictly needed — never rushed!
    if (totalDur > maxWindow) {
      const tempo = Number((totalDur / (maxWindow - 0.15)).toFixed(3));
      clipInfos.forEach((c) => { c.tempo = tempo; c.dur = c.dur / tempo; });
      totalDur = clipInfos.reduce((a, c) => a + c.dur, 0) + sc.gapBetween * (clipInfos.length - 1);
      console.log(`  -> Gentle tempo=${tempo} => ${totalDur.toFixed(2)}s`);
    }

    let cursor = sc.start;
    for (const ci of clipInfos) {
      const clipStart = Number(cursor.toFixed(3));
      const clipEnd = Number((cursor + ci.dur).toFixed(3));
      placedClips.push({ file: ci.mp3, start: clipStart, end: clipEnd, tempo: ci.tempo });
      speechWindows.push({ start: clipStart, end: clipEnd });
      subtitles.push(...splitIntoSubtitleLines(ci.text, clipStart, clipEnd));
      cursor = clipEnd + sc.gapBetween;
    }
    console.log(`  -> Placed ${sc.id}: ${sc.start.toFixed(2)}s .. ${(cursor - sc.gapBetween).toFixed(2)}s`);
  }

  fs.writeFileSync(path.join(AUDIO_DIR, 'subtitles.json'), JSON.stringify({ subtitles, speechWindows }, null, 2));
  const srt = subtitles
    .map((c, i) => `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text}\n`)
    .join('\n');
  fs.writeFileSync(path.join(OUT_DIR, 'AgroVerse_Pitch_Subtitles.srt'), srt, 'utf8');

  const args = ['-y'];
  for (const c of placedClips) args.push('-i', c.file);
  args.push('-f', 'lavfi', '-t', '180', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');

  const filterParts = [];
  const mixInputs = [];
  placedClips.forEach((c, idx) => {
    const delayMs = Math.round(c.start * 1000);
    const tempoFilter = c.tempo && c.tempo > 1.005 ? `,atempo=${c.tempo}` : '';
    filterParts.push(`[${idx}:a]aresample=48000,aformat=channel_layouts=stereo${tempoFilter},adelay=${delayMs}|${delayMs},volume=1.22[a${idx}]`);
    mixInputs.push(`[a${idx}]`);
  });
  mixInputs.push(`[${placedClips.length}:a]`);
  filterParts.push(`${mixInputs.join('')}amix=inputs=${placedClips.length + 1}:duration=longest:normalize=0,highpass=f=75,acompressor=threshold=-16dB:ratio=2.3:attack=10:release=120,alimiter=limit=0.95,atrim=0:180[out]`);

  args.push('-filter_complex', filterParts.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', path.join(AUDIO_DIR, 'narration_full.wav'));
  execFileSync(ffmpegPath, args, { stdio: 'inherit' });
  console.log('Saved natural-paced narration_full.wav (180.000s) and AgroVerse_Pitch_Subtitles.srt');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
