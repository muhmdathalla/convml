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
  const countries = {"Europe/Andorra": "AD", "Asia/Dubai": "AE", "Asia/Kabul": "AF", "America/Antigua": "AG", "America/Anguilla": "AI", "Europe/Tirane": "AL", "Asia/Yerevan": "AM", "Africa/Luanda": "AO", "Antarctica/McMurdo": "AQ", "Antarctica/Casey": "AQ", "Antarctica/Davis": "AQ", "Antarctica/DumontDUrville": "AQ", "Antarctica/Mawson": "AQ", "Antarctica/Palmer": "AQ", "Antarctica/Rothera": "AQ", "Antarctica/Syowa": "AQ", "Antarctica/Troll": "AQ", "Antarctica/Vostok": "AQ", "America/Argentina/Buenos_Aires": "AR", "America/Argentina/Cordoba": "AR", "America/Argentina/Salta": "AR", "America/Argentina/Jujuy": "AR", "America/Argentina/Tucuman": "AR", "America/Argentina/Catamarca": "AR", "America/Argentina/La_Rioja": "AR", "America/Argentina/San_Juan": "AR", "America/Argentina/Mendoza": "AR", "America/Argentina/San_Luis": "AR", "America/Argentina/Rio_Gallegos": "AR", "America/Argentina/Ushuaia": "AR", "Pacific/Pago_Pago": "AS", "Europe/Vienna": "AT", "Australia/Lord_Howe": "AU", "Antarctica/Macquarie": "AU", "Australia/Hobart": "AU", "Australia/Melbourne": "AU", "Australia/Sydney": "AU", "Australia/Broken_Hill": "AU", "Australia/Brisbane": "AU", "Australia/Lindeman": "AU", "Australia/Adelaide": "AU", "Australia/Darwin": "AU", "Australia/Perth": "AU", "Australia/Eucla": "AU", "America/Aruba": "AW", "Europe/Mariehamn": "AX", "Asia/Baku": "AZ", "Europe/Sarajevo": "BA", "America/Barbados": "BB", "Asia/Dhaka": "BD", "Europe/Brussels": "BE", "Africa/Ouagadougou": "BF", "Europe/Sofia": "BG", "Asia/Bahrain": "BH", "Africa/Bujumbura": "BI", "Africa/Porto-Novo": "BJ", "America/St_Barthelemy": "BL", "Atlantic/Bermuda": "BM", "Asia/Brunei": "BN", "America/La_Paz": "BO", "America/Kralendijk": "BQ", "America/Noronha": "BR", "America/Belem": "BR", "America/Fortaleza": "BR", "America/Recife": "BR", "America/Araguaina": "BR", "America/Maceio": "BR", "America/Bahia": "BR", "America/Sao_Paulo": "BR", "America/Campo_Grande": "BR", "America/Cuiaba": "BR", "America/Santarem": "BR", "America/Porto_Velho": "BR", "America/Boa_Vista": "BR", "America/Manaus": "BR", "America/Eirunepe": "BR", "America/Rio_Branco": "BR", "America/Nassau": "BS", "Asia/Thimphu": "BT", "Africa/Gaborone": "BW", "Europe/Minsk": "BY", "America/Belize": "BZ", "America/St_Johns": "CA", "America/Halifax": "CA", "America/Glace_Bay": "CA", "America/Moncton": "CA", "America/Goose_Bay": "CA", "America/Blanc-Sablon": "CA", "America/Toronto": "CA", "America/Iqaluit": "CA", "America/Atikokan": "CA", "America/Winnipeg": "CA", "America/Resolute": "CA", "America/Rankin_Inlet": "CA", "America/Regina": "CA", "America/Swift_Current": "CA", "America/Edmonton": "CA", "America/Cambridge_Bay": "CA", "America/Inuvik": "CA", "America/Vancouver": "CA", "America/Creston": "CA", "America/Dawson_Creek": "CA", "America/Fort_Nelson": "CA", "America/Whitehorse": "CA", "America/Dawson": "CA", "Indian/Cocos": "CC", "Africa/Kinshasa": "CD", "Africa/Lubumbashi": "CD", "Africa/Bangui": "CF", "Africa/Brazzaville": "CG", "Europe/Zurich": "CH", "Africa/Abidjan": "CI", "Pacific/Rarotonga": "CK", "America/Santiago": "CL", "America/Coyhaique": "CL", "America/Punta_Arenas": "CL", "Pacific/Easter": "CL", "Africa/Douala": "CM", "Asia/Shanghai": "CN", "Asia/Urumqi": "CN", "America/Bogota": "CO", "America/Costa_Rica": "CR", "America/Havana": "CU", "Atlantic/Cape_Verde": "CV", "America/Curacao": "CW", "Indian/Christmas": "CX", "Asia/Nicosia": "CY", "Asia/Famagusta": "CY", "Europe/Prague": "CZ", "Europe/Berlin": "DE", "Europe/Busingen": "DE", "Africa/Djibouti": "DJ", "Europe/Copenhagen": "DK", "America/Dominica": "DM", "America/Santo_Domingo": "DO", "Africa/Algiers": "DZ", "America/Guayaquil": "EC", "Pacific/Galapagos": "EC", "Europe/Tallinn": "EE", "Africa/Cairo": "EG", "Africa/El_Aaiun": "EH", "Africa/Asmara": "ER", "Europe/Madrid": "ES", "Africa/Ceuta": "ES", "Atlantic/Canary": "ES", "Africa/Addis_Ababa": "ET", "Europe/Helsinki": "FI", "Pacific/Fiji": "FJ", "Atlantic/Stanley": "FK", "Pacific/Chuuk": "FM", "Pacific/Pohnpei": "FM", "Pacific/Kosrae": "FM", "Atlantic/Faroe": "FO", "Europe/Paris": "FR", "Africa/Libreville": "GA", "Europe/London": "GB", "America/Grenada": "GD", "Asia/Tbilisi": "GE", "America/Cayenne": "GF", "Europe/Guernsey": "GG", "Africa/Accra": "GH", "Europe/Gibraltar": "GI", "America/Nuuk": "GL", "America/Danmarkshavn": "GL", "America/Scoresbysund": "GL", "America/Thule": "GL", "Africa/Banjul": "GM", "Africa/Conakry": "GN", "America/Guadeloupe": "GP", "Africa/Malabo": "GQ", "Europe/Athens": "GR", "Atlantic/South_Georgia": "GS", "America/Guatemala": "GT", "Pacific/Guam": "GU", "Africa/Bissau": "GW", "America/Guyana": "GY", "Asia/Hong_Kong": "HK", "America/Tegucigalpa": "HN", "Europe/Zagreb": "HR", "America/Port-au-Prince": "HT", "Europe/Budapest": "HU", "Asia/Jakarta": "ID", "Asia/Pontianak": "ID", "Asia/Makassar": "ID", "Asia/Jayapura": "ID", "Europe/Dublin": "IE", "Asia/Jerusalem": "IL", "Europe/Isle_of_Man": "IM", "Asia/Kolkata": "IN", "Indian/Chagos": "IO", "Asia/Baghdad": "IQ", "Asia/Tehran": "IR", "Atlantic/Reykjavik": "IS", "Europe/Rome": "IT", "Europe/Jersey": "JE", "America/Jamaica": "JM", "Asia/Amman": "JO", "Asia/Tokyo": "JP", "Africa/Nairobi": "KE", "Asia/Bishkek": "KG", "Asia/Phnom_Penh": "KH", "Pacific/Tarawa": "KI", "Pacific/Kanton": "KI", "Pacific/Kiritimati": "KI", "Indian/Comoro": "KM", "America/St_Kitts": "KN", "Asia/Pyongyang": "KP", "Asia/Seoul": "KR", "Asia/Kuwait": "KW", "America/Cayman": "KY", "Asia/Almaty": "KZ", "Asia/Qyzylorda": "KZ", "Asia/Qostanay": "KZ", "Asia/Aqtobe": "KZ", "Asia/Aqtau": "KZ", "Asia/Atyrau": "KZ", "Asia/Oral": "KZ", "Asia/Vientiane": "LA", "Asia/Beirut": "LB", "America/St_Lucia": "LC", "Europe/Vaduz": "LI", "Asia/Colombo": "LK", "Africa/Monrovia": "LR", "Africa/Maseru": "LS", "Europe/Vilnius": "LT", "Europe/Luxembourg": "LU", "Europe/Riga": "LV", "Africa/Tripoli": "LY", "Africa/Casablanca": "MA", "Europe/Monaco": "MC", "Europe/Chisinau": "MD", "Europe/Podgorica": "ME", "America/Marigot": "MF", "Indian/Antananarivo": "MG", "Pacific/Majuro": "MH", "Pacific/Kwajalein": "MH", "Europe/Skopje": "MK", "Africa/Bamako": "ML", "Asia/Yangon": "MM", "Asia/Ulaanbaatar": "MN", "Asia/Hovd": "MN", "Asia/Macau": "MO", "Pacific/Saipan": "MP", "America/Martinique": "MQ", "Africa/Nouakchott": "MR", "America/Montserrat": "MS", "Europe/Malta": "MT", "Indian/Mauritius": "MU", "Indian/Maldives": "MV", "Africa/Blantyre": "MW", "America/Mexico_City": "MX", "America/Cancun": "MX", "America/Merida": "MX", "America/Monterrey": "MX", "America/Matamoros": "MX", "America/Chihuahua": "MX", "America/Ciudad_Juarez": "MX", "America/Ojinaga": "MX", "America/Mazatlan": "MX", "America/Bahia_Banderas": "MX", "America/Hermosillo": "MX", "America/Tijuana": "MX", "Asia/Kuala_Lumpur": "MY", "Asia/Kuching": "MY", "Africa/Maputo": "MZ", "Africa/Windhoek": "NA", "Pacific/Noumea": "NC", "Africa/Niamey": "NE", "Pacific/Norfolk": "NF", "Africa/Lagos": "NG", "America/Managua": "NI", "Europe/Amsterdam": "NL", "Europe/Oslo": "NO", "Asia/Kathmandu": "NP", "Pacific/Nauru": "NR", "Pacific/Niue": "NU", "Pacific/Auckland": "NZ", "Pacific/Chatham": "NZ", "Asia/Muscat": "OM", "America/Panama": "PA", "America/Lima": "PE", "Pacific/Tahiti": "PF", "Pacific/Marquesas": "PF", "Pacific/Gambier": "PF", "Pacific/Port_Moresby": "PG", "Pacific/Bougainville": "PG", "Asia/Manila": "PH", "Asia/Karachi": "PK", "Europe/Warsaw": "PL", "America/Miquelon": "PM", "Pacific/Pitcairn": "PN", "America/Puerto_Rico": "PR", "Asia/Gaza": "PS", "Asia/Hebron": "PS", "Europe/Lisbon": "PT", "Atlantic/Madeira": "PT", "Atlantic/Azores": "PT", "Pacific/Palau": "PW", "America/Asuncion": "PY", "Asia/Qatar": "QA", "Indian/Reunion": "RE", "Europe/Bucharest": "RO", "Europe/Belgrade": "RS", "Europe/Kaliningrad": "RU", "Europe/Moscow": "RU", "Europe/Simferopol": "UA", "Europe/Kirov": "RU", "Europe/Volgograd": "RU", "Europe/Astrakhan": "RU", "Europe/Saratov": "RU", "Europe/Ulyanovsk": "RU", "Europe/Samara": "RU", "Asia/Yekaterinburg": "RU", "Asia/Omsk": "RU", "Asia/Novosibirsk": "RU", "Asia/Barnaul": "RU", "Asia/Tomsk": "RU", "Asia/Novokuznetsk": "RU", "Asia/Krasnoyarsk": "RU", "Asia/Irkutsk": "RU", "Asia/Chita": "RU", "Asia/Yakutsk": "RU", "Asia/Khandyga": "RU", "Asia/Vladivostok": "RU", "Asia/Ust-Nera": "RU", "Asia/Magadan": "RU", "Asia/Sakhalin": "RU", "Asia/Srednekolymsk": "RU", "Asia/Kamchatka": "RU", "Asia/Anadyr": "RU", "Africa/Kigali": "RW", "Asia/Riyadh": "SA", "Pacific/Guadalcanal": "SB", "Indian/Mahe": "SC", "Africa/Khartoum": "SD", "Europe/Stockholm": "SE", "Asia/Singapore": "SG", "Atlantic/St_Helena": "SH", "Europe/Ljubljana": "SI", "Arctic/Longyearbyen": "SJ", "Europe/Bratislava": "SK", "Africa/Freetown": "SL", "Europe/San_Marino": "SM", "Africa/Dakar": "SN", "Africa/Mogadishu": "SO", "America/Paramaribo": "SR", "Africa/Juba": "SS", "Africa/Sao_Tome": "ST", "America/El_Salvador": "SV", "America/Lower_Princes": "SX", "Asia/Damascus": "SY", "Africa/Mbabane": "SZ", "America/Grand_Turk": "TC", "Africa/Ndjamena": "TD", "Indian/Kerguelen": "TF", "Africa/Lome": "TG", "Asia/Bangkok": "TH", "Asia/Dushanbe": "TJ", "Pacific/Fakaofo": "TK", "Asia/Dili": "TL", "Asia/Ashgabat": "TM", "Africa/Tunis": "TN", "Pacific/Tongatapu": "TO", "Europe/Istanbul": "TR", "America/Port_of_Spain": "TT", "Pacific/Funafuti": "TV", "Asia/Taipei": "TW", "Africa/Dar_es_Salaam": "TZ", "Europe/Kyiv": "UA", "Africa/Kampala": "UG", "Pacific/Midway": "UM", "Pacific/Wake": "UM", "America/New_York": "US", "America/Detroit": "US", "America/Kentucky/Louisville": "US", "America/Kentucky/Monticello": "US", "America/Indiana/Indianapolis": "US", "America/Indiana/Vincennes": "US", "America/Indiana/Winamac": "US", "America/Indiana/Marengo": "US", "America/Indiana/Petersburg": "US", "America/Indiana/Vevay": "US", "America/Chicago": "US", "America/Indiana/Tell_City": "US", "America/Indiana/Knox": "US", "America/Menominee": "US", "America/North_Dakota/Center": "US", "America/North_Dakota/New_Salem": "US", "America/North_Dakota/Beulah": "US", "America/Denver": "US", "America/Boise": "US", "America/Phoenix": "US", "America/Los_Angeles": "US", "America/Anchorage": "US", "America/Juneau": "US", "America/Sitka": "US", "America/Metlakatla": "US", "America/Yakutat": "US", "America/Nome": "US", "America/Adak": "US", "Pacific/Honolulu": "US", "America/Montevideo": "UY", "Asia/Samarkand": "UZ", "Asia/Tashkent": "UZ", "Europe/Vatican": "VA", "America/St_Vincent": "VC", "America/Caracas": "VE", "America/Tortola": "VG", "America/St_Thomas": "VI", "Asia/Ho_Chi_Minh": "VN", "Pacific/Efate": "VU", "Pacific/Wallis": "WF", "Pacific/Apia": "WS", "Asia/Aden": "YE", "Indian/Mayotte": "YT", "Africa/Johannesburg": "ZA", "Africa/Lusaka": "ZM", "Africa/Harare": "ZW"};
  const zone = document.querySelector('#zone'), theme = document.querySelector('#theme');
  const names = new Intl.DisplayNames(['en'], {type:'region'});
  const options = [];
  for (const [id,cc] of Object.entries(countries)) {
    try { new Intl.DateTimeFormat('en',{timeZone:id}); } catch { continue; }
    options.push(new Option(names.of(cc)+' · '+id.split('/').pop().replaceAll('_',' '),id));
  }
  zone.append(...options.sort((a,b)=>a.text.localeCompare(b.text)));
  zone.add(new Option('UTC','UTC'));
  let localDate, zoneFormat, timeFormat;
  for (const control of [theme,zone]) {
    try { control.value=localStorage.getItem('studio-'+control.id) || control.value; } catch {}
    if(control.selectedIndex<0) control.selectedIndex=0;
    control.onchange=()=>{
      try {localStorage.setItem('studio-'+control.id,control.value)} catch {}
      configure(); tickClock(); showRate();
    };
  }
  function configure(){
    const timeZone=zone.value || undefined;
    localDate=new Intl.DateTimeFormat('en-GB',{timeZone,weekday:'short',month:'short',day:'numeric'});
    zoneFormat=new Intl.DateTimeFormat('en-GB',{timeZone,timeZoneName:'shortOffset'});
    timeFormat=new Intl.DateTimeFormat('en-GB',{timeZone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
    document.querySelector('#clockHeading').textContent=timeZone?'World time':'Local time';
  }
  configure();
  const pad = value => String(value).padStart(2, '0');

  function tickClock() {
    if (!clock) return;
    const now = new Date();
    const [hours,minutes]=timeFormat.format(now).split(':').map(Number);
    const period=hours<5?'dark':hours<10?'morning':hours<16?'light':hours<18?'sunset':hours<20?'dim':'dark';
    const selected=theme.value==='auto'?period:theme.value;
    if (theme.options[0].textContent !== 'Auto · '+period) theme.options[0].textContent='Auto · '+period;
    if(document.documentElement.dataset.theme!==selected){
      document.documentElement.dataset.theme=selected;
      document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
    }
    clock.textContent = `${pad(hour12 ? (hours % 12 || 12) : hours)}:${pad(minutes)}`;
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

  let quote;
  const rate=document.querySelector('#rate'), stamp=document.querySelector('#stamp'), refresh=document.querySelector('#refresh');
  function showRate(){
    if(!quote) return;
    rate.textContent='1 USD = '+quote.price.toLocaleString('id-ID',{style:'currency',currency:'IDR'});
    const date=new Date(quote.time*1000);
    stamp.textContent=quote.source+' · '+localDate.format(date)+' '+timeFormat.format(date)+' '+zoneLabel.textContent;
  }
  async function updateRate(){
    if(refresh.disabled || document.hidden) return;
    refresh.disabled=true;
    try{
      const response=await fetch('/api/usd-idr');
      if(!response.ok) throw Error();
      quote=await response.json();
      showRate();
    }catch{
      quote=null;rate.textContent='USD / IDR';stamp.textContent='Rate unavailable · Retry';
    }finally{refresh.disabled=false}
  }
  refresh.onclick=updateRate;
  updateRate();
  setInterval(updateRate,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){tickClock();updateRate()}});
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
