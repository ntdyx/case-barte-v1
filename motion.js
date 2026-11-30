/* ==========================================================
   Motion · Case Barte "NÃO AUTORIZADO"
   Sistema único de revelações (builds), sem dependências.
   Web Animations API nativa: nada de CDN no dia.
   Se algo aqui falhar, o head tira a classe "mo" e tudo aparece.
   ========================================================== */
(() => {
'use strict';
try {

const EASE = 'cubic-bezier(.215,.61,.355,1)';      // power3.out
const EASE_IN = 'cubic-bezier(.55,.055,.675,.19)';  // pra bater o carimbo
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = ms => reduce ? 1 : ms;

const slides = [...document.querySelectorAll('main > .slide')];
const MAIN_LAST = 14;          // slide 15 fecha a narrativa
const APX = 15;                // apêndice
const ID = id => slides.findIndex(s => s.dataset.id === id);
const ROTEIRO = ID('roteiro'), FILME = ID('filme'), HOM = ID('homenagem'), DIST = ID('distribuicao'), CAD = ID('cadeia');
const counter = document.getElementById('counter');
const prog = document.getElementById('prog');
const buildsEl = document.getElementById('builds');

let cur = 0, k = 0;
let skipRoteiro = false;
let sound = false;
const anims = new Set();
let timers = [];
let autoTimer = null;

/* ---------- utilidades ---------- */
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; clearTimeout(autoTimer); autoTimer = null; };
const run = (el, frames, opts) => {
  if (!el || !el.animate) return null;
  const a = el.animate(frames, Object.assign({ fill: 'backwards', easing: EASE }, opts, {
    duration: T(opts.duration || 500), delay: reduce ? 0 : (opts.delay || 0)
  }));
  anims.add(a);
  a.finished.then(() => anims.delete(a), () => anims.delete(a));
  return a;
};
const killAnims = () => { anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims.clear(); };
const isInline = el => getComputedStyle(el).display === 'inline';
const baseTransform = el => { const t = getComputedStyle(el).transform; return t && t !== 'none' ? t + ' ' : ''; };

/* ---------- efeitos com função narrativa ---------- */
const FX = {
  // título/linha sobe pouco e aparece
  rise(el, d) {
    if (isInline(el)) {
      el.style.position = 'relative';
      return run(el, [{ opacity: 0, top: '.35em' }, { opacity: 1, top: '0' }], { duration: 520, delay: d });
    }
    return run(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: d });
  },
  fade(el, d) { return run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: d }); },
  // documento pousando na mesa
  doc(el, d) { return run(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: d }); },
  // linha do orçamento sendo escrita da esquerda pra direita
  line(el, d) {
    run(el, [{ clipPath: 'inset(0 100% 0 0)', opacity: .4 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }], { duration: 450, delay: d });
    el.querySelectorAll('[data-count]').forEach(c => countUp(c, d + 120, 900));
  },
  // carimbo: 2.5 → .96 → 1 em 220 ms, vibração só no documento
  stamp(el, d) {
    const b = baseTransform(el);
    run(el, [
      { opacity: 0, transform: b + 'scale(2.5)', easing: EASE_IN },
      { opacity: 1, transform: b + 'scale(.96)', offset: .72, easing: EASE },
      { opacity: 1, transform: b + 'scale(1)' }
    ], { duration: 220, delay: d });
    later(() => {
      thud(1);
      const sel = el.dataset.shake;
      const doc = sel && el.closest(sel);
      if (doc && !reduce) run(doc, [
        { transform: 'translate(0,0)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(3px,-1px)' },
        { transform: 'translate(-2px,0)' }, { transform: 'translate(0,0)' }
      ], { duration: 170, easing: 'linear', fill: 'none' });
    }, reduce ? 0 : d + 160);
  },
  // mesma assinatura, mais elegante: sem vibração
  'stamp-soft'(el, d) {
    const b = baseTransform(el);
    run(el, [
      { opacity: 0, transform: b + 'scale(1.7)', easing: EASE_IN },
      { opacity: 1, transform: b + 'scale(.98)', offset: .7, easing: EASE },
      { opacity: 1, transform: b + 'scale(1)' }
    ], { duration: 300, delay: d });
    later(() => thud(.55), reduce ? 0 : d + 210);
  },
  // publicação do LinkedIn chegando no feed
  post(el, d) {
    run(el, [{ opacity: 0, transform: 'translateY(22px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: d });
    el.querySelectorAll('.li-stats i').forEach((r, j) => run(r, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: d + 650 + j * 120 }));
    el.querySelectorAll('[data-count]').forEach((c, j) => countUp(c, d + 700 + j * 150, 1500));
  },
  comment(el, d) {
    run(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: d });
    if (el.classList.contains('cade')) {
      later(() => el.classList.add('glow'), reduce ? 0 : d + 250);
      later(() => el.classList.remove('glow'), reduce ? 1200 : d + 1350);
    }
  },
  // o terceiro momento ganha peso
  hot(el, d) {
    run(el, [{ opacity: 0, transform: 'translateY(18px) scale(1.05)' }, { opacity: 1, transform: 'scale(1.03)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 600, delay: d });
  },
  // foto de casting: abre de cima pra baixo
  cast(el, d) {
    run(el, [{ opacity: 0, clipPath: 'inset(0 0 100% 0)', transform: 'scale(1.06)' }, { opacity: 1, clipPath: 'inset(0 0 0% 0)', transform: 'none' }], { duration: 560, delay: d });
  },
  board(el, d) { return run(el, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: d }); },
  // manchete editorial: varredura
  mask(el, d) { return run(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 700, delay: d, easing: 'cubic-bezier(.65,0,.35,1)' }); },
  unmask(el, d) { return run(el, [{ opacity: 0, clipPath: 'inset(0 0 100% 0)', transform: 'scale(1.04)' }, { opacity: 1, clipPath: 'inset(0 0 0% 0)', transform: 'none' }], { duration: 750, delay: d }); }
};

/* ---------- contadores ---------- */
function countUp(el, delay, dur) {
  const fin = el.dataset.final || (el.dataset.final = el.textContent);
  const to = parseFloat(el.dataset.count);
  if (reduce || !isFinite(to)) { el.textContent = fin; return; }
  const fmt = v => fin.replace(/[\d.,]+/, to < 20 && v < to ? v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : Math.round(v).toLocaleString('pt-BR'));
  el.textContent = fmt(0);
  later(() => {
    const t0 = performance.now();
    const tick = now => {
      if (!el.isConnected) return;
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? fmt(to * e) : fin;
      if (p < 1 && el.dataset.counting === '1') requestAnimationFrame(tick);
    };
    el.dataset.counting = '1';
    requestAnimationFrame(tick);
  }, delay);
}
function resetCounts(slide) {
  slide.querySelectorAll('[data-count]').forEach(c => { c.dataset.counting = '0'; if (c.dataset.final) c.textContent = c.dataset.final; });
}

/* ---------- som do carimbo (desligado por padrão, sintetizado, sem arquivo) ---------- */
let ac = null;
function thud(g) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime, n = ac.sampleRate * .14, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
    for (let j = 0; j < n; j++) ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / n, 6);
    const src = ac.createBufferSource(); src.buffer = buf;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const ga = ac.createGain(); ga.gain.value = .9 * g;
    const os = ac.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime(110, t); os.frequency.exponentialRampToValueAtTime(45, t + .12);
    const go = ac.createGain(); go.gain.setValueAtTime(.7 * g, t); go.gain.exponentialRampToValueAtTime(.001, t + .16);
    src.connect(lp).connect(ga).connect(ac.destination); os.connect(go).connect(ac.destination);
    src.start(t); os.start(t); os.stop(t + .17);
  } catch (e) {}
}

