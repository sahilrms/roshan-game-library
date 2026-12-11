'use strict';
/* Roshan's Adventure - a platformer for Roshan Ali & Aykiz Fatima */
const W = 960, H = 560, T = 40, ROWS = 14;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* ---------------- Photos (optional) ---------------- */
const photos = { roshan: null, aykiz: null };
function loadPhoto(key) {
  const exts = ['png', 'jpg', 'jpeg', 'webp'];
  let i = 0;
  (function next() {
    if (i >= exts.length) return;
    const im = new Image();
    im.onload = () => { photos[key] = im; };
    im.onerror = () => { i++; next(); };
    im.src = '../../photos/' + key + '.' + exts[i];
  })();
}
loadPhoto('roshan');
loadPhoto('aykiz');

const CH = {
  roshan: { name: 'Roshan', shirt: '#2f7de1', pants: '#1d3f7a', hair: '#2b1b12', skin: '#e0ac82' },
  aykiz:  { name: 'Aykiz',  shirt: '#e8559b', pants: '#a23478', hair: '#3a2216', skin: '#e8b58e' }
};

/* ---------------- Audio ---------------- */
let AC = null, muted = false;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
}
function beep(freq, dur, type, vol, slideTo, delay) {
  if (!AC || muted) return;
  const t0 = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.08, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(AC.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const sfx = {
  jump: () => beep(380, 0.18, 'square', 0.06, 820),
  coin: () => { beep(988, 0.08, 'square', 0.06); beep(1319, 0.18, 'square', 0.06, null, 0.07); },
  stomp: () => beep(260, 0.15, 'sawtooth', 0.09, 90),
  hurt: () => beep(300, 0.35, 'sawtooth', 0.09, 60),
  heart: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.12, 'triangle', 0.08, null, i * 0.07)),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => beep(f, 0.22, 'triangle', 0.09, null, i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.3, 'triangle', 0.09, null, i * 0.2))
};
const melody = [523, 659, 784, 659, 523, 659, 784, 1047, 880, 784, 659, 784, 698, 659, 587, 523];
const bass = [131, 131, 196, 196, 175, 175, 196, 196];
let mStep = 0;
setInterval(() => {
  if (!AC || muted || state !== 'play' || paused) return;
  beep(melody[mStep % 16], 0.22, 'triangle', 0.03);
  if (mStep % 2 === 0) beep(bass[(mStep >> 1) % 8], 0.4, 'sine', 0.05);
  mStep++;
}, 240);

/* ---------------- Levels ---------------- */
const THEMES = [
  { sky: ['#5dbcff', '#dff4ff'], hill: ['#8fdc86', '#63c15f'], dirt: '#8a5a2b', top: '#5cc24a', plat: '#d29a52', platDark: '#a8742f', slime: '#58d85c', night: false },
  { sky: ['#ff8f5a', '#ffe0a8'], hill: ['#e58a5a', '#c86a45'], dirt: '#9b4f2e', top: '#e6a53c', plat: '#a8683f', platDark: '#7e4a2a', slime: '#ff8a3d', night: false },
  { sky: ['#0a0f3d', '#4a3a8e'], hill: ['#33307a', '#262462'], dirt: '#3b3a72', top: '#7a68e0', plat: '#6a58b8', platDark: '#4a3a8e', slime: '#c262ff', night: true }
];

const MTN = ['#9cc4e4', '#d08a62', '#52529e'];
const FG = ['#2f8a3a', '#8a5a18', '#3a2f80'];

function mk(o) {
  const g = [];
  for (let r = 0; r < ROWS; r++) g.push(new Array(o.cols).fill(0));
  o.ground.forEach(([a, b]) => { for (let c = a; c <= b; c++) { g[12][c] = 1; g[13][c] = 1; } });
  o.plat.forEach(([c, r, n]) => { for (let i = 0; i < n; i++) g[r][c + i] = 2; });
  const coins = [], has = new Set();
  const add = (c, r, t) => {
    const k = c + ',' + r; if (has.has(k)) return; has.add(k);
    coins.push({ x: c * T + T / 2, y: r * T + T / 2, t: t || 'c' });
  };
  const sp = new Set(o.spikes);
  (o.hearts || []).forEach(([c, r]) => add(c, r, 'h'));
  for (let i = 0; i < o.ground.length - 1; i++) {
    const a = o.ground[i][1] + 1, b = o.ground[i + 1][0] - 1;
    for (let c = a; c <= b; c++) add(c, (c === a || c === b) ? 9 : 8);
  }
  o.plat.forEach(([c, r, n]) => { for (let i = 0; i < n; i++) add(c + i, r - 1); });
  o.ground.forEach(([a, b]) => { for (let c = a + 4; c < b - 1; c += 5) if (!sp.has(c) && !sp.has(c + 1)) add(c, 11); });
  return {
    name: o.name, theme: o.theme, cols: o.cols, g, coins,
    spikes: o.spikes, enemies: o.enemies, checks: o.checks, flagCol: o.flagCol,
    totalCoins: coins.filter(c => c.t === 'c').length
  };
}

