import { fft, ifft } from './vendor/demucs/fft.js';
export const rate = 44100;
const tau = Math.PI * 2;
const gain = (db) => 10 ** (db / 20);
const db = (x) => 20 * Math.log10(Math.max(x, 1e-6));
export function analyze(channels) {
  let peak = 0,
    power = 0,
    clipped = 0;
  const bins = new Float32Array(480);
  for (const samples of channels) {
    for (let i = 0; i < samples.length; i++) {
      const x = Math.abs(samples[i]),
        bin = Math.floor((i * 480) / samples.length);
      if (!Number.isFinite(x)) throw Error('Invalid audio samples.');
      if (x >= 0.9999) clipped++;
      peak = Math.max(peak, x);
      power += x * x;
      bins[bin] = Math.max(bins[bin], x);
    }
  }
  return {
    peak: db(peak),
    rms: db(Math.sqrt(power / (channels.length * channels[0].length))),
    clipped,
    bins,
  };
}

// Overlap-add with complementary windows. Estimate each noise band from quiet frames.
function reduceNoise(x, amount) {
  if (!amount) return;
  const n = 2048,
    hop = n / 2;
  const win = Float32Array.from({ length: n }, (_, i) => Math.sin((Math.PI * i) / n));
  const re = new Float32Array(n),
    im = new Float32Array(n),
    block = new Float32Array(n),
    scratch = new Float32Array(n);
  const result = new Float32Array(x.length);
  function frame(offset) {
    for (let i = 0; i < n; i++) block[i] = (x[offset + i] || 0) * win[i];
    fft(re, im, block, n);
  }
  const samples = Array.from({ length: hop + 1 }, () => []);
  for (let j = 0; j < 48; j++) {
    frame(Math.floor((j * Math.max(0, x.length - n)) / 47));
    for (let k = 0; k <= hop; k++) samples[k].push(Math.hypot(re[k], im[k]));
  }
  const floor = samples.map((row) => Math.min(0.22, row.sort((a, b) => a - b)[6] * 2));
  const last = new Float32Array(hop + 1).fill(1);
  for (let at = -hop; at < x.length; at += hop) {
    frame(at);
    for (let k = 0; k <= hop; k++) {
      const strength = Math.min(1, floor[k] / (Math.hypot(re[k], im[k]) + 1e-9));
      const g = (last[k] = 0.55 * last[k] + 0.45 * (1 - amount * 0.88 * strength));
      re[k] *= g;
      im[k] *= g;
      if (k > 0 && k < hop) {
        re[n - k] = re[k];
        im[n - k] = -im[k];
      }
    }
    ifft(block, scratch, re, im, n);
    for (let i = Math.max(-at, 0); i < n && at + i < x.length; i++) result[at + i] += block[i] * win[i];
  }
  x.set(result);
}

