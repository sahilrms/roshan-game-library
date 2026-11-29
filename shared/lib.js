/* Roshan's Game Library - shared helpers (scores, stars, faces, sound, overlays) */
(function () {
  'use strict';
  const root = document.currentScript.src.replace(/shared\/lib\.js.*$/, '');
  const KEY = 'rl_v1';
  const RL = window.RL = { root };
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  RL.isTouch = isTouch;

  /* ---------- storage: best scores + stars ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  RL.data = function () { const d = load(); d.best = d.best || {}; d.stars = d.stars || 0; d.plays = d.plays || {}; return d; };
  RL.best = id => RL.data().best[id] || 0;
  RL.finish = function (id, score, thr) {
    const d = RL.data(); thr = thr || [];
    let stars = 0; thr.forEach(t => { if (score >= t) stars++; });
    const prev = d.best[id] || 0, record = score > prev && score > 0;
    if (record) d.best[id] = score;
    d.stars += stars; d.plays[id] = (d.plays[id] || 0) + 1; save(d);
    return { score, best: Math.max(prev, score), record, stars };
  };
  RL.levelInfo = function (stars) {
    const titles = ['Rookie', 'Explorer', 'Champion', 'Hero', 'Legend', 'Superstar'];
    const lvl = Math.floor(stars / 15);
    return { level: lvl + 1, title: titles[Math.min(lvl, titles.length - 1)], into: stars % 15, need: 15 };
  };

  /* ---------- faces (photos if present, cartoon otherwise) ---------- */
  RL.CH = {
    roshan: { name: 'Roshan', color: '#2f7de1', skin: '#e0ac82', hair: '#2b1b12' },
    aykiz: { name: 'Aykiz', color: '#e8559b', skin: '#e8b58e', hair: '#3a2216' }
  };
  RL.photos = { roshan: null, aykiz: null };
  RL.ready = new Promise(res => {
    let n = 2; const done = () => { if (--n === 0) res(); };
    ['roshan', 'aykiz'].forEach(k => {
      const exts = ['jpg', 'png', 'jpeg', 'webp']; let i = 0;
      (function next() {
        if (i >= exts.length) { done(); return; }
        const im = new Image();
        im.onload = () => { RL.photos[k] = im; done(); };
        im.onerror = () => { i++; next(); };
        im.src = root + 'photos/' + k + '.' + exts[i];
      })();
    });
  });
  RL.face = function (ctx, key, cx, cy, r) {
    const c = RL.CH[key], im = RL.photos[key];
    ctx.save();
    if (key === 'aykiz') { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.2, r * 1.2, r * 1.35, 0, 0, 7); ctx.fill(); }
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
      ctx.strokeStyle = '#a33'; ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.2, r * 0.4, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    const sg = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.05);
    sg.addColorStop(0, 'rgba(255,255,255,.35)'); sg.addColorStop(0.45, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,40,.35)');
    ctx.fillStyle = sg; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); ctx.restore();
    ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = c.color;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    if (key === 'aykiz') {
      ctx.fillStyle = '#ff7ab8';
      ctx.beginPath(); ctx.arc(cx - r * 0.85, cy - r * 0.7, r * 0.22, 0, 7); ctx.arc(cx + r * 0.85, cy - r * 0.7, r * 0.22, 0, 7); ctx.fill();
    } else if (!im) {
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.95, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - r * 0.2, cy - r * 1.02, r * 1.2, r * 0.22);
    }
    ctx.restore();
  };
  RL.faceURL = function (key) {
    if (RL.photos[key]) return RL.photos[key].src;
    RL._fu = RL._fu || {};
    if (!RL._fu[key]) {
      const c = document.createElement('canvas'); c.width = c.height = 160;
      RL.face(c.getContext('2d'), key, 80, 80, 66); RL._fu[key] = c.toDataURL();
    }
    return RL._fu[key];
  };
  RL.faceImg = function (key, size) {
    const im = document.createElement('img');
    im.src = RL.faceURL(key); im.draggable = false;
    im.style.cssText = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover;border:4px solid ' + RL.CH[key].color + ';background:#fff';
    return im;
  };

  /* ---------- audio ---------- */
  let AC = null;
  RL.muted = localStorage.getItem('rl_mute') === '1';
  function initAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
  }
  RL.beep = function (freq, dur, type, vol, slideTo, delay) {
    if (!AC || RL.muted) return;
    const t0 = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.07, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  };
  const B = RL.beep;
  RL.sfx = {
    coin: () => { B(988, 0.08, 'square', 0.05); B(1319, 0.16, 'square', 0.05, null, 0.07); },
    jump: () => B(380, 0.18, 'square', 0.05, 820),
    hit: () => B(300, 0.3, 'sawtooth', 0.08, 60),
    pop: f => B(f || 500, 0.12, 'sine', 0.09, (f || 500) * 2),
    shoot: () => B(800, 0.05, 'square', 0.015, 300),
    tick: () => B(900, 0.04, 'square', 0.04),
    ok: () => { B(660, 0.1, 'triangle', 0.08); B(880, 0.16, 'triangle', 0.08, null, 0.09); },
    bad: () => B(220, 0.25, 'sawtooth', 0.07, 110),
    slice: () => B(1200, 0.1, 'sawtooth', 0.04, 300),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => B(f, 0.2, 'triangle', 0.08, null, i * 0.11)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => B(f, 0.28, 'triangle', 0.08, null, i * 0.2))
  };

  /* ---------- styles for shared UI ---------- */
  const css = `
.rl-fab{position:fixed;top:max(8px,env(safe-area-inset-top));width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.5);border:2px solid #fff;color:#fff;font-size:19px;display:flex;align-items:center;justify-content:center;text-decoration:none;z-index:60;touch-action:manipulation;cursor:pointer;padding:0;font-family:inherit}
.rl-home{left:max(8px,env(safe-area-inset-left))}
.rl-mute{left:calc(max(8px,env(safe-area-inset-left)) + 46px)}
.rl-speed{left:calc(max(8px,env(safe-area-inset-left)) + 92px)}
.rl-toast{position:fixed;top:max(56px,calc(env(safe-area-inset-top) + 50px));left:50%;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;border:2px solid #fff;border-radius:20px;padding:6px 18px;font:bold 18px "Trebuchet MS",sans-serif;z-index:65;pointer-events:none;transition:opacity .3s}
.rl-ov{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(5,8,40,.74);font-family:"Trebuchet MS","Comic Sans MS",sans-serif;color:#fff;padding:16px;overflow:auto;-webkit-user-select:none;user-select:none}
.rl-card{background:linear-gradient(160deg,#3a3f9a,#1a1e5a);border:4px solid #fff;border-radius:26px;padding:22px 26px;text-align:center;max-width:min(640px,94vw);box-shadow:0 12px 40px rgba(0,0,0,.5);animation:rlpop .3s ease-out;margin:auto}
@keyframes rlpop{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}
.rl-title{font-size:clamp(26px,5vw,40px);font-weight:bold;text-shadow:0 3px 0 rgba(0,0,0,.4)}
.rl-sub{font-size:18px;opacity:.9;margin:6px 0}
.rl-score{font-size:clamp(44px,9vw,72px);font-weight:bold;color:#ffd84a;text-shadow:0 4px 0 rgba(0,0,0,.4)}
.rl-stars{font-size:38px;letter-spacing:6px;margin:4px 0}
.rl-btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.rl-b{display:inline-block;padding:13px 24px;border-radius:30px;border:3px solid #fff;background:rgba(255,255,255,.15);color:#fff;font-family:inherit;font-weight:bold;font-size:20px;text-decoration:none;cursor:pointer;touch-action:manipulation}
.rl-b.g{background:linear-gradient(#4cd964,#2fa84f);box-shadow:0 5px 0 #1d7a38}
.rl-b:active{transform:translateY(3px)}
.rl-pick{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.rl-opt{background:rgba(255,255,255,.12);border:4px solid #fff;border-radius:22px;padding:14px 18px;min-width:130px;cursor:pointer;color:#fff;font-family:inherit;font-size:20px;font-weight:bold;touch-action:manipulation}
.rl-opt:active{transform:scale(.96);background:rgba(255,216,74,.4)}
.rl-opt .e{font-size:48px;display:block;margin-bottom:4px}
.rl-opt small{display:block;font-weight:normal;font-size:14px;opacity:.85;margin-top:2px}
#rl-rotate{display:none;position:fixed;inset:0;z-index:90;background:#10163a;color:#fff;flex-direction:column;align-items:center;justify-content:center;font:bold 22px "Trebuchet MS",sans-serif;text-align:center;padding:20px}
#rl-rotate .ph{font-size:64px;display:inline-block;animation:rlrot 2s ease-in-out infinite}
@keyframes rlrot{0%,20%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
@media (orientation:portrait) and (pointer:coarse){#rl-rotate.on{display:flex}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- canvas helper ---------- */
  RL.canvas = function (W, H, o) {
    o = o || {};
    const base = document.createElement('style');
    base.textContent = 'html,body{margin:0;height:100%;overflow:hidden;background:#10163a;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none}' +
      'body{display:flex;align-items:center;justify-content:center;position:fixed;inset:0}' +
      'canvas.rl-cv{width:min(100vw,calc(100vh*var(--ar)));width:min(100vw,calc(100dvh*var(--ar)));aspect-ratio:var(--ar);display:block;touch-action:none;background:#000}';
    document.head.appendChild(base);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H; cv.className = 'rl-cv'; cv.style.setProperty('--ar', W / H);
    document.body.appendChild(cv);
    if (o.landscape) {
      const r = document.createElement('div'); r.id = 'rl-rotate'; r.className = 'on';
      r.innerHTML = '<div class="ph">&#128241;</div><div>Turn your phone sideways<br>to play!</div>';
      document.body.appendChild(r);
    }
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const pos = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height }; };
    return { cv, ctx: cv.getContext('2d'), W, H, pos };
  };
  /* ---------- game speed (shared by every real-time game) ---------- */
  RL.SPEEDS = [[0.7, '🐢', 'Slow'], [1, '🚶', 'Normal'], [1.3, '🐇', 'Fast'], [1.6, '🚀', 'Turbo']];
  RL.speed = (function () { const v = +localStorage.getItem('rl_speed'); return RL.SPEEDS.some(s => s[0] === v) ? v : 1; })();
  function speedButton() {
    if (window.RL_NOHOME || document.querySelector('.rl-speed')) return;
    const b = document.createElement('button'); b.className = 'rl-fab rl-speed'; b.setAttribute('aria-label', 'Game speed');
    const show = () => { const s = RL.SPEEDS.find(x => x[0] === RL.speed) || RL.SPEEDS[1]; b.textContent = s[1]; b.title = 'Speed: ' + s[2]; return s; };
    show(); let toast = null;
    b.onclick = () => {
      const i = RL.SPEEDS.findIndex(x => x[0] === RL.speed); RL.speed = RL.SPEEDS[(i + 1) % RL.SPEEDS.length][0];
      try { localStorage.setItem('rl_speed', String(RL.speed)); } catch (e) {}
      const s = show(); RL.sfx.tick();
      if (toast) toast.remove(); toast = document.createElement('div'); toast.className = 'rl-toast'; toast.textContent = s[1] + ' Speed: ' + s[2]; document.body.appendChild(toast);
      const t = toast; setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 350); }, 1100);
    };
    document.body.appendChild(b);
  }
  RL.loop = function (update, draw) {
    let last = 0, acc = 0;
    RL.paused = false;
    speedButton();
    RL._step = n => { for (let i = 0; i < n; i++) update(); };   // lets tests fast-forward the game
    function f(t) {
      acc += Math.min(t - last, 100); last = t;
      const stepMs = 1000 / (60 * RL.speed);
      if (!RL.paused) { while (acc >= stepMs) { update(); acc -= stepMs; } } else acc = 0;
      draw(); requestAnimationFrame(f);
    }
    requestAnimationFrame(t => { last = t; f(t); });
    document.addEventListener('visibilitychange', () => { RL.paused = document.hidden; });
  };

  /* ---------- overlays ---------- */
  function overlay(html) {
    document.querySelectorAll('.rl-ov').forEach(n => n.remove());
    const d = document.createElement('div'); d.className = 'rl-ov';
    d.innerHTML = '<div class="rl-card">' + html + '</div>';
    document.body.appendChild(d); return d;
  }
  RL.closeOverlay = () => document.querySelectorAll('.rl-ov').forEach(n => n.remove());
  RL.over = function (o) {
    const res = RL.finish(o.id, o.score, o.thr);
    const d = overlay('<div class="rl-title">' + (o.title || 'Game Over') + '</div>' + (o.sub ? '<div class="rl-sub">' + o.sub + '</div>' : '') +
      '<div class="rl-score">' + o.score + '</div><div class="rl-stars">' + '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars) + '</div>' +
      '<div class="rl-sub">' + (res.record ? '🏆 New record!' : 'Best: ' + res.best) + '</div>' +
      '<div class="rl-btns"><button class="rl-b g" id="rl-again">▶ Play again</button><a class="rl-b" href="' + root + 'index.html">🏠 Library</a></div>');
    d.querySelector('#rl-again').onclick = () => { RL.closeOverlay(); if (o.retry) o.retry(); };
    if (res.stars > 0) RL.sfx.win(); else RL.sfx.lose();
    return res;
  };
  RL.menu = function (title, items, cb, sub) {
    const d = overlay('<div class="rl-title">' + title + '</div>' + (sub ? '<div class="rl-sub">' + sub + '</div>' : '') + '<div class="rl-pick"></div>');
    const box = d.querySelector('.rl-pick');
    items.forEach(it => {
      const b = document.createElement('button'); b.className = 'rl-opt';
      b.innerHTML = (it.img ? '' : '<span class="e">' + it.emoji + '</span>') + it.label + (it.sub ? '<small>' + it.sub + '</small>' : '');
      if (it.img) b.insertBefore(it.img, b.firstChild);
      b.onclick = () => { RL.closeOverlay(); cb(it.val); };
      box.appendChild(b);
    });
  };
  RL.pick = function (cb, title) {
    RL.ready.then(() => {
      const items = ['roshan', 'aykiz'].map(k => ({ img: RL.faceImg(k, 110), label: RL.CH[k].name, val: k }));
      RL.menu(title || 'Who is playing?', items, cb);
    });
  };

  /* ---------- shared buttons + first-touch setup ---------- */
  function ui() {
    if (window.RL_NOHOME) return;
    const h = document.createElement('a'); h.className = 'rl-fab rl-home'; h.href = root + 'index.html'; h.textContent = '🏠'; h.setAttribute('aria-label', 'Home');
    const m = document.createElement('button'); m.className = 'rl-fab rl-mute'; m.textContent = RL.muted ? '🔇' : '🔊';
    m.onclick = () => { RL.muted = !RL.muted; localStorage.setItem('rl_mute', RL.muted ? '1' : '0'); m.textContent = RL.muted ? '🔇' : '🔊'; };
    document.body.appendChild(h); document.body.appendChild(m);
  }
  if (document.body) ui(); else addEventListener('DOMContentLoaded', ui);
  let fsDone = false;
  addEventListener('pointerdown', () => {
    initAudio();
    if (isTouch && !fsDone && !window.RL_NOFS) {
      fsDone = true;
      const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
      try { if (f) { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
    }
  }, { passive: true });
  addEventListener('keydown', initAudio);
  RL.rand = (a, b) => a + Math.random() * (b - a);
  RL.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  RL.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
