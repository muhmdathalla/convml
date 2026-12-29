// Revoice the user's separated parts at their original timestamps.
// Only measured pitches and detected drum attacks trigger voices.
import { fft } from './vendor/demucs/fft.js';
const sr = 44100,
  tau = Math.PI * 2;
const colors = {
  Orchestra: [0.88, 0.42, 0.25, 0.18, 0.15, 0.12, 0.08, 0.07],
  'Modern pop': [1, 0.13, 0.31, 0.02, 0.14],
  Acoustic: [1, 0.52, 0.29, 0.13, 0.055],
  'Live session': [1, 0.41, 0.18, 0.13, 0.09],
  'Dream pop': [1, 0.29, 0.17, 0.08],
  Rock: [1, 0.4, 0.48, 0.32, 0.31, 0.17, 0.13],
  Stripped: [1, 0.23, 0.08],
};
function instrument(input, out, style, bass) {
  const n = 8192,
    hop = 2048;
  const block = new Float32Array(n),
    re = block.slice(),
    im = block.slice(),
    mag = new Float32Array(300);
  const win = Float32Array.from(block, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / n));
  const strings = style === 'Orchestra' || style === 'Dream pop';
  const harmonics = bass && !strings ? [1, 0.35, 0.15] : colors[style];
  const wave = Float32Array.from({ length: 4096 }, (_, i) =>
    harmonics.reduce((sum, a, h) => sum + a * Math.sin(((h + 1) * tau * i) / 4096), 0),
  );
  const voices = new Map();
  for (let start = 0; start < input.length; start += hop) {
    for (let j = 0; j < n; j++) block[j] = (input[start + j - n / 2] || 0) * win[j];
    fft(re, im, block, n);
    for (let j = 0; j < mag.length; j++) mag[j] = (Math.hypot(re[j], im[j]) * 4) / n;
    const peaks = [];
    for (let j = bass ? 6 : 18; j < (bass ? 45 : 298); j++) {
      const v = mag[j];
      if (v < 0.00045 || v <= mag[j - 1] || v <= mag[j + 1]) continue;
      const delta = (0.5 * (mag[j - 1] - mag[j + 1])) / (mag[j - 1] - 2 * v + mag[j + 1]);
      peaks.push({ hz: ((j + delta) * sr) / n, v });
    }
    peaks.sort((a, b) => b.v - a.v);
    for (const voice of voices.values()) voice.target = 0;
    for (const { hz, v } of peaks.slice(0, bass ? 1 : 6)) {
      const key = Math.round(12 * Math.log2(hz / 440));
      if (!voices.has(key)) voices.set(key, { p: 0, q: 0, a: 0, age: 0 });
      const voice = voices.get(key);
      voice.step = (hz * 4096) / sr;
      voice.target = v;
    }
    for (const [key, v] of voices) {
      const step = ((v.target - v.a) * (strings ? 0.34 : 0.84)) / hop;
      const pluck = ['Acoustic', 'Stripped', 'Live session'].includes(style);
      const pan = bass ? 0 : Math.sin(key) * 0.28;
      for (let i = start; i < Math.min(start + hop, input.length); i++) {
        v.a += step;
        v.p = (v.p + v.step) % 4096;
        v.q = (v.q + v.step * (strings ? 1.003 : 1.0006)) % 4096;
        const a = v.a * (pluck ? 0.48 + 0.92 * Math.exp(-v.age / 9200) : 1);
        v.age++;
        out[0][i] += wave[v.p | 0] * a * (1 - pan);
        out[1][i] += wave[v.q | 0] * a * (1 + pan);
      }
      if (!v.target && v.a < 0.00005) voices.delete(key);
    }
  }
}
function percussion(input, out, style) {
  if (style === 'Stripped') return;
  let env = 0,
    slow = 0,
    low = 0,
    last = -4000,
    seed = 123;
  const orchestral = style === 'Orchestra';
  for (let i = 0; i < input.length; i++) {
    low += 0.03 * (input[i] - low);
    env += 0.09 * (Math.abs(input[i]) - env);
    slow += 0.0005 * (env - slow);
    if (i - last < 3200 || env < Math.max(0.006, slow * 3)) continue;
    last = i;
    let power = 0,
      body = 0;
    for (let j = i; j < Math.min(i + 1100, input.length); j++) {
      low += 0.03 * (input[j] - low);
      body += low * low;
      power += input[j] ** 2;
    }
    const kick = body > power * 0.38;
    const freq = orchestral ? 84 : kick ? 54 : 175;
    const length = orchestral ? 0.72 : style === 'Acoustic' ? 0.125 : kick ? 0.3 : 0.21;
    const amp = Math.min(0.55, Math.sqrt(power / 1100) * 2.7) * (style === 'Dream pop' ? 0.5 : 1);
    for (let j = 0; j < length * sr && i + j < input.length; j++) {
      const t = j / sr;
      seed = (1664525 * seed + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      const tone = Math.sin(tau * (freq * t + (kick ? 1.25 : 0.32) * (1 - Math.exp(-t * 95))));
      const sample =
        amp *
        Math.exp((-5 * t) / length) *
        (kick ? tone : orchestral ? 0.75 * tone + 0.25 * noise : 0.3 * tone + 0.7 * noise);
      out[0][i + j] += sample;
      out[1][i + j] += sample;
    }
  }
}
export function arrange(parts, style, report = () => {}) {
  if (!Object.hasOwn(colors, style)) throw Error('Select a remake style.');
  const out = [new Float32Array(parts.other.length), new Float32Array(parts.other.length)];
  report('Rebuilding accompaniment · ' + style);
  instrument(parts.other, out, style, false);
  if (style !== 'Stripped') instrument(parts.bass, out, style, true);
  percussion(parts.drums, out, style);
  let before = 0,
    after = 0;
  for (let i = 0; i < parts.other.length; i++) {
    before += parts.other[i] ** 2 + (style === 'Stripped' ? 0 : parts.bass[i] ** 2 + parts.drums[i] ** 2);
    after += out[0][i] ** 2 + out[1][i] ** 2;
  }
  if (before < 1e-8 || after < 1e-8)
    throw Error('No usable backing detected. Check the instrument levels or use Remaster.');
  const trim = Math.min(4, Math.sqrt((2 * before) / after));
  for (const x of out) for (let i = 0; i < x.length; i++) x[i] *= trim;
  return out;
}
