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
    plot();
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
      quote=null;plot();rate.textContent='USD / IDR';stamp.textContent='Rate unavailable · Retry';
    }finally{refresh.disabled=false}
  }
  refresh.onclick=updateRate;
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

  const chart = document.querySelector('#prices');
  const movement = document.querySelector('#movement');
  const point = document.querySelector('#point');
  const ranges = document.querySelectorAll('[data-days]');
  const priceText = n => n.toLocaleString('id-ID',{maximumFractionDigits:2});
  let days = 1, selected = -1, series = [];
  function plot(pointer) {
    const w = chart.clientWidth, h = chart.clientHeight;
    if (!w) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    chart.width = w * scale;
    chart.height = h * scale;
    const ctx = chart.getContext('2d');
    ctx.scale(scale,scale);
    const style = getComputedStyle(chart);
    const color = name => style.getPropertyValue('--'+name).trim();
    point.textContent = '';
    series = (quote?.history || []).filter(([t]) => t >= quote.time-days*86400);
    if (series.length < 2) {
      movement.style.color = color('muted');
      movement.textContent = 'History unavailable';
      chart.style.height='0px';
      return;
    }
    if (chart.style.height) { chart.style.height=''; return plot(); }
    const [start,first] = series[0], [end,last] = series.at(-1);
    const delta = last-first;
    const night = ['dim','dark'].includes(document.documentElement.dataset.theme);
    const ink = delta===0 ? color('muted') : delta>0 ? (night?'#51e4b0':'#007857') : (night?'#ff8599':'#ba2047');
    movement.style.color = ink;
    movement.textContent = (delta>0?'+':'')+priceText(delta)+' IDR ('+(100*delta/first).toFixed(2)+'%)';
    const values = series.map(p=>p[1]);
    const low = Math.min(...values), high = Math.max(...values);
    const pad = Math.max(.5,(high-low)*.1);
    const right = w-66, bottom = h-28;
    const x = t => 6+(right-6)*(t-start)/(end-start);
    const y = v => 14+(bottom-14)*(high+pad-v)/(high-low+2*pad);
    ctx.font='11px system-ui';
    ctx.fillStyle=color('muted');
    ctx.strokeStyle=color('line');
    for(let i=0;i<4;i++){
      const v=high+pad-(high-low+2*pad)*i/3;
      ctx.beginPath();ctx.moveTo(6,y(v));ctx.lineTo(right,y(v));ctx.stroke();
      ctx.fillText(priceText(v),right+10,y(v)+4,55);
      const date=new Date((start+(end-start)*i/3)*1000);
      ctx.textAlign=i===0?'left':i===3?'right':'center';
      ctx.fillText(days===1?timeFormat.format(date):localDate.format(date),6+(right-6)*i/3,h-6,(right-8)/3);
      ctx.textAlign='left';
    }
    const line = new Path2D();
    for(const [t,v] of series) line.lineTo(x(t),y(v));
    const area=new Path2D(line);
    area.lineTo(right,bottom);area.lineTo(6,bottom);area.closePath();
    const fill=ctx.createLinearGradient(0,0,0,bottom);
    fill.addColorStop(0,ink+'50');fill.addColorStop(1,ink+'00');
    ctx.fillStyle=fill;ctx.fill(area);
    ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.lineJoin='round';ctx.stroke(line);
    if(typeof pointer==='number') selected=series.reduce((best,p,i)=>Math.abs(x(p[0])-pointer)<Math.abs(x(series[best][0])-pointer)?i:best,0);
    const [t,v] = series[selected] || series.at(-1);
    if(series[selected]){
      ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(x(t),12);ctx.lineTo(x(t),bottom);ctx.stroke();
      const date=new Date(t*1000);
      point.textContent=localDate.format(date)+' '+timeFormat.format(date)+' · Rp '+priceText(v);
      point.style.left=Math.max(0,Math.min(w-point.offsetWidth,x(t)-point.offsetWidth/2))+'px';
    }
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x(t),y(v),4,0,2*Math.PI);ctx.fill();
  }
  ranges.forEach(button=>button.onclick=()=>{
    days=Number(button.dataset.days);
    ranges.forEach(b=>b.setAttribute('aria-pressed',b===button));
    selected=-1;plot();
  });
  chart.onpointermove=chart.onpointerdown=e=>plot(e.clientX-chart.getBoundingClientRect().left);
  chart.onpointerleave=chart.onblur=()=>{ selected=-1;plot(); };
  chart.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||!series.length)return;
    e.preventDefault();
    selected=Math.max(0,Math.min(series.length-1,(selected<0?series.length-1:selected)+(e.key==='ArrowLeft'?-1:1)));
    plot();
  };
  new ResizeObserver(()=>plot()).observe(chart);
  new MutationObserver(()=>plot()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

  updateRate();
  // Re-enter each tool with a subtle reveal; keep the current handlers/state intact.
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = { extractor: 'extractorView', doksli: 'doksliView', ml: 'mlAnalystView', studio: 'studioView', flow: 'flowView' }[tab.dataset.nav];
      const view = document.getElementById(target);
      if (!view) return;
      if (!reduced.matches && view.animate) view.animate([{ opacity: .15, transform:'translateY(8px)' }, { opacity: 1, transform:'none' }], { duration: 380, easing:'cubic-bezier(.22,.78,.22,1)' });

      if (tab.dataset.nav === 'extractor') plot();
    });
  });
})();

// Keep one live instance of each widget across orientation changes.
(() => {
  const compact = matchMedia('(max-width: 700px)');
  const extras = document.querySelector('#extras');
  const widgets = ['.clock-card','.quote','.market','.architecture-section'].map(selector => {
    const node = document.querySelector(selector);
    const anchor = document.createComment(selector);
    node.before(anchor);
    return {node,anchor};
  });
  function arrange() {
    for (const {node,anchor} of widgets) {
      if (compact.matches) extras.append(node);
      else anchor.after(node);
    }
  }
  compact.addEventListener('change',arrange);
  arrange();
})();
