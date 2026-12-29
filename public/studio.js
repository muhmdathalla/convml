import { rate } from './master.js';
const $ = (id) => document.getElementById(id);
const status = (s) => ($('studioStatus').textContent = s);
const keys = {
  intensity: ['Intensity', 0, 100, '%'],
  noise: ['Noise reduction', 0, 100, '%'],
  bass: ['Bass', -6, 6, ' dB'],
  clarity: ['Vocal presence', -6, 6, ' dB'],
  air: ['Air', -6, 6, ' dB'],
  width: ['Stereo width', 50, 145, '%'],
  dynamics: ['Compression', 0, 100, '%'],
  roomMix: ['Room reverb', 0, 100, '%'],
  harmony: ['Instrument layer', 0, 100, '%'],
  cleanup: ['Quiet tail reduction', 0, 100, '%'],
};
const presets = {
  'Original+': [[80, 24, 1, 2, 1, 103, 34, 0, 0], 'Gentle cleanup and clarity. No extra instruments.'],
  'Modern pop': [[90, 20, 3, 2, 2, 110, 65, 9, 28], 'A tighter low end and a pitch-following synth layer.'],
  Orchestra: [
    [85, 20, 1, 1, 1, 119, 25, 46, 68],
    'A string-like synth follows dominant notes in the recording, with a wider room.',
  ],
  Acoustic: [[80, 18, 0, 2, 2, 100, 22, 14, 24], 'A plucked tone doubles the strongest notes.'],
  'Live session': [[75, 12, 1, 1, 1, 118, 20, 33, 0], 'Room reflections with room for louder transients.'],
  'Dream pop': [[85, 16, 2, 0, 2, 130, 45, 56, 46], 'Wide, sustained harmonics and a longer reverb tail.'],
  Rock: [[90, 14, 2, 3, 0, 112, 64, 10, 0], 'More midrange bite and controlled dynamics.'],
  Stripped: [
    [70, 30, -1, 2, 0, 90, 18, 4, 0],
    'Narrow and dry. Use the AI mixer to reduce backing instruments.',
  ],
};
let style = 'Original+',
  original,
  mastered,
  stems,
  ctx,
  source,
  active,
  offset = 0,
  started = 0,
  frame,
  worker,
  cancel,
  busy = false,
  url,
  base;
const knobs = {},
  levels = {};