/* ---------- builds de cada slide ---------- */
const CUSTOM = {};
slides.forEach(s => {
  const bs = [...s.querySelectorAll('[data-b]')].map(e => +e.dataset.b);
  s._max = bs.length ? Math.max(...bs) : 0;
  s._labels = [];
  s.querySelectorAll('[data-label]').forEach(e => { s._labels[+e.dataset.b] = e.dataset.label; });
});

function setState(s, kk) {
  s.dataset.k = kk;
  s.querySelectorAll('[data-b]').forEach(e => e.classList.toggle('on', +e.dataset.b <= kk));
  const c = CUSTOM[slides.indexOf(s)];
  if (c && c.state) c.state(kk);
}
function instant(s, kk) {
  s.classList.add('inst');
  resetCounts(s);
  setState(s, kk);
  s.querySelectorAll('.li-c.glow').forEach(e => e.classList.remove('glow'));
  void s.offsetWidth;
  requestAnimationFrame(() => s.classList.remove('inst'));
}
function playStep(s, kk) {
  setState(s, kk);
  s.querySelectorAll(`[data-b="${kk}"]`).forEach(e => {
    const f = FX[e.dataset.fx] || FX.fade;
    f(e, +(e.dataset.delay || 0));
  });
  const c = CUSTOM[slides.indexOf(s)];
  if (c && c.step) c.step(kk);
  // sequência automática dentro do slide (nunca troca de slide sozinha)
  const auto = Math.max(0, ...[...s.querySelectorAll(`[data-b="${kk}"][data-auto]`)].map(e => +e.dataset.auto));
  clearTimeout(autoTimer);
  if (auto && kk < s._max) autoTimer = setTimeout(() => { if (slides[cur] === s && k === kk) next(); }, reduce ? 300 : auto);
}
function playEntry(s) {
  // sobretítulo e títulos sem build: entrada padrão
  const eb = s.querySelector('.eyebrow'); if (eb) FX.fade(eb, 0);
  s.querySelectorAll('h2:not([data-b]):not([data-in])').forEach((h, j) => { if (!h.closest('[data-in],[data-b]')) FX.rise(h, 60 + j * 80); });
  s.querySelectorAll('[data-in]').forEach(e => {
    if (e.closest('[data-b]:not(.on)')) return;
    const f = FX[e.dataset.in] || FX.fade;
    f(e, +(e.dataset.delay || 0) + 80);
  });
  const c = CUSTOM[slides.indexOf(s)];
  if (c && c.enter) c.enter();
}