const LEVELS = [
  mk({
    name: 'Sunny Hills', theme: 0, cols: 72,
    ground: [[0, 19], [23, 38], [42, 57], [60, 71]],
    plat: [[8, 9, 3], [14, 7, 3], [26, 9, 4], [31, 7, 3], [45, 9, 3], [49, 7, 4], [53, 9, 2]],
    spikes: [], hearts: [[32, 5]],
    enemies: [12, 28, 36, 47, 55, 64],
    checks: [24], flagCol: 68
  }),
  mk({
    name: 'Sunset Canyon', theme: 1, cols: 95,
    ground: [[0, 14], [18, 30], [34, 45], [50, 52], [57, 72], [76, 94]],
    plat: [[5, 9, 3], [9, 7, 3], [21, 9, 3], [25, 7, 4], [37, 9, 3], [40, 7, 3], [47, 10, 2], [54, 10, 2], [60, 9, 3], [64, 7, 3], [68, 9, 3], [80, 9, 3], [84, 7, 3]],
    spikes: [12, 27, 28, 42, 61, 66, 79, 88], hearts: [[26, 5], [65, 5]],
    enemies: [8, 20, 24, 36, 43, 58, 63, 70, 78, 86],
    checks: [35, 58], flagCol: 91
  }),
  mk({
    name: 'Starry Night Castle', theme: 2, cols: 120,
    ground: [[0, 12], [16, 24], [29, 36], [41, 43], [49, 60], [64, 66], [70, 86], [91, 100], [105, 119]],
    plat: [[4, 9, 3], [7, 7, 3], [18, 9, 3], [21, 7, 2], [26, 10, 2], [31, 9, 3], [33, 7, 3], [38, 10, 2], [45, 10, 1], [47, 9, 1], [51, 9, 3], [55, 7, 4], [72, 9, 3], [76, 7, 3], [80, 9, 3], [88, 10, 2], [93, 9, 3], [96, 7, 3], [102, 10, 2], [108, 9, 3], [111, 7, 3]],
    spikes: [9, 20, 32, 33, 52, 57, 74, 78, 82, 95, 99, 110, 114], hearts: [[7, 5], [55, 5], [111, 5]],
    enemies: [6, 10, 17, 22, 30, 35, 42, 50, 54, 59, 71, 75, 84, 92, 98, 106, 112, 113],
    checks: [30, 71, 106], flagCol: 116
  })
];

/* ---------------- State ---------------- */
let state = 'menu';          // menu | play | levelDone | gameOver | win
let paused = false;
let levelIdx = 0, level = null;
let players = [], enemies = [], coins = [], particles = [];
let camX = 0, lives = 5, score = 0, levelStartScore = 0, levelCoins = 0, bonus = 0;
let introT = 0, frame = 0, ck = { x: 2 * T, y: 12 * T - 56 };
let chosen = ['roshan'];
let mouse = { x: -1, y: -1 };
let best = 0;
try { best = +localStorage.getItem('roshanBest') || 0; } catch (e) {}

const MENU_BTNS = [
  { label: 'Play as Roshan', keys: ['roshan'], y: 300 },
  { label: 'Play as Aykiz', keys: ['aykiz'], y: 368 },
  { label: 'Play together (2 players)', keys: ['roshan', 'aykiz'], y: 436 }
];
const BTN_W = 420, BTN_H = 56;

/* ---------------- Input ---------------- */
const down = new Set();
const touchP = [{ left: false, right: false, jump: false }, { left: false, right: false, jump: false }];
const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || matchMedia('(pointer:coarse)').matches;
function requestFS() {
  if (!isTouch || document.fullscreenElement) return;
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
  try { if (f) { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
}
const isDown = list => list.some(k => down.has(k));
const KEYMAP = {
  solo: { left: ['ArrowLeft', 'a', 'A'], right: ['ArrowRight', 'd', 'D'], jump: ['ArrowUp', 'w', 'W', ' '] },
  p1: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp', ' '] },
  p2: { left: ['a', 'A'], right: ['d', 'D'], jump: ['w', 'W'] }
};
addEventListener('keydown', e => {
  initAudio();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  if (e.repeat) { down.add(e.key); return; }
  down.add(e.key);
  if (state === 'menu') {
    if (e.key === '1') startGame(0);
    else if (e.key === '2') startGame(1);
    else if (e.key === '3') startGame(2);
  } else if (e.key === 'Enter' || (e.key === ' ' && state !== 'play')) advance();
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (state === 'play') paused = !paused; }
  if (e.key === 'm' || e.key === 'M') muted = !muted;
});
addEventListener('keyup', e => down.delete(e.key));
addEventListener('blur', () => down.clear());

function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener('pointermove', e => { mouse = canvasPos(e); });
cv.addEventListener('pointerdown', e => {
  initAudio();
  const p = canvasPos(e); mouse = p;
  if (state === 'menu') {
    MENU_BTNS.forEach((b, i) => {
      if (Math.abs(p.x - W / 2) < BTN_W / 2 && p.y > b.y && p.y < b.y + BTN_H) startGame(i);
    });
  } else if (state !== 'play') advance();
  else if (paused) paused = false;
});
function bindTouch(id, idx, key) {
  const el = document.getElementById(id);
  const on = e => { e.preventDefault(); initAudio(); touchP[idx][key] = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (x) {} };
  const off = e => { e.preventDefault(); touchP[idx][key] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => el.addEventListener(t, off));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
bindTouch('bL', 0, 'left'); bindTouch('bR', 0, 'right'); bindTouch('bJ', 0, 'jump');
bindTouch('b2L', 1, 'left'); bindTouch('b2R', 1, 'right'); bindTouch('b2J', 1, 'jump');
document.getElementById('bP').addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'play') paused = !paused; });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') paused = true; });
addEventListener('pointerdown', requestFS, { once: false });

/* ---------------- Game flow ---------------- */
function startGame(i) {
  chosen = MENU_BTNS[i].keys;
  lives = 5; score = 0; levelIdx = 0;
  startLevel(0);
}
function startLevel(i) {
  levelIdx = i; level = LEVELS[i];
  levelStartScore = score; levelCoins = 0; bonus = 0;
  coins = level.coins.map(c => ({ x: c.x, y: c.y, t: c.t, got: false }));
  enemies = level.enemies.map(c => ({ x: c * T + 3, y: 12 * T - 30, w: 34, h: 30, dir: -1, dead: 0 }));
  particles = [];
  ck = { x: 2 * T, y: 12 * T - 56 };
  players = chosen.map((key, idx) => {
    const solo = chosen.length === 1;
    return {
      key, x: 2 * T + idx * 44, y: 12 * T - 56, w: 30, h: 56, vx: 0, vy: 0, dir: 1,
      onGround: false, inv: 0, anim: 0, coy: 0, buf: 0, jumpHeld: false,
      keys: solo ? KEYMAP.solo : (idx === 0 ? KEYMAP.p1 : KEYMAP.p2), tp: touchP[idx]
    };
  });
  camX = 0; introT = players.length === 2 ? 300 : 170; paused = false;
  state = 'play';
}
function advance() {
  if (state === 'menu') return;
  if (state === 'levelDone') {
    if (levelIdx + 1 < LEVELS.length) startLevel(levelIdx + 1);
    else { state = 'win'; sfx.win(); saveBest(); }
  } else if (state === 'gameOver') {
    lives = 5; score = levelStartScore; startLevel(levelIdx);
  } else if (state === 'win') {
    state = 'menu';
  }
}
function saveBest() {
  if (score > best) { best = score; try { localStorage.setItem('roshanBest', String(best)); } catch (e) {} }
}