// Track strong local spectral peaks, preserving their timing. No fixed chord sequence.
function layer(left, right, style, mix) {
  if (!mix) return;
  const n = 8192,
    hop = 2048;
  const block = new Float32Array(n),
    re = new Float32Array(n),
    im = new Float32Array(n),
    mag = new Float32Array(260);
  const win = Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / n));
  const voices = new Map();
  const dry = new Float32Array(left.length);
  for (let j = 0; j < dry.length; j++) dry[j] = (left[j] + right[j]) * 0.5;
  const strings = style === 'Orchestra' || style === 'Dream pop';
  const guitar = style === 'Acoustic' || style === 'Stripped';
  const wave = Float32Array.from({ length: 4096 }, (_, i) => {
    const t = (tau * i) / 4096;
    return strings
      ? Math.sin(t) +
          0.32 * Math.sin(2 * t) +
          0.23 * Math.sin(3 * t) +
          0.12 * Math.sin(5 * t) +
          0.08 * Math.sin(7 * t)
      : guitar
        ? Math.sin(t) + 0.45 * Math.sin(2 * t) + 0.12 * Math.sin(4 * t)
        : Math.sin(t) + 0.18 * Math.sin(3 * t);
  });
  for (let start = 0; start < left.length; start += hop) {
    for (let i = 0; i < n; i++) {
      const j = start + i - n / 2;
      block[i] = (dry[j] || 0) * win[i];
    }
    fft(re, im, block, n);
    for (let i = 0; i < mag.length; i++) mag[i] = (Math.hypot(re[i], im[i]) * 4) / n;
    const peaks = [];
    for (let i = 12; i < (strings ? 180 : 95); i++) {
      if (mag[i] > 0.004 && mag[i] > mag[i - 1] && mag[i] > mag[i + 1]) {
        const delta = (0.5 * (mag[i - 1] - mag[i + 1])) / (mag[i - 1] - 2 * mag[i] + mag[i + 1]);
        peaks.push({ freq: ((i + delta) * rate) / n, level: mag[i] });
      }
    }
    peaks.sort((a, b) => b.level - a.level);
    for (const v of voices.values()) v.target = 0;
    for (const { freq, level } of peaks.slice(0, strings ? 4 : 2)) {
      const note = Math.round(12 * Math.log2(freq / 440));
      if (!voices.has(note)) voices.set(note, { phase: 0, phase2: 0, amp: 0, step: 0, target: 0 });
      const v = voices.get(note);
      v.target = level * mix * 0.55;
      v.step = ((4096 * freq) / rate) * (!strings && !guitar && freq > 145 ? 0.5 : 1);
    }
    for (const [key, v] of voices) {
      const slope = ((v.target - v.amp) * (strings ? 0.3 : 0.85)) / hop;
      for (let i = start; i < Math.min(start + hop, left.length); i++) {
        v.amp += slope;
        v.phase = (v.phase + v.step) % 4096;
        v.phase2 = (v.phase2 + v.step * (strings ? 1.0025 : 1)) % 4096;
        left[i] += wave[v.phase | 0] * v.amp;
        right[i] += wave[v.phase2 | 0] * v.amp;
      }
      if (!v.target && v.amp < 0.0001) voices.delete(key);
    }
  }
}
function filter(x, hz, q, boost, highpass = false) {
  if (!highpass && !boost) return;
  const w = (tau * hz) / rate,
    c = Math.cos(w),
    alpha = Math.sin(w) / (2 * q),
    a = gain(boost / 2);
  const inv = 1 / (1 + alpha / a);
  const b0 = (highpass ? (1 + c) / 2 : 1 + alpha * a) * inv;
  const b1 = (highpass ? -1 - c : -2 * c) * inv;
  const b2 = (highpass ? (1 + c) / 2 : 1 - alpha * a) * inv;
  const a1 = -2 * c * inv,
    a2 = (1 - alpha / a) * inv;
  let z1 = 0,
    z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = x[i] * b0 + z1;
    z1 = x[i] * b1 - a1 * y + z2;
    z2 = x[i] * b2 - a2 * y;
    x[i] = y;
  }
}
// Damped feedback delay lines with decorrelated prime lengths.
function room(x, wet, side) {
  if (!wet) return;
  const lines = [1201, 1559, 1789, 1999, 2281, 2539].map((n) => new Float32Array(n + side * 53));
  const state = new Float32Array(lines.length);
  for (let i = 0; i < x.length; i++) {
    let total = 0;
    for (let k = 0; k < lines.length; k++) {
      const line = lines[k],
        p = i % line.length;
      state[k] += 0.63 * (line[p] - state[k]);
      total += state[k];
      line[p] = x[i] + state[k] * (0.63 + 0.26 * wet);
    }
    x[i] = x[i] * (1 - 0.68 * wet) + Math.pow(wet, 0.8) * total * 0.43;
  }
}
export function master(channels, settings, report = () => {}) {
  const [l, r] = channels;
  const { noise, bass, clarity, air, width, roomMix, dynamics, intensity, style, harmony } = settings;
  const amount = intensity / 100;
  const input = analyze(channels);
  if (input.peak <= -110) throw Error('This file is silent.');
  if (!amount) return channels;
  report('Reducing background noise');
  for (const x of channels) reduceNoise(x, (noise * amount) / 100);
  report('Shaping tone and harmonic layers');
  layer(l, r, style, (harmony * amount) / 100);
  for (const x of channels) {
    filter(x, 28, 0.707, 0, true);
    filter(x, 100, 0.75, bass * amount);
    filter(x, 60, 0.72, bass * 0.45 * amount);
    filter(x, 320, 0.9, -clarity * 0.35 * amount);
    filter(x, 3000, 0.8, clarity * amount);
    filter(x, 11000, 0.65, air * amount);
  }
  const spread = 1 + (width / 100 - 1) * amount;
  let env = 0,
    tail = 0,
    gate = 1;
  for (let i = 0; i < l.length; i++) {
    const m = (l[i] + r[i]) * 0.5,
      s = (l[i] - r[i]) * 0.5 * spread;
    const level = Math.max(Math.abs(l[i]), Math.abs(r[i]));
    env += (level - env) * (level > env ? 0.003 : 0.00018);
    // Gentle linked expansion below the recent peak attenuates decaying room tails.
    tail = Math.max(env, tail * 0.99994);
    const low = Math.max(0, 1 - env / (tail * 0.19 + 1e-8));
    const target = 1 - (low * 0.72 * (settings.cleanup || 0) * amount) / 100;
    gate += (target - gate) * (target > gate ? 0.015 : 0.00038);
    const g = gate * (env > 0.21 ? (0.21 / env) ** (dynamics * 0.007 * amount) : 1);
    l[i] = (m + s) * g;
    r[i] = (m - s) * g;
  }
  report('Balancing ambience and output level');
  channels.forEach((x, i) => room(x, (roomMix * amount) / 100, i));
  const stats = analyze(channels);
  const scale = gain(Math.min(12, Math.max(-8, -16 - stats.rms), 1 - stats.peak) * amount);
  const ceiling = gain(-1);
  for (const x of channels)
    for (let i = 0; i < x.length; i++) {
      let v = x[i] * scale;
      if (Math.abs(v) > 0.72)
        v = Math.sign(v) * (0.72 + (ceiling - 0.72) * Math.tanh((Math.abs(v) - 0.72) / (ceiling - 0.72)));
      x[i] = v;
    }
  return channels;
}
export function wav([l, r]) {
  const buffer = new ArrayBuffer(44 + l.length * 6),
    v = new DataView(buffer);
  const label = (p, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i));
  };
  label(0, 'RIFF');
  v.setUint32(4, buffer.byteLength - 8, true);
  label(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 6, true);
  v.setUint16(32, 6, true);
  v.setUint16(34, 24, true);
  label(36, 'data');
  v.setUint32(40, buffer.byteLength - 44, true);
  let p = 44;
  for (let i = 0; i < l.length; i++)
    for (let j = 0; j < 2; j++) {
      const value = Math.round(Math.min(1, Math.max(-1, j ? r[i] : l[i])) * 8388607);
      v.setUint8(p++, value);
      v.setUint8(p++, value >> 8);
      v.setUint8(p++, value >> 16);
    }
  return buffer;
}