/* ---------- navegação ---------- */
function go(n, mode) {             // mode: 'start' | 'end'
  n = Math.max(0, Math.min(slides.length - 1, n));
  const from = slides[cur], to = slides[n];
  clearTimers(); killAnims();
  const cf = CUSTOM[cur]; if (cf && cf.leave) cf.leave();
  document.querySelectorAll('video').forEach(v => v.pause());
  if (from !== to) {
    slides.forEach(s => s.classList.remove('leaving'));
    from.classList.remove('active');
    from.classList.add('leaving');
    to.classList.add('active');
    setTimeout(() => from.classList.remove('leaving'), T(360));
    run(to, [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
  }
  cur = n;
  try { window.i = n; } catch (e) {}
  if (mode === 'end') { k = to._max; instant(to, k); }
  else { k = 0; instant(to, 0); playEntry(to); }
  if (slideT) slideT = performance.now();
  ui();
}
function next() {
  const s = slides[cur];
  clearTimeout(autoTimer);
  const c = CUSTOM[cur];
  if (c && c.beforeNext && c.beforeNext()) return;
  if (k < s._max) { k++; playStep(s, k); ui(); return; }
  if (cur === MAIN_LAST || cur === slides.length - 1) return;   // não vai sozinho pro apêndice
  let n = cur + 1;
  if (n === ROTEIRO && skipRoteiro) n++;
  go(n, 'start');
}
function prev() {
  const s = slides[cur];
  clearTimeout(autoTimer);
  const c = CUSTOM[cur];
  if (c && c.beforePrev && c.beforePrev()) return;
  if (k > 0) { clearTimers(); killAnims(); k--; instant(s, k); ui(); return; }
  if (cur === 0) return;
  let n = cur - 1;
  if (n === ROTEIRO && skipRoteiro) n--;
  go(n, 'end');
}
function restart() { go(cur, 'start'); const s = slides[cur]; run(s, [{ opacity: .6 }, { opacity: 1 }], { duration: 300 }); }

window.show = n => go(n, 'start');

/* ---------- interface ---------- */
function ui() {
  const s = slides[cur];
  counter.textContent = cur >= APX ? `Apêndice ${cur - APX + 1}/${slides.length - APX}` : `${cur + 1} / ${MAIN_LAST + 1}`;
  prog.style.transform = `scaleX(${cur >= APX ? 1 : (cur + 1) / (MAIN_LAST + 1)})`;
  buildsEl.innerHTML = Array.from({ length: s._max }, (_, j) => `<b class="${j < k ? 'd' : ''}"></b>`).join('');
  if (ens) drawEnsaio();
}
let toastT;
function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1600);
}
const bPrev = document.getElementById('bPrev'), bNext = document.getElementById('bNext');
bPrev.removeAttribute('onclick'); bNext.removeAttribute('onclick');
bPrev.addEventListener('click', prev); bNext.addEventListener('click', next);
const bSom = document.getElementById('bSom'), bSkip = document.getElementById('bSkip'), bEns = document.getElementById('bEns');
function toggleSound() {
  sound = !sound;
  bSom.textContent = 'Som: ' + (sound ? 'ligado' : 'desligado');
  bSom.setAttribute('aria-pressed', sound);
  if (sound) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
  toast(sound ? 'Som do carimbo ligado' : 'Som do carimbo desligado');
}
bSom.addEventListener('click', toggleSound);
bSkip.addEventListener('click', () => {
  skipRoteiro = !skipRoteiro;
  bSkip.textContent = 'Roteiro: ' + (skipRoteiro ? 'pula' : 'mostra');
  bSkip.setAttribute('aria-pressed', skipRoteiro);
  toast(skipRoteiro ? 'O slide 07 (roteiro) será pulado' : 'O slide 07 (roteiro) volta pra sequência');
});
document.getElementById('bApx').addEventListener('click', () => go(APX, 'start'));
// botão clicado não guarda foco (senão o espaço aperta ele de novo)
document.querySelectorAll('.nav button').forEach(b => b.addEventListener('click', () => b.blur()));