const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function sync() {
  $('autoMaster').disabled = $('renderTrack').disabled = $('split').disabled = !original || busy;
  $('trackFile').disabled = busy;
  $('stopWork').hidden = !busy;
  $('exportTrack').disabled = !mastered || busy;
  $('audioFormat').disabled = busy;
  $('dry').disabled = $('playTrack').disabled = $('seek').disabled = !original;
  $('wet').disabled = !mastered;
  $('dry').setAttribute('aria-pressed', active === original);
  $('wet').setAttribute('aria-pressed', !!mastered && active === mastered);
  for (const el of document.querySelectorAll(
    '#knobs input,#presets button,#stems :is(input,button),#resetMaster',
  ))
    el.disabled = busy;
}
function clearSave() {
  if (url) URL.revokeObjectURL(url);
  url = null;
  $('audioSave').replaceChildren();
}
function changed() {
  if (mastered && active === mastered) switchTo(original);
  mastered = null;
  clearSave();
  sync();
  if (original) status('Settings changed · render to hear the new version.');
}
function slider(target, [title, min, max, unit], value) {
  const label = document.createElement('label'),
    input = document.createElement('input'),
    out = document.createElement('output');
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.value = value;
  label.append(title, out, input);
  $(target).append(label);
  out.textContent = value + unit;
  input.oninput = () => {
    out.textContent = input.value + unit;
    changed();
  };
  return input;
}
for (const [key, options] of Object.entries(keys)) knobs[key] = slider('knobs', options, 0);
function apply(name) {
  style = name;
  Object.values(knobs).forEach((el, i) => {
    el.value = presets[name][0][i] ?? 0;
    el.previousElementSibling.textContent = el.value + Object.values(keys)[i][3];
  });
  for (const b of $('presets').children) b.setAttribute('aria-pressed', b.textContent === name);
  $('paletteNote').textContent = presets[name][1] + ' These are mix variations, not full re-recordings.';
  changed();
}
for (const name of Object.keys(presets)) {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => apply(name);
  $('presets').append(b);
}
$('matchLevel').onchange = () => {
  if (source) switchTo(active);
};
$('autoMaster').onclick = () => {
  const { peak, rms, clipped, bins } = original.stats;
  const crest = peak - rms;
  const quiet = [...bins].sort((a, b) => a - b)[24];
  apply('Original+');
  const adjusted = {
    noise: quiet > 0.0005 && quiet < 0.03 ? 38 : 12,
    dynamics: crest < 9 ? 8 : crest > 17 ? 48 : 28,
    air: clipped ? 0 : 1,
    clarity: clipped ? 1 : 2,
    cleanup: quiet < 0.018 ? 22 : 5,
  };
  for (const [key, value] of Object.entries(adjusted)) {
    knobs[key].value = value;
    knobs[key].oninput();
  }
  status('Adapted to peak level, dynamics and quieter passages. Render to compare.');
};
$('resetMaster').onclick = () => apply(style);
apply(style);
function plot() {
  const canvas = $('scope'),
    c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const bins = active?.stats.bins;
  const t = source ? Math.min(active.buffer.duration, ctx.currentTime - started) : offset;
  const percent = active ? t / active.buffer.duration : 0;
  c.clearRect(0, 0, w, h);
  const fill = c.createLinearGradient(0, 0, w, 0);
  fill.addColorStop(0, '#ffa574');
  fill.addColorStop(0.56, '#ff397e');
  fill.addColorStop(1, '#c085ff');
  const top = bins ? Math.max(...bins, 0.02) : 1;
  for (let i = 0; i < 240; i++) {
    const a = bins
      ? Math.max(bins[i * 2], bins[i * 2 + 1]) / top
      : 0.08 + 0.58 * Math.pow(Math.sin(i * 0.049), 4) * (0.58 + 0.4 * Math.sin(1.48 * i));
    const height = Math.max(4, a * h * 0.92);
    c.fillStyle = i / 240 < percent ? '#fff' : fill;
    c.fillRect(i * 6, (h - height) / 2, 4, height);
  }
  $('seek').value = percent * 1000;
  $('elapsed').textContent = clock(t) + ' / ' + clock(active?.buffer.duration || 0);
  if (source) frame = requestAnimationFrame(plot);
}
function pause() {
  if (source) {
    offset = ctx.currentTime - started;
    source.onended = null;
    source.stop();
    source.disconnect();
    source = null;
  }
  cancelAnimationFrame(frame);
  $('playTrack').textContent = '▶︎ Play';
}
function play() {
  ctx ??= new AudioContext();
  ctx.resume();
  if (offset >= active.buffer.duration) offset = 0;
  source = ctx.createBufferSource();
  source.buffer = active.buffer;
  const level = ctx.createGain();
  if ($('matchLevel').checked && mastered) {
    const reference = Math.min(original.stats.rms, mastered.stats.rms);
    level.gain.value = 10 ** ((reference - active.stats.rms) / 20);
  }
  source.connect(level).connect(ctx.destination);
  started = ctx.currentTime - offset;
  source.onended = () => {
    pause();
    offset = 0;
    plot();
  };
  source.start(0, offset);
  $('playTrack').textContent = 'Ⅱ Pause';
  plot();
}
function switchTo(track) {
  const resume = !!source;
  pause();
  active = track;
  const { peak, rms, clipped } = track.stats;
  $('analysis').hidden = false;
  $('analysis').textContent =
    'Peak ' +
    peak.toFixed(1) +
    ' dBFS   ·   RMS ' +
    rms.toFixed(1) +
    ' dBFS   ·   ' +
    clipped.toLocaleString() +
    ' samples near full scale';
  sync();
  if (resume) play();
  else plot();
}
$('playTrack').onclick = () => (source ? pause() : play());
$('dry').onclick = () => switchTo(original);
$('wet').onclick = () => switchTo(mastered);
$('seek').oninput = (e) => {
  const resume = !!source;
  pause();
  offset = (e.target.value / 1000) * active.buffer.duration;
  if (resume) play();
  else plot();
};
document.querySelectorAll('.nav-tab').forEach((b) =>
  b.addEventListener('click', () => {
    if (b.dataset.nav !== 'studio') pause();
  }),
);
plot();

