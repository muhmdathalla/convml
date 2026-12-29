import test from 'node:test';
import assert from 'node:assert/strict';
import { master, analyze, rate, wav } from '../public/master.js';

const signal = () =>
  [0, 1].map(() =>
    Float32Array.from({ length: rate }, (_, i) => 0.9 * Math.sin((i * 2 * Math.PI * 440) / rate)),
  );
const settings = {
  noise: 22,
  bass: 2,
  clarity: 2,
  air: 1,
  width: 110,
  roomMix: 24,
  dynamics: 40,
  intensity: 85,
  harmony: 40,
  style: 'Orchestra',
  cleanup: 12,
};
test('No processing at zero intensity', () => {
  assert.deepEqual(master(signal(), { ...settings, intensity: 0 }), signal());
});
test('Master is finite, preserves duration and controls peaks', () => {
  const output = master(signal(), settings);
  const { peak, rms } = analyze(output);
  assert.ok(peak <= -0.999 && rms > -40);
  assert.equal(output[0].length, rate);
  assert.notDeepEqual(output[0], signal()[0]);
  assert.throws(() => master([new Float32Array(100), new Float32Array(100)], settings), /silent/);
});
test('24-bit stereo WAV header and payload', () => {
  const out = wav(signal()),
    view = new DataView(out);
  assert.equal(out.byteLength, 44 + 6 * rate);
  assert.equal(view.getUint32(24, true), rate);
  assert.equal(view.getUint16(34, true), 24);
  assert.equal(view.getUint32(40, true), rate * 6);
});

import { arrange } from '../public/arrange.js';
test('Remake resynthesizes only the source backing and produces distinct versions', () => {
  const other = signal()[0];
  const parts = { other, bass: new Float32Array(rate), drums: new Float32Array(rate) };
  const orchestra = arrange(parts, 'Orchestra');
  const pop = arrange(parts, 'Modern pop');
  assert.equal(orchestra[0].length, other.length);
  assert.notDeepEqual(orchestra, pop);
  assert.notDeepEqual(orchestra[0], other);
  assert.ok(analyze(orchestra).rms > -45);
});
test('Room setting creates an audible decay after an isolated transient', () => {
  const pulse = () =>
    [0, 1].map(() => {
      const x = new Float32Array(rate);
      x[0] = 0.8;
      return x;
    });
  const render = (roomMix) =>
    master(pulse(), { ...settings, intensity: 100, harmony: 0, noise: 0, roomMix })[0];
  const energy = (x) => x.slice(1000).reduce((sum, a) => sum + a * a, 0);
  assert.ok(energy(render(95)) > energy(render(0)) + 0.01);
});
