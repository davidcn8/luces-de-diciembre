// =============================================================
//  Calendario público (y vista previa del administrador)
// =============================================================
(function () {
  'use strict';
  const { h, $, wait, paragraphs, Sound, vibrate, confetti, voucherCard, toast, snow } = ADV;

  const params = new URLSearchParams(location.search);
  const PREVIEW = params.get('preview') === '1';
  const SIM_DATE = params.get('date') || '';

  // Orden "desordenado" de las puertas, como en un calendario de verdad
  const DOOR_ORDER = [7, 1, 15, 22, 10, 3, 18, 12, 5, 20, 9, 14, 2, 17, 11, 6, 24, 23, 13, 4, 19, 8, 16, 21];
  const SPECIAL = new Set([1, 12, 24]);
  const TONES = ['wine', 'pine', 'cream', 'wine', 'pine', 'gold'];

  // ---------- Capa de datos: real o de pruebas ----------
  const TEST_KEY = 'adv-test-progress';
  const testProgress = {
    load() { try { return JSON.parse(localStorage.getItem(TEST_KEY)) || { opened: {}, results: {} }; } catch { return { opened: {}, results: {} }; } },
    save(p) { try { localStorage.setItem(TEST_KEY, JSON.stringify(p)); } catch {} },
  };
  async function req(url, opts = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...opts,
      headers: { 'Content-Type': 'application/json', ...(PREVIEW ? { 'X-Requested-With': 'advent-admin' } : {}), ...(opts.headers || {}) } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.message || data.error || 'Error'), { status: r.status, data });
    return data;
  }
  // ---------- Versión publicada en GitHub Pages (sin servidor) ----------
  // La fecha se toma de la cabecera "Date" que devuelve GitHub (hora de internet),
  // así que cambiar la hora del móvil no adelanta ningún día.
  const STATIC = !!window.ADV_STATIC && !PREVIEW;
  function staticAPI() {
    const KEY = 'adv-progress';
    const prog = {
      load() { try { return JSON.parse(localStorage.getItem(KEY)) || { opened: {}, results: {} }; } catch { return { opened: {}, results: {} }; } },
      save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} },
    };
    let content = null;
    const decode = s => {
      const bin = atob(s), k = 'adviento-24-dic';
      const bytes = Uint8Array.from(bin, (c, i) => c.charCodeAt(0) ^ k.charCodeAt(i % k.length));
      return JSON.parse(new TextDecoder().decode(bytes));
    };
    async function load() {
      if (content) return content;
      const r = await fetch('content.json?v=' + Date.now(), { cache: 'no-store' });
      const raw = await r.json();
      content = { settings: raw.settings, days: decode(raw.payload) };
      return content;
    }
    async function realNow() {
      try {
        const r = await fetch('content.json?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
        const d = r.headers.get('date');
        if (d && !isNaN(Date.parse(d))) return new Date(d);
      } catch {}
      return new Date();
    }
    function madridToday(now) {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(now).reduce((a, x) => (a[x.type] = x.value, a), {});
      return { year: +p.year, month: +p.month, day: +p.day };
    }
    const upToFor = (t, yr) => t.year < yr ? 0 : t.year > yr ? 24 : t.month < 12 ? 0 : Math.min(24, t.day);
    let upTo = 0;
    async function refreshUpTo() {
      const c = await load();
      const today = madridToday(await realNow());
      upTo = upToFor(today, c.settings.calendarYear);
      return today;
    }
    return {
      async state() {
        const c = await load();
        const today = await refreshUpTo();
        const p = prog.load();
        const days = [];
        for (let n = 1; n <= 24; n++) {
          const d = c.days.find(x => x.day === n) || {};
          const unlocked = n <= upTo;
          days.push({ day: n, status: !unlocked ? 'locked' : p.opened[n] ? 'opened' : 'available', title: unlocked ? d.title : undefined, icon: unlocked ? d.icon : undefined });
        }
        return { settings: c.settings, days, unlockedUpTo: upTo, today };
      },
      async day(n) {
        await refreshUpTo();
        if (n > upTo) throw Object.assign(new Error('locked'), { status: 403 });
        const c = await load(), p = prog.load();
        return { day: c.days.find(d => d.day === n), result: p.results[n] || null, results: n === 24 ? p.results : undefined };
      },
      async open(n) { const p = prog.load(); if (!p.opened[n]) { p.opened[n] = new Date().toISOString(); prog.save(p); } },
      async result(n, result) {
        const p = prog.load();
        if (p.results[n] && p.results[n].final) return { result: p.results[n] };
        p.results[n] = result; prog.save(p); return { result };
      },
      async wallet() {
        const p = prog.load();
        return { vouchers: Object.entries(p.results).filter(([n, r]) => +n <= upTo && r && r.voucher)
          .map(([n, r]) => ({ day: +n, ...r.voucher })).sort((a, b) => a.day - b.day) };
      },
    };
  }

  const API = STATIC ? staticAPI() : PREVIEW ? {
    async state() {
      const s = await req('/api/admin/preview-state?date=' + encodeURIComponent(SIM_DATE));
      const tp = testProgress.load();
      s.days.forEach(d => { if (d.status === 'available' && tp.opened[d.day]) d.status = 'opened'; });
      return s;
    },
    async day(n) {
      if (n > state.unlockedUpTo) throw Object.assign(new Error('locked'), { status: 403 });
      const r = await req('/api/admin/day/' + n);
      const tp = testProgress.load();
      r.result = tp.results[n] || null;
      if (n === 24) r.results = tp.results;
      return r;
    },
    async open(n) { const tp = testProgress.load(); tp.opened[n] = new Date().toISOString(); testProgress.save(tp); },
    async result(n, result) {
      const tp = testProgress.load();
      if (tp.results[n] && tp.results[n].final) return { result: tp.results[n] };
      tp.results[n] = result; testProgress.save(tp); return { result };
    },
    async wallet() {
      const tp = testProgress.load();
      return { vouchers: Object.entries(tp.results).filter(([n, r]) => +n <= state.unlockedUpTo && r && r.voucher)
        .map(([n, r]) => ({ day: +n, ...r.voucher })).sort((a, b) => a.day - b.day) };
    },
  } : {
    state: () => req('/api/state'),
    day: n => req('/api/day/' + n),
    open: n => req(`/api/day/${n}/open`, { method: 'POST' }),
    result: (n, result) => req(`/api/day/${n}/result`, { method: 'POST', body: JSON.stringify({ result }) }),
    wallet: () => req('/api/wallet'),
  };

  let state = null;
  const fmtName = s => (s && !ADV.isPending(s)) ? s : '';

  // ---------- Pintar cabecera ----------
  function renderHeader() {
    const s = state.settings;
    document.title = (s.title || 'Calendario de Adviento');
    $('#title').textContent = s.title || 'Nuestro pequeño calendario de Adviento';
    $('#subtitle').textContent = s.subtitle || '';
    const her = fmtName(s.herName);
    $('#for-line').textContent = her ? `Para ${her}` : 'Para ti';
    $('#dedication').replaceChildren(...paragraphs(s.dedication));
    const me = fmtName(s.myName);
    $('#signature').textContent = me ? `— ${me}` : '';
    $('#footer-name').textContent = me || 'alguien que te quiere';

    // Cuenta atrás
    const t = state.today;
    const yr = s.calendarYear;
    let msg;
    if (t.year < yr || (t.year === yr && t.month < 12)) {
      const start = Date.UTC(yr, 11, 1), now = Date.UTC(t.year, t.month - 1, t.day);
      const n = Math.round((start - now) / 864e5);
      msg = [h('strong', null, n), n === 1 ? ' día para que empiece la magia' : ' días para que empiece la magia'];
    } else if (t.year === yr && t.month === 12 && t.day < 24) {
      const n = 25 - t.day;
      msg = ['Faltan ', h('strong', null, n), ' días para Navidad'];
    } else if (t.year === yr && t.month === 12 && t.day === 24) msg = ['Esta noche es ', h('strong', null, 'Nochebuena'), ' ✨'];
    else msg = [h('strong', null, '¡Feliz Navidad!'), ' 🎄'];
    $('#countdown-main').replaceChildren(...msg);

    const opened = state.days.filter(d => d.status === 'opened').length;
    $('#progress-text').textContent = `${opened} de 24 puertas abiertas`;
    $('#progress-bar').style.width = (opened / 24 * 100) + '%';

    const todayBtn = $('#today-btn');
    const todayN = state.unlockedUpTo;
    const inDec = t.year === yr && t.month === 12 && t.day <= 24;
    if (inDec && todayN >= 1) {
      const d = state.days[todayN - 1];
      todayBtn.hidden = false;
      todayBtn.textContent = d.status === 'opened' ? `Volver a ver el día ${todayN}` : `Abrir el regalo de hoy · día ${todayN}`;
      todayBtn.onclick = () => openDay(todayN, document.querySelector(`[data-day="${todayN}"]`));
    } else todayBtn.hidden = true;
  }

  // Próxima puerta (cuenta atrás a medianoche de Madrid; solo informativo)
  function nextDoorTicker() {
    const el = $('#next-door');
    const tick = () => {
      const t = state && state.today, yr = state && state.settings.calendarYear;
      const show = t && (t.year < yr || (t.year === yr && t.month < 12) || (t.year === yr && t.month === 12 && t.day < 24));
      if (!show) { el.hidden = true; return; }
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        .formatToParts(new Date()).reduce((a, p) => (a[p.type] = p.value, a), {});
      const secs = 86400 - ((+parts.hour % 24) * 3600 + +parts.minute * 60 + +parts.second);
      if (secs <= 1 && !PREVIEW) setTimeout(refresh, 2500);
      const hh = String(Math.floor(secs / 3600)).padStart(2, '0');
      const mm = String(Math.floor(secs % 3600 / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      el.hidden = PREVIEW;
      el.textContent = `Próxima puerta en ${hh}:${mm}:${ss}`;
    };
    tick(); setInterval(tick, 1000);
  }

  // ---------- Calendario ----------
  function renderCalendar() {
    const cal = $('#calendar');
    cal.replaceChildren();
    DOOR_ORDER.forEach((n, i) => {
      const d = state.days[n - 1];
      const tone = TONES[(n * 7) % TONES.length];
      const isToday = d.status !== 'locked' && n === state.unlockedUpTo && state.today.month === 12 && state.today.year === state.settings.calendarYear;
      const label = d.status === 'locked' ? `Día ${n}, bloqueado` : d.status === 'opened' ? `Día ${n}, ya abierto: ${d.title || ''}` : `Día ${n}, disponible para abrir`;
      const door = h('button', {
        class: `door tone-${tone} is-${d.status}${SPECIAL.has(n) ? ' special' : ''}${isToday ? ' is-today' : ''}`,
        'data-day': n, 'aria-label': label, style: { animationDelay: (i * 35) + 'ms' },
        onclick: e => openDay(n, e.currentTarget),
      },
        h('span', { class: 'door-inside', 'aria-hidden': 'true' }, h('span', { class: 'door-gift' }, d.icon || '🎁')),
        h('span', { class: 'door-leaf', 'aria-hidden': 'true' },
          h('span', { class: 'door-ornament' }),
          h('span', { class: 'door-num' }, n),
          d.status === 'locked' ? h('span', { class: 'door-lock' }, lockSvg()) : null,
          d.status === 'opened' ? h('span', { class: 'door-check' }, '♥') : null,
          isToday ? h('span', { class: 'door-ribbon' }, d.status === 'opened' ? 'Hoy ✓' : '¡Hoy!') : null),
      );
      cal.append(door);
    });
  }
  function lockSvg() {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '16'); s.setAttribute('height', '16');
    s.innerHTML = '<path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3A2 2 0 0 1 12 14Z"/>';
    return s;
  }

  // ---------- Abrir un día ----------
  let busy = false;
  async function openDay(n, doorEl) {
    if (busy) return;
    const d = state.days[n - 1];
    if (d.status === 'locked') {
      Sound.error(); vibrate(60);
      if (doorEl) { doorEl.classList.remove('shake'); void doorEl.offsetWidth; doorEl.classList.add('shake'); }
      toast(state.settings.lockedMessage || 'Esta puerta todavía está cerrada 🔒');
      return;
    }
    busy = true;
    try {
      Sound.ac();
      const dataP = API.day(n);
      if (doorEl && d.status !== 'opened') {
        doorEl.classList.add('opening'); Sound.chime(); vibrate([20, 40, 20]);
        await wait(ADV.reducedMotion() ? 50 : 750);
      } else Sound.click();
      const data = await dataP;
      if (d.status !== 'opened') { await API.open(n).catch(() => {}); d.status = 'opened'; }
      showExperience(n, data);
      renderCalendar(); renderHeader();
    } catch (e) {
      if (e.status === 403) toast(state.settings.lockedMessage || 'Esta puerta todavía está cerrada 🔒');
      else if (e.status === 401 && PREVIEW) toast('La sesión de administrador ha caducado. Vuelve a entrar en /admin.');
      else toast('No se ha podido abrir. Revisa la conexión e inténtalo otra vez.');
      if (doorEl) doorEl.classList.remove('opening');
    } finally { busy = false; }
  }

  // ---------- Ventana de la experiencia ----------
  let cleanup = null, lastFocus = null;
  function showExperience(n, data) {
    const day = data.day;
    const modal = $('#modal');
    const body = $('#sheet-body');
    $('#sheet-kicker').textContent = `Día ${n}`;
    $('#sheet-title').textContent = day.title || '';
    body.replaceChildren();
    body.scrollTop = 0;
    const ctx = {
      day: n, result: data.result, results: data.results || {}, settings: state.settings, preview: PREVIEW,
      async saveResult(r) {
        try { const res = await API.result(n, r); ctx.result = res.result; return res.result; }
        catch { toast('No se ha podido guardar. Revisa la conexión.'); return r; }
      },
      close: closeModal,
    };
    const render = ADV.Experiences[day.type];
    const wrap = h('div', { class: `x x-${day.type}` });
    body.append(wrap);
    lastFocus = document.activeElement;
    modal.hidden = false; // visible antes de pintar para que los lienzos midan bien
    try { cleanup = render ? render(wrap, day.data || {}, ctx) : null; }
    catch (err) { console.error(err); wrap.append(h('p', { class: 'x-intro' }, 'Ups, algo ha fallado al cargar esta sorpresa.')); }
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => modal.classList.add('open'));
    burst();
    setTimeout(() => $('#sheet-close').focus({ preventScroll: true }), 50);
  }
  function burst() {
    const b = $('#open-burst');
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  }
  function closeModal() {
    const modal = $('#modal');
    if (modal.hidden) return;
    if (typeof cleanup === 'function') { try { cleanup(); } catch {} }
    cleanup = null;
    modal.querySelectorAll('audio,video').forEach(m => m.pause());
    modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    setTimeout(() => { modal.hidden = true; $('#sheet-body').replaceChildren(); }, 320);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
    Sound.click();
  }

  // ---------- Cartera de vales ----------
  async function openWallet() {
    Sound.click();
    const modal = $('#modal');
    $('#sheet-kicker').textContent = 'Tu cartera';
    $('#sheet-title').textContent = 'Vales conseguidos';
    const body = $('#sheet-body');
    body.replaceChildren(h('p', { class: 'x-intro' }, 'Cargando…'));
    modal.hidden = false; document.body.classList.add('modal-open');
    requestAnimationFrame(() => modal.classList.add('open'));
    lastFocus = document.activeElement;
    try {
      const { vouchers } = await API.wallet();
      body.replaceChildren(
        h('p', { class: 'x-intro' }, vouchers.length ? 'Enséñame cualquiera de estos cuando quieras canjearlo 😌' : 'Todavía no tienes vales… pero van a llegar, prometido.'),
        h('div', { class: 'wallet-list' }, vouchers.map(v => voucherCard(v, { day: v.day }))));
    } catch { body.replaceChildren(h('p', { class: 'x-intro' }, 'No se ha podido cargar la cartera.')); }
  }

  // ---------- Sonido ----------
  function syncSoundBtn() {
    const b = $('#sound-btn');
    b.textContent = Sound.muted ? '🔇' : '🔊';
    b.setAttribute('aria-label', Sound.muted ? 'Activar sonido' : 'Silenciar sonido');
    b.setAttribute('aria-pressed', String(!Sound.muted));
  }

  async function refresh() {
    state = await API.state();
    renderHeader(); renderCalendar();
  }

  async function boot() {
    snow($('#snow'));
    $('#sheet-close').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    $('#sound-btn').addEventListener('click', () => { Sound.muted = !Sound.muted; syncSoundBtn(); Sound.click(); });
    $('#wallet-btn').addEventListener('click', openWallet);
    syncSoundBtn();

    if (PREVIEW) {
      const banner = $('#preview-banner');
      banner.hidden = false;
      const dt = SIM_DATE ? new Date(SIM_DATE + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : 'hoy';
      banner.replaceChildren(
        h('span', null, h('strong', null, 'Modo prueba'), ` · fecha simulada: ${dt} · no cuenta para ella`),
        h('a', { href: '/admin', class: 'pb-btn' }, 'Volver al panel'));
      document.body.classList.add('is-preview');
    }
    try {
      await refresh();
      document.body.classList.add('ready');
    } catch (e) {
      $('#calendar').replaceChildren(h('p', { class: 'load-error' },
        PREVIEW && e.status === 401 ? 'Necesitas iniciar sesión en el panel para usar la vista previa.' : 'No se ha podido cargar el calendario. Recarga la página.'));
    }
    nextDoorTicker();
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