async function task(fn) {
  if (busy) return;
  busy = true;
  sync();
  try {
    await fn();
  } catch (e) {
    status(e.message || 'Could not process audio. Try a shorter WAV file.');
  } finally {
    worker?.terminate();
    worker = cancel = null;
    busy = false;
    sync();
  }
}
function run(data, transfer) {
  return new Promise((resolve, reject) => {
    cancel = () => reject(Error('Processing cancelled.'));
    worker = data.format ? new Worker('/encoder.js') : new Worker('/master-worker.js', { type: 'module' });
    worker.onerror = (e) => reject(Error(e.message || 'Processing failed. Try a shorter recording.'));
    worker.onmessage = ({ data }) => {
      if (data.progress) {
        status(data.progress);
        return;
      }
      worker.terminate();
      worker = null;
      if (data.error) reject(Error(data.error));
      else resolve(data);
    };
    worker.postMessage(data, transfer);
  });
}
$('stopWork').onclick = () => cancel?.();
const copy = (track) => [0, 1].map((i) => track.buffer.getChannelData(i).slice());
function job(action, channels, settings) {
  return run(
    { action, channels, settings },
    channels.map((x) => x.buffer),
  );
}
function trackOf({ channels, stats }) {
  const buffer = new AudioBuffer({ length: channels[0].length, sampleRate: rate, numberOfChannels: 2 });
  channels.forEach((ch, i) => buffer.copyToChannel(ch, i));
  return { buffer, stats };
}
$('trackFile').onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  task(async () => {
    if (file.size > 200e6) throw Error('Choose a recording under 200 MB.');
    pause();
    $('stopWork').hidden = true;
    status('Decoding and measuring audio…');
    const offline = new OfflineAudioContext(2, 1, rate);
    let audio;
    try {
      audio = await offline.decodeAudioData(await file.arrayBuffer());
    } catch {
      throw Error('Browser could not decode this file. Try WAV, MP3 or AAC.');
    }
    if (audio.numberOfChannels > 2) throw Error('Choose a mono or stereo mix.');
    const channels = [
      audio.getChannelData(0).slice(),
      audio.getChannelData(audio.numberOfChannels - 1).slice(),
    ];
    $('stopWork').hidden = false;
    const track = trackOf(await job('analyze', channels));
    pause();
    offset = 0;
    base = file.name.replace(/\.[^.]*$/, '');
    clearSave();
    original = track;
    mastered = stems = null;
    $('stems').replaceChildren();
    $('split').textContent = 'Separate tracks';
    $('trackName').textContent = file.name;
    $('trackInfo').textContent = audio.numberOfChannels === 1 ? 'MONO' : 'STEREO';
    switchTo(original);
    status(
      track.stats.clipped
        ? 'High peaks detected. Already clipped details may not recover.'
        : 'Ready · choose a sound and render your master.',
    );
  });
};
$('renderTrack').onclick = () =>
  task(async () => {
    status('Preparing master…');
    const channels = copy(original);
    if (stems) {
      channels.forEach((x) => x.fill(0));
      for (const [key, s] of Object.entries(stems)) {
        const volume = levels[key].value / 100;
        for (let i = 0; i < channels[0].length; i++) {
          channels[0][i] += volume * s.left[i];
          channels[1][i] += volume * s.right[i];
        }
      }
    }
    const settings = Object.fromEntries(Object.entries(knobs).map(([k, input]) => [k, Number(input.value)]));
    const output = await job('render', channels, { ...settings, style });
    clearSave();
    mastered = trackOf(output);
    switchTo(mastered);
    status('Master ready · switch between Original and Master at the same playback position.');
  });
$('split').onclick = () =>
  task(async () => {
    if (stems) {
      stems = null;
      $('stems').replaceChildren();
      $('split').textContent = 'Separate tracks';
      changed();
      return;
    }
    try {
      stems = (await job('split', copy(original))).stems;
    } catch (e) {
      throw Error('Demucs unavailable or cancelled. Standard mastering still works. ' + e.message);
    }
    for (const [name, s] of Object.entries(stems)) {
      levels[name] = slider('stems', [name, 0, 150, '%'], 100);
      const b = document.createElement('button');
      b.textContent = 'Export ' + name + ' · WAV';
      b.onclick = () => task(() => save([s.left.slice(), s.right.slice()], name, 'wav'));
      $('stems').append(b);
    }
    $('split').textContent = 'Remove stems';
    changed();
  });
async function save(channels, label, format) {
  status('Encoding ' + format.toUpperCase() + '…');
  let { bytes } = await job('wav', channels);
  if (format !== 'wav') ({ bytes } = await run({ bytes, format }, [bytes]));
  const file = new File([bytes], base + ' - ' + label + '.' + format, {
    type: 'audio/' + (format === 'mp3' ? 'mpeg' : format),
  });
  clearSave();
  url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.textContent = 'Download ' + file.name;
  $('audioSave').append(a);
  if (navigator.canShare?.({ files: [file] })) {
    const share = document.createElement('button');
    share.textContent = 'Share / Save to Files';
    share.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    $('audioSave').append(share);
  }
  status('Export ready · ' + (bytes.byteLength / 1e6).toFixed(2) + ' MB. Save before changing the mix.');
}
$('audioFormat').onchange = clearSave;
$('exportTrack').onclick = () => task(() => save(copy(mastered), style, $('audioFormat').value));
