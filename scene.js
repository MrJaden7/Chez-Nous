// Chez Nous: the shopfront at 157 Haverstock Hill, modelled in three.js.
// The scene sits behind the whole page. Scrolling moves the camera along the
// terrace and the time of day from first coffee (8am) to late evening.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

/* ───────────── small helpers ───────────── */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(157);
const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function rep(t, x, y) { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; }

function addBox(parent, mat, w, h, d, x, y, z, { cast = false, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m);
  return m;
}
function addCyl(parent, mat, rt, rb, h, x, y, z, seg = 16, { cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  parent.add(m);
  return m;
}

/* ───────────── textures, all drawn on canvas ───────────── */
function brickTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#a99886'; g.fillRect(0, 0, w, h);
    const rows = 8, cols = 4, bh = h / rows, bw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + off;
        const l = 27 + rand() * 13, s = 38 + rand() * 18, hue = 6 + rand() * 12;
        g.fillStyle = `hsl(${hue} ${s}% ${l}%)`;
        g.fillRect(x + 4, r * bh + 4, bw - 8, bh - 8);
        for (let k = 0; k < 40; k++) {
          g.fillStyle = `hsla(${hue + 8} 30% ${l + (rand() - .5) * 18}% / .5)`;
          g.fillRect(x + 4 + rand() * (bw - 10), r * bh + 4 + rand() * (bh - 10), 3, 2);
        }
      }
    }
  }, { repeat: [1, 1] });
}
function woodTex() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#9c3a17'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      g.strokeStyle = `rgba(${rand() < .5 ? '60,14,4' : '200,96,48'},${.08 + rand() * .14})`;
      g.lineWidth = 1 + rand() * 3;
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + (rand() - .5) * 20, h * .3, x + (rand() - .5) * 20, h * .7, x + (rand() - .5) * 10, h);
      g.stroke();
    }
  }, { repeat: [1, 1] });
}
function slabTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f8a83'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const l = 44 + rand() * 8;
      g.fillStyle = `hsl(35 6% ${l}%)`;
      g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      for (let k = 0; k < 160; k++) {
        g.fillStyle = `rgba(${rand() < .5 ? '0,0,0' : '255,255,255'},.06)`;
        g.fillRect(i * s + rand() * s, j * s + rand() * s, 2, 2);
      }
    }
  }, { repeat: [1, 1] });
}
function asphaltTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2b2b2d'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) {
      g.fillStyle = `rgba(${rand() < .5 ? '0,0,0' : '200,200,200'},${.05 + rand() * .08})`;
      g.fillRect(rand() * w, rand() * h, 1.5, 1.5);
    }
  }, { repeat: [1, 1] });
}
function weaveTex(a, b) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    const s = 16;
    for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) {
      g.fillStyle = a;
      if ((i + j) % 2) g.fillRect(i * s + 1, j * s + 4, s - 2, s - 8);
      else g.fillRect(i * s + 4, j * s + 1, s - 8, s - 2);
    }
  }, { repeat: [2, 2] });
}
function hedgeTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2f4a1f'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) {
      const l = 22 + rand() * 30;
      g.fillStyle = `hsl(${88 + rand() * 30} ${35 + rand() * 25}% ${l}%)`;
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 3 + rand() * 4, 1.5 + rand() * 2, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: [1, 1] });
}
function clothTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b8222a'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 600; k++) {
      g.fillStyle = `rgba(${rand() < .5 ? '60,0,0' : '255,120,120'},.07)`;
      g.fillRect(rand() * w, rand() * h, 2, 1);
    }
  });
}
function glowTex() {
  return canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(.18, 'rgba(255,255,255,.55)');
    r.addColorStop(.5, 'rgba(255,255,255,.12)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function cupIcon(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-34, -6); g.lineTo(34, -6); g.quadraticCurveTo(32, 40, 0, 42); g.quadraticCurveTo(-32, 40, -34, -6); g.stroke();
  g.beginPath(); g.arc(40, 12, 12, -Math.PI / 2, Math.PI / 2); g.stroke();
  g.beginPath(); g.moveTo(-50, 52); g.quadraticCurveTo(0, 62, 50, 52); g.stroke();
  for (const sx of [-12, 8]) {
    g.beginPath(); g.moveTo(sx, -16); g.bezierCurveTo(sx - 10, -28, sx + 12, -36, sx, -52); g.stroke();
  }
  g.restore();
}
function signTex() {
  return canvasTex(2048, 300, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#3c4549'); grd.addColorStop(1, '#262c2f');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) {
      g.fillStyle = 'rgba(255,255,255,.025)';
      g.fillRect(rand() * w, rand() * h, 30 + rand() * 80, 1);
    }
    g.strokeStyle = 'rgba(246,241,230,.5)'; g.lineWidth = 4;
    g.strokeRect(26, 24, w - 52, h - 48);
    g.fillStyle = '#f7f2e8';
    g.font = '200px Yellowtail, cursive';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Chez Nous', w / 2, h / 2 - 8);
    g.strokeStyle = '#f7f2e8'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(w / 2 - 470, h / 2 + 78); g.quadraticCurveTo(w / 2 - 40, h / 2 + 40, w / 2 + 480, h / 2 + 66); g.stroke();
    cupIcon(g, 210, h / 2 + 4, 1.45, '#f7f2e8');
    cupIcon(g, w - 210, h / 2 + 4, 1.45, '#f7f2e8');
  });
}
function neonTex(lines, color, font = 120) {
  return canvasTex(512, 256, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${font}px Yellowtail, cursive`;
    const lh = font * .95, y0 = h / 2 - ((lines.length - 1) * lh) / 2;
    for (const [blur, a, col] of [[34, .9, color], [14, 1, color], [0, 1, '#fff6fb']]) {
      g.shadowBlur = blur; g.shadowColor = color; g.globalAlpha = a; g.fillStyle = col;
      lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
    }
  });
}
function swirlTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.strokeStyle = '#e8c46a'; g.lineWidth = 7; g.lineCap = 'round';
    g.shadowBlur = 6; g.shadowColor = 'rgba(255,210,120,.6)';
    const spiral = (cx, cy, r, dir) => {
      g.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += .08) {
        const rr = r * (1 - a / (Math.PI * 3.6));
        const x = cx + Math.cos(a * dir) * rr, y = cy + Math.sin(a * dir) * rr;
        a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    };
    spiral(w * .38, h * .42, 56, 1);
    spiral(w * .64, h * .6, 48, -1);
    g.beginPath(); g.moveTo(w * .38 + 56, h * .42); g.bezierCurveTo(w * .6, h * .3, w * .5, h * .7, w * .64 - 48, h * .6); g.stroke();
  });
}
function interiorWallTex() {
  return canvasTex(1024, 540, (g, w, h) => {
    g.fillStyle = '#d9c39a'; g.fillRect(0, 0, w, h);
    const pan = h * .4;
    g.fillStyle = '#3b1f12'; g.fillRect(0, h - pan, w, pan);
    g.strokeStyle = '#5a3320'; g.lineWidth = 6;
    for (let x = 14; x < w - 60; x += 120) g.strokeRect(x, h - pan + 22, 100, pan - 44);
    g.fillStyle = '#2a160c'; g.fillRect(0, h - pan - 10, w, 14);
    // mirror with a gilt frame
    g.fillStyle = '#b48a3c'; g.fillRect(w * .36, 40, w * .28, h * .42);
    g.fillStyle = '#6d6a62'; g.fillRect(w * .36 + 12, 52, w * .28 - 24, h * .42 - 24);
    g.fillStyle = 'rgba(255,240,210,.25)'; g.fillRect(w * .36 + 30, 60, 40, h * .42 - 40);
    // posters and frames
    const frames = [[60, 70, 130, 150, '#7b2a22'], [220, 110, 90, 110, '#2f4a5c'], [w * .7, 60, 140, 170, '#c49a3a'], [w * .88, 120, 80, 100, '#3f5a3a']];
    for (const [x, y, fw, fh, c] of frames) {
      g.fillStyle = '#1d120c'; g.fillRect(x - 8, y - 8, fw + 16, fh + 16);
      g.fillStyle = c; g.fillRect(x, y, fw, fh);
      g.fillStyle = 'rgba(255,240,220,.35)'; g.beginPath(); g.arc(x + fw / 2, y + fh * .45, fw * .25, 0, Math.PI * 2); g.fill();
    }
  });
}
function floorTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? '#e9e1d0' : '#2a2522';
      g.fillRect(i * s, j * s, s, s);
    }
  }, { repeat: [4, 3] });
}
function boardTex() {
  return canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#1f2523'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 300; k++) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(rand() * w, rand() * h, 20, 2); }
    g.fillStyle = '#f3efe6'; g.textAlign = 'center';
    g.font = '74px Yellowtail, cursive'; g.fillText('Bonjour', w / 2, 92);
    g.font = '600 26px "Albert Sans", sans-serif';
    ['café', 'déjeuner', 'dîner'].forEach((t, i) => g.fillText(t.toUpperCase(), w / 2, 170 + i * 52));
    g.strokeStyle = 'rgba(243,239,230,.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(60, 125); g.lineTo(w - 60, 125); g.stroke();
    cupIcon(g, w / 2, 334, .55, '#f3efe6');
  });
}

/* ───────────── time of day: one stop per page section ───────────── */
const C = (h) => new THREE.Color(h);
const STOPS = [
  { // 8:00, hero
    sky: C('#8fb6e0'), fog: C('#d9e4ec'), sun: C('#ffe0b0'), sunI: 2.6, sunDir: new THREE.Vector3(.8, .55, 1).normalize(),
    hemiSky: C('#c3d8ee'), hemiGround: C('#8a7764'), hemiI: 1.15, env: .45, night: 0, exposure: 1.0,
    cam: { pos: [0, 1.75, 11.6], tgt: [0, 2.7, 0], hfov: 52 },
  },
  { // 9:30, morning coffee
    sky: C('#86b3e6'), fog: C('#dfe8ef'), sun: C('#fff0d6'), sunI: 2.9, sunDir: new THREE.Vector3(.6, .75, 1).normalize(),
    hemiSky: C('#c8dcf0'), hemiGround: C('#8c7a68'), hemiI: 1.2, env: .5, night: 0, exposure: 1.0,
    cam: { pos: [2.1, 1.4, 7.5], tgt: [-.15, 1.05, 3.9], hfov: 46 },
  },
  { // 13:00, lunch
    sky: C('#7aaee6'), fog: C('#e3ebf1'), sun: C('#fff6e8'), sunI: 3.1, sunDir: new THREE.Vector3(-.15, 1, .6).normalize(),
    hemiSky: C('#cfe0f2'), hemiGround: C('#8f7d6a'), hemiI: 1.15, env: .5, night: 0, exposure: 1.0,
    cam: { pos: [-3.1, 1.55, 4.9], tgt: [.45, 1.3, .9], hfov: 56 },
  },
  { // 19:30, dusk
    sky: C('#41507e'), fog: C('#d98d62'), sun: C('#ff9152'), sunI: 1.5, sunDir: new THREE.Vector3(-1, .22, .55).normalize(),
    hemiSky: C('#7d7fb0'), hemiGround: C('#5a4034'), hemiI: .55, env: .22, night: .7, exposure: 1.05,
    cam: { pos: [3.3, 1.25, 9.9], tgt: [-.45, 2.1, .4], hfov: 56 },
  },
  { // 22:30, night
    sky: C('#0b1126'), fog: C('#1b2140'), sun: C('#8ea4d6'), sunI: .28, sunDir: new THREE.Vector3(-.5, .9, .8).normalize(),
    hemiSky: C('#34416e'), hemiGround: C('#1a1414'), hemiI: .13, env: .06, night: 1, exposure: 1.0,
    cam: { pos: [0, 1.9, 8.7], tgt: [0, 2.6, 0], hfov: 52 },
  },
];

/* ───────────── build the street ───────────── */
async function buildWorld(scene, maxAniso) {
  try { await Promise.all([document.fonts.load('200px Yellowtail'), document.fonts.load('600 26px "Albert Sans"')]); } catch { /* draw with fallbacks */ }

  const T = {
    brick: brickTex(), wood: woodTex(), slab: slabTex(), asphalt: asphaltTex(),
    cane: weaveTex('#d9b98a', '#a77d4c'), rattan: weaveTex('#2a2826', '#0f0e0d'),
    hedge: hedgeTex(), cloth: clothTex(), glow: glowTex(),
  };
  Object.values(T).forEach((t) => { t.anisotropy = maxAniso; });

  const M = {
    brick: new THREE.MeshStandardMaterial({ map: rep(T.brick, 26, 22), roughness: .92 }),
    brickSide: new THREE.MeshStandardMaterial({ map: rep(T.brick, 9, 5), roughness: .92 }),
    wood: new THREE.MeshStandardMaterial({ map: T.wood, roughness: .3, envMapIntensity: 1 }),
    woodDark: new THREE.MeshStandardMaterial({ map: T.wood, color: '#b56a4c', roughness: .35 }),
    slate: new THREE.MeshStandardMaterial({ color: '#2c3337', roughness: .55 }),
    stone: new THREE.MeshStandardMaterial({ color: '#cfc6b6', roughness: .85 }),
    whitePaint: new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: .5 }),
    winGlass: new THREE.MeshStandardMaterial({ color: '#9fb4c4', roughness: .08, metalness: .6, envMapIntensity: 1.4 }),
    winLit: new THREE.MeshBasicMaterial({ color: '#ffcf8a' }),
    glass: new THREE.MeshStandardMaterial({ color: '#16211f', transparent: true, opacity: .4, roughness: .05, metalness: .2, envMapIntensity: 1.6, depthWrite: false }),
    slab: new THREE.MeshStandardMaterial({ map: rep(T.slab, 13, 4.2), roughness: .9 }),
    asphalt: new THREE.MeshStandardMaterial({ map: rep(T.asphalt, 20, 6), roughness: .95 }),
    kerb: new THREE.MeshStandardMaterial({ color: '#a49f97', roughness: .9 }),
    yellowLine: new THREE.MeshStandardMaterial({ color: '#e7c23a', roughness: .8 }),
    awning: new THREE.MeshStandardMaterial({ color: '#e7d58b', roughness: .85, side: THREE.DoubleSide }),
    black: new THREE.MeshStandardMaterial({ color: '#141516', roughness: .45, metalness: .4 }),
    table: new THREE.MeshStandardMaterial({ color: '#25292b', roughness: .45, metalness: .2 }),
    cane: new THREE.MeshStandardMaterial({ map: T.cane, roughness: .8 }),
    caneFrame: new THREE.MeshStandardMaterial({ color: '#b5884f', roughness: .6 }),
    rattan: new THREE.MeshStandardMaterial({ map: T.rattan, roughness: .7 }),
    cloth: new THREE.MeshStandardMaterial({ map: T.cloth, roughness: .9, side: THREE.DoubleSide }),
    parasol: new THREE.MeshStandardMaterial({ color: '#7f7564', roughness: .95, flatShading: true }),
    hedge: new THREE.MeshStandardMaterial({ map: rep(T.hedge, 5, 1.4), roughness: 1 }),
    hedgeTop: new THREE.MeshStandardMaterial({ map: rep(T.hedge, 1, 5), roughness: 1 }),
    planter: new THREE.MeshStandardMaterial({ color: '#2d2d2b', roughness: .7 }),
    fir: new THREE.MeshStandardMaterial({ color: '#36532a', roughness: 1, flatShading: true }),
    china: new THREE.MeshStandardMaterial({ color: '#f6f3ec', roughness: .25 }),
    coffee: new THREE.MeshStandardMaterial({ color: '#5a3216', roughness: .2 }),
    croissant: new THREE.MeshStandardMaterial({ color: '#c9822f', roughness: .55 }),
    wine: new THREE.MeshStandardMaterial({ color: '#2a0f14', roughness: .1, metalness: .3 }),
    bottle: new THREE.MeshStandardMaterial({ color: '#1b3a22', roughness: .1, metalness: .3 }),
  };

  // Things that change with the time of day
  const dyn = { lampMats: [], glows: [], neon: [], interior: [], candles: [], lit: [] };
  const world = new THREE.Group();
  scene.add(world);

  /* Ground: pavement, kerb, road, double yellow lines */
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(40, 7.6), M.slab);
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0, 3.8); pave.receiveShadow = true; world.add(pave);
  addBox(world, M.kerb, 40, .14, .3, 0, .02, 7.7);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), M.asphalt);
  road.rotation.x = -Math.PI / 2; road.position.set(0, -.08, 14.85); road.receiveShadow = true; world.add(road);
  for (const z of [8.05, 8.22]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(40, .08), M.yellowLine);
    l.rotation.x = -Math.PI / 2; l.position.set(0, -.075, z); world.add(l);
  }

  /* Upper building: red brick, white sash windows */
  const upper = new THREE.Mesh(new THREE.PlaneGeometry(40, 11), M.brick);
  upper.position.set(0, 4.05 + 5.5, -.02); upper.receiveShadow = true; world.add(upper);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(17, 4.05), M.brickSide);
    side.position.set(sx * (3.05 + 8.5), 2.025, -.02); side.receiveShadow = true; world.add(side);
  }
  addBox(world, M.stone, 40, .35, .25, 0, 15.2, .05); // parapet coping
  const sash = (x, y, w, h, lit) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); world.add(g);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, h - .1), lit ? M.winGlass.clone() : M.winGlass);
    pane.position.z = -.06; g.add(pane);
    if (lit) dyn.lit.push(pane.material);
    const f = .07;
    addBox(g, M.whitePaint, w, f, .1, 0, h / 2 - f / 2, -.02);
    addBox(g, M.whitePaint, w, f, .1, 0, -h / 2 + f / 2, -.02);
    addBox(g, M.whitePaint, f, h, .1, -w / 2 + f / 2, 0, -.02);
    addBox(g, M.whitePaint, f, h, .1, w / 2 - f / 2, 0, -.02);
    addBox(g, M.whitePaint, w, .06, .12, 0, .02, -.02); // meeting rail
    addBox(g, M.whitePaint, .04, h / 2, .06, 0, h / 4, -.04); // top sash bar
    addBox(g, M.stone, w + .2, .08, .2, 0, -h / 2 - .04, .06, { cast: true }); // sill
    addBox(g, M.brickSide, w + .1, .12, .12, 0, h / 2 + .06, .02); // soldier course
  };
  for (const x of [-7.4, -4.6, -1.55, 1.55, 4.6, 7.4]) {
    sash(x, 5.6, 1.5, 1.9, x === 1.55 || x === -4.6);
    sash(x, 8.6, 1.5, 1.8, x === -1.55);
    sash(x, 11.5, 1.4, 1.6, x === 4.6);
  }
  // drainpipe
  addCyl(world, M.black, .05, .05, 15, -3.3, 7.5, .05, 8, { cast: false });

  /* Shopfront: varnished timber, slate fascia, awning */
  const front = new THREE.Group(); world.add(front);
  // backing wall around the frame so no gaps show
  addBox(front, M.woodDark, 6.1, .2, .2, 0, 3.02, .03, { cast: true });
  for (const sx of [-1, 1]) {
    addBox(front, M.wood, .26, 3.1, .22, sx * 2.92, 1.55, .04, { cast: true });
    addBox(front, M.woodDark, .34, .14, .28, sx * 2.92, 2.98, .06); // capital
    addBox(front, M.woodDark, .32, .18, .26, sx * 2.92, .09, .06); // plinth
  }
  // fascia sign
  const sTex = signTex(); sTex.anisotropy = maxAniso;
  const signMat = new THREE.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: '#ffffff', emissiveIntensity: .03, roughness: .5 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.1, .86, .12), [M.slate, M.slate, M.slate, M.slate, signMat, M.slate]);
  sign.position.set(0, 3.58, .16); sign.castShadow = true; sign.receiveShadow = true; front.add(sign);
  addBox(front, M.slate, 6.4, .1, .36, 0, 4.06, .2, { cast: true }); // cornice
  addBox(front, M.slate, 6.4, .06, .3, 0, 3.12, .18);
  dyn.sign = signMat;
  // sign trough lights (just glow at night)
  for (const x of [-2, 0, 2]) {
    addBox(front, M.black, .5, .05, .07, x, 4.16, .36);
  }

  // awning: housing + sloped fabric + valance
  addBox(front, M.whitePaint, 6, .14, .16, 0, 3.07, .3, { cast: true });
  const aw = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.2), M.awning);
  aw.position.set(0, 2.86, .86); aw.rotation.x = -Math.PI / 2 + .36; aw.castShadow = true; aw.receiveShadow = true; front.add(aw);
  const val = new THREE.Mesh(new THREE.PlaneGeometry(5.9, .2), M.awning);
  val.position.set(0, 2.57, 1.42); val.castShadow = true; front.add(val);
  for (const sx of [-1, 1]) addCyl(front, M.black, .015, .015, 1.25, sx * 2.8, 2.86, .88, 6, { cast: false }).rotation.x = Math.PI / 2 - .36;

  // timber frame: posts, rails, leaves of glazed doors
  const H = 2.9, TR = 2.24;
  addBox(front, M.wood, 5.6, .1, .14, 0, TR, .02, { cast: true }); // transom rail
  addBox(front, M.woodDark, 5.6, .06, .2, 0, .03, .04); // cill
  const posts = [-2.79, -1.97, -1.16, -.28, .98, 1.9, 2.79];
  posts.forEach((x) => addBox(front, M.wood, .09, H, .16, x, H / 2, .02, { cast: true }));
  const glassPane = (x, y, w, h) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass);
    p.position.set(x, y, .0); p.renderOrder = 2; front.add(p); return p;
  };
  const leaf = (x0, x1) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    addBox(front, M.wood, w, .86, .06, cx, .45, -.01, { cast: true }); // kick panel
    addBox(front, M.woodDark, w - .2, .55, .04, cx, .46, .03); // raised panel
    addBox(front, M.wood, w, .08, .08, cx, .92, .01);
    addBox(front, M.wood, w, .08, .08, cx, TR - .1, .01);
    addBox(front, M.wood, .07, TR, .08, x0 + .035, TR / 2, .01);
    addBox(front, M.wood, .07, TR, .08, x1 - .035, TR / 2, .01);
    glassPane(cx, (.96 + TR - .14) / 2, w - .12, TR - .14 - .96);
    addCyl(front, M.black, .012, .012, .3, x1 - .12, 1.12, .06, 6, { cast: false }); // handle
  };
  leaf(-2.745, -2.015); leaf(-1.925, -1.205); leaf(-1.115, -.325); leaf(1.025, 1.855); leaf(1.945, 2.745);
  // threshold of the open door
  addBox(front, M.woodDark, 1.18, .04, .3, .35, .02, .1);
  // transom panes
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i] + .045, b = posts[i + 1] - .045;
    glassPane((a + b) / 2, (TR + .05 + H - .02) / 2, b - a, H - .02 - TR - .05);
  }
  addBox(front, M.wood, 5.7, .1, .16, 0, H, .02);
  // gold swirl in the transom above the third leaf
  const swirl = new THREE.Mesh(new THREE.PlaneGeometry(.58, .58), new THREE.MeshBasicMaterial({ map: swirlTex(), transparent: true, depthWrite: false }));
  swirl.position.set(-.72, 2.58, .01); swirl.renderOrder = 3; front.add(swirl);

  // neon: "Coffee" low in the second leaf, "We are open" in the fourth
  const neon = (lines, color, x, y, w) => {
    const m = new THREE.MeshBasicMaterial({ map: neonTex(lines, color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), m);
    p.position.set(x, y, .012); p.renderOrder = 3; front.add(p);
    dyn.neon.push(m);
  };
  neon(['Coffee'], '#ff4a2a', -1.56, 1.5, .72);
  neon(['We are', 'open'], '#ff3fb0', 1.44, 1.62, .78);

  // black wall lanterns either side
  const lantern = (x) => {
    const g = new THREE.Group(); g.position.set(x, 2.35, .14); front.add(g);
    addBox(g, M.black, .05, .3, .05, 0, -.05, -.06);
    addBox(g, M.black, .26, .03, .05, 0, .02, -.02);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.15, .14, 4), M.black); cap.rotation.y = Math.PI / 4; cap.position.set(0, .2, .1); g.add(cap);
    const lm = new THREE.MeshStandardMaterial({ color: '#2a2418', emissive: '#ffb45c', emissiveIntensity: 0, transparent: true, opacity: .9 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.17, .22, .17), lm); glass.position.set(0, .03, .1); g.add(glass);
    for (const [dx, dz] of [[-.09, .01], [.09, .01], [-.09, .19], [.09, .19]]) addBox(g, M.black, .02, .24, .02, dx, .03, dz);
    addBox(g, M.black, .2, .03, .2, 0, -.09, .1);
    dyn.lampMats.push(lm);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffb35a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(1.1); s.position.set(0, .03, .12); g.add(s);
    dyn.glows.push({ s, k: 1 });
  };
  lantern(-3.32); lantern(3.32);

  /* Inside, seen through the glass and the open door */
  const room = new THREE.Group(); room.position.set(0, 0, 0); world.add(room);
  const D = 4.4, W = 5.6;
  const basic = (opts) => { const m = new THREE.MeshBasicMaterial(opts); dyn.interior.push(m); return m; };
  const wallT = interiorWallTex();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), basic({ map: wallT }));
  back.position.set(0, H / 2, -D); room.add(back);
  for (const sx of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(D, H), basic({ map: wallT }));
    s.position.set(sx * W / 2, H / 2, -D / 2); s.rotation.y = -sx * Math.PI / 2; room.add(s);
  }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), basic({ map: floorTex() }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, .001, -D / 2); room.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), basic({ color: '#6b4a2e' }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H - .02, -D / 2); room.add(ceil);
  const counterMat = basic({ map: T.wood, color: '#7a4a35' });
  addBox(room, counterMat, 2.4, 1.05, .6, 1.3, .52, -3.3, { receive: false });
  addBox(room, basic({ color: '#b88a44' }), 2.5, .05, .7, 1.3, 1.07, -3.3, { receive: false });
  // bottles on a shelf behind the counter
  const shelf = basic({ color: '#3a2416' });
  addBox(room, shelf, 2.4, .04, .25, 1.3, 1.7, -4.25, { receive: false });
  const bottleCols = ['#2f5a3a', '#6e2a1a', '#c9a54a', '#24324a', '#8a5a2a'];
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, .28, 6), basic({ color: bottleCols[i % 5] }));
    b.position.set(.2 + i * .19, 1.86, -4.25); room.add(b);
  }
  // small tables inside
  const inTable = basic({ color: '#2b211b' });
  for (const [x, z] of [[-1.9, -1.6], [-.8, -2.6], [-2, -3.5]]) {
    addCyl(room, inTable, .3, .3, .03, x, .74, z, 14, { cast: false });
    addCyl(room, inTable, .03, .03, .74, x, .37, z, 6, { cast: false });
  }
  // globe pendants and a slow ceiling fan
  const globeMat = new THREE.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false });
  dyn.globe = globeMat;
  for (const [x, z] of [[-1.8, -1.2], [.2, -1.6], [-.9, -3.1], [1.4, -2.6]]) {
    addCyl(room, M.black, .006, .006, .5, x, H - .27, z, 4, { cast: false });
    const gl = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 10), globeMat); gl.position.set(x, H - .62, z); room.add(gl);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffc77a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3 }));
    s.scale.setScalar(.9); s.position.copy(gl.position); room.add(s);
    dyn.glows.push({ s, k: .6, base: .25 });
  }
  const fan = new THREE.Group(); fan.position.set(-.5, H - .18, -2.2); room.add(fan);
  addCyl(fan, M.black, .06, .06, .1, 0, 0, 0, 10, { cast: false });
  for (let i = 0; i < 4; i++) {
    const bl = addBox(fan, basic({ color: '#3a2416' }), .7, .015, .13, 0, -.03, 0, { receive: false });
    bl.geometry.translate(.4, 0, 0); bl.rotation.y = i * Math.PI / 2;
  }
  dyn.fan = fan;

  // fairy lights strung along the transom, inside the glass
  {
    const pts = [];
    const spans = [[-2.75, -1.2], [-1.2, .98], [.98, 2.75]];
    for (const [a, b] of spans) for (let i = 0; i <= 14; i++) {
      const t = i / 14; pts.push(a + (b - a) * t, 2.2 - Math.sin(t * Math.PI) * .12, -.1);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.PointsMaterial({ map: T.glow, color: '#ffcf7a', size: .15, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5, toneMapped: false });
    world.add(new THREE.Points(geo, mat));
    dyn.fairy = mat;
  }

  /* Terrace furniture */
  const geo = {
    leg: new THREE.CylinderGeometry(.013, .011, .46, 6),
    top: new THREE.CylinderGeometry(.34, .34, .03, 28),
    stem: new THREE.CylinderGeometry(.03, .03, .72, 8),
    foot: new THREE.CylinderGeometry(.22, .24, .025, 20),
    clothTop: new THREE.CylinderGeometry(.37, .37, .012, 28),
    skirt: new THREE.CylinderGeometry(.37, .43, .26, 28, 1, true),
    arc: new THREE.TorusGeometry(.2, .018, 6, 18, Math.PI),
  };
  const mesh = (g, m, parent, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

  function wicker() {
    const c = new THREE.Group();
    for (const [x, z] of [[-.18, -.17], [.18, -.17], [-.18, .17], [.18, .17]]) mesh(geo.leg, M.caneFrame, c, x, .23, z);
    addBox(c, M.cane, .44, .045, .42, 0, .47, 0, { cast: true });
    mesh(geo.arc, M.caneFrame, c, 0, .66, -.2);
    for (const x of [-.2, .2]) addBox(c, M.caneFrame, .03, .2, .03, x, .57, -.2, { cast: true });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(.38, .2), M.cane); back.position.set(0, .7, -.2); back.material.side = THREE.DoubleSide; c.add(back);
    return c;
  }
  function rattanChair() {
    const c = new THREE.Group();
    for (const [x, z] of [[-.2, -.19], [.2, -.19], [-.2, .19], [.2, .19]]) mesh(geo.leg, M.black, c, x, .23, z);
    addBox(c, M.rattan, .48, .06, .46, 0, .47, 0, { cast: true });
    const b = addBox(c, M.rattan, .48, .42, .05, 0, .72, -.22, { cast: true }); b.rotation.x = -.12;
    for (const x of [-.24, .24]) addBox(c, M.rattan, .04, .05, .44, x, .66, 0, { cast: true });
    return c;
  }
  function table(x, z, { cloth = false, chairs = [] } = {}) {
    const t = new THREE.Group(); t.position.set(x, 0, z); world.add(t);
    mesh(geo.foot, M.table, t, 0, .013, 0);
    mesh(geo.stem, M.table, t, 0, .37, 0);
    mesh(geo.top, M.table, t, 0, .74, 0);
    if (cloth) {
      mesh(geo.clothTop, M.cloth, t, 0, .757, 0);
      mesh(geo.skirt, M.cloth, t, 0, .63, 0);
    }
    for (const [a, kind] of chairs) {
      const ch = kind === 'w' ? wicker() : rattanChair();
      const r = .58 + rand() * .05;
      ch.position.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r);
      ch.rotation.y = a + Math.PI + (rand() - .5) * .25;
      world.add(ch);
    }
    return t;
  }
  table(-1.15, 1.35, { cloth: true, chairs: [[Math.PI / 2, 'w'], [-Math.PI / 2, 'w']] });
  table(1.55, 1.1, { cloth: true, chairs: [[.35, 'r'], [-Math.PI / 2, 'w']] });
  table(-1.7, 3.35, { chairs: [[0, 'r'], [Math.PI * .95, 'r']] });
  table(1.35, 3.2, { chairs: [[Math.PI / 2, 'r'], [Math.PI * 1.05, 'r']] });
  const hero = table(.05, 4.85, { chairs: [[Math.PI, 'w'], [Math.PI / 2 + .2, 'r']] });
  table(-2.5, 5.6, { chairs: [[Math.PI / 2, 'r']] });

  // a coffee and a croissant on the table nearest the street
  const cupG = new THREE.Group(); cupG.position.set(.12, .755, .1); hero.add(cupG);
  mesh(new THREE.CylinderGeometry(.075, .06, .012, 20), M.china, cupG, 0, .006, 0);
  mesh(new THREE.CylinderGeometry(.045, .033, .065, 18), M.china, cupG, 0, .045, 0);
  mesh(new THREE.CylinderGeometry(.04, .04, .004, 18), M.coffee, cupG, 0, .074, 0);
  const handle = mesh(new THREE.TorusGeometry(.02, .006, 6, 12), M.china, cupG, .05, .045, 0); handle.rotation.y = 0;
  const plate = mesh(new THREE.CylinderGeometry(.1, .085, .01, 22), M.china, hero, -.13, .76, -.05);
  const croissant = new THREE.Group(); croissant.position.set(-.13, .79, -.05); hero.add(croissant);
  for (let i = 0; i < 5; i++) {
    const a = -.9 + i * .45, r = i === 2 ? .034 : i === 1 || i === 3 ? .028 : .018;
    const s = mesh(new THREE.SphereGeometry(1, 10, 8), M.croissant, croissant, Math.sin(a) * .07, 0, Math.cos(a) * .05 - .03);
    s.scale.set(r * 1.4, r, r);
  }
  dyn.cup = cupG; dyn.cupWorld = new THREE.Vector3(.17, .85, 4.95);
  void plate;

  // wine and a candle on the red tables, for the evening
  for (const [x, z] of [[-1.15, 1.35], [1.55, 1.1]]) {
    mesh(new THREE.CylinderGeometry(.035, .035, .22, 10), M.bottle, world, x + .1, .87, z - .05);
    mesh(new THREE.CylinderGeometry(.012, .035, .08, 10), M.bottle, world, x + .1, 1.02, z - .05);
    mesh(new THREE.CylinderGeometry(.03, .022, .06, 10), M.wine, world, x - .12, .83, z + .1);
    const jar = new THREE.MeshStandardMaterial({ color: '#4a2a14', emissive: '#ffa64a', emissiveIntensity: 0, transparent: true, opacity: .85 });
    mesh(new THREE.CylinderGeometry(.03, .03, .06, 10), jar, world, x, .79, z + .05);
    dyn.candles.push(jar);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffa850', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(.5); s.position.set(x, .83, z + .05); world.add(s);
    dyn.glows.push({ s, k: .9, candle: true });
  }

  // folded parasol on the left
  {
    const p = new THREE.Group(); p.position.set(-2.55, 0, 2.35); world.add(p);
    addBox(p, M.planter, .5, .12, .5, 0, .06, 0, { cast: true });
    mesh(new THREE.CylinderGeometry(.022, .022, 2.6, 8), M.black, p, 0, 1.3, 0);
    const cone = new THREE.ConeGeometry(.24, 1.55, 16, 3, true);
    const pos = cone.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ang = Math.atan2(pos.getZ(i), pos.getX(i));
      const pleat = 1 - .32 * (Math.round(((ang + Math.PI) / (Math.PI * 2)) * 16) % 2);
      pos.setX(i, pos.getX(i) * pleat); pos.setZ(i, pos.getZ(i) * pleat);
    }
    cone.computeVertexNormals();
    const fabric = mesh(cone, M.parasol, p, 0, 1.75, 0); fabric.rotation.x = Math.PI; fabric.scale.set(1, 1, 1);
    const top = mesh(new THREE.ConeGeometry(.1, .2, 12), M.parasol, p, 0, 2.6, 0);
    void top;
    mesh(new THREE.SphereGeometry(.035, 8, 6), M.black, p, 0, 2.74, 0);
  }

  // potted fir by the door on the left
  {
    const f = new THREE.Group(); f.position.set(-3.35, 0, 1.0); world.add(f);
    mesh(new THREE.CylinderGeometry(.24, .2, .45, 14), M.planter, f, 0, .22, 0);
    [[.55, .7, .75], [.42, .6, 1.2], [.28, .5, 1.6]].forEach(([r, h, y]) => mesh(new THREE.ConeGeometry(r, h, 9), M.fir, f, 0, y, 0));
  }

  // artificial hedge planters down the right side
  {
    addBox(world, M.planter, .5, .35, 5.2, 3.3, .175, 3.05, { cast: true });
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(.46, .85, 5.1), [M.hedge, M.hedge, M.hedgeTop, M.hedge, M.hedge, M.hedge]);
    hedge.position.set(3.3, .78, 3.05); hedge.castShadow = true; hedge.receiveShadow = true; world.add(hedge);
  }

  // chalk A-board
  {
    const b = new THREE.Group(); b.position.set(2.35, 0, 6.35); b.rotation.y = -.35; world.add(b);
    const face = new THREE.MeshStandardMaterial({ map: boardTex(), roughness: .9 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(.6, .92, .03), [M.woodDark, M.woodDark, M.woodDark, M.woodDark, face, M.woodDark]);
    front.position.set(0, .48, .14); front.rotation.x = -.16; front.castShadow = true; b.add(front);
    const backB = addBox(b, M.woodDark, .6, .92, .03, 0, .48, -.14, { cast: true }); backB.rotation.x = .16;
  }

  // street lamp at the kerb
  {
    const l = new THREE.Group(); l.position.set(-5.4, 0, 7.4); world.add(l);
    mesh(new THREE.CylinderGeometry(.07, .1, .5, 10), M.black, l, 0, .25, 0);
    mesh(new THREE.CylinderGeometry(.045, .06, 5.2, 10), M.black, l, 0, 2.8, 0);
    const lm = new THREE.MeshStandardMaterial({ color: '#33302a', emissive: '#ffd79a', emissiveIntensity: 0 });
    mesh(new THREE.CylinderGeometry(.2, .12, .4, 8), lm, l, 0, 5.55, 0);
    mesh(new THREE.ConeGeometry(.26, .22, 8), M.black, l, 0, 5.86, 0);
    dyn.lampMats.push(lm);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: '#ffd08a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    s.scale.setScalar(2.4); s.position.set(0, 5.55, 0); l.add(s);
    dyn.glows.push({ s, k: 1 });
  }

  // steam over the coffee
  const steam = [];
  {
    const sm = (i) => new THREE.SpriteMaterial({ map: T.glow, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(sm(i)); s.scale.setScalar(.08); world.add(s);
      steam.push({ s, t: i / 5 });
    }
  }
  dyn.steam = steam;
  mergeStatic(world, new Set([fan]));
  return dyn;
}


/* Merge static meshes that share a material into one draw call each.
   Cuts ~300 draw calls to a few dozen, which is what keeps phones smooth. */
function mergeStatic(root, keep) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const victims = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
    for (let p = o; p; p = p.parent) if (keep.has(p)) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, receive: o.receiveShadow, list: [] });
    buckets.get(key).list.push(o);
    victims.push(o);
  });
  const nm = new THREE.Matrix3();
  for (const { mat, cast, receive, list } of buckets.values()) {
    if (list.length < 2) continue;
    let vCount = 0, iCount = 0;
    for (const m of list) { vCount += m.geometry.attributes.position.count; iCount += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2);
    const idx = new Uint32Array(iCount);
    let vo = 0, io = 0;
    const v = new THREE.Vector3();
    for (const m of list) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pos.set([v.x, v.y, v.z], (vo + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3);
        if (U) uv.set([U.getX(i), U.getY(i)], (vo + i) * 2);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo;
      else for (let i = 0; i < P.count; i++) idx[io++] = i + vo;
      vo += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const merged = new THREE.Mesh(geo, mat);
    merged.castShadow = cast; merged.receiveShadow = receive;
    root.add(merged);
    for (const m of list) { m.parent.remove(m); m.geometry.dispose(); }
  }
}

/* ───────────── renderer and loop ───────────── */
export async function startScene({ canvas, reduceMotion, onReady }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#d9e4ec', 16, 46);
  scene.background = new THREE.Color('#8fb6e0');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

  const camera = new THREE.PerspectiveCamera(50, 1, .1, 80);

  const hemi = new THREE.HemisphereLight('#c3d8ee', '#8a7764', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe0b0', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 50 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  sun.target.position.set(0, 0, 3);
  scene.add(sun, sun.target);
  const doorLight = new THREE.PointLight('#ffb066', 0, 9, 1.6);
  doorLight.position.set(.35, 2.1, .9);
  const roomLight = new THREE.PointLight('#ffc27e', 0, 8, 1.6);
  roomLight.position.set(-.6, 2.2, -2);
  scene.add(doorLight, roomLight);

  const dyn = await buildWorld(scene, renderer.capabilities.getMaxAnisotropy());

  /* sizing: track the large viewport so the phone URL bar doesn't cause a resize */
  let maxDpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
  let dpr = maxDpr;
  let vw = 0, vh = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === vw && Math.abs(h - vh) < 2) return;
    vw = w; vh = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* state that eases toward the scroll position */
  let target = 0, p = 0, px = 0, py = 0, tpx = 0, tpy = 0;
  const cur = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), hfov: 50 };
  const tmpC = new THREE.Color();
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  let lastSunP = -1;

  function sample(pp) {
    const i = Math.min(STOPS.length - 2, Math.floor(pp));
    const f = smooth(clamp01(pp - i));
    return [STOPS[i], STOPS[i + 1], f];
  }
  function camAt(pp, out) {
    const [a, b, f] = sample(pp);
    out.pos.set(...a.cam.pos).lerp(v1.set(...b.cam.pos), f);
    out.tgt.set(...a.cam.tgt).lerp(v2.set(...b.cam.tgt), f);
    out.hfov = lerp(a.cam.hfov, b.cam.hfov, f);
  }
  camAt(0, cur);

  function applyLight(pp, t) {
    const [a, b, f] = sample(pp);
    scene.background.copy(a.sky).lerp(b.sky, f);
    scene.fog.color.copy(a.fog).lerp(b.fog, f);
    hemi.color.copy(a.hemiSky).lerp(b.hemiSky, f);
    hemi.groundColor.copy(a.hemiGround).lerp(b.hemiGround, f);
    hemi.intensity = lerp(a.hemiI, b.hemiI, f);
    sun.color.copy(a.sun).lerp(b.sun, f);
    sun.intensity = lerp(a.sunI, b.sunI, f);
    v1.copy(a.sunDir).lerp(b.sunDir, f).normalize();
    sun.position.copy(sun.target.position).addScaledVector(v1, 25);
    scene.environmentIntensity = lerp(a.env, b.env, f);
    renderer.toneMappingExposure = lerp(a.exposure, b.exposure, f);
    const n = lerp(a.night, b.night, f);

    const flick = reduceMotion ? 1 : 1 - .06 * Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.3));
    const inside = .34 + .66 * n;
    for (const m of dyn.interior) m.color.setScalar(inside);
    dyn.globe.color.setRGB(1 * (.7 + .6 * n), .88 * (.7 + .6 * n), .69 * (.7 + .6 * n));
    dyn.sign.emissiveIntensity = .03 + .55 * n;
    for (const m of dyn.lampMats) m.emissiveIntensity = 3.2 * n * flick;
    for (const m of dyn.candles) m.emissiveIntensity = 2.5 * n * (reduceMotion ? 1 : .85 + .15 * Math.sin(t * 11 + m.id));
    for (const g of dyn.glows) {
      g.s.material.opacity = (g.base || 0) + g.k * n * (g.candle && !reduceMotion ? .85 + .15 * Math.sin(t * 9) : 1);
    }
    const neonFlicker = reduceMotion ? 1 : (Math.sin(t * 1.7) > .985 ? .35 : 1);
    dyn.neon[0].opacity = neonFlicker;
    dyn.neon[1].opacity = 1;
    dyn.neon[0].color.setScalar(1.6 + 1.4 * n);
    dyn.neon[1].color.setScalar(1.6 + 1.4 * n);
    dyn.fairy.opacity = .45 + .55 * n;
    for (const m of dyn.lit) {
      m.emissive.set('#ffbf6e').multiplyScalar(n * 1.1);
      m.metalness = .6 * (1 - n);
    }
    doorLight.intensity = 7 * n;
    roomLight.intensity = 3 + 9 * n;

    // steam fades out after breakfast
    const morning = 1 - smooth(clamp01((pp - 1.15) / .7));
    for (const st of dyn.steam) {
      if (reduceMotion) { st.s.material.opacity = 0; continue; }
      st.t = (st.t + .004) % 1;
      st.s.position.copy(dyn.cupWorld).add(v2.set(Math.sin(st.t * 6 + st.s.id) * .025, st.t * .32, 0));
      st.s.scale.setScalar(.05 + st.t * .12);
      st.s.material.opacity = .22 * morning * Math.sin(st.t * Math.PI);
    }

    if (Math.abs(pp - lastSunP) > .002) { renderer.shadowMap.needsUpdate = true; lastSunP = pp; }
  }

  const goal = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), hfov: 50 };
  let last = performance.now(), slow = 0, fast = 0, first = true;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // keep it smooth (resize before drawing so the canvas never shows blank): drop resolution when frames run long, raise it again when there's headroom
    if (dt > .024) { slow++; fast = 0; } else if (dt < .0145) { fast++; slow = Math.max(0, slow - 1); }
    if (slow > 25 && dpr > .7) { dpr = Math.max(.7, dpr * .85); slow = 0; vw = 0; resize(); }
    if (fast > 240 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr * 1.1); fast = 0; vw = 0; resize(); }
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    p += (target - p) * k;
    if (Math.abs(target - p) < 1e-4) p = target;
    px += (tpx - px) * (1 - Math.exp(-dt * 2)); py += (tpy - py) * (1 - Math.exp(-dt * 2));

    camAt(p, goal);
    const aspect = camera.aspect;
    const portrait = aspect < .9;
    // fit the horizontal field, but don't let a tall phone screen go fish-eye
    const hf = goal.hfov * (portrait ? .72 : 1);
    let vfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(hf) / 2) / aspect);
    vfov = Math.min(vfov, THREE.MathUtils.degToRad(portrait ? 68 : 60));
    camera.fov = THREE.MathUtils.radToDeg(vfov);
    camera.position.copy(goal.pos).add(v1.set(px * .25, -py * .12, 0));
    camera.lookAt(goal.tgt);
    // frame the subject in the free part of the screen: higher on phones (cards sit low), right on wide screens (cards sit left)
    const w = vw || 1, h = vh || 1;
    const side = !portrait && aspect > 1.15 ? -.2 : 0;
    const up = portrait ? .27 - .11 * smooth(clamp01(p)) : .04;
    camera.setViewOffset(w, h, side * w, up * h, w, h);
    camera.updateProjectionMatrix();

    applyLight(p, now / 1000);
    if (dyn.fan && !reduceMotion) dyn.fan.rotation.y += dt * 1.6;

    renderer.render(scene, camera);
    if (first) { first = false; onReady?.(); }

  }
  renderer.setAnimationLoop(frame);

  return {
    setProgress(v) { target = Math.max(0, Math.min(STOPS.length - 1, v)); },
    setPointer(x, y) { tpx = x; tpy = y; },
  };
}
