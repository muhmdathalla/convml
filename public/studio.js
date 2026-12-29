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
let timer, preview;
const remake = () => $('studioMode').value === 'remake';
const knobs = {},
  levels = {};
const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function sync() {
  $('autoMaster').disabled = $('renderTrack').disabled = $('split').disabled = !original || busy;
  $('studioMode').disabled = busy;
  $('renderTrack').textContent = remake() && !stems ? 'Separate & remake →' : 'Render full track →';
  $('trackFile').disabled = busy;
  $('stopWork').hidden = !busy;
  $('exportTrack').disabled = !mastered || busy || !!mastered.preview;
  $('audioFormat').disabled = busy;
  $('dry').disabled = $('playTrack').disabled = $('seek').disabled = !original;
  $('wet').disabled = !mastered;
  $('wet').textContent = mastered?.preview ? 'Preview' : remake() ? 'Remake' : 'Master';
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
function cancelPreview() {
  clearTimeout(timer);
  preview?.terminate();
  preview = null;
}
function changed() {
  cancelPreview();
  mastered = null;
  clearSave();
  sync();
  if (!original) return;
  if (remake() && !stems) {
    if (active !== original) switchTo(original);
    status('Remake needs AI stems. Press Separate & remake to start.');
    return;
  }
  status('Updating preview…');
  timer = setTimeout(() => {
    if (busy) return;
    const point = source ? ctx.currentTime - started : offset;
    const start = Math.max(
      0,
      Math.min(original.buffer.length - rate * 12, Math.floor((point - 0.25) * rate)),
    );
    const { channels, settings } = mix(start, Math.min(original.buffer.length, start + 12 * rate));
    const w = (preview = new Worker('/master-worker.js', { type: 'module' }));
    w.onerror = () => {
      if (w === preview) {
        cancelPreview();
        status('Preview failed. Try Render full track.');
      }
    };
    w.onmessage = ({ data }) => {
      if (w !== preview || data.progress) return;
      cancelPreview();
      if (data.error) {
        status(data.error);
        return;
      }
      mastered = trackOf(data);
      mastered.start = start / rate;
      mastered.preview = channels[0].length !== original.buffer.length;
      switchTo(mastered);
      status(
        mastered.preview
          ? '12-second preview · render full track to export.'
          : 'Master ready · press Play to compare.',
      );
    };
    w.postMessage({ action: 'render', channels, settings });
  }, 320);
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
  if (remake() && name === 'Original+') name = 'Orchestra';
  style = name;
  Object.values(knobs).forEach((el, i) => {
    el.value = presets[name][0][i] ?? 0;
    el.previousElementSibling.textContent = el.value + Object.values(keys)[i][3];
  });
  for (const b of $('presets').children) b.setAttribute('aria-pressed', b.textContent === name);
  $('presets').firstElementChild.hidden = remake();
  knobs.harmony.parentElement.firstChild.textContent = remake() ? 'New backing level' : 'Instrument layer';
  if (remake()) {
    knobs.harmony.value = 75;
    knobs.harmony.previousElementSibling.textContent = '75%';
  }
  $('modeHelp').textContent = remake()
    ? 'Keep the vocal. Replace backing with synthesized instruments from detected pitches and drum hits. AI download ~172 MB. Desktop recommended.'
    : 'Move a slider for a preview. Render the full track for export.';
  $('paletteNote').textContent = remake()
    ? name +
      ' · Instrument layer sets the new backing volume. Pitch detection and vocal separation may introduce artifacts.'
    : presets[name][1];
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
$('studioMode').onchange = () => apply(style);
apply(style);
function plot() {
  const canvas = $('scope'),
    c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const bins = active?.preview ? original.stats.bins : active?.stats.bins;
  const t = source ? Math.min(original.buffer.duration, ctx.currentTime - started) : offset;
  const percent = active ? t / original.buffer.duration : 0;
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
  $('elapsed').textContent = clock(t) + ' / ' + clock(original?.buffer.duration || 0);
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
  const begin = active.start || 0;
  if (offset < begin || offset >= begin + active.buffer.duration) offset = begin;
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
    offset = begin;
    plot();
  };
  source.start(0, offset - begin);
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
  offset = (e.target.value / 1000) * original.buffer.duration;
  if (active.preview || mastered?.preview || preview) {
    active = original;
    changed();
  }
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
  cancelPreview();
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
    [...channels, ...Object.values(settings?.parts || {})].map((x) => x.buffer),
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
    if (remake()) {
      changed();
      return;
    }
    status(
      track.stats.clipped
        ? 'High peaks detected. Already clipped details may not recover.'
        : 'Ready · choose a sound and render your master.',
    );
  });
};
function mix(start, end) {
  const settings = Object.fromEntries(Object.entries(knobs).map(([k, input]) => [k, Number(input.value)]));
  settings.style = style;
  const channels = [0, 1].map((i) =>
    stems ? new Float32Array(end - start) : original.buffer.getChannelData(i).slice(start, end),
  );
  if (remake()) settings.parts = {};
  if (stems)
    for (const [key, s] of Object.entries(stems)) {
      const volume = levels[key].value / 100;
      if (remake() && key !== 'vocals') {
        const mono = (settings.parts[key] = new Float32Array(end - start));
        for (let i = start; i < end; i++) mono[i - start] = (s.left[i] + s.right[i]) * 0.5 * volume;
      } else
        for (let i = start; i < end; i++) {
          channels[0][i - start] += s.left[i] * volume;
          channels[1][i - start] += s.right[i] * volume;
        }
    }
  return { channels, settings };
}
$('renderTrack').onclick = () =>
  task(async () => {
    if (remake() && !stems) await separate();
    status('Rendering full track…');
    const { channels, settings } = mix(0, original.buffer.length);
    const result = await job('render', channels, settings);
    clearSave();
    mastered = trackOf(result);
    switchTo(mastered);
    status('Full track ready · compare or export.');
  });
async function separate() {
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

  sync();
}
$('split').onclick = () =>
  task(async () => {
    if (stems) {
      stems = null;
      $('stems').replaceChildren();
      $('split').textContent = 'Separate tracks';
    } else await separate();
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
$('exportTrack').onclick = () =>
  task(() => save(copy(mastered), (remake() ? 'Remake - ' : 'Master - ') + style, $('audioFormat').value));