/* ---------- modo de ensaio ---------- */
const ensEl = document.getElementById('ensaio');
let ens = false, t0 = 0, slideT = 0, ensTick = null;
const mmss = ms => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function drawEnsaio() {
  const s = slides[cur], now = performance.now(), tot = now - t0;
  let nx = k < s._max ? (s._labels[k + 1] || 'Próxima revelação') : null;
  if (!nx) {
    if (cur === MAIN_LAST) nx = 'Fim. Apêndice só com A';
    else if (cur >= APX) nx = cur < slides.length - 1 ? 'Apêndice · plano B' : '—';
    else { let n = cur + 1; if (n === ROTEIRO && skipRoteiro) n++; nx = 'Slide ' + String(n + 1).padStart(2, '0') + ' · ' + ((slides[n].querySelector('.eyebrow') || {}).textContent || ''); }
  }
  ensEl.innerHTML = `<span class="${tot > 15 * 60000 ? 'over' : ''}"><b>${mmss(tot)}</b> / 15:00</span> · Slide <b>${cur >= APX ? 'Apêndice' : String(cur + 1).padStart(2, '0')}</b> · ${mmss(now - slideT)}<br>Próximo: ${nx}`;
}
bEns.addEventListener('click', () => {
  ens = !ens; ensEl.hidden = !ens; bEns.setAttribute('aria-pressed', ens);
  clearInterval(ensTick);
  if (ens) { t0 = slideT = performance.now(); drawEnsaio(); ensTick = setInterval(drawEnsaio, 500); }
  else slideT = 0;
});

/* ---------- vídeos: um de cada vez ---------- */
const vids = [...document.querySelectorAll('video')];
vids.forEach(v => {
  v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); }));
  v.addEventListener('pause', () => { if (document.activeElement === v) setTimeout(() => v.blur(), 0); });
  v.addEventListener('ended', () => v.blur());
});

/* ---------- 01 · briefing: nada contínuo ---------- */

