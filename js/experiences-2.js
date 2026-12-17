// =============================================================
//  Experiencias de los días (parte 2)
// =============================================================
(function () {
  'use strict';
  const { h, wait, paragraphs, photo, shuffle, Sound, vibrate, confetti, voucherCard, toast } = ADV;
  const X = ADV.Experiences = ADV.Experiences || {};
  const intro = t => t ? h('p', { class: 'x-intro' }, t) : '';

  // ======================= 13 · ESTO O AQUELLO =======================
  X.thisorthat = (root, d, ctx) => {
    const qs = (d.questions || []).filter(q => q && q.a && q.b);
    let i = 0, same = 0;
    const picks = [];
    const stage = h('div', { class: 'tot-stage' });
    root.append(intro(d.intro), stage);
    function q() {
      const item = qs[i];
      const bar = h('div', { class: 'tot-bar' }, h('span', { style: { width: (i / qs.length * 100) + '%' } }));
      const choose = (side, el) => {
        [...stage.querySelectorAll('.tot-card')].forEach(b => b.disabled = true);
        el.classList.add('chosen'); Sound.pop(); vibrate(15);
        const match = side === (item.mine || '').toLowerCase();
        if (match) same++;
        picks.push({ a: item.a, b: item.b, me: item.mine, you: side, match });
        const badge = h('span', { class: 'tot-badge ' + (match ? 'yes' : 'no') }, match ? '¡Yo también! ♥' : 'Yo elegí la otra 😏');
        el.append(badge);
        setTimeout(() => { i++; i < qs.length ? q() : end(); }, 900);
      };
      const A = h('button', { class: 'tot-card a', onclick: e => choose('a', e.currentTarget) }, h('span', null, item.a));
      const B = h('button', { class: 'tot-card b', onclick: e => choose('b', e.currentTarget) }, h('span', null, item.b));
      stage.replaceChildren(bar, h('p', { class: 'quiz-count' }, `${i + 1} / ${qs.length}`), h('div', { class: 'tot-pair' }, A, h('span', { class: 'tot-or' }, 'o'), B));
    }
    function end() {
      const pct = Math.round(same / qs.length * 100);
      const rs = (d.results || []).slice().sort((a, b) => a.min - b.min);
      let r = rs[0] || { text: '' }; rs.forEach(x => { if (pct >= x.min) r = x; });
      stage.replaceChildren(h('div', { class: 'quiz-end' },
        h('div', { class: 'score-ring', style: { '--p': pct / 100 } }, h('span', null, pct + '%')),
        h('h3', { class: 'result-title' }, 'de compatibilidad'),
        h('p', null, r.text),
        h('ul', { class: 'tot-list' }, picks.map(p => h('li', { class: p.match ? 'yes' : 'no' },
          h('span', null, p.you === 'a' ? p.a : p.b), h('span', { class: 'tot-vs' }, p.match ? '=' : '≠'), h('span', null, p.me === 'a' ? p.a : p.b)))),
        h('p', { class: 'muted small' }, 'Izquierda: tú · Derecha: yo'),
        h('button', { class: 'cta ghost', onclick: () => { i = 0; same = 0; picks.length = 0; q(); } }, 'Repetir')));
      Sound.chime(); confetti({ count: 60 + pct, hearts: pct >= 50 });
      ctx.saveResult({ percent: pct });
    }
    if (ctx.result && ctx.result.percent != null) {
      stage.replaceChildren(h('div', { class: 'quiz-start' },
        h('div', { class: 'score-ring', style: { '--p': ctx.result.percent / 100 } }, h('span', null, ctx.result.percent + '%')),
        h('p', null, 'Esta fue nuestra compatibilidad.'),
        h('button', { class: 'cta', onclick: q }, 'Volver a jugar')));
    } else q();
  };

  // ======================= 14 · POSTALES =======================
  X.postcards = (root, d) => {
    const places = (d.places || []);
    const track = h('div', { class: 'pc-track' }, places.map((p, i) => {
      const card = h('button', { class: 'postcard', 'aria-label': `Postal: ${p.name || ''}. Toca para darle la vuelta`, style: { '--tilt': ((i % 3) - 1) * 2.5 + 'deg' } },
        h('span', { class: 'pc-pin', 'aria-hidden': 'true' }),
        h('span', { class: 'pc-inner' },
          h('span', { class: 'pc-front' }, photo(p.image, p.name, 'pc-img'), h('span', { class: 'pc-name' }, p.name || '')),
          h('span', { class: 'pc-back' },
            h('span', { class: 'pc-stamp' }, '❄'),
            h('span', { class: 'pc-postmark' }, p.date || ''),
            h('span', { class: 'pc-text' }, p.text || ''),
            h('span', { class: 'pc-to' }, 'Para: ti ♥'))));
      card.addEventListener('click', () => { card.classList.toggle('flipped'); Sound.paper(); });
      return card;
    }));
    const dots = h('div', { class: 'pc-dots' }, places.map((_, i) => h('i', { class: i ? '' : 'on' })));
    root.append(intro(d.intro), h('div', { class: 'pc-line', 'aria-hidden': 'true' }), track, dots);
    track.addEventListener('scroll', () => {
      const k = Math.round(track.scrollLeft / (track.scrollWidth / places.length));
      [...dots.children].forEach((x, i) => x.classList.toggle('on', i === k));
    }, { passive: true });
  };

  // ======================= 15 · TICKET =======================
  X.ticket = (root, d, ctx) => {
    const v = d.voucher || {};
    const stub = h('div', { class: 'tk-stub' }, h('span', { class: 'tk-adm' }, 'ADMIT ONE'), h('span', { class: 'tk-no' }, 'Nº 15'));
    const handle = h('button', { class: 'tk-handle', 'aria-label': 'Arrancar el ticket' }, '✂');
    const ticket = h('div', { class: 'ticket' },
      h('div', { class: 'tk-main' },
        h('span', { class: 'tk-kicker' }, 'Vale por'),
        h('span', { class: 'tk-icon' }, v.icon || '🎟️'),
        h('h3', { class: 'tk-title' }, v.title || ''),
        h('p', { class: 'tk-text' }, v.text || ''),
        v.conditions ? h('p', { class: 'tk-cond' }, v.conditions) : null),
      h('div', { class: 'tk-perf' }, handle, h('span', { class: 'tk-tear' })),
      stub);
    const hint = h('p', { class: 'x-hint pulse' }, 'Arrastra las tijeras hacia abajo ✂');
    root.append(intro(d.intro), h('div', { class: 'tk-stage' }, ticket), hint);
    const done = () => {
      ticket.classList.add('torn'); hint.textContent = '¡Tuyo! Guardado en tu cartera 🎟️'; hint.classList.remove('pulse');
      handle.remove();
    };
    if (ctx.result && ctx.result.voucher) { done(); return; }
    let startY = null, p = 0, finished = false;
    const H = () => ticket.getBoundingClientRect().height;
    const set = v => { p = Math.max(0, Math.min(1, v)); ticket.style.setProperty('--tear', p); };
    const finish = () => {
      if (finished) return; finished = true;
      set(1); Sound.paper(); Sound.success(); vibrate([20, 30, 60]); confetti({ count: 100 });
      done(); ctx.saveResult({ voucher: v });
    };
    handle.addEventListener('pointerdown', e => { startY = e.clientY - p * H(); handle.setPointerCapture(e.pointerId); });
    handle.addEventListener('pointermove', e => {
      if (startY == null || finished) return;
      const before = p;
      set((e.clientY - startY) / H());
      if (Math.floor(p * 12) !== Math.floor(before * 12)) { Sound.noise(0.06, 0.06, 2800); vibrate(5); }
      if (p > 0.9) finish();
    });
    const up = () => { startY = null; if (!finished) set(p > 0.6 ? 1 : 0), p >= 1 && finish(); };
    handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    handle.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } });
  };

  // ======================= 16 · SOPA DE LETRAS =======================
  X.wordsearch = (root, d, ctx) => {
    const clean = s => String(s || '').toUpperCase().normalize('NFD').replace(/(?!̃)[̀-ͯ]/g, '').normalize('NFC').replace(/[^A-ZÑ]/g, '');
    const words = (d.words || []).map(clean).filter(w => w.length >= 2);
    const phrase = clean(d.hiddenPhrase);
    let seed = 2412;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1]];
    let N = Math.max(8, ...words.map(w => w.length)), grid, placed;
    for (let attempt = 0; attempt < 400; attempt++) {
      if (attempt && attempt % 40 === 0) N++;
      grid = Array.from({ length: N }, () => Array(N).fill(''));
      placed = [];
      let ok = true;
      for (const w of [...words].sort((a, b) => b.length - a.length)) {
        let put = false;
        for (let t = 0; t < 200 && !put; t++) {
          const [dr, dc] = DIRS[Math.floor(rnd() * DIRS.length)];
          const r0 = Math.floor(rnd() * N), c0 = Math.floor(rnd() * N);
          const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
          if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
          let fits = true;
          for (let k = 0; k < w.length; k++) { const ch = grid[r0 + dr * k][c0 + dc * k]; if (ch && ch !== w[k]) { fits = false; break; } }
          if (!fits) continue;
          const cells = [];
          for (let k = 0; k < w.length; k++) { grid[r0 + dr * k][c0 + dc * k] = w[k]; cells.push((r0 + dr * k) * N + c0 + dc * k); }
          placed.push({ w, cells }); put = true;
        }
        if (!put) { ok = false; break; }
      }
      const empties = grid.flat().filter(c => !c).length;
      if (ok && empties >= phrase.length) break;
    }
    // Rellenar: primero la frase oculta (en orden de lectura), luego letras al azar
    const phraseCells = [];
    const FILL = 'AEIOUSRNLTCDMPBGVA';
    let pi = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c]) {
      if (pi < phrase.length) { grid[r][c] = phrase[pi++]; phraseCells.push(r * N + c); }
      else grid[r][c] = FILL[Math.floor(rnd() * FILL.length)];
    }
    const found = new Set();
    const list = h('ul', { class: 'ws-words' }, placed.map(p => h('li', { 'data-w': p.w }, p.w)));
    const board = h('div', { class: 'ws-grid', style: { '--n': N }, role: 'grid', 'aria-label': 'Sopa de letras' },
      grid.flat().map((ch, i) => h('span', { class: 'ws-cell', 'data-i': i }, ch)));
    const reveal = h('p', { class: 'ws-phrase', 'aria-live': 'polite' });
    root.append(intro(d.intro), board, list, reveal);

    const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.classList.contains('ws-cell') ? +el.dataset.i : null; };
    let start = null, cur = [], anchorTap = null;
    const lineCells = (a, b) => {
      const r0 = Math.floor(a / N), c0 = a % N, r1 = Math.floor(b / N), c1 = b % N;
      const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0);
      const len = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
      if (!(r0 === r1 || c0 === c1 || Math.abs(r1 - r0) === Math.abs(c1 - c0))) return [a];
      return Array.from({ length: len + 1 }, (_, k) => (r0 + dr * k) * N + c0 + dc * k);
    };
    const paint = () => board.querySelectorAll('.ws-cell').forEach(el => el.classList.toggle('sel', cur.includes(+el.dataset.i)));
    const tryWord = () => {
      const s = cur.map(i => grid[Math.floor(i / N)][i % N]).join('');
      const hit = placed.find(p => !found.has(p.w) && (p.w === s || p.w === [...s].reverse().join('')) && p.cells.length === cur.length);
      if (hit) {
        found.add(hit.w); Sound.success(); vibrate(25);
        cur.forEach(i => board.children[i].classList.add('found', 'c' + (found.size % 5)));
        list.querySelector(`[data-w="${hit.w}"]`).classList.add('done');
        if (found.size === placed.length) win();
        return true;
      }
      return false;
    };
    board.addEventListener('pointerdown', e => {
      const i = cellAt(e.clientX, e.clientY); if (i == null) return;
      e.preventDefault(); board.setPointerCapture(e.pointerId);
      start = i; cur = [i]; paint(); Sound.tick();
    });
    board.addEventListener('pointermove', e => {
      if (start == null) return;
      const i = cellAt(e.clientX, e.clientY); if (i == null) return;
      const nc = lineCells(start, i);
      if (nc.length !== cur.length) Sound.tick();
      cur = nc; paint();
    });
    board.addEventListener('pointerup', () => {
      if (start == null) return;
      if (cur.length === 1) {
        // Modo toque-toque: primera letra, luego última
        if (anchorTap != null && anchorTap !== cur[0]) { cur = lineCells(anchorTap, cur[0]); if (!tryWord()) Sound.error(); anchorTap = null; }
        else { anchorTap = cur[0]; board.children[anchorTap].classList.add('anchor'); start = null; return; }
      } else if (!tryWord()) Sound.error();
      board.querySelectorAll('.anchor').forEach(x => x.classList.remove('anchor'));
      anchorTap = null; start = null; cur = []; paint();
    });
    async function win() {
      await wait(500);
      board.classList.add('done');
      let text = '';
      for (let k = 0; k < phraseCells.length; k++) {
        board.children[phraseCells[k]].classList.add('phrase');
        Sound.tone(700 + k * 30, 0.15, { vol: 0.05 });
        await wait(110);
      }
      // Mostrar la frase con sus espacios originales
      text = String(d.hiddenPhrase || '').toUpperCase();
      reveal.textContent = text;
      reveal.classList.add('show');
      confetti({ count: 120, hearts: true }); Sound.chime();
      ctx.saveResult({ done: true });
    }
  };

  // ======================= 17 · ELIGE TU CITA =======================
  X.adventure = (root, d, ctx) => {
    const steps = (d.steps || []).filter(s => s && s.options && s.options.length);
    const choices = [];
    const book = h('div', { class: 'adv-book' });
    root.append(intro(d.intro), book);
    const compose = cs => {
      const t = cs.map(c => c.text).filter(Boolean);
      if (!t.length) return '';
      let s = 'Ese día ' + t[0];
      for (let k = 1; k < t.length; k++) s += (k === t.length - 1 && !/^y /.test(t[k]) ? ' y ' : ', ') + t[k];
      return s + '.';
    };
    const voucherFor = cs => ({ icon: '💞', title: d.voucherTitle || 'Nuestra cita', text: compose(cs), conditions: cs.map(c => (c.emoji || '') + ' ' + c.label).join(' · ') });
    function page(i) {
      const s = steps[i];
      const opts = h('div', { class: 'adv-opts' }, s.options.map((o, k) => h('button', {
        class: 'adv-opt', style: { animationDelay: 300 + k * 120 + 'ms' },
        onclick: () => { Sound.paper(); choices.push(o); book.classList.add('turn'); setTimeout(() => { book.classList.remove('turn'); i + 1 < steps.length ? page(i + 1) : end(); }, 450); },
      }, h('span', { class: 'adv-emoji' }, o.emoji || '✦'), h('span', null, o.label))));
      book.replaceChildren(
        h('p', { class: 'adv-chapter' }, `Capítulo ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i] || i + 1}`),
        h('p', { class: 'adv-story' }, s.story || ''), opts);
    }
    function end(saved) {
      const v = saved || voucherFor(choices);
      book.replaceChildren(h('p', { class: 'adv-chapter' }, 'Fin… o más bien, el principio'), voucherCard(v, { day: ctx.day }),
        h('p', { class: 'x-hint' }, saved ? 'Esta es la cita que elegiste ♥' : '¡Hecho! Esta cita es real y está en tu cartera 🎟️'));
      if (!saved) { Sound.chime(); confetti({ count: 120, hearts: true }); ctx.saveResult({ voucher: v, final: true }); }
    }
    if (ctx.result && ctx.result.voucher) end(ctx.result.voucher); else page(0);
  };

  // ======================= 18 · ÁLBUM =======================
  X.album = (root, d) => {
    const pages = (d.pages || []);
    let i = -1; // -1 = portada
    const view = h('div', { class: 'alb-view' });
    const prev = h('button', { class: 'alb-nav', 'aria-label': 'Página anterior' }, '‹');
    const next = h('button', { class: 'alb-nav', 'aria-label': 'Página siguiente' }, '›');
    const count = h('span', { class: 'alb-count' });
    root.append(h('div', { class: 'alb-book' }, view), h('div', { class: 'alb-bar' }, prev, count, next));
    function render(dir) {
      const pg = i < 0
        ? h('div', { class: 'alb-page alb-cover' }, h('span', { class: 'alb-orn' }, '❦'), h('h3', null, d.cover || 'Nuestro álbum'), h('p', null, 'Desliza para pasar página'))
        : h('div', { class: 'alb-page' }, photo(pages[i].image, '', 'alb-img'), h('p', { class: 'alb-date' }, pages[i].date || ''), h('p', { class: 'alb-note' }, pages[i].note || ''));
      if (dir) pg.classList.add(dir > 0 ? 'from-right' : 'from-left');
      view.replaceChildren(pg);
      prev.disabled = i < 0; next.disabled = i >= pages.length - 1;
      count.textContent = i < 0 ? 'Portada' : `${i + 1} / ${pages.length}`;
    }
    const go = dir => { const n = i + dir; if (n < -1 || n > pages.length - 1) return; i = n; Sound.paper(); render(dir); };
    prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
    let sx = null;
    view.addEventListener('pointerdown', e => sx = e.clientX);
    view.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); else if (i < 0) go(1); });
    const key = e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', key);
    render();
    return () => document.removeEventListener('keydown', key);
  };

  // ======================= 19 · PUZZLE =======================
  X.puzzle = (root, d, ctx) => {
    const S = 3, T = S * S;
    let pos = [...Array(T).keys()]; // pos[tile] = casilla
    let moves = 0, solved = false;
    const board = h('div', { class: 'pz-board' });
    const info = h('div', { class: 'pz-info' }, h('span', { class: 'pz-moves' }, 'Movimientos: 0'));
    const peek = h('button', { class: 'link-btn' }, '👁 Ver la foto');
    const msg = h('div', { class: 'pz-msg', 'aria-live': 'polite' });
    root.append(intro(d.intro), board, info, peek, msg);
    const img = d.image;
    const tiles = [];
    for (let t = 0; t < T - 1; t++) {
      const r = Math.floor(t / S), c = t % S;
      const tile = h('button', { class: 'pz-tile' + (img ? '' : ' noimg'), 'aria-label': `Pieza ${t + 1}`,
        style: img ? { backgroundImage: `url("${img}")`, backgroundPosition: `${c * 50}% ${r * 50}%` } : {} }, img ? '' : String(t + 1));
      tile.addEventListener('click', () => tryMove(t));
      tiles.push(tile); board.append(tile);
    }
    const ghost = h('div', { class: 'pz-full', style: img ? { backgroundImage: `url("${img}")` } : {} }, img ? '' : 'Foto pendiente');
    board.append(ghost);
    const place = () => tiles.forEach((tile, t) => { const p = pos[t]; tile.style.transform = `translate(${(p % S) * 100}%, ${Math.floor(p / S) * 100}%)`; });
    const empty = () => pos[T - 1];
    const adj = (a, b) => (Math.abs(a % S - b % S) + Math.abs(Math.floor(a / S) - Math.floor(b / S))) === 1;
    function tryMove(t) {
      if (solved) return;
      if (!adj(pos[t], empty())) { Sound.error(); return; }
      [pos[t], pos[T - 1]] = [pos[T - 1], pos[t]];
      moves++; info.querySelector('.pz-moves').textContent = 'Movimientos: ' + moves;
      Sound.tick(); place();
      if (pos.every((p, k) => p === k)) win();
    }
    function scramble() {
      pos = [...Array(T).keys()];
      let prevE = -1;
      for (let k = 0; k < 160; k++) {
        const e = empty();
        const cand = pos.map((p, t) => t).filter(t => t !== T - 1 && adj(pos[t], e) && pos[t] !== prevE);
        const t = cand[Math.floor(Math.random() * cand.length)];
        prevE = e; [pos[t], pos[T - 1]] = [pos[T - 1], pos[t]];
      }
      if (pos.every((p, k) => p === k)) return scramble();
      moves = 0; solved = false; place();
    }
    function win() {
      solved = true; board.classList.add('solved');
      setTimeout(() => {
        Sound.chime(); confetti({ count: 140, hearts: true });
        msg.replaceChildren(h('p', { class: 'pz-message' }, d.message || ''), h('p', { class: 'muted' }, `${moves} movimientos`),
          h('button', { class: 'cta ghost', onclick: () => { board.classList.remove('solved'); msg.replaceChildren(); scramble(); } }, 'Jugar otra vez'));
        ctx.saveResult({ moves });
      }, 500);
    }
    const show = v => board.classList.toggle('peek', v);
    peek.addEventListener('pointerdown', () => show(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => peek.addEventListener(ev, () => show(false)));
    peek.addEventListener('click', e => { if (e.detail === 0) { show(true); setTimeout(() => show(false), 1500); } });
    scramble();
  };

  // ======================= 20 · CONSTELACIÓN =======================
  X.constellation = (root, d, ctx) => {
    const wishes = (d.wishes || []).filter(Boolean);
    const n = Math.max(3, wishes.length);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-20 -18 40 36'); svg.classList.add('cs-sky');
    // Estrellas de fondo
    for (let k = 0; k < 60; k++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', (Math.random() * 40 - 20).toFixed(2)); c.setAttribute('cy', (Math.random() * 36 - 18).toFixed(2));
      c.setAttribute('r', (Math.random() * 0.15 + 0.05).toFixed(2)); c.setAttribute('class', 'cs-bg'); c.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
      svg.append(c);
    }
    const lines = document.createElementNS(NS, 'g'); svg.append(lines);
    // Puntos sobre una curva de corazón
    const pts = Array.from({ length: n }, (_, k) => {
      const t = Math.PI - (k / n) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return { x: x * 0.95, y: y * 0.95 + 1 };
    });
    let step = 0;
    const stars = pts.map((p, k) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'cs-star'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `Estrella ${k + 1}`);
      g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      g.innerHTML = '<circle class="cs-hit" r="2.6"/><circle class="cs-glow" r="1.4"/><path class="cs-shape" d="M0-1.2L.35-.35 1.2 0 .35.35 0 1.2-.35.35-1.2 0-.35-.35Z"/>';
      g.addEventListener('click', () => tap(k));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(k); } });
      svg.append(g); return g;
    });
    const wishList = h('ol', { class: 'cs-wishes' });
    const finalP = h('p', { class: 'cs-final' });
    root.append(intro(d.intro), h('div', { class: 'cs-wrap' }, svg), wishList, finalP);
    const line = (a, b) => {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
      l.setAttribute('class', 'cs-line'); lines.append(l);
    };
    const mark = () => stars.forEach((s, k) => { s.classList.toggle('next', k === step); s.classList.toggle('lit', k < step); });
    function tap(k, silent) {
      if (k !== step) { if (!silent) { Sound.error(); stars[step] && stars[step].classList.add('nudge'); setTimeout(() => stars[step] && stars[step].classList.remove('nudge'), 500); } return; }
      if (step > 0) line(pts[step - 1], pts[step]);
      if (wishes[k]) wishList.append(h('li', { class: silent ? '' : 'fade-in' }, wishes[k]));
      step++;
      if (!silent) { Sound.tone(880 + k * 110, 0.6, { vol: 0.08 }); vibrate(15); }
      mark();
      if (step === n) {
        line(pts[n - 1], pts[0]);
        svg.classList.add('complete');
        finalP.textContent = d.finalMessage || '';
        if (!silent) { setTimeout(() => { Sound.magic(); confetti({ count: 120, hearts: true }); finalP.classList.add('show'); }, 600); ctx.saveResult({ done: true }); }
        else finalP.classList.add('show');
      }
    }
    mark();
    if (ctx.result && ctx.result.done) for (let k = 0; k < n; k++) tap(k, true);
  };

  // ======================= 21 · TRES CAJAS =======================
  X.boxes = (root, d, ctx) => {
    const boxes = (d.boxes || []).slice(0, 3);
    const looks = [['#8e1b2b', '#e8cf8a', 'sm'], ['#1f3d2b', '#c9a24a', 'lg'], ['#f6efe2', '#8e1b2b', 'md']];
    let sel = null;
    const row = h('div', { class: 'bx-row' });
    const confirm = h('div', { class: 'bx-confirm', hidden: true });
    const out = h('div', { class: 'bx-out' });
    root.append(intro(d.intro), row, confirm, out);
    const els = boxes.map((b, k) => {
      const [bg, rib, size] = looks[k % 3];
      const el = h('button', { class: `gift ${size}`, style: { '--bg': bg, '--rib': rib }, 'aria-label': `Regalo ${k + 1}` },
        h('span', { class: 'gift-lid' }, h('span', { class: 'gift-bow' })), h('span', { class: 'gift-box' }), h('span', { class: 'gift-q' }, '?'));
      el.addEventListener('click', () => choose(k));
      row.append(el); return el;
    });
    function choose(k) {
      if (row.classList.contains('decided')) return;
      sel = k; Sound.pop(); vibrate(15);
      els.forEach((e, i) => e.classList.toggle('picked', i === k));
      confirm.hidden = false;
      confirm.replaceChildren(h('p', null, '¿Segura? Solo puedes quedarte con uno…'),
        h('button', { class: 'cta', onclick: () => open(k) }, 'Me quedo con este'));
    }
    function open(k, saved) {
      row.classList.add('decided'); confirm.hidden = true;
      els.forEach((e, i) => { e.disabled = true; e.classList.toggle('chosen', i === k); e.classList.toggle('other', i !== k); });
      const v = boxes[k].voucher;
      const show = () => {
        out.replaceChildren(voucherCard(v, { day: ctx.day }),
          h('details', { class: 'bx-others' }, h('summary', null, 'Lo que pudo ser 😏'),
            h('ul', null, boxes.map((b, i) => i === k ? null : h('li', null, `${b.voucher.icon || '🎁'} ${b.voucher.title}`)))));
      };
      if (saved) return show();
      Sound.magic(); vibrate([20, 40, 60]);
      setTimeout(() => { show(); confetti({ count: 140 }); Sound.success(); }, 900);
      ctx.saveResult({ choice: k, voucher: v, final: true });
    }
    if (ctx.result && ctx.result.choice != null && boxes[ctx.result.choice]) open(ctx.result.choice, true);
  };

  // ======================= 22 · TARJETA DE EMBARQUE =======================
  X.boarding = (root, d, ctx) => {
    const field = (l, v, cls = '') => h('div', { class: 'bp-field ' + cls }, h('span', { class: 'bp-l' }, l), h('span', { class: 'bp-v' }, v || '—'));
    const dest = h('div', { class: 'bp-dest' }, h('span', { class: 'bp-code' }, d.toCode && d.toCode !== '???' ? d.toCode : '✦'), h('span', { class: 'bp-city' }, d.to || ''));
    const pass = h('div', { class: 'bp' },
      h('div', { class: 'bp-head' }, h('span', null, '✈ Amor Airlines'), h('span', null, 'BOARDING PASS')),
      h('div', { class: 'bp-route' },
        h('div', { class: 'bp-from' }, h('span', { class: 'bp-code' }, (d.from || '').slice(0, 3).toUpperCase() || 'MAD'), h('span', { class: 'bp-city' }, d.from || '')),
        h('span', { class: 'bp-plane' }, '✈'),
        h('div', { class: 'bp-dest-wrap' }, dest)),
      h('div', { class: 'bp-grid' },
        field('Pasajera', d.passenger, 'wide'), field('Vuelo', d.flight), field('Fecha', d.date),
        field('Puerta', d.gate), field('Asiento', d.seat)),
      h('div', { class: 'bp-barcode', 'aria-hidden': 'true' }));
    const slot = h('div', { class: 'bp-printer' }, h('span', { class: 'bp-slot' }), h('span', { class: 'bp-led' }));
    const out = h('div', { class: 'bp-out' });
    root.append(intro(d.intro), slot, h('div', { class: 'bp-clip' }, pass), out);
    const voucher = { icon: '✈️', title: 'Escapada: ' + (d.to || 'destino sorpresa'), text: d.message || '', conditions: [d.date, d.seat].filter(Boolean).join(' · ') };
    const finish = () => {
      out.replaceChildren(h('p', { class: 'bp-msg fade-in' }, d.message || ''));
      ctx.saveResult({ voucher: { ...voucher, title: 'Escapada: ' + (d.to || 'destino sorpresa') } });
    };
    (async () => {
      const already = ctx.result && ctx.result.voucher;
      if (!already) {
        for (let k = 0; k < 10; k++) { Sound.tone(180 + (k % 2) * 30, 0.08, { type: 'square', vol: 0.025, delay: k * 0.12 }); }
        vibrate([10, 30, 10, 30, 10, 30]);
      }
      pass.classList.add('print');
      await wait(already ? 50 : 1600);
      if (d.hideDestination && !already) {
        const host = h('div', { class: 'bp-scratch' });
        dest.append(host);
        ADV.scratchLayer(host, { label: 'Rasca', brush: 16, threshold: 0.5, onDone: () => { Sound.chime(); confetti({ count: 140 }); finish(); } });
      } else if (!already) { Sound.chime(); confetti({ count: 100 }); finish(); }
      else out.replaceChildren(h('p', { class: 'bp-msg' }, d.message || ''));
    })();
  };

  // ======================= 23 · CARTAS DE CONVERSACIÓN =======================
  X.cards = (root, d) => {
    let qs = shuffle((d.questions || []).filter(Boolean));
    let i = 0;
    const deck = h('div', { class: 'cd-deck' });
    const count = h('p', { class: 'cd-count' });
    const next = h('button', { class: 'cta ghost' }, 'Siguiente carta');
    root.append(intro(d.intro), deck, count, next);
    function render() {
      deck.replaceChildren();
      if (i >= qs.length) {
        deck.append(h('div', { class: 'cd-card end' }, h('p', null, 'Fin del mazo ♥'), h('button', { class: 'cta', onclick: () => { qs = shuffle(qs); i = 0; render(); } }, 'Barajar otra vez')));
        count.textContent = ''; next.hidden = true; return;
      }
      next.hidden = false;
      for (let k = Math.min(qs.length - 1, i + 2); k >= i; k--) {
        const off = k - i;
        const c = h('div', { class: 'cd-card', style: { '--off': off } },
          h('span', { class: 'cd-suit' }, '♥'), h('p', null, qs[k]), h('span', { class: 'cd-suit b' }, '♥'));
        deck.append(c);
        if (off === 0) drag(c);
      }
      count.textContent = `Carta ${i + 1} de ${qs.length}`;
    }
    function fly(c, dir) {
      c.style.transition = 'transform .45s ease, opacity .45s';
      c.style.transform = `translate(${dir * 130}%, -10%) rotate(${dir * 25}deg)`; c.style.opacity = 0;
      Sound.paper(); setTimeout(() => { i++; render(); }, 300);
    }
    function drag(c) {
      let sx = null, dx = 0;
      c.addEventListener('pointerdown', e => { sx = e.clientX; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
      c.addEventListener('pointermove', e => { if (sx == null) return; dx = e.clientX - sx; c.style.transform = `translateX(${dx}px) rotate(${dx / 15}deg)`; });
      const up = () => { if (sx == null) return; sx = null; if (Math.abs(dx) > 80) fly(c, Math.sign(dx)); else { c.style.transition = 'transform .3s'; c.style.transform = ''; } dx = 0; };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    }
    next.addEventListener('click', () => { const top = deck.lastChild; if (top) fly(top, 1); });
    render();
  };

  // ======================= 24 · GRAN FINAL =======================
  X.finale = (root, d, ctx) => {
    const stage = h('div', { class: 'fn-stage' });
    root.append(stage);
    root.closest('.sheet') && root.closest('.sheet').classList.add('night');
    let music = null, fwStop = null;
    const results = ctx.results || {};
    const vouchers = Object.values(results).filter(r => r && r.voucher).length;

    function scene(...kids) { stage.replaceChildren(h('div', { class: 'fn-scene' }, ...kids)); }

    function s1() {
      scene(h('div', { class: 'fn-star-big', 'aria-hidden': 'true' }, '★'),
        h('p', { class: 'fn-intro' }, d.intro || ''),
        h('button', { class: 'cta', onclick: s2 }, 'Abrir la última puerta'));
    }
    async function s2() {
      Sound.chime();
      if (d.music) { music = h('audio', { src: d.music, loop: true }); music.volume = 0.5; music.play().catch(() => {}); }
      const lights = h('div', { class: 'fn-lights' }, Array.from({ length: 23 }, (_, k) => h('i', null, k + 1)));
      const stats = h('div', { class: 'fn-stats' });
      scene(h('p', { class: 'fn-kicker' }, 'Tu viaje hasta hoy'), lights, stats);
      for (let k = 0; k < 23; k++) { await wait(90); lights.children[k].classList.add('on'); Sound.tone(500 + k * 40, 0.12, { vol: 0.03 }); }
      const rows = [['🚪', '23', 'puertas abiertas'], ['🎟️', String(vouchers), vouchers === 1 ? 'vale ganado' : 'vales ganados']];
      if (results[2]) rows.push(['🧠', `${results[2].score}/${results[2].total}`, 'en «¿Cuánto me conoces?»']);
      if (results[13]) rows.push(['⚖️', results[13].percent + '%', 'de compatibilidad']);
      for (const [ic, v, l] of rows) { await wait(450); stats.append(h('div', { class: 'fn-stat fade-in' }, h('span', null, ic), h('strong', null, v), h('span', null, l))); }
      await wait(600);
      stage.firstChild.append(h('button', { class: 'cta fade-in', onclick: s3 }, 'Y ahora… mi carta'));
    }
    function s3() {
      const paras = String(d.letter || '').split(/\n\s*\n/).filter(Boolean);
      let k = 0;
      const box = h('div', { class: 'fn-letter' });
      const btn = h('button', { class: 'cta ghost' }, 'Seguir leyendo');
      scene(box, btn);
      const nextP = () => {
        if (k < paras.length) {
          box.append(...paragraphs(paras[k], 'fn-p fade-in')); k++; Sound.paper();
          box.lastChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (k === paras.length) btn.textContent = 'Firmar';
        } else {
          box.append(h('p', { class: 'fn-sign fade-in' }, d.signature || ''));
          btn.textContent = 'Una cosa más…'; btn.onclick = d.video ? s4 : s5;
        }
      };
      btn.onclick = nextP; nextP();
    }
    function s4() {
      if (music) music.volume = 0.1;
      const v = h('video', { src: d.video, controls: true, playsinline: true, class: 'fn-video' });
      scene(h('p', { class: 'fn-kicker' }, 'Para ti'), v, h('button', { class: 'cta ghost', onclick: () => { v.pause(); if (music) music.volume = 0.5; s5(); } }, 'Continuar'));
    }
    function s5() {
      const star = h('button', { class: 'fn-final-star', 'aria-label': 'Tocar la estrella' }, '★');
      const msg = h('p', { class: 'fn-final' });
      const cv = h('canvas', { class: 'fn-fw', 'aria-hidden': 'true' });
      scene(cv, h('p', { class: 'fn-kicker' }, 'Toca la estrella'), star, msg);
      star.addEventListener('click', () => {
        star.classList.add('burst'); Sound.magic(); vibrate([40, 60, 40, 60, 100]);
        fwStop = fireworks(cv);
        setTimeout(() => { msg.textContent = d.finalMessage || ''; msg.classList.add('show'); confetti({ count: 200, hearts: true }); }, 900);
        ctx.saveResult({ done: true });
      }, { once: true });
    }
    s1();
    return () => {
      if (music) music.pause(); if (fwStop) fwStop();
      root.closest('.sheet') && root.closest('.sheet').classList.remove('night');
    };
  };

  function fireworks(canvas) {
    const g = canvas.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    const W = canvas.width = r.width * dpr, H = canvas.height = r.height * dpr;
    const cols = ['#e8cf8a', '#ff6b7a', '#fff3d6', '#7fd1a0', '#c9a24a'];
    let parts = [], raf, t = 0, stop = false;
    const boom = () => {
      const x = W * (0.2 + Math.random() * 0.6), y = H * (0.15 + Math.random() * 0.35), c = cols[(Math.random() * cols.length) | 0];
      for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, s = (Math.random() * 3 + 1) * dpr; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c }); }
      Sound.noise(0.3, 0.05, 400);
    };
    const loop = () => {
      t++;
      if (!stop && t % 40 === 1) boom();
      g.fillStyle = 'rgba(8,16,12,0.22)'; g.fillRect(0, 0, W, H);
      parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.04 * dpr; p.l -= 0.012; g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(p.x, p.y, 2.5 * dpr, 2.5 * dpr); return p.l > 0; });
      g.globalAlpha = 1;
      if (t > 600) stop = true;
      if (!stop || parts.length) raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { stop = true; cancelAnimationFrame(raf); };
  }

  // ======================= CUMPLEAÑOS =======================
  // Tarta con velas: al soplarlas (tocarlas) suena «Cumpleaños feliz», aparece el vale
  // y después un segundo regalo que espera a veros en persona.
  const HB = [['G4',.75],['G4',.25],['A4',1],['G4',1],['C5',1],['B4',2],
    ['G4',.75],['G4',.25],['A4',1],['G4',1],['D5',1],['C5',2],
    ['G4',.75],['G4',.25],['G5',1],['E5',1],['C5',1],['B4',1],['A4',2],
    ['F5',.75],['F5',.25],['E5',1],['C5',1],['D5',1],['C5',3]];
  const hz = n => 440 * Math.pow(2, ({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[n[0]] + (+n[1] - 4) * 12) / 12);
  function playBirthday() {
    let t = 0;
    for (const [n, b] of HB) { Sound.tone(hz(n), Math.max(.35, b * .5), { type: 'triangle', vol: .1, delay: t }); Sound.tone(hz(n) * 2, .3, { vol: .03, delay: t }); t += b * .42; }
  }
  X.birthday = (root, d, ctx) => {
    const n = Math.max(1, Math.min(9, +d.candles || 5));
    let done = !!(ctx.result && ctx.result.blown);
    const flames = [];
    const candles = h('div', { class: 'bd-candles' }, Array.from({ length: n }, (_, i) => {
      const fl = h('span', { class: 'bd-flame' + (done ? ' out' : '') });
      flames.push(fl);
      const c = h('button', { class: 'bd-candle', style: { '--i': i }, 'aria-label': 'Soplar vela ' + (i + 1) }, fl, h('span', { class: 'bd-smoke' }));
      c.addEventListener('click', () => blow(i));
      return c;
    }));
    const cake = h('div', { class: 'bd-cake' + (done ? ' lit-out' : '') }, candles,
      h('div', { class: 'bd-tier bd-top' }, h('span', { class: 'bd-drip' })),
      h('div', { class: 'bd-tier bd-bottom' }, h('span', { class: 'bd-drip' }), h('span', { class: 'bd-dots' })),
      h('div', { class: 'bd-plate' }));
    const hint = h('p', { class: 'x-hint pulse' }, done ? '🎉 ¡Deseo pedido!' : 'Pide un deseo… y toca las velas para soplarlas 🕯️');
    const out = h('div', { class: 'bd-gifts' });
    root.append(h('div', { class: 'bd-head' }, h('p', { class: 'bd-kicker' }, d.kicker || ''), h('h3', { class: 'bd-title' }, d.headline || '¡Feliz cumpleaños!')),
      intro(d.intro), h('div', { class: 'bd-stage' }, cake), hint, out);

    function blow(i) {
      if (done || flames[i].classList.contains('out')) return;
      flames[i].classList.add('out'); flames[i].parentNode.classList.add('puff');
      Sound.noise(.25, .06, 900); vibrate(20);
      if (flames.every(f => f.classList.contains('out'))) {
        done = true; cake.classList.add('lit-out');
        hint.textContent = '🎉 ¡Deseo pedido!'; hint.classList.remove('pulse');
        setTimeout(() => { confetti({ count: 160 }); playBirthday(); }, 300);
        ctx.saveResult({ blown: true, voucher: d.voucher });
        setTimeout(gifts, 900);
      }
    }
    function gifts() {
      out.replaceChildren(
        h('p', { class: 'bd-step fade-in' }, d.firstGiftLabel || 'Tu primer regalo:'),
        h('div', { class: 'fade-in' }, voucherCard(d.voucher, { day: ctx.day })));
      const box = h('button', { class: 'bd-box', 'aria-label': 'Siguiente regalo' }, h('span', { class: 'bd-lid' }), h('span', { class: 'bd-body' }), h('span', { class: 'bd-lock' }, '🔒'));
      const msg = h('p', { class: 'bd-wait' }, d.nextGiftText || '');
      box.addEventListener('click', () => { box.classList.remove('wiggle'); void box.offsetWidth; box.classList.add('wiggle'); Sound.pop(); vibrate(30); msg.classList.add('show'); });
      setTimeout(() => out.append(h('div', { class: 'bd-next fade-in' }, h('p', { class: 'bd-step' }, d.secondGiftLabel || 'Y tu siguiente regalo…'), box, msg,
        d.signature ? h('p', { class: 'bd-sign' }, d.signature) : '')), done && ctx.result ? 0 : 1200);
    }
    if (done) gifts();
  };

})();
