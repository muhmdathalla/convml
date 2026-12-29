/* Presentation-only layer. Existing extraction, editor and analyst handlers stay in index.html. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = document.getElementById('localClock');
  const seconds = document.getElementById('clockSeconds');
  const dateLabel = document.getElementById('clockDate');
  const zoneLabel = document.getElementById('clockZone');
  const meridiem = document.getElementById('clockMeridiem');
  const modeBtn = document.getElementById('clockMode');
  const formatLabel = document.getElementById('clockFormatLabel');
  let hour12 = false;
  try { hour12 = localStorage.getItem('universal-clock-format') === '12'; } catch (_) {}
  const localDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const zoneFormat = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' });
  const pad = value => String(value).padStart(2, '0');

  function tickClock() {
    if (!clock) return;
    const now = new Date();
    const hours = now.getHours();
    clock.textContent = `${pad(hour12 ? (hours % 12 || 12) : hours)}:${pad(now.getMinutes())}`;
    seconds.textContent = pad(now.getSeconds());
    clock.dateTime = now.toISOString();
    dateLabel.textContent = localDate.format(now);
    const zone = zoneFormat.formatToParts(now).find(part => part.type === 'timeZoneName');
    zoneLabel.textContent = zone?.value || 'Local time';
    meridiem.textContent = hour12 ? (hours < 12 ? 'AM' : 'PM') : '';
    formatLabel.textContent = hour12 ? '12H' : '24H';
    modeBtn.setAttribute('aria-label', `Switch to ${hour12 ? '24' : '12'}-hour clock`);
    modeBtn.title = `Switch to ${hour12 ? '24' : '12'}-hour clock`;
  }
  modeBtn?.addEventListener('click', () => {
    hour12 = !hour12;
    try { localStorage.setItem('universal-clock-format', hour12 ? '12' : '24'); } catch (_) {}
    tickClock();
  });
  tickClock();
  const clockTimer = setInterval(tickClock, 1000);
  window.addEventListener('pagehide', event => { if (!event.persisted) clearInterval(clockTimer); });
  window.addEventListener('pageshow', tickClock);

  // Engine availability is represented accurately, not a hard-coded online badge.
  const engine = document.getElementById('engineStatus');
  const engineText = document.getElementById('engineStatusText');
  fetch('/api/info', { headers: { Accept: 'application/json' } })
    .then(response => { if (!response.ok) throw new Error('Unavailable'); return response.json(); })
    .then(data => {
      if (!data.name) throw new Error('Unexpected response');
      engine.dataset.state = 'online';
      engineText.textContent = 'Engine online';
    })
    .catch(() => { engine.dataset.state = 'unknown'; engineText.textContent = 'Media engine'; });

  // A custom parametric contour field, not a static chart or fabricated analytics.
  // The surface grows from a quiet field into its resting shape once per entry.
  const canvas = document.getElementById('signalCanvas');
  const ctx = canvas?.getContext('2d');
  const hero = document.querySelector('.extractor-hero');
  let width = 0, height = 0, pixelRatio = 1, frame = 0, current = 1;
  const rows = 51, columns = 105;
  const gauss = (x, center, radius) => Math.exp(-(((x - center) / radius) ** 2));
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, w) => a.map((value, index) => Math.round(value + (b[index] - value) * w));
  function field(x, depth, strength) {
    const crest1 = .54 * gauss(x, .31 + .105 * depth, .16) * gauss(depth, .39, .39);
    const crest2 = .33 * gauss(x, .77 - .06 * depth, .15) * gauss(depth, .43, .39);
    const ridge = .085 * Math.sin((x * 3.25 + depth * .7) * Math.PI) * gauss(depth, .5, .65);
    return .40 + .63 * depth - (crest1 * (.20 + .80 * strength) + crest2 + ridge) * .90;
  }
  function line(depth, strength) {
    const points = [];
    for (let i = 0; i <= columns; i++) {
      const x = -.05 + 1.10 * i / columns;
      points.push([x * width, height * field(x, depth, strength)]);
    }
    return points;
  }
  function gradient(depth, strength) {
    const gr = ctx.createLinearGradient(0, 0, width, 0);
    for (let i = 0; i <= 24; i++) {
      const x = i / 24;
      const slope = (field(x + .004, depth, strength) - field(x - .004, depth, strength)) / .008;
      const shade = clamp(238 - slope * 30 - gauss(depth,.76,.2) * 10, 162, 251);
      const neutral = [shade,shade,shade - 3];
      const warmWeight = clamp(gauss(x,.35 + .10*depth,.20) * gauss(depth,.43,.35) * 1.7 * strength);
      const tip = clamp((.83 - depth) * 1.95 + (x - .25) * .8);
      const color = tip < .56
        ? mix([255,176,109],[255,76,70],tip/.56)
        : mix([255,76,70],[207,0,105],(tip-.56)/.44);
      const shadedColor = color.map(c => clamp(c - Math.max(0,slope)*19,0,255));
      const rgb = mix(neutral,shadedColor,warmWeight);
      gr.addColorStop(x, `rgb(${rgb.join(',')})`);
    }
    return gr;
  }
  function path(points, reverse = false) {
    if (!reverse) for (let i=0; i<points.length; i++) ctx.lineTo(points[i][0],points[i][1]);
    else for (let i=points.length-1; i>=0; i--) ctx.lineTo(points[i][0],points[i][1]);
  }
  function draw(strength) {
    if (!ctx || !width || !height) return;
    current = strength;
    ctx.clearRect(0, 0, width, height);
    const back = ctx.createLinearGradient(0,0,0,height);
    back.addColorStop(0,'rgba(239,238,235,0)');
    back.addColorStop(.4,'#efeeeb');
    back.addColorStop(1,'#e7e6e2');
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, width, height);
    let previous = line(0,strength);
    for (let row=1; row<=rows; row++) {
      const depth = row/rows;
      const points = line(depth,strength);
      ctx.beginPath();
      ctx.moveTo(previous[0][0],previous[0][1]);
      path(previous); path(points,true); ctx.closePath();
      ctx.fillStyle = gradient(depth,strength);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(points[0][0],points[0][1]);
      path(points);
      ctx.strokeStyle = `rgba(255,255,255,${.34 + .20*gauss(depth,.4,.25)})`;
      ctx.lineWidth = .9;
      ctx.stroke();
      previous = points;
    }
    // A soft veil grounds the foreground in the workspace material.
    const veil = ctx.createLinearGradient(0, height*.68, 0, height);
    veil.addColorStop(0,'rgba(239,238,235,0)');
    veil.addColorStop(1,'rgba(239,238,235,.96)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
  }
  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width; height = rect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    draw(current);
  }
  function animateField() {
    if (!canvas || !ctx || !hero?.getClientRects().length) return;
    cancelAnimationFrame(frame);
    resizeCanvas();
    if (reduced.matches || document.hidden) { draw(1); return; }
    let start = 0, last = -100;
    const duration = 2050;
    function step(now) {
      if (!start) start = now;
      const progress = clamp((now-start)/duration);
      if (now-last >= 32 || progress === 1) {
        const easing = 1 - (1-progress)**3;
        draw(.08 + .92*easing);
        last = now;
      }
      if (progress < 1 && !document.hidden && !reduced.matches && hero?.getClientRects().length) frame = requestAnimationFrame(step);
      else draw(1);
    }
    draw(.08);
    frame = requestAnimationFrame(step);
  }
  if (canvas && ctx) {
    if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(canvas);
    else window.addEventListener('resize',resizeCanvas,{passive:true});
    animateField();
    reduced.addEventListener?.('change',() => { cancelAnimationFrame(frame); draw(1); });
    document.addEventListener('visibilitychange',() => { if(document.hidden) { cancelAnimationFrame(frame); draw(1); } });
  }

  // Re-enter each tool with a subtle reveal; keep the current handlers/state intact.
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = { extractor: 'extractorView', doksli: 'doksliView', ml: 'mlAnalystView' }[tab.dataset.nav];
      const view = document.getElementById(target);
      if (!view) return;
      if (!reduced.matches && view.animate) view.animate([{ opacity: .15, transform:'translateY(8px)' }, { opacity: 1, transform:'none' }], { duration: 380, easing:'cubic-bezier(.22,.78,.22,1)' });
      cancelAnimationFrame(frame);
      if (tab.dataset.nav === 'extractor') animateField();
    });
  });
})();