/* ---------- 06 · modo cinema ---------- */
(() => {
  const s = slides[FILME], v = s.querySelector('video.filme'), veil = s.querySelector('.cine-veil');
  if (!v || !veil) return;
  let on = false;
  const fit = () => {
    if (!on) return;
    v.style.transform = 'none';
    const sr = s.getBoundingClientRect(), vr = v.getBoundingClientRect();
    const sc = Math.min(sr.width * .94 / vr.width, sr.height * .9 / vr.height);
    const tx = (sr.left + sr.width / 2) - (vr.left + vr.width / 2), ty = (sr.top + sr.height / 2) - (vr.top + vr.height / 2);
    v.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`;
  };
  const enter = () => { if (on) return; on = true; s.classList.add('cine'); fit(); };
  const exit = () => { if (!on) return; on = false; s.classList.remove('cine'); v.style.transform = ''; v.blur(); };
  v.addEventListener('play', enter);
  v.addEventListener('ended', exit);
  veil.addEventListener('click', () => { v.pause(); exit(); });
  addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', () => setTimeout(fit, 60));
  window.MO_cineExit = () => { if (on) { v.pause(); exit(); return true; } return false; };
  CUSTOM[FILME] = {
    step(kk) { if (kk === 1) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } },
    leave() { v.pause(); exit(); },
    beforeNext() { if (on && !v.ended) { v.pause(); exit(); } return false; },
    beforePrev() { if (on) { v.pause(); exit(); k = 0; instant(s, 0); ui(); return true; } return false; }
  };
  s._max = 1; s._labels[1] = 'Play do filme (modo cinema)';
})();

/* ---------- 07 · storyboard: cena ativa com clique ---------- */
(() => {
  const s = slides[ROTEIRO];
  const arts = [...s.querySelectorAll('.steps.board article')];
  arts.forEach(a => a.addEventListener('click', () => { const was = a.classList.contains('act'); arts.forEach(x => x.classList.remove('act')); if (!was) a.classList.add('act'); }));
  CUSTOM[ROTEIRO] = { leave() { arts.forEach(x => x.classList.remove('act')); } };
})();

/* ---------- 09 · troca de peça entre formatos ---------- */
(() => {
  const s = slides[HOM];
  const trks = [...s.querySelectorAll('.slot.var .trk')];
  const pills = [...s.querySelectorAll('.pills button')];
  let v = 0;
  const setV = (nv, anim) => {
    v = nv;
    pills.forEach(p => p.classList.toggle('on', +p.dataset.v === v));
    trks.forEach(t => {
      const apply = () => { t.style.transition = 'none'; t.style.transform = `translateY(${-v * 1.15}em)`; };
      if (!anim || reduce) { apply(); return; }
      t.getAnimations().forEach(a => a.cancel());
      const a = t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in' });
      a.finished.then(() => { apply(); t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' }); }, () => apply());
    });
  };
  pills.forEach(p => p.addEventListener('click', () => {
    const nv = +p.dataset.v;
    if (slides[cur] === s) { k = nv; s.dataset.k = k; ui(); }
    setV(nv, true);
  }));
  const n50 = [...s.querySelectorAll('[data-count50]')];
  CUSTOM[HOM] = {
    state(kk) { setV(kk, false); },
    step(kk) { setV(kk, true); },
    enter() {
      n50.forEach((e, j) => { e.dataset.count = '50'; countUp(e, 200 + j * 250, 900); });
    }
  };
  s._max = 2;
  s._labels = [, 'Camisa 10', 'Ícone da TV'];
  setV(0, false);
})();

/* ---------- 11 · rede de distribuição (canvas, desenha só quando muda) ---------- */
(() => {
  const cv = document.getElementById('netc');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, CX = W / 2, CY = H / 2, SX = 1.95;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { rosa: css('--rosa') || '#DE325D', vivo: css('--rosa-vivo') || '#FF5075', claro: css('--fundo-claro') || '#F9F7F7', vt: css('--vinho-texto') || '#B98A97' };
  const logo = new Image(); logo.src = 'img/barte-branco.svg'; logo.onload = () => kick();
  const nodes = new Map();   // key -> {x,y,a,tx,ty,ta,lv,parent}
  let raf = 0, params = [50, 8, 30, 800];
  const h = (i, j) => { let x = (i * 73856093) ^ (j * 19349663); x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  function targets() {
    const [t, p, ad, cx] = params;
    const n1 = Math.round(4 + (t - 10) / 90 * 12);           // 4..16 times (abstrato)
    const k2 = Math.round(1 + (p - 2) / 28 * 4);             // 1..5 pessoas por time (abstrato)
    const ray = 16 + (cx - 100) / 2900 * 66;                  // alcance visual das conexões
    const want = new Map();
    const R1 = 84, R2 = 150;
    const l2 = [];
    for (let i = 0; i < n1; i++) {
      const th = -Math.PI / 2 + i * 2 * Math.PI / n1;
      want.set('a' + i, { lv: 1, tx: CX + Math.cos(th) * R1 * SX, ty: CY + Math.sin(th) * R1, parent: 'c' });
      const spread = Math.min(2 * Math.PI / n1 / Math.max(k2, 1) * .8, .28);
      for (let j = 0; j < k2; j++) {
        const t2 = th + (j - (k2 - 1) / 2) * spread;
        const key = 'b' + i + '_' + j;
        want.set(key, { lv: 2, tx: CX + Math.cos(t2) * R2 * SX, ty: CY + Math.sin(t2) * R2 * .8, parent: 'a' + i, th: t2 });
        l2.push({ key, r: h(i, j) });
      }
    }
    // adesão: os primeiros N do sorteio fixo publicam (troca suave, sem piscar)
    const pubN = Math.round(l2.length * ad / 100);
    l2.sort((a, b) => a.r - b.r).slice(0, pubN).forEach(({ key }) => {
      const b = want.get(key); b.pub = true;
      want.set('p' + key, { lv: 3, tx: CX + Math.cos(b.th) * (R2 + ray) * SX, ty: CY + Math.sin(b.th) * (R2 + ray) * .8, parent: key });
    });
    return want;
  }
  function sync(fromCenter) {
    const want = targets();
    if (!nodes.has('c')) nodes.set('c', { x: CX, y: CY, a: 1, tx: CX, ty: CY, ta: 1, lv: 0 });
    want.forEach((w, key) => {
      let n = nodes.get(key);
      if (!n) {
        const par = nodes.get(w.parent) || nodes.get('c');
        n = { x: par.x, y: par.y, a: 0 }; nodes.set(key, n);
      }
      Object.assign(n, w, { ta: 1, dead: false });
    });
    nodes.forEach((n, key) => {
      if (key === 'c' || want.has(key)) return;
      const par = nodes.get(n.parent) || nodes.get('c');
      n.tx = par.tx; n.ty = par.ty; n.ta = 0; n.dead = true; n.pub = false;
    });
    if (fromCenter) nodes.forEach((n, key) => { if (key !== 'c') { n.x = CX; n.y = CY; n.a = 0; } });
    kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    let moving = false;
    const f = reduce ? 1 : .14;
    nodes.forEach((n, key) => {
      n.x = lerp(n.x, n.tx, f); n.y = lerp(n.y, n.ty, f); n.a = lerp(n.a, n.ta, f);
      if (Math.abs(n.x - n.tx) > .3 || Math.abs(n.y - n.ty) > .3 || Math.abs(n.a - n.ta) > .01) moving = true;
      else { n.x = n.tx; n.y = n.ty; n.a = n.ta; if (n.dead) nodes.delete(key); }
    });
    draw();
    if (moving) raf = requestAnimationFrame(frame);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const c = nodes.get('c');
    const line = (a, b, col, al, w) => { ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    const dot = (n, r, col, al) => { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill(); };
    nodes.forEach(n => {
      if (!n.lv) return;
      const p = nodes.get(n.parent) || c;
      if (n.lv === 1) line(c, n, C.vt, .5 * n.a, 2.2);
      if (n.lv === 2) line(p, n, C.vt, .38 * n.a, 1.6);
      if (n.lv === 3) line(p, n, C.vivo, .6 * n.a, 1.8);
    });
    nodes.forEach(n => {
      if (n.lv === 1) dot(n, 12, C.claro, n.a);
      if (n.lv === 2) dot(n, 6.5, n.pub ? C.vivo : C.vt, n.a);
      if (n.lv === 3) { dot(n, 11, C.vivo, .2 * n.a); dot(n, 5, C.vivo, n.a); }
    });
    ctx.globalAlpha = 1;
    dot(c, 40, C.rosa, 1);
    if (logo.complete && logo.naturalWidth) { const w = 54, hh = w * (logo.naturalHeight / logo.naturalWidth || .4); ctx.drawImage(logo, c.x - w / 2, c.y - hh / 2, w, hh); }
  }
  window.MO_net = v => { params = v; sync(false); };
  CUSTOM[DIST] = { enter() { sync(true); } };
  // estado inicial (vale também pro PDF)
  params = [0, 1, 2, 3].map(j => +document.getElementById('r' + j).value);
  sync(false);
  for (let j = 0; j < 200; j++) nodes.forEach(n => { n.x = n.tx; n.y = n.ty; n.a = n.ta; });
  draw();
})();

/* números da calculadora: transição suave (fórmulas continuam no script original) */
window.MO_num = (el, n) => {
  const from = el._v != null ? el._v : (parseInt(el.textContent.replace(/\D/g, ''), 10) || 0);
  el._v = n;
  if (el._raf) cancelAnimationFrame(el._raf);
  if (reduce || from === n) { el.textContent = n.toLocaleString('pt-BR'); return; }
  const t0 = performance.now(), dur = 420;
  const tick = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (n - from) * e).toLocaleString('pt-BR');
    if (p < 1) el._raf = requestAnimationFrame(tick);
  };
  el._raf = requestAnimationFrame(tick);
};

/* ---------- 12 · reação em cadeia ---------- */
(() => {
  const s = slides[CAD], ln = s.querySelector('.chain.step');
  CUSTOM[CAD] = { state(kk) { if (ln) ln.style.setProperty('--p', kk / 4); } };
})();

/* ---------- teclado ---------- */
const NEXT = ['ArrowRight', ' ', 'Spacebar', 'PageDown'];
const PREV = ['ArrowLeft', 'PageUp'];
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const t = e.target, tag = (t && t.tagName) || '';
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);
  const inVideo = tag === 'VIDEO';
  // passador de slides (PageDown/PageUp) sempre navega
  if (e.key === 'PageDown' || e.key === 'PageUp') {
    if (inField || inVideo) t.blur();
    e.preventDefault(); e.key === 'PageDown' ? next() : prev(); return;
  }
  if (e.key === 'Escape') {
    if (window.MO_cineExit && MO_cineExit()) { e.preventDefault(); return; }
    if (inField || inVideo) t.blur();
    return;
  }
  if (inField || inVideo) return;   // slider e controles de vídeo ficam com o teclado
  if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); t.blur(); }
  if (NEXT.includes(e.key)) { e.preventDefault(); next(); return; }
  if (PREV.includes(e.key)) { e.preventDefault(); prev(); return; }
  switch (e.key.toLowerCase()) {
    case 'f': e.preventDefault(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); break;
    case 'm': e.preventDefault(); toggleSound(); break;
    case 'r': e.preventDefault(); restart(); break;
    case 'a': e.preventDefault(); go(APX, 'start'); break;
    case 'home': e.preventDefault(); go(0, 'start'); break;
  }
});

/* ---------- PDF: tudo à vista ---------- */
addEventListener('beforeprint', () => {
  clearTimers(); killAnims();
  slides.forEach(s => { resetCounts(s); setState(s, s._max); });
  const c9 = CUSTOM[HOM]; if (c9) c9.state(0);
  slides[CAD].querySelector('.chain.step')?.style.setProperty('--p', 1);
});
addEventListener('afterprint', () => { slides.forEach((s, j) => { if (j !== cur) setState(s, 0); }); instant(slides[cur], k); ui(); });

/* ---------- pré-carregamento leve ---------- */
const idle = window.requestIdleCallback || (f => setTimeout(f, 800));
idle(() => { ['img/hero-nao-autorizado.jpg', 'img/post-messi.jpg', 'img/barte-branco.svg'].forEach(src => { const im = new Image(); im.src = src; }); });

/* ---------- início ---------- */
slides.forEach(s => s.classList.remove('active', 'leaving'));
slides[0].classList.add('active');
const startAt = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
cur = startAt; slides[0].classList.remove('active'); slides[cur].classList.add('active');
instant(slides[cur], 0); playEntry(slides[cur]); ui();
window.MO_OK = true;
window.MO = { next, prev, go, restart, state: () => ({ slide: cur + 1, k, max: slides[cur]._max }) };

} catch (err) {
  // falha segura: mostra tudo e deixa a navegação original
  document.documentElement.classList.remove('mo');
  window.MO_OK = false;
  console.error('[motion] desativado:', err);
}
})();