/* ---------------- Physics ---------------- */
function solid(c, r) {
  if (c < 0 || c >= level.cols) return true;
  if (r < 0 || r >= ROWS) return false;
  return level.g[r][c] !== 0;
}
function moveBox(o) {
  o.onGround = false;
  o.x += o.vx;
  let r0 = Math.floor(o.y / T), r1 = Math.floor((o.y + o.h - 0.01) / T);
  if (o.vx > 0) {
    const c = Math.floor((o.x + o.w) / T);
    for (let r = r0; r <= r1; r++) if (solid(c, r)) { o.x = c * T - o.w; o.vx = 0; break; }
  } else if (o.vx < 0) {
    const c = Math.floor(o.x / T);
    for (let r = r0; r <= r1; r++) if (solid(c, r)) { o.x = (c + 1) * T; o.vx = 0; break; }
  }
  o.y += o.vy;
  const c0 = Math.floor(o.x / T), c1 = Math.floor((o.x + o.w - 0.01) / T);
  if (o.vy > 0) {
    const r = Math.floor((o.y + o.h) / T);
    for (let c = c0; c <= c1; c++) if (solid(c, r)) { o.y = r * T - o.h; o.vy = 0; o.onGround = true; break; }
  } else if (o.vy < 0) {
    const r = Math.floor(o.y / T);
    for (let c = c0; c <= c1; c++) if (solid(c, r)) { o.y = (r + 1) * T; o.vy = 0; break; }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function dust(x, y, n) {
  for (let i = 0; i < n; i++) particles.push({ x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: (Math.random() - 0.5) * 2.5, vy: -Math.random() * 1.2, life: 20 + Math.random() * 10, color: 'rgba(255,255,255,.7)', size: 4 + Math.random() * 4, dust: true });
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = 1 + Math.random() * 4;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 30 + Math.random() * 20, color, size: 3 + Math.random() * 4 });
  }
}

function hurt(p, respawn) {
  if (p.inv > 0) return;
  lives--; sfx.hurt();
  burst(p.x + p.w / 2, p.y + p.h / 2, '#ff5a5a', 14);
  if (lives <= 0) { state = 'gameOver'; sfx.lose(); saveBest(); return; }
  p.inv = 120;
  if (respawn) {
    const other = players.find(o => o !== p && o.y < H);
    if (other) { p.x = other.x; p.y = other.y - 6; } else { p.x = ck.x; p.y = ck.y; }
    p.vx = 0; p.vy = 0;
  } else {
    p.vy = -8; p.vx = -p.dir * 7;
  }
}

function updPlayer(p) {
  const k = p.keys;
  const L = isDown(k.left) || p.tp.left;
  const R = isDown(k.right) || p.tp.right;
  const J = isDown(k.jump) || p.tp.jump;
  const tx = (R ? 4.6 : 0) - (L ? 4.6 : 0);
  p.vx += (tx - p.vx) * 0.35;
  if (!tx && Math.abs(p.vx) < 0.15) p.vx = 0;
  if (tx) p.dir = tx > 0 ? 1 : -1;
  if (J && !p.jumpHeld) p.buf = 7;
  p.jumpHeld = J;
  p.buf--;
  p.coy = p.onGround ? 6 : p.coy - 1;
  p.vy = Math.min(p.vy + 0.65, 15);
  if (p.buf > 0 && p.coy > 0) { p.vy = -15; p.buf = 0; p.coy = 0; sfx.jump(); }
  if (!J && p.vy < -6) p.vy = -6;
  const preVy = p.vy, was = p.onGround;
  moveBox(p);
  if (!was && p.onGround && preVy > 4) { p.land = 8; dust(p.x + p.w / 2, p.y + p.h, 8); }
  if (p.land > 0) p.land--;
  if (p.onGround && Math.abs(p.vx) > 3 && frame % 7 === 0) dust(p.x + p.w / 2 - p.dir * 8, p.y + p.h, 2);
  if (p.x < camX) { p.x = camX; p.vx = 0; }
  p.anim += Math.abs(p.vx) * 0.12;
  if (p.inv > 0) p.inv--;
  if (p.y > H + 80) hurt(p, true);
  // spikes
  for (const c of level.spikes) {
    const s = { x: c * T + 8, y: 11 * T + 18, w: T - 16, h: T - 18 };
    if (overlap(p, s)) hurt(p, true);
  }
  // coins
  for (const c of coins) {
    if (c.got) continue;
    if (Math.abs(c.x - (p.x + p.w / 2)) < 26 && Math.abs(c.y - (p.y + p.h / 2)) < 34) {
      c.got = true;
      if (c.t === 'h') { lives = Math.min(lives + 1, 9); sfx.heart(); burst(c.x, c.y, '#ff6b9a', 14); }
      else { score += 10; levelCoins++; sfx.coin(); burst(c.x, c.y, '#ffd84a', 8); }
    }
  }
  // enemies
  for (const e of enemies) {
    if (e.dead || p.inv > 0 && false) continue;
    if (overlap(p, e)) {
      if (p.vy > 0 && (p.y + p.h) - e.y < 26 + p.vy) {
        e.dead = 24; p.vy = -11; score += 100; sfx.stomp();
        burst(e.x + e.w / 2, e.y + e.h / 2, '#fff', 12);
      } else hurt(p, false);
    }
  }
  // checkpoint
  for (const c of level.checks) if (c * T < p.x && c * T > ck.x) ck = { x: c * T, y: 12 * T - 56 };
  // flag
  const f = { x: level.flagCol * T, y: 8 * T, w: T, h: 4 * T };
  if (overlap(p, f) && state === 'play') {
    state = 'levelDone'; bonus = lives * 50; score += bonus; sfx.win();
    for (let i = 0; i < 80; i++) confetti(Math.random() * W + camX, -10 - Math.random() * 100);
    saveBest();
  }
}
function confetti(x, y) {
  const cols = ['#ff5a5a', '#ffd84a', '#5ad6ff', '#7aff7a', '#ff8ae0', '#fff'];
  particles.push({ x, y, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, life: 220, color: cols[(Math.random() * cols.length) | 0], size: 5 + Math.random() * 4, fall: true });
}

