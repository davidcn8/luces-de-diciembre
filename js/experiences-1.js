// =============================================================
//  Experiencias de los días (parte 1)
//  Cada experiencia: (contenedor, datos, ctx) => función de limpieza opcional
// =============================================================
(function () {
  'use strict';
  const { h, wait, paragraphs, photo, shuffle, Sound, vibrate, confetti, voucherCard, toast, onShake, askMotionPermission } = ADV;
  const X = ADV.Experiences = ADV.Experiences || {};
  const intro = t => t ? h('p', { class: 'x-intro' }, t) : '';

  // ---------- Capa "rasca" reutilizable ----------
  ADV.scratchLayer = function (host, { label = 'Rasca aquí ✨', onDone, threshold = 0.55, brush = 24 } = {}) {
    const c = h('canvas', { class: 'scratch-canvas', 'aria-hidden': 'true' });
    const skip = h('button', { class: 'link-btn scratch-skip', type: 'button' }, 'Revelar sin rascar');
    host.append(c);
    host.after(skip);
    let ctx, W, H, dpr, done = false, moves = 0, drawing = false, last = null;
    function paint() {
      const r = host.getBoundingClientRect();
      if (!r.width) return false;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = c.width = r.width * dpr; H = c.height = r.height * dpr;
      ctx = c.getContext('2d', { willReadFrequently: true });
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#b8913c'); g.addColorStop(0.35, '#f1dc9c'); g.addColorStop(0.6, '#c9a24a'); g.addColorStop(1, '#8f6d24');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
        ctx.fillRect(Math.random() * W, Math.random() * H, 2 * dpr, 2 * dpr);
      }
      ctx.fillStyle = 'rgba(60,35,5,.75)';
      ctx.font = `600 ${Math.round(18 * dpr)}px Jost, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, H / 2);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = brush * 2 * dpr;
      return true;
    }
    const pos = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr }; };
    function check() {
      const data = ctx.getImageData(0, 0, W, H).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] < 40) clear++; }
      if (clear / total > threshold) finish();
    }
    function finish() {
      if (done) return; done = true;
      c.classList.add('cleared'); skip.remove();
      setTimeout(() => c.remove(), 700);
      onDone && onDone();
    }
    c.addEventListener('pointerdown', e => { if (done) return; drawing = true; last = pos(e); c.setPointerCapture(e.pointerId); Sound.ac(); });
    c.addEventListener('pointermove', e => {
      if (!drawing || done) return;
      const p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
      if (++moves % 6 === 0) { Sound.noise(0.05, 0.03, 3500); check(); }
    });
    const up = () => { drawing = false; if (!done && ctx) check(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    skip.addEventListener('click', finish);
    if (!paint()) requestAnimationFrame(() => paint() || setTimeout(paint, 300));
    return { finish };
  };

  // ======================= 1 · SOBRE =======================
  X.envelope = (root, d, ctx) => {
    const letter = h('article', { class: 'letter-paper' },
      h('p', { class: 'letter-greeting' }, d.greeting || ''),
      ...paragraphs(d.letter, 'letter-p'),
      h('p', { class: 'letter-sign' }, d.signature || ''));
    const seal = h('button', { class: 'env-seal', 'aria-label': 'Romper el lacre y abrir el sobre' }, h('span', null, d.seal || '♥'));
    const env = h('div', { class: 'envelope' },
      h('div', { class: 'env-back' }),
      h('div', { class: 'env-letter-peek' }, h('span', null, '♥')),
      h('div', { class: 'env-front' }),
      h('div', { class: 'env-flap' }),
      seal);
    const hint = h('p', { class: 'x-hint pulse' }, 'Toca el lacre para abrirlo');
    root.append(h('div', { class: 'env-stage' }, env), hint, letter);
    seal.addEventListener('click', async () => {
      seal.disabled = true; hint.remove();
      Sound.paper(); vibrate(30);
      env.classList.add('crack');
      await wait(450); env.classList.add('open'); Sound.chime();
      await wait(900); env.classList.add('lift');
      await wait(700);
      root.querySelector('.env-stage').classList.add('gone');
      letter.classList.add('show');
      const parts = [...letter.children];
      for (let i = 0; i < parts.length; i++) {
        await wait(i === 0 ? 200 : 650);
        parts[i].classList.add('in');
        if (i === 0) letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      confetti({ count: 70, hearts: true });
      ctx.saveResult({ read: true });
    });
  };

  // ======================= 2 · QUIZ =======================
  X.quiz = (root, d, ctx) => {
    const qs = (d.questions || []).filter(q => q && q.q);
    let i = 0, score = 0;
    const stage = h('div', { class: 'quiz-stage' });
    root.append(intro(d.intro), stage);

    function resultFor(s) {
      const rs = (d.results || []).slice().sort((a, b) => a.min - b.min);
      let r = rs[0] || { title: '', text: '' };
      rs.forEach(x => { if (s >= x.min) r = x; });
      return r;
    }
    function startScreen() {
      const prev = ctx.result;
      stage.replaceChildren(
        h('div', { class: 'quiz-start' },
          h('div', { class: 'big-emoji' }, '🧠'),
          h('p', null, `${qs.length} preguntas sobre mí y sobre nosotros.`),
          prev ? h('p', { class: 'muted' }, `Tu mejor resultado: ${prev.score}/${prev.total} — «${prev.title}»`) : null,
          h('button', { class: 'cta', onclick: () => { i = 0; score = 0; Sound.click(); question(); } }, prev ? 'Jugar otra vez' : 'Empezar')));
    }
    function question() {
      const q = qs[i];
      const correct = Math.max(1, Math.min(4, +q.correct || 1)) - 1;
      const dots = h('div', { class: 'quiz-dots' }, qs.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'now' : '' })));
      const opts = h('div', { class: 'quiz-options' });
      (q.options || []).forEach((o, k) => {
        if (!o) return;
        opts.append(h('button', { class: 'quiz-opt', style: { animationDelay: k * 60 + 'ms' }, onclick: e => answer(k, e.currentTarget) },
          h('span', { class: 'quiz-letter' }, 'ABCD'[k]), h('span', null, o)));
      });
      stage.replaceChildren(dots, h('p', { class: 'quiz-count' }, `Pregunta ${i + 1} de ${qs.length}`), h('h3', { class: 'quiz-q' }, q.q), opts);
      function answer(k, btn) {
        [...opts.children].forEach(b => b.disabled = true);
        const right = k === correct;
        if (right) { score++; btn.classList.add('right'); Sound.success(); vibrate(20); }
        else { btn.classList.add('wrong'); opts.children[correct] && opts.children[correct].classList.add('right'); Sound.error(); vibrate([40, 30, 40]); }
        setTimeout(() => { i++; i < qs.length ? question() : end(); }, 1300);
      }
    }
    async function end() {
      const r = resultFor(score);
      const pct = qs.length ? score / qs.length : 0;
      stage.replaceChildren(h('div', { class: 'quiz-end' },
        h('div', { class: 'score-ring', style: { '--p': pct } }, h('span', null, `${score}/${qs.length}`)),
        h('h3', { class: 'result-title' }, r.title),
        h('p', null, r.text),
        h('button', { class: 'cta ghost', onclick: () => { i = 0; score = 0; question(); } }, 'Repetir')));
      Sound.chime(); confetti({ count: 40 + score * 10 });
      const prev = ctx.result;
      if (!prev || score >= prev.score) ctx.saveResult({ score, total: qs.length, title: r.title });
    }
    startScreen();
  };

  // ======================= 3 · RASCA Y GANA =======================
  X.scratch = (root, d, ctx) => {
    const card = h('div', { class: 'scratch-wrap' }, voucherCard(d.voucher, { day: ctx.day }));
    root.append(intro(d.intro), card);
    if (ctx.result && ctx.result.voucher) { root.append(h('p', { class: 'x-hint' }, 'Ya está guardado en tu cartera 🎟️')); return; }
    ADV.scratchLayer(card, {
      onDone: () => {
        Sound.success(); confetti({ count: 120 }); vibrate([30, 50, 30]);
        ctx.saveResult({ voucher: d.voucher });
        root.append(h('p', { class: 'x-hint fade-in' }, '¡Premio! Lo tienes guardado en tu cartera 🎟️'));
      },
    });
  };

  // ======================= 4 · MEMORY =======================
  X.memory = (root, d, ctx) => {
    const FALLBACK = ['❄️', '🎄', '⭐', '🎁', '🕯️', '🦌', '🔔', '❤️'];
    const pairs = (d.pairs || []).slice(0, 8);
    let first = null, lock = false, moves = 0, found = 0, t0 = 0, timer;
    const stats = h('div', { class: 'mem-stats' }, h('span', { class: 'mv' }, 'Movimientos: 0'), h('span', { class: 'tm' }, '0:00'));
    const grid = h('div', { class: 'mem-grid' });
    const caption = h('p', { class: 'mem-caption', 'aria-live': 'polite' }, ' ');
    root.append(intro(d.intro), stats, grid, caption);

    function build() {
      first = null; lock = false; moves = 0; found = 0; t0 = 0; clearInterval(timer);
      stats.querySelector('.mv').textContent = 'Movimientos: 0';
      stats.querySelector('.tm').textContent = '0:00';
      caption.textContent = ' ';
      const deck = shuffle(pairs.flatMap((p, k) => [k, k]));
      grid.replaceChildren(...deck.map(k => {
        const p = pairs[k];
        const face = p.image ? h('img', { src: p.image, alt: '', draggable: 'false' }) : h('span', { class: 'mem-emoji' }, FALLBACK[k % 8]);
        return h('button', { class: 'mem-card', 'data-k': k, 'aria-label': 'Carta boca abajo', onclick: e => flip(e.currentTarget) },
          h('span', { class: 'mem-inner' },
            h('span', { class: 'mem-back' }, h('span', null, '✦')),
            h('span', { class: 'mem-front' }, face)));
      }));
    }
    function flip(card) {
      if (lock || card.classList.contains('flipped')) return;
      if (!t0) { t0 = Date.now(); timer = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        stats.querySelector('.tm').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      }, 500); }
      card.classList.add('flipped'); card.setAttribute('aria-label', 'Carta descubierta'); Sound.tick();
      if (!first) { first = card; return; }
      moves++; stats.querySelector('.mv').textContent = 'Movimientos: ' + moves;
      if (first.dataset.k === card.dataset.k) {
        const k = +card.dataset.k;
        first.classList.add('matched'); card.classList.add('matched');
        first = null; found++; Sound.success(); vibrate(25);
        caption.textContent = pairs[k].caption || '';
        caption.classList.remove('pop'); void caption.offsetWidth; caption.classList.add('pop');
        if (found === pairs.length) win();
      } else {
        lock = true; const a = first; first = null;
        setTimeout(() => { a.classList.remove('flipped'); card.classList.remove('flipped'); lock = false; }, 850);
      }
    }
    function win() {
      clearInterval(timer);
      setTimeout(() => {
        confetti({ count: 120, hearts: true }); Sound.chime();
        caption.replaceChildren(h('strong', null, d.finalMessage || '¡Lo conseguiste!'), h('br'), h('span', { class: 'muted' }, `${moves} movimientos`));
        root.append(h('button', { class: 'cta ghost replay', onclick: e => { e.currentTarget.remove(); build(); } }, 'Jugar otra vez'));
        ctx.saveResult({ moves });
      }, 600);
    }
    build();
    return () => clearInterval(timer);
  };

  // ======================= 5 · TARRO DE RAZONES =======================
  X.jar = (root, d, ctx) => {
    const reasons = (d.reasons || []).filter(Boolean);
    const order = shuffle(reasons.map((_, i) => i));
    let idx = 0;
    const seen = new Set((ctx.result && ctx.result.seen) || []);
    const counter = h('p', { class: 'jar-counter' });
    const slip = h('div', { class: 'jar-slip', 'aria-live': 'polite' });
    const papers = h('div', { class: 'jar-papers' }, Array.from({ length: 14 }, (_, i) =>
      h('i', { style: { left: (8 + (i * 37) % 80) + '%', bottom: (6 + (i * 13) % 45) + '%', transform: `rotate(${(i * 47) % 90 - 45}deg)`, background: ['#f6efe2', '#f2d7d9', '#e8cf8a', '#d9e6d5'][i % 4] } })));
    const jar = h('button', { class: 'jar', 'aria-label': 'Sacar un papelito del tarro' },
      h('span', { class: 'jar-lid' }), h('span', { class: 'jar-body' }, papers, h('span', { class: 'jar-shine' })),
      h('span', { class: 'jar-label' }, 'Razones'));
    root.append(intro(d.intro), h('div', { class: 'jar-stage' }, jar), slip, counter);
    const updateCounter = () => counter.textContent = `${seen.size} de ${reasons.length} razones descubiertas`;
    updateCounter();
    let motionAsked = false;
    async function draw() {
      if (!reasons.length) return;
      if (!motionAsked) { motionAsked = true; askMotionPermission(); }
      const k = order[idx % order.length]; idx++;
      jar.classList.remove('wiggle'); void jar.offsetWidth; jar.classList.add('wiggle');
      Sound.paper(); vibrate(20);
      slip.classList.remove('show');
      await wait(260);
      slip.replaceChildren(h('span', { class: 'slip-num' }, `#${k + 1}`), h('p', null, reasons[k]));
      slip.classList.add('show');
      seen.add(k); updateCounter();
      ctx.saveResult({ seen: [...seen] });
      if (seen.size === reasons.length && idx === reasons.length) { confetti({ hearts: true, count: 80 }); toast('¡Las has descubierto todas! (pero hay infinitas más)'); }
    }
    jar.addEventListener('click', draw);
    const off = onShake(draw);
    return off;
  };

  // ======================= 6 · RULETA =======================
  X.wheel = (root, d, ctx) => {
    const opts = (d.options || []).filter(o => o && o.label);
    const n = opts.length || 1, seg = 360 / n;
    const colors = ['#8e1b2b', '#1f3d2b', '#c9a24a', '#5a0f1c', '#2f6b45', '#e8cf8a'];
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-110 -110 220 220'); svg.classList.add('wheel-svg');
    opts.forEach((o, i) => {
      const a0 = (i * seg - 90) * Math.PI / 180, a1 = ((i + 1) * seg - 90) * Math.PI / 180;
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', `M0 0 L${100 * Math.cos(a0)} ${100 * Math.sin(a0)} A100 100 0 ${seg > 180 ? 1 : 0} 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)} Z`);
      let col = colors[i % colors.length];
      if (n % colors.length === 1 && i === n - 1) col = colors[1];
      path.setAttribute('fill', col); path.setAttribute('stroke', '#e8cf8a'); path.setAttribute('stroke-width', '1');
      svg.append(path);
      const mid = (i + 0.5) * seg;
      const g = document.createElementNS(NS, 'g');
      // Texto en dirección radial (del centro hacia fuera)
      g.setAttribute('transform', `rotate(${mid - 90})`);
      const ic = document.createElementNS(NS, 'text');
      ic.setAttribute('text-anchor', 'middle'); ic.setAttribute('font-size', '15'); ic.setAttribute('x', '84'); ic.setAttribute('y', '5');
      ic.setAttribute('transform', 'rotate(90 84 0)'); ic.textContent = o.icon || '★';
      const lb = document.createElementNS(NS, 'text');
      lb.setAttribute('text-anchor', 'end'); lb.setAttribute('font-size', n > 8 ? '7' : '8'); lb.setAttribute('x', '72'); lb.setAttribute('y', '3');
      lb.setAttribute('fill', ['#c9a24a', '#e8cf8a'].includes(col) ? '#3a1a10' : '#f6efe2'); lb.setAttribute('font-family', 'Jost, sans-serif'); lb.setAttribute('font-weight', '600');
      lb.textContent = o.label.length > 14 ? o.label.slice(0, 13) + '…' : o.label;
      g.append(ic, lb); svg.append(g);
    });
    const hub = document.createElementNS(NS, 'circle'); hub.setAttribute('r', '15'); hub.setAttribute('fill', '#f6efe2'); hub.setAttribute('stroke', '#c9a24a'); hub.setAttribute('stroke-width', '3');
    const hubT = document.createElementNS(NS, 'text'); hubT.setAttribute('text-anchor', 'middle'); hubT.setAttribute('y', '5'); hubT.setAttribute('font-size', '14'); hubT.setAttribute('fill', '#8e1b2b'); hubT.textContent = '♥';
    svg.append(hub, hubT);
    const rotor = h('div', { class: 'wheel-rotor' }, svg);
    const bulbs = h('div', { class: 'wheel-bulbs' }, Array.from({ length: 16 }, (_, i) => h('i', { style: { transform: `rotate(${i * 22.5}deg) translateY(calc(min(165px, 43vw) * -1 + 7px))` } })));
    const btn = h('button', { class: 'cta' }, 'Girar la ruleta');
    const out = h('div', { class: 'wheel-out', 'aria-live': 'polite' });
    root.append(intro(d.intro), h('div', { class: 'wheel-stage' }, bulbs, h('div', { class: 'wheel-pointer' }), rotor), btn, out);

    function voucherFor(o) { return { icon: o.icon, title: o.label, text: o.text, conditions: 'Lo decidió la ruleta. Tú pones la fecha.' }; }
    const showResult = (k, animate) => {
      out.replaceChildren(h('p', { class: 'x-hint' }, 'La ruleta ha hablado:'), voucherCard(voucherFor(opts[k]), { day: ctx.day }));
      if (animate) out.classList.add('fade-in');
    };
    if (ctx.result && ctx.result.index != null && opts[ctx.result.index]) {
      const k = ctx.result.index;
      rotor.style.transform = `rotate(${-(k + 0.5) * seg}deg)`;
      btn.remove(); showResult(k);
      return;
    }
    let raf;
    btn.addEventListener('click', () => {
      btn.disabled = true; Sound.ac();
      const k = Math.floor(Math.random() * n);
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      const final = 360 * 6 - (k + 0.5) * seg + jitter;
      rotor.style.transition = 'transform 5.2s cubic-bezier(.12,.67,.11,1)';
      rotor.style.transform = `rotate(${final}deg)`;
      let lastSeg = 0;
      const t = () => {
        const m = getComputedStyle(rotor).transform;
        if (m && m !== 'none') {
          const [a, b] = m.slice(7, -1).split(',').map(Number);
          const ang = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
          const s = Math.floor(ang / seg);
          if (s !== lastSeg) { lastSeg = s; Sound.tick(); }
        }
        raf = requestAnimationFrame(t);
      };
      t();
      setTimeout(() => {
        cancelAnimationFrame(raf);
        btn.remove(); Sound.success(); vibrate([30, 40, 30]); confetti({ count: 120 });
        showResult(k, true);
        ctx.saveResult({ index: k, voucher: voucherFor(opts[k]), final: true });
      }, 5300);
    });
    return () => cancelAnimationFrame(raf);
  };



  // Canción de YouTube (vídeo oficial insertado) que suena en la cinta, con frases y vale
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    return new Promise(res => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev && prev(); res(window.YT); };
      if (!document.querySelector('script[data-yt]')) document.head.append(h('script', { src: 'https://www.youtube.com/iframe_api', 'data-yt': '1' }));
    });
  }
  function ytTape(root, d, ctx, cas) {
    const id = (String(d.youtube).match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [, d.youtube])[1];
    const play = h('button', { class: 'play-btn', 'aria-label': 'Reproducir', disabled: true }, '…');
    const bar = h('div', { class: 'progress cas-prog' }, h('span'));
    const time = h('span', { class: 'cas-time' }, '0:00');
    const holder = h('div');
    const video = h('div', { class: 'yt-wrap' }, holder);
    const lines = d.lines || [];
    const subs = h('div', { class: 'subs', 'aria-live': 'polite' }, lines.map(l => h('p', { class: 'mb-line' }, l)));
    const out = h('div');
    root.append(h('div', { class: 'cas-controls' }, play, bar, time), video,
      d.songCredit ? h('p', { class: 'yt-credit' }, d.songCredit) : '', subs, out);
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    let player = null, timer = null, done = !!(ctx.result && ctx.result.voucher), alive = true;
    const showVoucher = () => { if (d.voucher && !out.firstChild) out.replaceChildren(h('p', { class: 'x-hint' }, 'Y como toda canción bonita merece bailarse…'), voucherCard(d.voucher, { day: ctx.day })); };
    const win = () => {
      if (!done) { done = true; Sound.chime(); confetti({ count: 70, hearts: true }); if (d.voucher) ctx.saveResult({ voucher: d.voucher }); }
      showVoucher();
    };
    const tick = () => {
      if (!player || !player.getDuration) return;
      const dur = player.getDuration() || 0, cur = player.getCurrentTime() || 0;
      const p = dur ? cur / dur : 0;
      bar.firstChild.style.width = Math.min(100, p * 100) + '%';
      time.textContent = fmt(cur);
      // las frases van apareciendo durante el primer 70 % de la canción
      const k = Math.floor(Math.min(1, p / 0.7) * lines.length + (p > 0 ? 1 : 0));
      [...subs.children].forEach((s, i) => s.classList.toggle('on', done || i < k));
      if (p >= 0.7) win();
    };
    if (done) { [...subs.children].forEach(s => s.classList.add('on')); showVoucher(); }
    loadYT().then(YT => {
      if (!alive) return;
      player = new YT.Player(holder, {
        videoId: id, host: 'https://www.youtube-nocookie.com',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => { play.disabled = false; play.textContent = '▶'; },
          onStateChange: e => {
            const on = e.data === YT.PlayerState.PLAYING;
            cas.classList.toggle('playing', on);
            play.textContent = on ? '❚❚' : '▶'; play.setAttribute('aria-label', on ? 'Pausa' : 'Reproducir');
            clearInterval(timer); if (on) timer = setInterval(tick, 250);
            if (e.data === YT.PlayerState.ENDED) { tick(); win(); }
          },
        },
      });
    });
    play.addEventListener('click', () => {
      if (!player || !player.getPlayerState) return;
      player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo();
    });
    return () => { alive = false; clearInterval(timer); try { player && player.destroy(); } catch {} };
  }

  // Cajita de música (sin audio grabado): «Noche de paz» sintetizada + mensaje línea a línea
  const SILENT_NIGHT = [
    ['G4',1.5],['A4',.5],['G4',1],['E4',3], ['G4',1.5],['A4',.5],['G4',1],['E4',3],
    ['D5',2],['D5',1],['B4',3], ['C5',2],['C5',1],['G4',3],
    ['A4',2],['A4',1],['C5',1.5],['B4',.5],['A4',1],['G4',1.5],['A4',.5],['G4',1],['E4',3],
    ['A4',2],['A4',1],['C5',1.5],['B4',.5],['A4',1],['G4',1.5],['A4',.5],['G4',1],['E4',3],
    ['D5',2],['D5',1],['F5',1.5],['D5',.5],['B4',1],['C5',3],['E5',3],
    ['C5',1],['G4',1],['E4',1],['G4',1.5],['F4',.5],['D4',1],['C4',6]];
  const NOTE = n => { const i = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[n[0]]; return 440 * Math.pow(2, (i + (+n[1] - 4) * 12) / 12); };
  function musicBox(root, d, ctx, cas) {
    const BEAT = 0.55;
    const notes = []; let t = 0;
    for (const [n, b] of SILENT_NIGHT) { notes.push({ t, f: NOTE(n), b }); t += b * BEAT; }
    const total = t + 1.5;
    const play = h('button', { class: 'play-btn', 'aria-label': 'Reproducir' }, '▶');
    const bar = h('div', { class: 'progress cas-prog' }, h('span'));
    const time = h('span', { class: 'cas-time' }, '0:00');
    const subs = h('div', { class: 'subs', 'aria-live': 'polite' }, d.lines.map(l => h('p', { class: 'mb-line' }, l)));
    const out = h('div');
    root.append(h('div', { class: 'cas-controls' }, play, bar, time), subs, out);
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    let pos = 0, idx = 0, playing = false, startAt = 0, timer = null, done = !!(ctx.result && ctx.result.voucher);
    const showVoucher = () => { if (d.voucher) out.replaceChildren(h('p', { class: 'x-hint' }, 'Y como toda canción bonita merece bailarse…'), voucherCard(d.voucher, { day: ctx.day })); };
    const render = () => {
      bar.firstChild.style.width = Math.min(100, pos / total * 100) + '%';
      time.textContent = fmt(pos);
      const k = Math.floor(pos / total * (d.lines.length + 0.6));
      [...subs.children].forEach((s, i) => s.classList.toggle('on', i < k || done && !playing && pos === 0));
    };
    const stop = () => { playing = false; clearTimeout(timer); cas.classList.remove('playing'); play.textContent = '▶'; play.setAttribute('aria-label', 'Reproducir'); };
    const step = () => {
      pos = (performance.now() - startAt) / 1000;
      while (idx < notes.length && notes[idx].t <= pos + 0.05) {
        const n = notes[idx++];
        Sound.tone(n.f, Math.max(0.6, n.b * BEAT * 1.4), { vol: 0.12 });
        Sound.tone(n.f * 2, 0.5, { type: 'triangle', vol: 0.025 });
      }
      render();
      if (pos >= total) {
        stop(); pos = total; render();
        confetti({ count: 70, hearts: true });
        if (!done) { done = true; Sound.chime(); if (d.voucher) ctx.saveResult({ voucher: d.voucher }); }
        showVoucher(); pos = 0; idx = 0;
        return;
      }
      timer = setTimeout(step, 40);
    };
    play.addEventListener('click', () => {
      if (playing) return stop();
      Sound.ac();
      playing = true; startAt = performance.now() - pos * 1000;
      cas.classList.add('playing'); play.textContent = '❚❚'; play.setAttribute('aria-label', 'Pausa');
      step();
    });
    if (done) showVoucher();
    render();
    return stop;
  }

  // ======================= 7 · CASETE =======================
  X.cassette = (root, d, ctx) => {
    const reels = [h('span', { class: 'reel' }, h('i'), h('i'), h('i')), h('span', { class: 'reel' }, h('i'), h('i'), h('i'))];
    const cas = h('div', { class: 'cassette' },
      h('div', { class: 'cas-label' }, h('span', { class: 'cas-side' }, 'A'), h('span', { class: 'cas-title' }, d.label || 'Para ti')),
      h('div', { class: 'cas-window' }, reels[0], h('span', { class: 'cas-tape' }), reels[1]),
      h('div', { class: 'cas-bottom' }, h('i'), h('i'), h('i'), h('i')));
    root.append(intro(d.intro), h('div', { class: 'cas-stage' }, cas));
    if (!d.audio && d.youtube) return ytTape(root, d, ctx, cas);
    if (!d.audio && d.lines && d.lines.length) return musicBox(root, d, ctx, cas);
    if (!d.audio) {
      root.append(h('p', { class: 'x-hint' }, '🎙️ Audio pendiente de añadir'));
      return;
    }
    const audio = h('audio', { src: d.audio, preload: 'metadata' });
    const play = h('button', { class: 'play-btn', 'aria-label': 'Reproducir' }, '▶');
    const bar = h('input', { type: 'range', min: 0, max: 1000, value: 0, class: 'cas-range', 'aria-label': 'Posición del audio' });
    const time = h('span', { class: 'cas-time' }, '0:00');
    const lines = (!d.transcript || ADV.isPending(d.transcript)) ? [] : d.transcript.split(/(?<=[.!?…])\s+|\n+/).filter(Boolean);
    const subs = h('div', { class: 'subs', 'aria-live': 'polite' }, lines.map(l => h('span', null, l + ' ')));
    root.append(h('div', { class: 'cas-controls' }, play, bar, time), audio, lines.length ? subs : '');
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    play.addEventListener('click', () => { audio.paused ? audio.play() : audio.pause(); });
    audio.addEventListener('play', () => { cas.classList.add('playing'); play.textContent = '❚❚'; play.setAttribute('aria-label', 'Pausa'); });
    audio.addEventListener('pause', () => { cas.classList.remove('playing'); play.textContent = '▶'; play.setAttribute('aria-label', 'Reproducir'); });
    audio.addEventListener('timeupdate', () => {
      const p = audio.duration ? audio.currentTime / audio.duration : 0;
      bar.value = Math.round(p * 1000); time.textContent = fmt(audio.currentTime);
      if (lines.length) {
        const k = Math.min(lines.length - 1, Math.floor(p * lines.length));
        [...subs.children].forEach((s, i) => s.classList.toggle('on', i <= k));
      }
    });
    audio.addEventListener('ended', () => { confetti({ count: 50, hearts: true }); });
    bar.addEventListener('input', () => { if (audio.duration) audio.currentTime = bar.value / 1000 * audio.duration; });
    return () => audio.pause();
  };

  // ======================= 8 · LÍNEA DEL TIEMPO =======================
  X.timeline = (root, d) => {
    const list = h('ol', { class: 'tl' }, (d.events || []).map((e, i) => h('li', { class: 'tl-item ' + (i % 2 ? 'r' : 'l') },
      h('span', { class: 'tl-lantern', 'aria-hidden': 'true' }),
      h('div', { class: 'tl-card' },
        h('p', { class: 'tl-date' }, e.date || ''),
        h('h3', { class: 'tl-title' }, e.title || ''),
        e.image ? photo(e.image, e.title, 'tl-img') : null,
        h('p', { class: 'tl-text' }, e.text || '')))));
    root.append(intro(d.intro), list, h('p', { class: 'tl-end' }, '♥'));
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); Sound.tone(660 + Math.random() * 400, 0.3, { vol: 0.04 }); io.unobserve(en.target); }
    }), { threshold: 0.25, root: root.closest('.sheet-body') });
    list.querySelectorAll('.tl-item').forEach(li => io.observe(li));
    return () => io.disconnect();
  };

  // ======================= 9 · ATRAPA LOS COPOS =======================
  X.catcher = (root, d, ctx) => {
    const target = +d.target || 25, duration = +d.duration || 30;
    const canvas = h('canvas', { class: 'game-canvas', 'aria-label': 'Juego: atrapa los copos' });
    const hud = h('div', { class: 'game-hud' }, h('span', { class: 'sc' }, '0 / ' + target), h('span', { class: 'tm' }, duration + 's'));
    const overlay = h('div', { class: 'game-overlay' });
    const box = h('div', { class: 'game-box' }, canvas, hud, overlay);
    const out = h('div', { class: 'game-out' });
    root.append(intro(d.intro), box, out);
    let raf, running = false, best = (ctx.result && ctx.result.best) || 0;
    const ITEMS = [{ e: '❄️', p: 1, w: 5 }, { e: '❤️', p: 2, w: 2 }, { e: '⭐', p: 3, w: 1 }, { e: '🪨', p: -3, w: 2 }];
    const pick = () => { const tot = ITEMS.reduce((a, b) => a + b.w, 0); let r = Math.random() * tot; for (const it of ITEMS) { if ((r -= it.w) < 0) return it; } return ITEMS[0]; };
    let W, H, dpr, g, cup, items, score, tLeft, lastT, spawnT, floats;

    function resize() {
      const r = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.width = r.width * dpr; H = canvas.height = r.height * dpr;
      g = canvas.getContext('2d');
    }
    function menu(title, text, btnLabel) {
      overlay.hidden = false;
      overlay.replaceChildren(h('div', null, h('h3', null, title), text ? h('p', null, text) : null,
        best ? h('p', { class: 'muted' }, `Mejor puntuación: ${best}`) : null,
        h('button', { class: 'cta', onclick: start }, btnLabel)));
    }
    function start() {
      resize(); Sound.click();
      overlay.hidden = true; running = true;
      cup = { x: W / 2, w: 70 * dpr }; items = []; floats = []; score = 0; tLeft = duration; lastT = performance.now(); spawnT = 0;
      raf = requestAnimationFrame(loop);
    }
    const move = e => { if (!running) return; const r = canvas.getBoundingClientRect(); cup.x = Math.max(cup.w / 2, Math.min(W - cup.w / 2, (e.clientX - r.left) * dpr)); };
    canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerdown', move);
    const key = e => { if (!running) return; if (e.key === 'ArrowLeft') cup.x = Math.max(cup.w / 2, cup.x - 30 * dpr); if (e.key === 'ArrowRight') cup.x = Math.min(W - cup.w / 2, cup.x + 30 * dpr); };
    document.addEventListener('keydown', key);

    function loop(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      tLeft -= dt; spawnT -= dt;
      const speedUp = 1 + (duration - tLeft) / duration;
      if (spawnT <= 0) { spawnT = 0.42 / speedUp; const it = pick(); items.push({ ...it, x: (20 + Math.random() * (W / dpr - 40)) * dpr, y: -20 * dpr, v: (120 + Math.random() * 90) * speedUp * dpr, r: Math.random() * 6 }); }
      g.clearRect(0, 0, W, H);
      const cy = H - 46 * dpr;
      g.font = `${30 * dpr}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      items = items.filter(it => {
        it.y += it.v * dt;
        if (Math.abs(it.x - cup.x) < cup.w / 2 + 6 * dpr && Math.abs(it.y - cy) < 22 * dpr) {
          score = Math.max(0, score + it.p);
          floats.push({ x: it.x, y: it.y, t: 0.8, txt: (it.p > 0 ? '+' : '') + it.p, c: it.p > 0 ? '#e8cf8a' : '#ff8b8b' });
          it.p > 0 ? Sound.pop() : (Sound.error(), vibrate(40));
          return false;
        }
        g.fillText(it.e, it.x, it.y);
        return it.y < H + 30 * dpr;
      });
      g.font = `${44 * dpr}px serif`; g.fillText('☕', cup.x, cy);
      g.font = `600 ${18 * dpr}px Jost, sans-serif`;
      floats = floats.filter(f => { f.t -= dt; f.y -= 40 * dpr * dt; g.globalAlpha = Math.max(0, f.t / 0.8); g.fillStyle = f.c; g.fillText(f.txt, f.x, f.y); g.globalAlpha = 1; return f.t > 0; });
      hud.querySelector('.sc').textContent = `${score} / ${target}`;
      hud.querySelector('.tm').textContent = Math.ceil(Math.max(0, tLeft)) + 's';
      if (tLeft <= 0) return end();
      raf = requestAnimationFrame(loop);
    }
    function end() {
      running = false; best = Math.max(best, score);
      if (score >= target) {
        Sound.chime(); confetti({ count: 140 });
        menu('¡Lo has conseguido! 🎉', `${score} puntos. Tu premio está debajo.`, 'Jugar otra vez');
        out.replaceChildren(voucherCard(d.voucher, { day: ctx.day }));
        ctx.saveResult({ voucher: d.voucher, best });
      } else {
        Sound.error();
        menu('¡Casi!', `${score} de ${target} puntos. ¡Otra vez!`, 'Reintentar');
        if (ctx.result && ctx.result.voucher) ctx.saveResult({ ...ctx.result, best });
      }
    }
    if (ctx.result && ctx.result.voucher) {
      out.replaceChildren(voucherCard(d.voucher, { day: ctx.day }));
      menu('Premio conseguido ✓', 'Puedes volver a jugar por diversión.', 'Jugar');
    } else menu('¿Preparada?', `Consigue ${target} puntos en ${duration} segundos. ❄️ +1 · ❤️ +2 · ⭐ +3 · 🪨 −3`, 'Empezar');
    return () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); };
  };

  // ======================= 10 · CONTADOR =======================
  X.counter = (root, d) => {
    const start = new Date(d.startDate || Date.now());
    const units = [['d', 'días'], ['h', 'horas'], ['m', 'minutos'], ['s', 'segundos']];
    const tiles = units.map(([k, l]) => h('div', { class: 'ct-tile' }, h('span', { class: 'ct-num', 'data-k': k }, '0'), h('span', { class: 'ct-lab' }, l)));
    const big = h('p', { class: 'ct-big' });
    root.append(
      h('p', { class: 'ct-label' }, d.startLabel || ''),
      h('div', { class: 'ct-grid' }, tiles), big,
      h('div', { class: 'ct-stats' }, (d.stats || []).map(s => h('div', { class: 'ct-stat' },
        h('span', { class: 'ct-stat-icon' }, s.icon || '♥'),
        h('span', { class: 'ct-stat-val', 'data-v': +s.value || 0 }, '0'),
        h('span', { class: 'ct-stat-lab' }, s.label || '')))),
      d.message ? h('p', { class: 'ct-msg' }, d.message) : null);
    function tick() {
      let ms = Math.max(0, Date.now() - start.getTime());
      const days = Math.floor(ms / 864e5); ms -= days * 864e5;
      const hh = Math.floor(ms / 36e5); ms -= hh * 36e5;
      const mm = Math.floor(ms / 6e4); ms -= mm * 6e4;
      const ss = Math.floor(ms / 1000);
      const vals = { d: days.toLocaleString('es-ES'), h: hh, m: mm, s: ss };
      root.querySelectorAll('.ct-num').forEach(n => n.textContent = vals[n.dataset.k]);
      const total = Math.floor((Date.now() - start.getTime()) / 6e4);
      big.textContent = `${total.toLocaleString('es-ES')} minutos a tu lado`;
    }
    tick(); const iv = setInterval(tick, 1000);
    // Animación de cifras
    root.querySelectorAll('.ct-stat-val').forEach((el, i) => {
      const v = +el.dataset.v, t0 = performance.now() + i * 200, dur = 1400;
      const step = now => { const p = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = Math.round(v * (1 - Math.pow(1 - p, 3))).toLocaleString('es-ES'); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    return () => clearInterval(iv);
  };

  // ======================= 11 · POLAROID =======================
  X.polaroid = (root, d, ctx) => {
    let prog = (ctx.result && ctx.result.revealed) ? 1 : 0;
    const img = photo(d.image, d.caption, 'pola-img');
    const front = h('div', { class: 'pola-face pola-front' }, h('div', { class: 'pola-photo' }, img, h('div', { class: 'pola-fog' })), h('p', { class: 'pola-cap' }, d.caption || ''));
    const back = h('div', { class: 'pola-face pola-back' }, h('p', null, d.backText || ''), h('span', { class: 'pola-heart' }, '♥'));
    const card = h('div', { class: 'polaroid', role: 'button', tabindex: '0', 'aria-label': 'Polaroid: frota para revelarla' }, h('div', { class: 'pola-inner' }, front, back));
    const meter = h('div', { class: 'pola-meter' }, h('span'));
    const hint = h('p', { class: 'x-hint pulse' }, prog ? 'Toca la foto para darle la vuelta' : 'Frota la foto con el dedo…');
    root.append(intro(prog ? '' : d.intro), h('div', { class: 'pola-stage' }, card), meter, hint);
    const apply = () => {
      const p = Math.min(1, prog);
      card.style.setProperty('--blur', (1 - p) * 22 + 'px');
      card.style.setProperty('--bright', 1 + (1 - p) * 1.4);
      card.style.setProperty('--sat', p);
      card.style.setProperty('--fog', 1 - p);
      meter.firstChild.style.width = p * 100 + '%';
    };
    apply();
    let last = null, done = prog >= 1;
    const add = v => {
      if (done) return;
      prog += v; apply();
      if (prog >= 1) {
        done = true; Sound.chime(); confetti({ count: 60 });
        hint.textContent = 'Toca la foto para darle la vuelta'; meter.classList.add('full');
        ctx.saveResult({ revealed: true });
      }
    };
    card.addEventListener('pointermove', e => {
      if (done || e.pointerType === 'mouse' && !e.buttons) { last = null; return; }
      if (last) add(Math.hypot(e.clientX - last.x, e.clientY - last.y) / 2600);
      last = { x: e.clientX, y: e.clientY };
      if (Math.random() < 0.15) Sound.noise(0.04, 0.02, 3000);
    });
    card.addEventListener('pointerleave', () => last = null);
    card.addEventListener('pointerdown', () => askMotionPermission());
    const flip = () => { if (!done) return; card.classList.toggle('flipped'); Sound.paper(); };
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done ? flip() : add(0.34); } });
    const off = onShake(() => { add(0.2); vibrate(30); });
    return off;
  };

  // ======================= 12 · BÚSQUEDA DEL TESORO =======================
  X.treasure = (root, d, ctx) => {
    const clues = (d.clues || []).filter(c => c && c.riddle);
    let solved = Math.min(clues.length, (ctx.result && ctx.result.solved) || 0);
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '').replace(/\s+/g, ' ').trim();
    const NS = 'http://www.w3.org/2000/svg';
    const pts = clues.map((_, i) => ({ x: 40 + i * (220 / Math.max(1, clues.length - 1 || 1)), y: i % 2 ? 40 : 95 }));
    const map = document.createElementNS(NS, 'svg');
    map.setAttribute('viewBox', '0 0 300 140'); map.classList.add('tr-map');
    const stage = h('div', { class: 'tr-stage' });
    root.append(intro(d.intro), h('div', { class: 'tr-parchment' }, map), stage);

    function drawMap() {
      map.innerHTML = '';
      const all = [...pts, { x: 272, y: 70 }];
      for (let i = 0; i < all.length - 1; i++) {
        const l = document.createElementNS(NS, 'path');
        const a = all[i], b = all[i + 1];
        l.setAttribute('d', `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 25} ${b.x} ${b.y}`);
        l.setAttribute('class', 'tr-path' + (i < solved ? ' done' : ''));
        map.append(l);
      }
      pts.forEach((p, i) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'tr-pin ' + (i < solved ? 'done' : i === solved ? 'now' : ''));
        g.setAttribute('transform', `translate(${p.x} ${p.y})`);
        g.innerHTML = `<circle r="11"/><text y="4" text-anchor="middle">${i < solved ? '✓' : i + 1}</text>`;
        map.append(g);
      });
      const x = document.createElementNS(NS, 'text');
      x.setAttribute('x', 272); x.setAttribute('y', 78); x.setAttribute('text-anchor', 'middle');
      x.setAttribute('class', 'tr-x' + (solved >= clues.length ? ' found' : ''));
      x.textContent = '✕'; map.append(x);
    }
    function render() {
      drawMap();
      if (solved >= clues.length) return final();
      const c = clues[solved];
      const input = h('input', { class: 'tr-input', type: 'text', placeholder: 'Tu respuesta…', autocomplete: 'off', 'aria-label': 'Respuesta' });
      const hintP = h('p', { class: 'tr-hint', hidden: true }, '💡 ' + (c.hint || ''));
      const fb = h('p', { class: 'tr-fb', 'aria-live': 'polite' });
      const check = () => {
        if (!input.value.trim()) return;
        if (String(c.answer || '').split('|').some(a => norm(a) && norm(a) === norm(input.value))) {
          Sound.success(); vibrate([30, 40, 30]); solved++;
          ctx.saveResult({ solved });
          stage.querySelector('.tr-card').classList.add('solved');
          setTimeout(render, 900);
        } else {
          Sound.error(); vibrate(60); fb.textContent = 'Mmm… no es eso. Prueba otra vez.';
          input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
        }
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      stage.replaceChildren(h('div', { class: 'tr-card' },
        h('p', { class: 'tr-step' }, `Pista ${solved + 1} de ${clues.length}`),
        h('p', { class: 'tr-riddle' }, c.riddle),
        input,
        h('div', { class: 'tr-actions' },
          h('button', { class: 'cta', onclick: check }, 'Comprobar'),
          c.hint ? h('button', { class: 'link-btn', onclick: e => { hintP.hidden = false; e.currentTarget.remove(); } }, 'Necesito una ayudita') : null),
        hintP, fb));
    }
    function final() {
      stage.replaceChildren(h('div', { class: 'tr-card tr-final fade-in' },
        h('div', { class: 'big-emoji' }, '💰'),
        h('h3', null, '¡Has encontrado el tesoro!'),
        h('p', { class: 'tr-final-msg' }, d.finalMessage || '')));
      Sound.chime(); confetti({ count: 160, hearts: true });
    }
    render();
  };
})();
