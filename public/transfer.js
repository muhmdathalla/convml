import { load } from './load.js';
export function wireTransfer($, save, release, open) {
  const state = (msg) => ($('state').textContent = msg);
  const report = (msg) => ($('delivery').textContent = msg);
  let peer,
    conn,
    timeout,
    job,
    session = 0;
  function reset(msg) {
    session++;
    $('permission')?.remove();
    clearTimeout(timeout);
    const old = peer;
    peer = conn = job = null;
    old?.destroy();
    $('invite').hidden = $('disconnect').hidden = true;
    $('qr').replaceChildren();
    $('link').value = '';
    $('send').disabled = true;
    $('pair').hidden = false;
    $('meter').hidden = true;
    state(msg);
    report('');
  }
  function progress(bytes) {
    $('meter').hidden = false;
    $('meter').value = bytes / Math.max(1, job.size);
  }
  function finish(msg) {
    job = null;
    $('send').disabled = false;
    $('meter').hidden = true;
    report(msg);
  }
  function send(data) {
    conn.send(data);
  }
  async function pump(data) {
    const current = job;
    if (!current?.file || current.offset >= current.size || current.offset !== data.offset || current.busy)
      return;
    current.busy = true;
    try {
      // Acknowledged windows keep iOS from buffering the entire outgoing file.
      const end = Math.min(current.size, current.offset + 256 * 1024);
      const chunk = await current.file.slice(current.offset, end).arrayBuffer();
      if (job !== current) return;
      current.offset = end;
      current.busy = false;
      send({ kind: 'chunk', chunk });
      progress(end);
    } catch {
      reset('Transfer interrupted. Pair again.');
    }
  }
  function message(data) {
    if (!data || typeof data !== 'object') return;
    const box = $('incoming');
    if (data.kind === 'offer') {
      if (job) {
        send({ kind: 'reject' });
        return;
      }
      if (
        !Number.isSafeInteger(data.size) ||
        data.size < 1 ||
        data.size > 1e8 ||
        typeof data.name !== 'string' ||
        data.name.length > 255
      ) {
        send({ kind: 'reject' });
        return;
      }
      const incoming = { name: data.name, size: data.size, text: data.text === true, parts: [], offset: 0 };
      job = incoming;
      $('send').disabled = true;
      report('Incoming · ' + job.name + ' · ' + job.size.toLocaleString() + ' bytes');
      const ask = document.createElement('div');
      for (const label of ['Accept', 'Decline']) {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = () => {
          ask.remove();
          if (job !== incoming) return;
          if (label === 'Decline') {
            send({ kind: 'reject' });
            finish('Declined.');
            return;
          }
          job.accepted = true;
          report('Receiving…');
          send({ kind: 'next', offset: 0 });
        };
        ask.append(b);
      }
      ask.id = 'permission';
      box.before(ask);
    } else if (data.kind === 'reject' && job?.file) finish('Declined or device busy.');
    else if (data.kind === 'next') pump(data);
    else if (data.kind === 'done' && job?.file) finish('Delivered.');
    else if (data.kind === 'chunk' && job?.accepted) {
      const chunk = data.chunk;
      if (
        !(chunk instanceof ArrayBuffer) ||
        !chunk.byteLength ||
        chunk.byteLength > 262144 ||
        job.offset + chunk.byteLength > job.size
      ) {
        reset('Invalid transfer.');
        return;
      }
      job.parts.push(chunk);
      job.offset += chunk.byteLength;
      progress(job.offset);
      if (job.offset < job.size) {
        send({ kind: 'next', offset: job.offset });
        return;
      }
      release(box);
      const blob = new Blob(job.parts, { type: 'application/octet-stream' });
      if (job.text && job.size <= 1e5) {
        const area = document.createElement('textarea');
        area.readOnly = true;
        box.append(area);
        blob.text().then((value) => (area.value = value));
        const copy = document.createElement('button');
        copy.textContent = 'Copy text';
        copy.onclick = () => copyText(area);
        box.append(copy);
      } else save(box, blob, job.name.replace(/[\\/]/g, '_'));
      send({ kind: 'done' });
      finish('Received · ' + job.name);
    }
  }
  async function copyText(field) {
    try {
      await navigator.clipboard.writeText(field.value);
      report('Copied.');
    } catch {
      field.select();
      report('Select Copy on your device.');
    }
  }
  function bind(c) {
    if (conn) {
      c.close();
      return;
    }
    conn = c;
    c.on('open', () => {
      if (c !== conn) return;
      clearTimeout(timeout);
      $('invite').hidden = true;
      $('send').disabled = false;
      state('Connected · confirm the file name before accepting.');
    });
    c.on('data', (data) => {
      if (c === conn) message(data);
    });
    for (const event of ['error', 'close'])
      c.on(event, () => {
        if (c === conn) reset('Disconnected. Create a new QR code.');
      });
  }
  async function start(target) {
    reset('Connecting…');
    const id = session;
    $('pair').hidden = true;
    $('disconnect').hidden = false;
    timeout = setTimeout(
      () => {
        if (session === id) reset('Pairing timed out. Try the same Wi-Fi network.');
      },
      target ? 30000 : 180000,
    );
    try {
      await Promise.all([load('peerjs.min'), load('qrcode')]);
      if (id !== session) return;
      peer = new Peer(crypto.randomUUID(), { secure: true });
      peer.on('error', () => {
        if (id === session) reset('Cannot connect. Check the network and create a new link.');
      });
      peer.on('connection', (c) => {
        if (id === session && !target) bind(c);
        else c.close();
      });
      peer.on('open', (name) => {
        if (id !== session) return;
        if (target) {
          bind(peer.connect(target, { reliable: true }));
          return;
        }
        const url = location.origin + location.pathname + '#pair=' + name;
        const qr = qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        $('qr').innerHTML = qr.createSvgTag(5, 20);
        $('link').value = url;
        $('invite').hidden = false;
        state('Waiting for a device · link expires in 3 minutes.');
      });
    } catch {
      if (id === session) reset('Could not start pairing. Use HTTPS and try again.');
    }
  }
  $('send').onclick = () => {
    if (!conn?.open || job) return;
    const file = $('sendFile').files[0] || new File([$('sendText').value], 'Text');
    if (!file.size || file.size > 1e8) return report('Choose a nonempty file up to 100 MB or enter text.');
    job = { file, offset: 0, size: file.size };
    $('send').disabled = true;
    send({ kind: 'offer', size: file.size, name: file.name, text: !$('sendFile').files.length });
    report('Waiting for the other device to accept…');
  };
  $('sendFile').onchange = () => {
    $('sendText').value = '';
  };
  $('sendText').oninput = () => {
    $('sendFile').value = '';
  };
  $('pair').onclick = () => start();
  $('disconnect').onclick = () => reset('Disconnected.');
  $('copyLink').onclick = () => copyText($('link'));
  const target = location.hash.match(/^#pair=([a-f0-9-]{36})$/)?.[1];
  if (target) {
    history.replaceState(null, '', location.pathname);
    open();
    start(target);
  }
}
