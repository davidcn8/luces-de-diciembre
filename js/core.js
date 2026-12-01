// =============================================================
//  Utilidades compartidas: DOM, sonidos, confeti, vales, etc.
// =============================================================
(function () {
  'use strict';

  // ---------- DOM ----------
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, val] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, val) : (el.style[p] = val);
      }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v; // solo con cadenas internas, nunca datos del usuario
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Párrafos a partir de un texto con líneas en blanco
  function paragraphs(text, cls) {
    return String(text || '').split(/\n\s*\n/).filter(Boolean).map(p =>
      h('p', { class: cls }, ...p.split('\n').flatMap((line, i) => i ? [h('br'), line] : [line])));
  }
  const isPending = s => typeof s === 'string' && s.includes('[PENDIENTE');

  // Imagen o marcador provisional bonito
  function photo(src, alt = '', cls = '') {
    if (!src) {
      return h('div', { class: 'photo-placeholder ' + cls, role: 'img', 'aria-label': 'Foto pendiente' },
        h('span', { class: 'ph-icon' }, '📷'), h('span', null, 'Foto pendiente'));
    }
    return h('img', { src, alt, class: cls, loading: 'lazy', decoding: 'async', draggable: 'false' });
  }

  function shuffle(arr, seed) {
    const a = arr.slice();
    let s = seed == null ? Math.random() * 1e9 : seed;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((seed == null ? Math.random() : rnd()) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- Sonido (sintetizado, sin archivos) ----------
  const Sound = {
    ctx: null,
    get muted() { try { return localStorage.getItem('adv-muted') === '1'; } catch { return false; } },
    set muted(v) { try { localStorage.setItem('adv-muted', v ? '1' : '0'); } catch {} },
    ac() {
      if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; this.ctx = new C(); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur = 0.15, { type = 'sine', vol = 0.15, delay = 0, slide = 0 } = {}) {
      if (this.muted) return;
      const ac = this.ac(); if (!ac) return;
      const t = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur = 0.2, vol = 0.08, freq = 1800) {
      if (this.muted) return;
      const ac = this.ac(); if (!ac) return;
      const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
      const g = ac.createGain(); g.gain.value = vol;
      src.connect(f).connect(g).connect(ac.destination); src.start();
    },
    click() { this.tone(880, 0.06, { type: 'triangle', vol: 0.08 }); },
    tick() { this.tone(1400, 0.03, { type: 'square', vol: 0.03 }); },
    pop() { this.tone(520, 0.12, { type: 'sine', vol: 0.15, slide: 1.8 }); },
    paper() { this.noise(0.25, 0.1, 2500); },
    chime() { [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.6, { vol: 0.07, delay: i * 0.09 })); },
    success() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.09, delay: i * 0.08 })); },
    error() { this.tone(220, 0.25, { type: 'sawtooth', vol: 0.05, slide: 0.7 }); },
    magic() { for (let i = 0; i < 8; i++) this.tone(1200 + Math.random() * 1600, 0.4, { vol: 0.04, delay: i * 0.05 }); },
  };

  const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

  // ---------- Confeti ----------
  function confetti({ count = 120, hearts = false, origin } = {}) {
    if (reducedMotion()) return;
    const c = h('canvas', { class: 'confetti-canvas', 'aria-hidden': 'true' });
    document.body.append(c);
    const ctx = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
    const colors = ['#c9a24a', '#e8cf8a', '#8e1b2b', '#b8323f', '#2f6b45', '#f6efe2'];
    const ox = (origin ? origin.x : innerWidth / 2) * dpr, oy = (origin ? origin.y : innerHeight / 2.5) * dpr;
    const parts = Array.from({ length: count }, () => ({
      x: ox, y: oy, vx: (Math.random() - 0.5) * 16 * dpr, vy: (Math.random() * -14 - 4) * dpr,
      r: (Math.random() * 5 + 4) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
      col: colors[(Math.random() * colors.length) | 0], heart: hearts && Math.random() < 0.5, life: 0,
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of parts) {
        p.life++; p.vy += 0.35 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (p.y < H + 40) alive++;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
        ctx.globalAlpha = Math.max(0, 1 - p.life / 180);
        if (p.heart) { ctx.font = `${p.r * 3}px serif`; ctx.fillText('♥', -p.r, p.r); }
        else ctx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2);
        ctx.restore();
      }
      if (alive && parts[0].life < 200) raf = requestAnimationFrame(draw); else c.remove();
    };
    draw();
  }

  // ---------- Vale (tarjeta reutilizable) ----------
  function voucherCard(v, { day, extra } = {}) {
    v = v || {};
    return h('div', { class: 'voucher' },
      h('div', { class: 'voucher-edge' }),
      h('div', { class: 'voucher-body' },
        h('div', { class: 'voucher-top' },
          h('span', { class: 'voucher-kicker' }, 'Vale por'),
          day ? h('span', { class: 'voucher-day' }, 'Día ' + day) : null),
        h('div', { class: 'voucher-icon', 'aria-hidden': 'true' }, v.icon || '🎁'),
        h('h3', { class: 'voucher-title' }, v.title || ''),
        h('p', { class: 'voucher-text' }, v.text || ''),
        extra || null,
        v.conditions ? h('p', { class: 'voucher-cond' }, v.conditions) : null,
        h('div', { class: 'voucher-sign' }, 'Válido para siempre · con amor')));
  }

  function toast(msg, ms = 2600) {
    const t = h('div', { class: 'toast', role: 'status' }, msg);
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, ms);
  }

  // Shake detector (agitar el móvil). Devuelve función para quitarlo.
  function onShake(cb) {
    let last = 0;
    const handler = e => {
      const a = e.accelerationIncludingGravity; if (!a) return;
      const force = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
      if (force > 32 && Date.now() - last > 900) { last = Date.now(); cb(); }
    };
    window.addEventListener('devicemotion', handler);
    return () => window.removeEventListener('devicemotion', handler);
  }
  async function askMotionPermission() {
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        await DeviceMotionEvent.requestPermission();
      }
    } catch {}
  }

  // ---------- Nieve de fondo ----------
  function snow(canvas) {
    if (reducedMotion()) return;
    const ctx = canvas.getContext('2d');
    let W, H, flakes, raf;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const init = () => {
      W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr;
      const n = Math.round(Math.min(90, innerWidth / 9));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.2 + 0.6) * dpr,
        s: (Math.random() * 0.5 + 0.25) * dpr, w: Math.random() * 6.28, o: Math.random() * 0.5 + 0.35,
      }));
    };
    init();
    addEventListener('resize', init);
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.s; f.w += 0.01; f.x += Math.sin(f.w) * 0.35 * dpr;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        ctx.globalAlpha = f.o; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf); else draw();
    });
    draw();
  }

  window.ADV = { h, $, $$, wait, paragraphs, photo, shuffle, Sound, vibrate, confetti, voucherCard, toast, onShake,
    askMotionPermission, snow, isPending, reducedMotion };
})();
