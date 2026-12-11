const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ───────────── Scroll → time of day ─────────────
   Each section is a stop in the day. p runs 0..4 as you scroll through them,
   and drives both the 3D street and the little clock in the header. */
const stops = [...document.querySelectorAll('[data-stop]')];
const HOURS = [8, 9.5, 13, 19.5, 22.5];
let anchors = [];

function measure() {
  const vh = innerHeight;
  anchors = stops.map((s, i) => (i === 0 ? 0 : s.offsetTop - vh * .55));
}
function progress() {
  const y = scrollY;
  if (y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y < anchors[i + 1]) return i + (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]);
  }
  return anchors.length - 1;
}

const clock = document.querySelector('[data-clock]');
const ampm = document.querySelector('[data-ampm]');
const dial = document.querySelector('[data-dial]');
let lastLabel = '';
function setClock(p) {
  const i = Math.min(HOURS.length - 2, Math.floor(p));
  const f = Math.min(1, Math.max(0, p - i));
  const h = HOURS[i] + (HOURS[i + 1] - HOURS[i]) * f;
  const mins = Math.round((h * 60) / 5) * 5;
  const hh = Math.floor(mins / 60) % 24, mm = mins % 60;
  const label = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
  if (label !== lastLabel) {
    lastLabel = label;
    clock.textContent = label;
    ampm.textContent = hh < 12 ? 'am' : 'pm';
  }
  dial.style.setProperty('--h', `${(h % 12) * 30}deg`);
  dial.style.setProperty('--m', `${(h % 1) * 360}deg`);
  // page chrome follows the light: dusk tint from the evening on
  root.style.setProperty('--dusk', Math.min(1, Math.max(0, p - 2.4) / 1.2).toFixed(3));
}

let scene = null;
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const p = progress();
    setClock(p);
    scene?.setProgress(p);
    bar.classList.toggle('is-solid', scrollY > 24);
  });
}

const bar = document.querySelector('[data-bar]');
measure();
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { measure(); onScroll(); });
addEventListener('load', () => { measure(); onScroll(); });
onScroll();

/* ───────────── Cards arrive as they scroll in ───────────── */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('is-loaded')));

/* ───────────── The shopfront ───────────── */
const canvas = document.querySelector('[data-scene]');
function hasGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}
if (canvas && hasGL()) {
  import('./scene.js')
    .then(({ startScene }) => startScene({
      canvas, reduceMotion,
      onReady: () => root.classList.add('gl-ready'),
    }))
    .then((s) => {
      scene = s;
      s.setProgress(progress());
      if (!reduceMotion && matchMedia('(pointer: fine)').matches) {
        addEventListener('pointermove', (e) => s.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
      }
    })
    .catch((err) => { console.error(err); root.classList.add('no-gl'); });
} else {
  root.classList.add('no-gl');
}