function updEnemy(e) {
  if (e.dead) { e.dead--; return; }
  const sp = 1.1;
  const fx = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
  const wall = solid(Math.floor(fx / T), Math.floor((e.y + e.h / 2) / T));
  const ledge = !solid(Math.floor(fx / T), Math.floor((e.y + e.h + 4) / T));
  if (wall || ledge) e.dir *= -1; else e.x += e.dir * sp;
}

function update() {
  frame++;
  if (state === 'play' && !paused) {
    if (introT > 0) introT--;
    players.forEach(updPlayer);
    enemies.forEach(updEnemy);
    enemies = enemies.filter(e => e.dead !== 1);
    const lead = Math.max(...players.map(p => p.x));
    const target = Math.max(0, Math.min(level.cols * T - W, lead + 15 - W * 0.4));
    camX += (target - camX) * 0.1;
  }
  if (state === 'win' && frame % 3 === 0) confetti(Math.random() * W, -10);
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy;
    if (p.dust) p.vy *= 0.95; else if (!p.fall) p.vy += 0.25; else p.vx += Math.sin(p.y / 20) * 0.05;
    p.life--;
  }
  particles = particles.filter(p => p.life > 0);
}

/* ---------------- Drawing helpers ---------------- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
function txt(s, x, y, size, color, align, stroke) {
  ctx.font = 'bold ' + size + 'px "Trebuchet MS","Comic Sans MS",sans-serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

function groundBelow(x, y) {
  const c = Math.floor(x / T);
  for (let r = Math.max(0, Math.floor(y / T)); r < ROWS; r++) if (level.g[r] && level.g[r][c]) return r * T;
  return null;
}
function shadow(cx, bottom, rad) {
  const gy = groundBelow(cx, bottom - 1);
  if (gy === null) return;
  const k = Math.max(0.25, 1 - (gy - bottom) / 260);
  ctx.fillStyle = 'rgba(0,0,0,' + (0.3 * k) + ')';
  ctx.beginPath(); ctx.ellipse(cx, gy + 1, rad * k, Math.max(2, rad * 0.28 * k), 0, 0, 7); ctx.fill();
}
function ext(s, x, y, size, color, dark, depth) {
  for (let d = depth; d >= 1; d--) txt(s, x, y + d, size, dark, 'center', dark);
  txt(s, x, y, size, color, 'center', dark);
}

function drawHead(key, cx, cy, r) {
  const c = CH[key], im = photos[key];
  ctx.save();
  if (key === 'aykiz') {           // long hair behind
    ctx.fillStyle = c.hair; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.2, r + 4, r + 7, 0, 0, 7); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.closePath();
  if (im) {
    ctx.save(); ctx.clip();
    const s = Math.min(im.width, im.height);
    ctx.drawImage(im, (im.width - s) / 2, (im.height - s) * 0.25, s, s, cx - r, cy - r, 2 * r, 2 * r);
    ctx.restore();
  } else {
    ctx.fillStyle = c.skin; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = c.hair; ctx.fillRect(cx - r, cy - r, 2 * r, r * 0.7);
    if (key === 'aykiz') { ctx.fillRect(cx - r, cy - r, r * 0.4, r * 1.6); ctx.fillRect(cx + r * 0.6, cy - r, r * 0.4, r * 1.6); }
    ctx.restore();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(cx - r * 0.35, cy + r * 0.05, r * 0.11, 0, 7); ctx.arc(cx + r * 0.35, cy + r * 0.05, r * 0.11, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a33'; ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.2, r * 0.4, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,120,.35)';
    ctx.beginPath(); ctx.arc(cx - r * 0.55, cy + r * 0.3, r * 0.15, 0, 7); ctx.arc(cx + r * 0.55, cy + r * 0.3, r * 0.15, 0, 7); ctx.fill();
  }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  const sg = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.05);
  sg.addColorStop(0, 'rgba(255,255,255,.38)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,40,.38)');
  ctx.fillStyle = sg; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.restore();
  ctx.lineWidth = Math.max(3, r * 0.14); ctx.strokeStyle = c.shirt;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  if (key === 'aykiz') {           // hair bows
    ctx.fillStyle = '#ff7ab8';
    ctx.beginPath(); ctx.arc(cx - r * 0.85, cy - r * 0.7, r * 0.22, 0, 7); ctx.arc(cx + r * 0.85, cy - r * 0.7, r * 0.22, 0, 7); ctx.fill();
  } else {                          // cap
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.95, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - r * 0.2, cy - r * 1.02, r * 1.2, r * 0.22);
  }
  ctx.restore();
}

function drawPlayer(p) {
  if (p.inv > 0 && Math.floor(p.inv / 4) % 2) return;
  const c = CH[p.key], cx = p.x + p.w / 2, y = p.y, by = p.y + p.h;
  const moving = Math.abs(p.vx) > 0.5 && p.onGround;
  const sw = moving ? Math.sin(p.anim) * 7 : (p.onGround ? 0 : 5);
  shadow(cx, by, 18);
  ctx.save();
  const stretch = 1 - 0.2 * ((p.land || 0) / 8) + (p.onGround ? 0 : Math.min(Math.abs(p.vy) * 0.012, 0.14));
  ctx.translate(cx, by); ctx.rotate(p.vx * 0.012); ctx.scale(1 / stretch, stretch); ctx.translate(-cx, -by);
  // legs
  ctx.fillStyle = p.key === 'aykiz' ? '#f2c9a8' : c.pants;
  ctx.fillRect(cx - 9 + sw, by - 9, 7, 9);
  ctx.fillRect(cx + 2 - sw, by - 9, 7, 9);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.ellipse(cx - 6 + sw + p.dir * 2, by - 1, 6, 3, 0, 0, 7); ctx.ellipse(cx + 5 - sw + p.dir * 2, by - 1, 6, 3, 0, 0, 7); ctx.fill();
  // body
  ctx.fillStyle = c.shirt;
  if (p.key === 'aykiz') {
    ctx.beginPath(); ctx.moveTo(cx - 9, y + 36); ctx.lineTo(cx + 9, y + 36); ctx.lineTo(cx + 15, by - 7); ctx.lineTo(cx - 15, by - 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - 15, by - 10, 30, 3);
  } else {
    rr(cx - 12, y + 36, 24, 15, 5); ctx.fill();
    ctx.fillStyle = c.pants; ctx.fillRect(cx - 12, y + 47, 24, 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(cx - 11, y + 37, 6, 12);
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(cx + 4, y + 37, 9, 12);
  // arms
  ctx.strokeStyle = c.skin; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const aS = moving ? Math.sin(p.anim + 1.5) * 8 : (p.onGround ? 0 : -8);
  ctx.beginPath();
  ctx.moveTo(cx - 12, y + 39); ctx.lineTo(cx - 16 - aS * 0.3, y + 47 + aS * 0.6);
  ctx.moveTo(cx + 12, y + 39); ctx.lineTo(cx + 16 + aS * 0.3, y + 47 - aS * 0.6);
  ctx.stroke();
  drawHead(p.key, cx, y + 21, 21);
  ctx.restore(); ctx.save();
  // name tag
  ctx.font = 'bold 12px "Trebuchet MS",sans-serif';
  const w = ctx.measureText(c.name).width + 12;
  ctx.fillStyle = c.shirt; rr(cx - w / 2, y - 22, w, 17, 8); ctx.fill();
  txt(c.name, cx, y - 13, 12, '#fff', 'center');
  ctx.restore();
}

function drawEnemy(e) {
  const th = THEMES[level.theme];
  const cx = e.x + e.w / 2;
  shadow(cx, e.y + e.h, 20);
  ctx.save();
  if (e.dead) {
    const k = e.dead / 24;
    ctx.fillStyle = th.slime;
    ctx.beginPath(); ctx.ellipse(cx, e.y + e.h - 4 * k, 20, 14 * k + 2, 0, 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  const wob = Math.sin(frame / 6 + e.x) * 2;
  ctx.fillStyle = th.slime;
  ctx.beginPath(); ctx.moveTo(e.x - 2, e.y + e.h); ctx.quadraticCurveTo(e.x - 2, e.y - 2 + wob, cx, e.y - 2 + wob);
  ctx.quadraticCurveTo(e.x + e.w + 2, e.y - 2 + wob, e.x + e.w + 2, e.y + e.h); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  const eg = ctx.createLinearGradient(0, e.y, 0, e.y + e.h);
  eg.addColorStop(0, 'rgba(255,255,255,.4)'); eg.addColorStop(0.5, 'rgba(255,255,255,0)'); eg.addColorStop(1, 'rgba(0,0,40,.35)');
  ctx.fillStyle = eg; ctx.fillRect(e.x - 4, e.y - 6, e.w + 8, e.h + 10); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx - 8, e.y + 7, 5, 3, -0.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx - 7, e.y + 14, 6, 0, 7); ctx.arc(cx + 7, e.y + 14, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(cx - 7 + e.dir * 2, e.y + 15, 3, 0, 7); ctx.arc(cx + 7 + e.dir * 2, e.y + 15, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 12, e.y + 5); ctx.lineTo(cx - 3, e.y + 9); ctx.moveTo(cx + 12, e.y + 5); ctx.lineTo(cx + 3, e.y + 9); ctx.stroke();
  ctx.restore();
}

const clouds = [], stars = [];
for (let i = 0; i < 14; i++) clouds.push({ x: Math.random() * 1800, y: 30 + Math.random() * 170, s: 0.6 + Math.random() * 0.9 });
for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * 320, r: 0.6 + Math.random() * 1.6, p: Math.random() * 6 });

function drawBackground(ti, cam) {
  const th = THEMES[ti];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (th.night) {
    ctx.fillStyle = '#fff';
    stars.forEach(s => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(frame / 25 + s.p); ctx.beginPath(); ctx.arc(((s.x - cam * 0.05) % W + W) % W, s.y, s.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4f1d0'; ctx.beginPath(); ctx.arc(W - 150, 100, 46, 0, 7); ctx.fill();
    ctx.fillStyle = th.sky[0]; ctx.beginPath(); ctx.arc(W - 132, 90, 40, 0, 7); ctx.fill();
  } else {
    const sx = ti === 0 ? W - 150 : W - 260, sy = ti === 0 ? 90 : 230;
    const rg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 110);
    rg.addColorStop(0, ti === 0 ? 'rgba(255,240,150,.9)' : 'rgba(255,200,120,.9)'); rg.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = rg; ctx.fillRect(sx - 120, sy - 120, 240, 240);
    ctx.fillStyle = ti === 0 ? '#ffe45c' : '#ff7a3c'; ctx.beginPath(); ctx.arc(sx, sy, 42, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    clouds.forEach(c => {
      const x = (((c.x - cam * 0.25) % 2000) + 2000) % 2000 - 200;
      ctx.beginPath(); ctx.arc(x, c.y, 24 * c.s, 0, 7); ctx.arc(x + 26 * c.s, c.y - 10 * c.s, 30 * c.s, 0, 7); ctx.arc(x + 56 * c.s, c.y, 24 * c.s, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(140,170,215,.28)'; ctx.beginPath(); ctx.ellipse(x + 28 * c.s, c.y + 16 * c.s, 44 * c.s, 9 * c.s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
    });
  }
  // far mountains (slowest layer) with lit and shaded sides
  const moff = cam * 0.12, mbase = Math.floor(moff / 220);
  for (let k = -1; k < 6; k++) {
    const idx = mbase + k, bx = idx * 220 - moff, hh = 130 + (((idx % 5) + 5) % 5) * 22;
    ctx.fillStyle = MTN[ti]; ctx.beginPath(); ctx.moveTo(bx - 20, 450); ctx.lineTo(bx + 110, 450 - hh); ctx.lineTo(bx + 240, 450); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,50,.16)'; ctx.beginPath(); ctx.moveTo(bx + 110, 450 - hh); ctx.lineTo(bx + 240, 450); ctx.lineTo(bx + 110, 450); ctx.closePath(); ctx.fill();
    if (ti === 0) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.moveTo(bx + 110, 450 - hh); ctx.lineTo(bx + 84, 450 - hh + 36); ctx.lineTo(bx + 110, 450 - hh + 26); ctx.lineTo(bx + 136, 450 - hh + 36); ctx.closePath(); ctx.fill(); }
  }
  const hz = ctx.createLinearGradient(0, 300, 0, 470);
  hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, th.night ? 'rgba(130,110,230,.3)' : 'rgba(255,255,255,.4)');
  ctx.fillStyle = hz; ctx.fillRect(0, 300, W, 170);
  [[0.35, 380, th.hill[0], 130, 50], [0.6, 450, th.hill[1], 90, 36]].forEach(([par, base, col, wl, amp]) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) {
      const wx = x + cam * par;
      ctx.lineTo(x, base - Math.sin(wx / wl) * amp - Math.sin(wx / (wl * 0.43)) * 12);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  });
}

function drawTiles(th) {
  const c0 = Math.max(0, Math.floor(camX / T)), c1 = Math.min(level.cols - 1, c0 + W / T + 1);
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const t = level.g[r][c]; if (!t) continue;
    const x = c * T, y = r * T;
    if (t === 1) {
      ctx.fillStyle = th.dirt; ctx.fillRect(x, y, T, T);
      const gd = ctx.createLinearGradient(0, y, 0, y + T);
      gd.addColorStop(0, 'rgba(0,0,0,0)'); gd.addColorStop(1, 'rgba(0,0,20,' + (0.14 + (r - 12) * 0.2) + ')');
      ctx.fillStyle = gd; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ctx.fillRect(x + ((c * 7 + r * 3) % 4) * 8 + 3, y + 16 + (r % 2) * 10, 6, 5);
      ctx.fillRect(x + ((c * 5 + r) % 3) * 10 + 4, y + 28, 5, 4);
      if ((level.g[r][c - 1] || 0) === 0) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, y, 3, T); }
      if ((level.g[r][c + 1] || 0) === 0) { ctx.fillStyle = 'rgba(0,0,30,.3)'; ctx.fillRect(x + T - 4, y, 4, T); }
      if (!level.g[r - 1] || level.g[r - 1][c] === 0) {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x, y + 10, T, 6);
        ctx.fillStyle = th.top; ctx.fillRect(x, y, T, 11);
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x, y + 9, T, 2);
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x, y, T, 3);
      }
    } else {
      if (!level.g[r + 1] || level.g[r + 1][c] === 0) {
        const sg = ctx.createLinearGradient(0, y + T, 0, y + T + 16);
        sg.addColorStop(0, 'rgba(0,0,30,.25)'); sg.addColorStop(1, 'rgba(0,0,30,0)');
        ctx.fillStyle = sg; ctx.fillRect(x, y + T, T, 16);
      }
      ctx.fillStyle = th.platDark; rr(x + 1, y + 8, T - 2, T - 8, 7); ctx.fill();
      ctx.fillStyle = th.plat; rr(x + 1, y + 1, T - 2, T - 9, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(x + 4, y + 3, T - 8, 5, 3); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 5, y + 18, T - 10, 2);
    }
  }
  ctx.fillStyle = '#c9ccd6';
  for (const c of level.spikes) {
    if (c < c0 - 1 || c > c1 + 1) continue;
    for (let i = 0; i < 2; i++) {
      const x = c * T + i * 20;
      ctx.fillStyle = '#b8bccb'; ctx.beginPath(); ctx.moveTo(x + 1, 12 * T); ctx.lineTo(x + 10, 11 * T + 10); ctx.lineTo(x + 19, 12 * T); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef0f8'; ctx.beginPath(); ctx.moveTo(x + 10, 11 * T + 10); ctx.lineTo(x + 14, 12 * T); ctx.lineTo(x + 19, 12 * T); ctx.closePath(); ctx.fill();
    }
  }
}

function drawCoins() {
  coins.forEach(c => {
    if (c.got || c.x < camX - 30 || c.x > camX + W + 30) return;
    const bob = Math.sin(frame / 12 + c.x * 0.05) * 3;
    if (c.t === 'h') {
      ctx.fillStyle = '#ff3d71'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♥', c.x, c.y + bob);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(c.x - 7, c.y + bob - 8, 4, 2.5, -0.6, 0, 7); ctx.fill();
    } else {
      const ph = frame / 14 + c.x * 0.03, w = Math.abs(Math.cos(ph)) * 10 + 2, cy = c.y + bob;
      ctx.fillStyle = 'rgba(255,220,80,.2)'; ctx.beginPath(); ctx.arc(c.x, cy, 21, 0, 7); ctx.fill();
      ctx.fillStyle = '#a87000'; ctx.beginPath(); ctx.ellipse(c.x + Math.sin(ph) * 3, cy + 3, w + 1, 12, 0, 0, 7); ctx.fill();
      const gg = ctx.createRadialGradient(c.x - w * 0.3, cy - 5, 1, c.x, cy, 14);
      gg.addColorStop(0, '#fff7b0'); gg.addColorStop(0.5, '#ffd84a'); gg.addColorStop(1, '#e09a00');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(c.x, cy, w, 12, 0, 0, 7); ctx.fill();
      if (w > 6) { ctx.strokeStyle = 'rgba(168,112,0,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(c.x, cy, w * 0.6, 8, 0, 0, 7); ctx.stroke(); }
    }
  });
}

function drawFlag() {
  const x = level.flagCol * T + 16, base = 12 * T, top = 8 * T;
  ctx.fillStyle = '#e8e8f0'; ctx.fillRect(x, top, 6, base - top);
  ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(x + 3, top - 2, 7, 0, 7); ctx.fill();
  const w = Math.sin(frame / 8) * 4;
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath(); ctx.moveTo(x + 6, top + 4); ctx.quadraticCurveTo(x + 30, top + 8 + w, x + 56, top + 18); ctx.quadraticCurveTo(x + 30, top + 26 - w, x + 6, top + 36); ctx.closePath(); ctx.fill();
  txt('★', x + 22, top + 20, 18, '#fff', 'center');
  ctx.fillStyle = '#777'; ctx.fillRect(x - 12, base - 8, 30, 8);
}

function drawHUD() {
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(10, 10, 300, 78, 12); ctx.fill();
  let h = ''; for (let i = 0; i < lives; i++) h += '♥';
  txt(h, 22, 30, 24, '#ff5a7a', 'left');
  txt('● ' + levelCoins + ' / ' + level.totalCoins, 22, 58, 20, '#ffd84a', 'left');
  txt('Score ' + score, 160, 58, 20, '#fff', 'left');
  txt('Level ' + (levelIdx + 1) + ': ' + level.name, W - 14, 24, 20, '#fff', 'right', 'rgba(0,0,0,.5)');
  txt('Best ' + best, W - 14, 50, 16, '#fff', 'right', 'rgba(0,0,0,.5)');
  if (!isTouch) txt(muted ? 'M: sound off' : 'M: mute   P: pause', W - 14, H - 14, 13, 'rgba(255,255,255,.8)', 'right', 'rgba(0,0,0,.4)');
  // progress bar
  const lead = Math.max(...players.map(p => p.x)), pr = Math.min(1, lead / (level.flagCol * T));
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(10, 96, 300, 10, 5); ctx.fill();
  ctx.fillStyle = '#7aff7a'; rr(10, 96, 300 * pr, 10, 5); ctx.fill();
}

function overlay(title, lines, color) {
  ctx.fillStyle = 'rgba(0,0,30,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; rr(W / 2 - 280, H / 2 - 170, 560, 340, 24); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
  txt(title, W / 2, H / 2 - 110, 44, color, 'center');
  lines.forEach((l, i) => txt(l, W / 2, H / 2 - 40 + i * 40, 26, '#333', 'center'));
  const pulse = 0.7 + 0.3 * Math.sin(frame / 10);
  ctx.globalAlpha = pulse;
  txt('Press Enter or tap to continue', W / 2, H / 2 + 135, 20, color, 'center');
  ctx.globalAlpha = 1;
}

function drawMenu() {
  drawBackground(0, frame * 2);
  ctx.fillStyle = THEMES[0].top; ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = THEMES[0].dirt; ctx.fillRect(0, H - 30, W, 30);
  ext("ROSHAN'S", W / 2, 60, 70, '#ffd84a', '#b8541a', 9);
  ext('ADVENTURE', W / 2, 124, 70, '#ff5a7a', '#7a1f3a', 9);
  const bob1 = Math.sin(frame / 20) * 6, bob2 = Math.sin(frame / 20 + 2) * 6;
  drawHead('roshan', W / 2 - 110, 215 + bob1, 46);
  drawHead('aykiz', W / 2 + 110, 215 + bob2, 46);
  txt('Roshan Ali', W / 2 - 110, 275, 20, '#fff', 'center', '#2f7de1');
  txt('Aykiz Fatima', W / 2 + 110, 275, 20, '#fff', 'center', '#e8559b');
  txt('&', W / 2, 215, 40, '#fff', 'center', '#333');
  MENU_BTNS.forEach((b, i) => {
    const hov = Math.abs(mouse.x - W / 2) < BTN_W / 2 && mouse.y > b.y && mouse.y < b.y + BTN_H;
    ctx.fillStyle = hov ? '#ffe680' : '#fff';
    rr(W / 2 - BTN_W / 2, b.y, BTN_W, BTN_H, 28); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = ['#2f7de1', '#e8559b', '#7a4be0'][i]; ctx.stroke();
    txt((i + 1) + '  •  ' + b.label, W / 2, b.y + BTN_H / 2 + 2, 24, '#222', 'center');
  });
  txt(isTouch ? 'Use the on-screen buttons to move and jump. Stomp the slimes!' : 'Arrow keys / WASD to move, Up / W / Space to jump. Stomp the slimes!', W / 2, 508, 16, '#fff', 'center', 'rgba(0,0,0,.6)');
  if (!isTouch && (!photos.roshan || !photos.aykiz)) txt('Tip: put roshan.jpg and aykiz.jpg in the "photos" folder to see their real faces!', W / 2, 530, 14, '#ffe680', 'center', 'rgba(0,0,0,.6)');
  txt('Best score: ' + best, 14, 22, 18, '#fff', 'left', 'rgba(0,0,0,.5)');
}

// foreground bushes: scroll faster than the world, so they feel closer to the camera
function drawForeground(ti) {
  const span = W + 300;
  ctx.fillStyle = FG[ti]; ctx.globalAlpha = 0.9;
  for (let i = 0; i < 9; i++) {
    const x = ((i * 170 + (i % 3) * 40 - camX * 1.4) % span + span) % span - 150;
    for (let b = 0; b < 5; b++) {
      const bx = x + b * 9, bh = 26 + ((i + b) % 3) * 9;
      ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + 2, H - bh * 0.6, bx + (b - 2) * 5, H - bh); ctx.quadraticCurveTo(bx + 11, H - bh * 0.5, bx + 14, H); ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
let vig = null;
function drawVignette() {
  if (!vig) {
    vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,25,.38)');
  }
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'menu') { drawMenu(); return; }
  const th = THEMES[level.theme];
  drawBackground(level.theme, camX);
  ctx.save(); ctx.translate(-Math.round(camX), 0);
  drawTiles(th); drawFlag(); drawCoins();
  enemies.forEach(drawEnemy);
  players.forEach(drawPlayer);
  particles.forEach(p => {
    ctx.fillStyle = p.color; ctx.globalAlpha = Math.min(1, p.life / 20);
    if (p.dust) { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + (30 - p.life) / 25), 0, 7); ctx.fill(); }
    else ctx.fillRect(p.x, p.y, p.size, p.size);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
  drawForeground(level.theme);
  drawVignette();
  drawHUD();
  if (introT > 0 && state === 'play') {
    ctx.globalAlpha = Math.min(1, introT / 40);
    txt('Level ' + (levelIdx + 1), W / 2, 190, 54, '#fff', 'center', '#333');
    txt(level.name, W / 2, 245, 36, '#ffd84a', 'center', '#333');
    if (players.length === 2) {
      txt(isTouch ? 'Roshan: big blue buttons' : 'Roshan: Arrow keys  ← → ↑', W / 2, 310, 26, '#fff', 'center', '#2f7de1');
      txt(isTouch ? 'Aykiz: small pink buttons' : 'Aykiz: A  D  W', W / 2, 348, 26, '#fff', 'center', '#e8559b');
    }
    ctx.globalAlpha = 1;
  }
  if (paused) { ctx.fillStyle = 'rgba(0,0,30,.55)'; ctx.fillRect(0, 0, W, H); txt('PAUSED', W / 2, H / 2 - 10, 70, '#fff', 'center', '#333'); txt('Press P or tap to continue', W / 2, H / 2 + 50, 22, '#fff', 'center'); }
  if (state === 'levelDone') {
    overlay('Level Complete!', ['Coins: ' + levelCoins + ' / ' + level.totalCoins, 'Lives bonus: +' + bonus, 'Score: ' + score], '#2fa84f');
  } else if (state === 'gameOver') {
    overlay('Oh no! Try again!', ['You can do it!', 'Score: ' + score], '#e04a4a');
  } else if (state === 'win') {
    ctx.fillStyle = 'rgba(30,0,60,.7)'; ctx.fillRect(0, 0, W, H);
    particles.forEach(p => { ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size); });
    drawHead('roshan', W / 2 - 150, 150 + Math.sin(frame / 15) * 8, 60);
    drawHead('aykiz', W / 2 + 150, 150 + Math.sin(frame / 15 + 2) * 8, 60);
    txt('YOU WIN!', W / 2, 135, 80, '#ffd84a', 'center', '#b8541a');
    txt('Roshan & Aykiz saved the day!', W / 2, 260, 36, '#fff', 'center', '#333');
    txt('Final score: ' + score + '   (Best: ' + best + ')', W / 2, 320, 28, '#7aff7a', 'center', '#143');
    txt('Made with love for Roshan & Aykiz', W / 2, 390, 28, '#ff9ad0', 'center', '#401');
    txt('♥  ♥  ♥', W / 2, 435, 34, '#ff5a7a', 'center');
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(frame / 10);
    txt('Press Enter or tap to play again', W / 2, 500, 20, '#fff', 'center');
    ctx.globalAlpha = 1;
  }
}

/* ---------------- Main loop ---------------- */
let last = 0, acc = 0;
/* shared game-speed setting (same one the other games use) */
const SPEEDS = [[0.7, '🐢', 'Slow'], [1, '🚶', 'Normal'], [1.3, '🐇', 'Fast'], [1.6, '🚀', 'Turbo']];
let gameSpeed = (function () { let v = 1; try { v = +localStorage.getItem('rl_speed'); } catch (e) {} return SPEEDS.some(s => s[0] === v) ? v : 1; })();
(function () {
  const b = document.getElementById('spd'); if (!b) return;
  const show = () => { const s = SPEEDS.find(x => x[0] === gameSpeed) || SPEEDS[1]; b.textContent = s[1]; b.title = 'Speed: ' + s[2]; return s; };
  show(); let toast = null;
  b.onclick = () => {
    const i = SPEEDS.findIndex(x => x[0] === gameSpeed); gameSpeed = SPEEDS[(i + 1) % SPEEDS.length][0];
    try { localStorage.setItem('rl_speed', String(gameSpeed)); } catch (e) {}
    const s = show(); if (toast) toast.remove();
    toast = document.createElement('div'); toast.className = 'toast'; toast.textContent = s[1] + ' Speed: ' + s[2]; document.body.appendChild(toast);
    const t = toast; setTimeout(() => t.remove(), 1300);
  };
})();
/* shared background music + sound-mode button (from shared/lib.js) */
(function () {
  const b = document.getElementById('aud'); if (!b || !window.RL) return;
  const show = () => { b.textContent = RL.AUDIO_ICONS[RL.mode]; muted = RL.mode === 0; };
  show(); b.onclick = () => { RL.cycleAudio(); show(); };
})();
let uiShow = null, uiTwo = null;
function loop(t) {
  const show = isTouch && state === 'play', two = players.length === 2;
  if (show !== uiShow) { uiShow = show; document.body.classList.toggle('show', show); }
  if (two !== uiTwo) { uiTwo = two; document.body.classList.toggle('two', two); }
  if (isTouch && innerHeight > innerWidth && state === 'play') paused = true;
  acc += Math.min(t - last, 100); last = t;
  const stepMs = 1000 / (60 * gameSpeed);
  while (acc >= stepMs) { update(); acc -= stepMs; }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(t => { last = t; loop(t); });
