import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const AUDIO_DIR = 'd:\\AGROVERSE\\pitch-video\\assets\\audio';
const SR = 48000;
const DURATION = 180;
const N = SR * DURATION;

// MIDI note to Hz
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Scene-synced musical chord progression (D Major / B minor — warm organic AgriTech score)
// 104 BPM => 1 beat = 0.57692s, 1 bar (4 beats) = 2.3077s, ~78 bars total in 180s
const BPM = 104;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

const CHORDS = {
  // Reflective, emotional (Scene 1: 0-35s)
  s1: [
    [47, 54, 59, 62, 66], // Bm9
    [43, 50, 55, 59, 66], // Gmaj7
    [50, 57, 62, 64, 66], // Dadd9
    [45, 52, 57, 61, 64], // A
  ],
  // Hopeful global vision (Scene 2: 35-55s)
  s2: [
    [43, 50, 55, 59, 66], // Gmaj7
    [45, 52, 57, 61, 64], // A
    [47, 54, 59, 62, 66], // Bm7
    [50, 54, 57, 62, 66], // D/F#
  ],
  // Uplifting brand reveal & flow (Scenes 3-5: 55-160s)
  s3: [
    [50, 57, 62, 66, 69], // Dmaj9
    [49, 57, 61, 64, 69], // A/C#
    [47, 54, 59, 62, 66], // Bm7
    [43, 50, 55, 59, 66], // Gmaj7
  ],
  // Soaring inspiring finale (Scene 6: 160-180s)
  s6: [
    [43, 50, 55, 59, 66], // Gmaj7
    [45, 52, 57, 61, 66], // A6
    [47, 54, 59, 62, 66], // Bm7
    [50, 57, 62, 66, 73], // Dmaj9
  ],
};

function getSceneProfile(t) {
  if (t < 35) return { bank: CHORDS.s1, energy: 0.45, pulse: 0.0, arp: 0.22 };
  if (t < 55) return { bank: CHORDS.s2, energy: 0.62, pulse: 0.15, arp: 0.42 };
  if (t < 85) return { bank: CHORDS.s3, energy: 0.80, pulse: 0.45, arp: 0.62 };
  if (t < 125) return { bank: CHORDS.s3, energy: 0.86, pulse: 0.65, arp: 0.72 };
  if (t < 160) return { bank: CHORDS.s3, energy: 0.88, pulse: 0.58, arp: 0.68 };
  return { bank: CHORDS.s6, energy: 0.95, pulse: 0.35, arp: 0.55 };
}

console.log('Synthesizing 180s stereo inspirational tech-documentary soundtrack (48kHz)...');
const left = new Float32Array(N);
const right = new Float32Array(N);

// Load speech windows for smooth broadcast sidechain ducking
const subFile = path.join(AUDIO_DIR, 'subtitles.json');
const speechWindows = fs.existsSync(subFile) ? JSON.parse(fs.readFileSync(subFile, 'utf8')).speechWindows : [];

// Precompute smooth ducking envelope (0.28 during voice, 0.78 during pauses/transitions)
const duckEnv = new Float32Array(N);
for (let i = 0; i < N; i++) {
  const t = i / SR;
  let speaking = false;
  for (let w = 0; w < speechWindows.length; w++) {
    if (t >= speechWindows[w].start - 0.18 && t <= speechWindows[w].end + 0.22) {
      speaking = true;
      break;
    }
  }
  duckEnv[i] = speaking ? 0.24 : 0.72;
}
// One-pole lowpass smooth on duckEnv (~220ms glide)
let envState = 0.72;
const envCoeff = 1 - Math.exp(-1 / (SR * 0.22));
for (let i = 0; i < N; i++) {
  envState += (duckEnv[i] - envState) * envCoeff;
  duckEnv[i] = envState;
}

