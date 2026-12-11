/* Roshan's Game Library - shared helpers (scores, stars, faces, sound + music, effects, overlays) */
(function () {
  'use strict';
  const root = document.currentScript.src.replace(/shared\/lib\.js.*$/, '');
  const KEY = 'rl_v1';
  const RL = window.RL = { root };
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  RL.isTouch = isTouch;
  const gid = (function () { const p = location.pathname.split('/'), i = p.indexOf('games'); return i >= 0 ? p[i + 1] : ''; })();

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

  /* ---------- audio: sound effects + background music ----------
     RL.mode: 2 = sound + music (default), 1 = sound effects only, 0 = silent  (saved in localStorage 'rl_audio') */
  let AC = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null, audioDone = false;
  RL.mode = (function () { const v = localStorage.getItem('rl_audio'); if (v === '0' || v === '1' || v === '2') return +v; return localStorage.getItem('rl_mute') === '1' ? 0 : 2; })();
  RL.muted = RL.mode === 0;          // kept for games that read it directly
  function initAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return; }
    try {
      master = AC.createGain(); master.gain.value = 0.9;
      const comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination);
      sfxBus = AC.createGain(); musicBus = AC.createGain(); musicBus.gain.value = RL.mode === 2 ? 1 : 0;
      sfxBus.connect(master); musicBus.connect(master);
      const send = AC.createGain(), dl = AC.createDelay(), fb = AC.createGain(), lp = AC.createBiquadFilter();   // soft echo on sound effects
      send.gain.value = 0.2; dl.delayTime.value = 0.12; fb.gain.value = 0.28; lp.type = 'lowpass'; lp.frequency.value = 2400;
      sfxBus.connect(send); send.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(master);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; sfxBus = musicBus = null; return; }   // this device can't do our audio graph: stay silent, never break the game
    if (!audioDone) { audioDone = true; RL.music.auto(); }
  }
  RL.beep = function (freq, dur, type, vol, slideTo, delay, o) {
    if (!AC || RL.mode === 0) return;
    const t0 = AC.currentTime + (delay || 0), osc = AC.createOscillator(), g = AC.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.07, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let out = osc;
    if (o && o.lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); out = f; }
    out.connect(g); g.connect(sfxBus); osc.start(t0); osc.stop(t0 + dur + 0.03);
  };
  function noise(dur, vol, type, f0, f1, delay) {
    if (!AC || RL.mode === 0) return;
    const t0 = AC.currentTime + (delay || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t0); s.stop(t0 + dur + 0.03);
  }
  const T = (f, d, type, v, sl, dl, o) => RL.beep(f, d, type, v, sl, dl, o);
  const raw = {
    coin: () => { T(988, 0.07, 'square', 0.04); T(1319, 0.22, 'square', 0.04, null, 0.06); T(2637, 0.2, 'sine', 0.03, null, 0.06); },
    jump: () => { T(300, 0.2, 'square', 0.04, 760); T(600, 0.2, 'sine', 0.03, 1200); },
    hit: () => { noise(0.3, 0.16, 'lowpass', 1400, 200); T(200, 0.3, 'sawtooth', 0.08, 50); },
    pop: f => { f = f || 500; T(f, 0.1, 'sine', 0.09, f * 2.2); noise(0.04, 0.05, 'highpass', 3500, 3500); },
    shoot: () => T(900, 0.09, 'sawtooth', 0.02, 160, 0, { lp: 2400 }),
    tick: () => T(1400, 0.03, 'triangle', 0.035, 900),
    ok: () => { T(660, 0.12, 'triangle', 0.07); T(880, 0.12, 'triangle', 0.07, null, 0.08); T(1320, 0.25, 'sine', 0.05, null, 0.16); },
    bad: () => { T(250, 0.18, 'sawtooth', 0.06, 180, 0, { lp: 900 }); T(190, 0.3, 'sawtooth', 0.06, 120, 0.16, { lp: 900 }); },
    slice: () => noise(0.14, 0.09, 'bandpass', 900, 5000),
    whoosh: () => noise(0.35, 0.1, 'bandpass', 300, 3000),
    boing: () => { T(180, 0.45, 'sine', 0.09, 700); T(360, 0.45, 'triangle', 0.04, 900); },
    star: i => { const f = [784, 988, 1319][i || 0] || 988; T(f, 0.35, 'triangle', 0.08); T(f * 2, 0.35, 'sine', 0.04); T(f * 1.5, 0.5, 'sine', 0.03, null, 0.05); },
    levelup: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.18, 'square', 0.035, null, i * 0.07)); T(2093, 0.5, 'sine', 0.04, null, 0.4); },
    win: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { T(f, 0.22, 'triangle', 0.07, null, i * 0.1); T(f * 1.005, 0.22, 'square', 0.018, null, i * 0.1); }); T(2093, 0.6, 'sine', 0.04, null, 0.75); noise(0.5, 0.04, 'highpass', 6000, 6000, 0.7); },
    lose: () => { [392, 349, 311, 262].forEach((f, i) => { T(f, 0.3, 'triangle', 0.07, f * 0.97, i * 0.22); T(f * 0.5, 0.3, 'sine', 0.05, null, i * 0.22); }); }
  };
  RL.sfx = Object.assign({}, raw);

  /* background music: a little generated tune that matches each game's mood */
  const KIND = { adventure: 'action', space: 'action', runner: 'action', metro: 'action', commando: 'action', race: 'action', blocks: 'action', maze: 'action', breakout: 'action', pong: 'action',
    fruit: 'fun', bubble: 'fun', snake: 'fun', flappy: 'fun', dino: 'fun', slingshot: 'fun', sports: 'fun', hoops: 'fun', match3: 'fun', math: 'fun', quiz: 'fun', pet: 'fun', typing: 'fun', ludo: 'fun', snakes: 'fun' };
  const NOMUSIC = { music: 1, simon: 1, hangman: 1 };
  RL.music = (function () {
    let timer = null, step = 0, nextT = 0, cfg = null, mel = 4;
    const STY = {
      action: { bpm: 138, root: 45, prog: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], scale: [0, 3, 5, 7, 10], d: 2 },
      fun: { bpm: 118, root: 48, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], scale: [0, 2, 4, 7, 9], d: 1 },
      chill: { bpm: 92, root: 50, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], scale: [0, 2, 4, 7, 9], d: 0 }
    };
    const mf = m => 440 * Math.pow(2, (m - 69) / 12);
    function note(m, t, d, type, v, lp) {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = mf(m);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let out = o; if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); out = f; }
      out.connect(g); g.connect(musicBus); o.start(t); o.stop(t + d + 0.05);
    }
    function nz(t, d, v, type, f) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl); fl.connect(g); g.connect(musicBus); s.start(t); s.stop(t + d + 0.02); }
    function kick(t) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.14); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.18); }
    function play(i, b, t) {
      const c = cfg, p = c.prog[b], r = c.root + p[0], tri = p[1] === 'm' ? [0, 3, 7] : [0, 4, 7];
      if (c.d === 2) { if (i % 2 === 0) note(r - 12 + (i === 6 || i === 14 ? 12 : 0), t, 0.18, 'triangle', 0.07, 500); }
      else if (c.d === 1) { if (i === 0 || i === 8 || i === 12) note(r - 12 + (i === 12 ? 7 : 0), t, 0.32, 'triangle', 0.07, 500); }
      else if (i === 0 || i === 10) note(r - 12, t, 0.9, 'sine', 0.08);
      if (i % 2 === 0) { const k = (i / 2) % 3; note(r + 12 + tri[k] + ((i / 2) % 4 === 3 ? 12 : 0), t, c.d ? 0.14 : 0.5, c.d ? 'square' : 'sine', c.d ? 0.026 : 0.035, c.d ? 2200 : 0); }
      if (i % 4 === 0 && Math.random() < (c.d ? 0.6 : 0.45)) { mel = Math.max(0, Math.min(9, mel + Math.floor(Math.random() * 5) - 2)); const sc = c.scale; note(c.root + 24 + sc[mel % sc.length] + 12 * Math.floor(mel / sc.length), t, 0.3, c.d ? 'square' : 'triangle', c.d ? 0.03 : 0.045, c.d ? 3000 : 0); }
      if (c.d > 0) { if (i === 0 || i === 8 || (c.d === 2 && i === 10)) kick(t); if (i === 4 || i === 12) nz(t, 0.12, 0.05, 'bandpass', 1800); if (i % 2 === 0) nz(t, 0.03, 0.018, 'highpass', 7000); }
    }
    function sched() { if (!AC) return; const s = 60 / cfg.bpm / 4; while (nextT < AC.currentTime + 0.25) { play(step % 16, Math.floor(step / 16) % 4, nextT); step++; nextT += s; } }
    const api = {
      start(kind) { if (!AC || timer || RL.mode !== 2) return; cfg = STY[kind] || STY.fun; step = 0; nextT = AC.currentTime + 0.1; timer = setInterval(sched, 40); },
      stop() { clearInterval(timer); timer = null; },
      duck(v) { if (musicBus) musicBus.gain.setTargetAtTime(RL.mode === 2 ? v : 0, AC.currentTime, 0.15); },
      auto() { if (!gid || window.RL_NOMUSIC || NOMUSIC[gid]) return; api.start(KIND[gid] || 'chill'); }   // no music on the home page (no game id)
    };
    return api;
  })();
  RL.setAudio = function (m) {
    RL.mode = m; RL.muted = m === 0; try { localStorage.setItem('rl_audio', String(m)); localStorage.setItem('rl_mute', m === 0 ? '1' : '0'); } catch (e) {}
    if (musicBus) musicBus.gain.setTargetAtTime(m === 2 ? 1 : 0, AC.currentTime, 0.1);
    if (m === 2) { if (AC) RL.music.auto(); } else RL.music.stop();
    document.querySelectorAll('.rl-mute,#aud').forEach(b => { b.textContent = RL.AUDIO_ICONS[m]; });
  };
  RL.AUDIO_ICONS = ['🔇', '🔔', '🔊'];
  RL.AUDIO_NAMES = ['Silent', 'Sound effects only', 'Sound + music'];
  RL.cycleAudio = function () {
    initAudio(); const m = RL.mode === 2 ? 1 : RL.mode === 1 ? 0 : 2; RL.setAudio(m); RL.toast(RL.AUDIO_ICONS[m] + ' ' + RL.AUDIO_NAMES[m]); if (m) RL.sfx.tick(); return m;
  };
  let toastEl = null;
  RL.toast = function (text) {
    if (toastEl) toastEl.remove(); const t = toastEl = document.createElement('div'); t.className = 'rl-toast'; t.textContent = text; document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 350); }, 1100);
  };
  document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume(); });

  /* ---------- effects layer: ripples, sparkles, confetti, shake, flash ---------- */
  RL.fx = (function () {
    let cv = null, cx = null, parts = [], raf = 0, shaking = false; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const COLORS = ['#ff5a7a', '#ffd84a', '#5ad6ff', '#7aff9a', '#ff9ae0', '#ffffff', '#ff9a3c'];
    function ensure() {
      if (cv) return; cv = document.createElement('canvas'); cv.id = 'rl-fx'; cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:80';
      document.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size);
    }
    function size() { cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); }
    function add(p) { if (!document.body) return; ensure(); if (parts.length > 400) parts.shift(); parts.push(p); if (!raf) raf = requestAnimationFrame(tick); }
    function tick() {
      raf = 0; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter(p => {
        p.age++; if (p.age > p.life) return false;
        const k = 1 - p.age / p.life;
        if (p.k === 'ring') { p.r += p.dr; cx.globalAlpha = k * 0.7; cx.strokeStyle = p.c; cx.lineWidth = 3 * k + 1; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.stroke(); }
        else {
          p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag; p.rot += p.vr; cx.globalAlpha = Math.min(1, k * 1.6); cx.fillStyle = p.c; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
          if (p.k === 'conf') cx.fillRect(-p.s, -p.s * 0.5, p.s * 2, p.s); else { const s = p.s * (0.5 + k); cx.beginPath(); cx.moveTo(0, -s * 1.6); cx.lineTo(s * 0.4, -s * 0.4); cx.lineTo(s * 1.6, 0); cx.lineTo(s * 0.4, s * 0.4); cx.lineTo(0, s * 1.6); cx.lineTo(-s * 0.4, s * 0.4); cx.lineTo(-s * 1.6, 0); cx.lineTo(-s * 0.4, -s * 0.4); cx.closePath(); cx.fill(); }
          cx.restore();
        }
        return true;
      });
      cx.globalAlpha = 1; if (parts.length) raf = requestAnimationFrame(tick);
    }
    const rnd = (a, b) => a + Math.random() * (b - a), pickc = c => c === 'rainbow' || !c ? COLORS[Math.floor(Math.random() * COLORS.length)] : c;
    const api = {
      ripple(x, y, c) { add({ k: 'ring', x, y, r: 6, dr: 1.9, life: 22, age: 0, c: c || 'rgba(255,255,255,.9)' }); },
      sparkle(x, y, n, c) { for (let i = 0; i < (n || 8); i++) { const a = rnd(0, 6.283), s = rnd(1, 4.2); add({ k: 'spk', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, g: 0.12, drag: 0.97, rot: rnd(0, 6), vr: rnd(-0.2, 0.2), s: rnd(2, 4.5), life: Math.round(rnd(24, 44)), age: 0, c: pickc(c) }); } },
      confetti(n) { for (let i = 0; i < (n || 70); i++) add({ k: 'conf', x: rnd(0, innerWidth), y: rnd(-60, -5), vx: rnd(-1.6, 1.6), vy: rnd(1.5, 4.5), g: 0.05, drag: 0.995, rot: rnd(0, 6), vr: rnd(-0.25, 0.25), s: rnd(4, 7), life: Math.round(rnd(120, 190)), age: 0, c: pickc('rainbow') }); },
      fireworks(bursts) { for (let b = 0; b < (bursts || 4); b++) setTimeout(() => api.sparkle(rnd(innerWidth * 0.15, innerWidth * 0.85), rnd(innerHeight * 0.12, innerHeight * 0.5), 26, 'rainbow'), b * 280); },
      shake(amp, ms) {
        if (shaking) return; const el = document.querySelector('canvas.rl-cv') || document.querySelector('.wrap'); if (!el) return; shaking = true; amp = amp || 6; ms = ms || 300; const t0 = performance.now();
        (function f() { const k = 1 - (performance.now() - t0) / ms; if (k <= 0) { el.style.transform = ''; shaking = false; return; } el.style.transform = 'translate(' + ((Math.random() - 0.5) * 2 * amp * k).toFixed(1) + 'px,' + ((Math.random() - 0.5) * 2 * amp * k).toFixed(1) + 'px)'; requestAnimationFrame(f); })();
      },
      flash(color, ms) {
        if (!document.body) return; const d = document.createElement('div'); ms = ms || 200;
        d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:79;background:' + color + ';opacity:1;transition:opacity ' + ms + 'ms ease-out'; document.body.appendChild(d);
        requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 0; })); setTimeout(() => d.remove(), ms + 100);
      }
    };
    return api;
  })();
  /* the touch point is remembered so a "pop" or "coin" sound can throw sparkles right where the child tapped */
  const ptr = { x: 0, y: 0, t: -9999 }, lastFx = { spk: 0, conf: 0, shake: 0 }, nowMs = () => performance.now();
  function sparkPtr(n, c) { const t = nowMs(); if (t - lastFx.spk < 90 || t - ptr.t > 900) return; lastFx.spk = t; RL.fx.sparkle(ptr.x, ptr.y, n, c); }
  RL.sfx.coin = () => { raw.coin(); sparkPtr(7, '#ffd84a'); };
  RL.sfx.pop = f => { raw.pop(f); sparkPtr(5, '#ffffff'); };
  RL.sfx.ok = () => { raw.ok(); sparkPtr(9, '#7aff9a'); };
  RL.sfx.win = () => { raw.win(); const t = nowMs(); if (t - lastFx.conf > 1500) { lastFx.conf = t; RL.fx.confetti(60); } };
  RL.sfx.hit = () => { raw.hit(); const t = nowMs(); if (t - lastFx.shake > 600) { lastFx.shake = t; RL.fx.shake(6, 300); RL.fx.flash('rgba(255,70,70,.2)', 220); } };
  RL.sfx.lose = () => { raw.lose(); const t = nowMs(); if (t - lastFx.shake > 600) { lastFx.shake = t; RL.fx.shake(9, 420); } };

  /* safety net: a sound/effect/music problem on some device must NEVER stop a game or a menu from working */
  const safe = o => Object.keys(o).forEach(k => { const f = o[k]; if (typeof f === 'function') o[k] = function () { try { return f.apply(this, arguments); } catch (e) { /* ignore */ } }; });
  safe(RL.sfx); safe(RL.fx); safe(RL.music);
  { const b0 = RL.beep; RL.beep = function () { try { b0.apply(null, arguments); } catch (e) { /* ignore */ } }; }
  /* if something does go wrong, show a small readable message instead of a silent blank screen */
  let errShown = false;
  function showErr(msg) {
    if (errShown || !document.body) return; errShown = true;
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:200;background:#7a1020;color:#fff;font:14px sans-serif;padding:10px 14px;border-radius:12px;border:2px solid #fff;word-break:break-word';
    d.textContent = '⚠ Something went wrong: ' + msg + '  (tap to hide)'; d.onclick = () => d.remove(); document.body.appendChild(d);
  }
  addEventListener('error', e => showErr((e.message || 'error') + (e.filename ? ' @' + e.filename.split('/').slice(-2).join('/') + ':' + e.lineno : '')));
  addEventListener('unhandledrejection', e => showErr(String((e.reason && e.reason.message) || e.reason)));

  /* ---------- styles for shared UI ---------- */
  const css = `
body{animation:rlfade .4s ease-out}
@keyframes rlfade{from{opacity:0}to{opacity:1}}
.rl-fab{position:fixed;top:max(8px,env(safe-area-inset-top));width:40px;height:40px;border-radius:50%;background:rgba(0,0,0,.5);border:2px solid #fff;color:#fff;font-size:19px;display:flex;align-items:center;justify-content:center;text-decoration:none;z-index:60;touch-action:manipulation;cursor:pointer;padding:0;font-family:inherit;transition:transform .12s,background .12s}
.rl-fab:hover{background:rgba(255,216,74,.5);transform:scale(1.1)}
.rl-fab:active{transform:scale(.88)}
.rl-home{left:max(8px,env(safe-area-inset-left))}
.rl-mute{left:calc(max(8px,env(safe-area-inset-left)) + 46px)}
.rl-speed{left:calc(max(8px,env(safe-area-inset-left)) + 92px)}
.rl-toast{position:fixed;top:max(56px,calc(env(safe-area-inset-top) + 50px));left:50%;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;border:2px solid #fff;border-radius:20px;padding:6px 18px;font:bold 18px "Trebuchet MS",sans-serif;z-index:85;pointer-events:none;transition:opacity .3s;animation:rldrop .3s cubic-bezier(.2,1.5,.4,1)}
@keyframes rldrop{from{transform:translate(-50%,-20px) scale(.7);opacity:0}to{transform:translate(-50%,0) scale(1);opacity:1}}
.rl-ov{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(5,8,40,.74);font-family:"Trebuchet MS","Comic Sans MS",sans-serif;color:#fff;padding:16px;overflow:auto;-webkit-user-select:none;user-select:none;animation:rlfade .25s ease-out}
.rl-card{background:linear-gradient(160deg,#3a3f9a,#1a1e5a);border:4px solid #fff;border-radius:26px;padding:22px 26px;text-align:center;max-width:min(640px,94vw);box-shadow:0 12px 40px rgba(0,0,0,.5),0 0 0 6px rgba(255,255,255,.08);animation:rlpop .5s cubic-bezier(.2,1.5,.4,1);margin:auto}
@keyframes rlpop{from{transform:scale(.7) translateY(30px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}
.rl-title{font-size:clamp(26px,5vw,40px);font-weight:bold;text-shadow:0 3px 0 rgba(0,0,0,.4);animation:rlslide .5s .1s both}
@keyframes rlslide{from{transform:translateY(-16px);opacity:0}to{transform:translateY(0);opacity:1}}
.rl-sub{font-size:18px;opacity:.9;margin:6px 0}
.rl-score{font-size:clamp(44px,9vw,72px);font-weight:bold;color:#ffd84a;text-shadow:0 4px 0 rgba(0,0,0,.4);animation:rlglow 1.4s ease-in-out infinite alternate}
@keyframes rlglow{from{text-shadow:0 4px 0 rgba(0,0,0,.4),0 0 6px rgba(255,216,74,.2)}to{text-shadow:0 4px 0 rgba(0,0,0,.4),0 0 26px rgba(255,216,74,.95)}}
.rl-stars{font-size:42px;letter-spacing:6px;margin:4px 0;min-height:56px}
.rl-st{display:inline-block;opacity:.55}
.rl-st.earn{opacity:0;transform:scale(0)}
.rl-st.earn.pop{animation:rlstar .65s cubic-bezier(.2,1.6,.4,1) forwards}
@keyframes rlstar{0%{opacity:0;transform:scale(0) rotate(-140deg)}70%{opacity:1;transform:scale(1.6) rotate(18deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
.rl-trophy{display:inline-block;animation:rlwob .7s ease-in-out infinite}
@keyframes rlwob{0%,100%{transform:rotate(-12deg) scale(1)}50%{transform:rotate(12deg) scale(1.25)}}
.rl-btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.rl-b{display:inline-block;padding:13px 24px;border-radius:30px;border:3px solid #fff;background:rgba(255,255,255,.15);color:#fff;font-family:inherit;font-weight:bold;font-size:20px;text-decoration:none;cursor:pointer;touch-action:manipulation;transition:transform .12s;animation:rlin .5s 1.2s cubic-bezier(.2,1.4,.4,1) both}
.rl-b:hover{transform:translateY(-3px) scale(1.04)}
.rl-b.g{background:linear-gradient(#4cd964,#2fa84f);box-shadow:0 5px 0 #1d7a38}
.rl-b:active{transform:translateY(3px)}
.rl-pick{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.rl-opt{background:rgba(255,255,255,.12);border:4px solid #fff;border-radius:22px;padding:14px 18px;min-width:130px;cursor:pointer;color:#fff;font-family:inherit;font-size:20px;font-weight:bold;touch-action:manipulation;transition:transform .12s,background .12s;animation:rlin .5s cubic-bezier(.2,1.4,.4,1) both}
.rl-opt:nth-child(2){animation-delay:.08s}.rl-opt:nth-child(3){animation-delay:.16s}.rl-opt:nth-child(4){animation-delay:.24s}
@keyframes rlin{from{transform:translateY(26px) scale(.8);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
.rl-opt:hover{transform:translateY(-4px) scale(1.05);background:rgba(255,216,74,.25)}
.rl-opt:active{transform:scale(.95);background:rgba(255,216,74,.4)}
.rl-opt .e{font-size:48px;display:block;margin-bottom:4px;animation:rlbob 2.4s ease-in-out infinite}
@keyframes rlbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.rl-opt small{display:block;font-weight:normal;font-size:14px;opacity:.85;margin-top:2px}
canvas.rl-cv{animation:rlzoom .55s ease-out}
@keyframes rlzoom{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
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
    show();
    b.onclick = () => {
      const i = RL.SPEEDS.findIndex(x => x[0] === RL.speed); RL.speed = RL.SPEEDS[(i + 1) % RL.SPEEDS.length][0];
      try { localStorage.setItem('rl_speed', String(RL.speed)); } catch (e) {}
      const s = show(); RL.sfx.tick(); RL.toast(s[1] + ' Speed: ' + s[2]);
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
      try { if (!RL.paused) { while (acc >= stepMs) { update(); acc -= stepMs; } } else acc = 0; draw(); }
      catch (e) { acc = 0; if (!f.warned) { f.warned = true; console.error(e); showErr((e && e.message) || 'game error'); } }   // keep the loop alive
      requestAnimationFrame(f);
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
  RL.closeOverlay = () => { document.querySelectorAll('.rl-ov').forEach(n => n.remove()); RL.music.duck(1); };
  RL.over = function (o) {
    const res = RL.finish(o.id, o.score, o.thr), stars = res.stars;
    const d = overlay('<div class="rl-title">' + (o.title || 'Game Over') + '</div>' + (o.sub ? '<div class="rl-sub">' + o.sub + '</div>' : '') +
      '<div class="rl-score" id="rl-sc">0</div><div class="rl-stars">' + [0, 1, 2].map(i => '<span class="rl-st' + (i < stars ? ' earn' : '') + '">' + (i < stars ? '⭐' : '☆') + '</span>').join('') + '</div>' +
      '<div class="rl-sub">' + (res.record ? '<span class="rl-trophy">🏆</span> New record!' : 'Best: ' + res.best) + '</div>' +
      '<div class="rl-btns"><button class="rl-b g" id="rl-again">▶ Play again</button><a class="rl-b" href="' + root + 'index.html">🏠 Library</a></div>');
    d.querySelector('#rl-again').onclick = () => { RL.closeOverlay(); if (o.retry) o.retry(); };
    RL.music.duck(0.25);
    const el = d.querySelector('#rl-sc'), target = Math.max(0, Math.round(o.score)), t0 = performance.now();
    (function count() { const k = Math.min(1, (performance.now() - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(target * e); if (k < 1 && el.isConnected) requestAnimationFrame(count); })();
    const spans = d.querySelectorAll('.rl-st.earn');
    spans.forEach((s, i) => setTimeout(() => {
      if (!s.isConnected) return; s.classList.add('pop'); RL.sfx.star(i); const b = s.getBoundingClientRect(); RL.fx.sparkle(b.left + b.width / 2, b.top + b.height / 2, 14, '#ffd84a');
    }, 700 + i * 420));
    setTimeout(() => { if (!d.isConnected) return; if (stars > 0) { RL.sfx.win(); if (stars === 3) RL.fx.fireworks(5); } else RL.sfx.lose(); if (res.record) setTimeout(() => RL.sfx.levelup(), 500); }, 350);
    return res;
  };
  RL.menu = function (title, items, cb, sub) {
    const d = overlay('<div class="rl-title">' + title + '</div>' + (sub ? '<div class="rl-sub">' + sub + '</div>' : '') + '<div class="rl-pick"></div>');
    const box = d.querySelector('.rl-pick');
    items.forEach(it => {
      const b = document.createElement('button'); b.className = 'rl-opt';
      b.innerHTML = (it.img ? '' : '<span class="e">' + it.emoji + '</span>') + it.label + (it.sub ? '<small>' + it.sub + '</small>' : '');
      if (it.img) b.insertBefore(it.img, b.firstChild);
      b.onclick = () => { RL.closeOverlay(); try { RL.sfx.pop(620); } catch (e) { /* sound is optional */ } cb(it.val); };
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
    const m = document.createElement('button'); m.className = 'rl-fab rl-mute'; m.textContent = RL.AUDIO_ICONS[RL.mode]; m.title = 'Sound: tap to change';
    m.onclick = () => { RL.cycleAudio(); };
    document.body.appendChild(h); document.body.appendChild(m);
  }
  if (document.body) ui(); else addEventListener('DOMContentLoaded', ui);
  let fsDone = false;
  addEventListener('pointerdown', e => {
    initAudio(); ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = nowMs();
    if (!window.RL_NORIPPLE) RL.fx.ripple(e.clientX, e.clientY);
    if (isTouch && !fsDone && !window.RL_NOFS) {
      fsDone = true;
      const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
      try { if (f) { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } } catch (x) {}
    }
  }, { passive: true, capture: true });
  addEventListener('pointermove', e => { if (e.buttons) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = nowMs(); } }, { passive: true, capture: true });
  addEventListener('keydown', initAudio);
  RL.rand = (a, b) => a + Math.random() * (b - a);
  RL.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  RL.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
