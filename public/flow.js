import { interpret } from './commands.js';
import { wireTransfer } from './transfer.js';
const $ = (id) => document.getElementById(id);
const files = [];
const urls = new Map();
function save(box, blob, name, preview = false) {
  release(box);
  const url = URL.createObjectURL(blob);
  urls.set(box, url);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.textContent = 'Download ' + name + ' · ' + (blob.size / 1e6).toFixed(2) + ' MB';
  box.replaceChildren(a);
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    const share = document.createElement('button');
    share.textContent = 'Share / Save to Files';
    share.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    box.append(share);
  }
  if (preview) {
    const img = new Image();
    img.src = preview;
    img.alt = 'First page preview';
    box.append(img);
  }
}
function release(box) {
  if (urls.has(box)) URL.revokeObjectURL(urls.get(box));
  urls.delete(box);
  box.replaceChildren();
}
function switchMode(transfer) {
  $('deadline').hidden = transfer;
  $('transfer').hidden = !transfer;
  $('transferTab').setAttribute('aria-pressed', transfer);
  $('deadlineTab').setAttribute('aria-pressed', !transfer);
}
$('transferTab').onclick = () => switchMode(true);
$('deadlineTab').onclick = () => switchMode(false);
const hints = {
  word: 'Layout asli keeps each page as a full-page image. Text cannot be edited.',
  edit: 'Rebuilds text lines only. Images, tables and exact formatting are not retained. Scans need OCR.',
  pdf: 'DOCX only. Check the first page before saving. Fonts, page breaks and complex elements may differ. For exact typography, use Word’s Export to PDF.',
  photos: 'One photo per portrait A4 sheet, scaled to fit without cropping.',
  merge: 'Combine PDFs in queue order. Only use unsigned, unlocked documents.',
  compress: 'Rasterizes pages to meet the limit. Text search, forms, links and signatures are lost.',
  rename: 'Numbered files in a ZIP, keeping the original extensions.',
  zip: 'Package the original files into one ZIP.',
};
function update() {
  const task = $('task').value;
  $('layoutBox').hidden = task !== 'word';
  $('mbBox').hidden = !['merge', 'compress', 'photos'].includes(task);

  $('hint').textContent =
    hints[task === 'word' && $('layout').value === 'edit' ? 'edit' : task] +
    (['merge', 'photos'].includes(task)
      ? ' Leave MB blank for full quality. A size cap rasterizes oversized pages.'
      : '');
  release($('result'));
  $('status').textContent = '';
}
$('mb').value = '';
$('task').onchange = () => {
  $('mb').value = $('task').value === 'compress' ? 2 : '';
  update();
};
for (const key of ['layout', 'mb', 'outName']) $(key).oninput = update;
update();
function route({ task, size, edit, link }) {
  $('askAI').hidden = true;
  $('reply').textContent = '';
  if (!task) {
    $('reply').textContent = 'Try a task above, or ask AI to choose a tool.';
    $('askAI').hidden = false;
    return;
  }
  if (['ml', 'doksli', 'extractor', 'studio'].includes(task)) {
    document.querySelector('[data-nav="' + task + '"]').click();
    if (task === 'ml') document.dispatchEvent(new CustomEvent('flow-draft', { detail: $('ask').value }));
    if (task === 'extractor' && link) {
      $('autoMode').click();
      $('urlInput').value = link;
      $('downloadForm').requestSubmit();
    }
    return;
  }
  switchMode(task === 'transfer');
  if (task === 'transfer') return;
  $('task').value = task;
  $('mb').value = size ?? (task === 'compress' ? 2 : '');
  $('layout').value = edit ? 'edit' : 'fixed';
  update();
  $('reply').textContent =
    $('task').selectedOptions[0].text +
    ' · ' +
    (files.length ? 'Check the queue and prepare your file.' : 'Choose your files below.');
}
$('command').onsubmit = (e) => {
  e.preventDefault();
  route(interpret($('ask').value));
};
$('examples').onclick = (e) => {
  if (e.target.tagName === 'BUTTON') {
    $('ask').value = e.target.textContent;
    $('command').requestSubmit();
  }
};
$('askAI').onclick = async () => {
  $('askAI').disabled = true;
  try {
    const text = $('ask').value;
    const response = await fetch('/api/flow-command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    if ($('ask').value === text && !$('process').disabled) route({ ...interpret(text), task: data.task });
  } catch (e) {
    $('reply').textContent = e.message || 'AI unavailable. Choose a task manually.';
  } finally {
    $('askAI').disabled = false;
  }
};
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    document.querySelector('[data-nav="flow"]').click();
    $('ask').focus();
  }
});
function render() {
  update();
  $('queue').replaceChildren();
  $('clearQueue').hidden = !files.length;
  files.forEach((file, i) => {
    const li = document.createElement('li'),
      title = document.createElement('span');
    title.textContent = i + 1 + '. ' + file.name;
    li.append(title);
    for (const [label, offset, action] of [
      ['↑', -1, 'Move up'],
      ['↓', 1, 'Move down'],
      ['×', 0, 'Remove'],
    ]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.disabled = !files[i + offset];
      b.setAttribute('aria-label', action + ' ' + file.name);
      b.onclick = () => {
        files.splice(i, 1);
        if (offset) files.splice(i + offset, 0, file);
        render();
      };
      li.append(b);
    }
    $('queue').append(li);
  });
}
$('clearQueue').onclick = () => {
  files.length = 0;
  render();
};
$('files').onchange = (e) => {
  files.push(...e.target.files);
  e.target.value = '';
  render();
};
$('dropzone').ondragover = (e) => e.preventDefault();
$('dropzone').ondrop = (e) => {
  e.preventDefault();
  if (!$('process').disabled) {
    files.push(...e.dataTransfer.files);
    render();
  }
};
$('process').onclick = async () => {
  update();
  if (!files.length) {
    $('status').textContent = 'Choose a file first.';
    return;
  }
  $('mb').required = $('task').value === 'compress';
  if (!$('mbBox').hidden && !$('mb').reportValidity()) return;
  const base =
    $('outName')
      .value.trim()
      .replace(/[\\/:*?"<>|]/g, '_') || 'Assignment';
  const settings = {
    task: $('task').value,
    edit: $('layout').value === 'edit',
    base,
    limit: $('mbBox').hidden ? 0 : Number($('mb').value) * 1e6,
  };
  $('work').hidden = false;
  const controls = [
    ...$('flowView').querySelectorAll(
      '#deadline :is(button,input,select):enabled,#command button,#examples button,#askAI:enabled',
    ),
  ];
  controls.forEach((c) => (c.disabled = true));
  try {
    const { prepare } = await import('./documents.js');
    const result = await prepare([...files], settings, (msg) => ($('status').textContent = msg));
    save($('result'), result.blob, base + '.' + result.ext, result.preview);
    $('status').textContent = result.note || 'Ready. Check the result before submitting.';
  } catch (e) {
    $('status').textContent = e.message || 'Conversion failed.';
  } finally {
    controls.forEach((c) => (c.disabled = false));
    $('work').hidden = true;
  }
};
wireTransfer($, save, release, () => {
  document.querySelector('[data-nav="flow"]').click();
  switchMode(true);
});