// 1. Warm evolving pad chords per bar (with gentle overlap crossfade)
const totalBars = Math.ceil(DURATION / BAR);
for (let b = 0; b < totalBars; b++) {
  const barStart = b * BAR;
  const prof = getSceneProfile(barStart);
  const chord = prof.bank[b % prof.bank.length];
  const segLen = Math.min(BAR + 0.45, DURATION - barStart);
  const startIdx = Math.floor(barStart * SR);
  const endIdx = Math.min(N, Math.floor((barStart + segLen) * SR));

  for (let nIdx = 0; nIdx < chord.length; nIdx++) {
    const freq = mtof(chord[nIdx]);
    const pan = 0.5 + (nIdx - 2) * 0.14;
    const gL = Math.cos(pan * Math.PI * 0.5);
    const gR = Math.sin(pan * Math.PI * 0.5);
    const amp = (nIdx === 0 ? 0.10 : 0.055) * prof.energy;
    const detune = 1 + (nIdx % 2 === 0 ? 0.0016 : -0.0016);

    for (let i = startIdx; i < endIdx; i++) {
      const lt = (i - startIdx) / SR;
      const att = Math.min(1, lt / 0.55);
      const rel = Math.min(1, (segLen - lt) / 0.55);
      const env = att * rel;
      const w1 = Math.sin(2 * Math.PI * freq * lt);
      const w2 = Math.sin(2 * Math.PI * freq * detune * lt) * 0.6;
      const w3 = Math.sin(2 * Math.PI * freq * 2 * lt) * 0.14;
      const s = (w1 + w2 + w3) * amp * env;
      left[i] += s * gL;
      right[i] += s * gR;
    }
  }

  // 2. Gentle warm felt-piano / marimba arpeggio on eighth notes
  const arpPattern = [0, 2, 3, 4, 2, 4, 3, 2];
  for (let step = 0; step < 8; step++) {
    const nt = barStart + step * (BEAT * 0.5);
    if (nt >= DURATION - 3.5) break;
    const noteMidi = chord[arpPattern[step] % chord.length] + (step % 4 === 3 ? 12 : 0);
    const freq = mtof(noteMidi);
    const sIdx = Math.floor(nt * SR);
    const dur = 0.95;
    const eIdx = Math.min(N, Math.floor((nt + dur) * SR));
    const amp = 0.075 * prof.arp;
    const pan = 0.35 + (step % 2) * 0.3;
    const gL = Math.cos(pan * Math.PI * 0.5);
    const gR = Math.sin(pan * Math.PI * 0.5);

    for (let i = sIdx; i < eIdx; i++) {
      const lt = (i - sIdx) / SR;
      const env = Math.min(1, lt / 0.012) * Math.exp(-lt * 4.2);
      const s = (Math.sin(2 * Math.PI * freq * lt) + 0.25 * Math.sin(4 * Math.PI * freq * lt) * Math.exp(-lt * 8)) * amp * env;
      left[i] += s * gL;
      right[i] += s * gR;
    }
  }

  // 3. Subtle modern soft pulse kick on beats 1 & 3 (Scenes 2-6)
  if (prof.pulse > 0.05 && barStart < DURATION - 5.0) {
    for (const beatOff of [0, 2]) {
      const kt = barStart + beatOff * BEAT;
      const sIdx = Math.floor(kt * SR);
      const eIdx = Math.min(N, Math.floor((kt + 0.22) * SR));
      for (let i = sIdx; i < eIdx; i++) {
        const lt = (i - sIdx) / SR;
        const f = 54 + 58 * Math.exp(-lt * 28);
        const s = Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt * 16) * 0.11 * prof.pulse;
        left[i] += s;
        right[i] += s;
      }
    }
  }
}

// 4. Subtle inspirational shimmer swells at key scene transitions (35s, 55s, 85s, 125s, 160s)
for (const sw of [35, 55, 85, 125, 160]) {
  const sIdx = Math.max(0, Math.floor((sw - 1.5) * SR));
  const eIdx = Math.min(N, Math.floor((sw + 2.2) * SR));
  const chord = [62, 66, 69, 74];
  for (const m of chord) {
    const f = mtof(m);
    for (let i = sIdx; i < eIdx; i++) {
      const lt = (i - sIdx) / SR;
      const peak = Math.sin(Math.PI * (lt / 3.7));
      const s = Math.sin(2 * Math.PI * f * lt) * peak * peak * 0.022;
      left[i] += s;
      right[i] += s;
    }
  }
}

// Apply ducking, smooth fade-in (2.0s) and cinematic fade-out (3.5s) + soft clip
const pcm = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fadeIn = Math.min(1, t / 2.0);
  const fadeOut = Math.min(1, (DURATION - t) / 3.5);
  const gain = fadeIn * fadeOut * duckEnv[i];
  const l = Math.tanh(left[i] * gain * 1.15);
  const r = Math.tanh(right[i] * gain * 1.15);
  pcm.writeInt16LE(Math.round(l * 32767), i * 4);
  pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
}

// Write WAV header + PCM
const musicWav = path.join(AUDIO_DIR, 'music_bed.wav');
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(musicWav, Buffer.concat([header, pcm]));
console.log('Saved music_bed.wav (180.000s, 48kHz stereo)');

// Mix narration_full.wav + music_bed.wav into final master_audio.wav
const narrWav = path.join(AUDIO_DIR, 'narration_full.wav');
const masterWav = path.join(AUDIO_DIR, 'master_audio.wav');
if (fs.existsSync(narrWav)) {
  execFileSync(ffmpegPath, [
    '-y',
    '-i', narrWav,
    '-i', musicWav,
    '-filter_complex', '[0:a]volume=1.08[v];[1:a]aecho=0.8:0.88:45:0.18,volume=0.82[m];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.96,atrim=0:180[out]',
    '-map', '[out]',
    '-ar', '48000',
    '-ac', '2',
    '-c:a', 'pcm_s16le',
    masterWav,
  ], { stdio: 'inherit' });
  console.log('Saved master_audio.wav (180.000s)');
}
