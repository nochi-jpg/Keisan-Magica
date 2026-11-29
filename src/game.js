// けいさんマギカ バトル試作（HANDOFF「次にやること」1）
// 論理解像度 683×384。キャンバスは2倍（1366×768）で、ドット絵は等倍を2倍に拡大して描く。
(() => {
'use strict';
const W = 523, H = 384;              // フィールドは左から幅1046（右はしはテンキー）
const WX = 261, WY = 226;            // 魔女の足元
const BT = 182, BB = 250;            // 奥行きの帯（足元のyの範囲・約70px）
const GAME_LEN = 300;
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 画像 ----------
const SRC = {
  witch_idle: '../assets/sprites/witch/witch_idle.png', witch_cast: '../assets/sprites/witch/witch_cast.png',
  slime: '../assets/sprites/enemies/slime.png', bird: '../assets/sprites/enemies/bird.png',
  boar: '../assets/sprites/enemies/boar.png', mimic: '../assets/sprites/enemies/mimic.png',
  knight: '../assets/sprites/enemies/knight.png', demon: '../assets/sprites/enemies/demon.png',
  moon: '../assets/sprites/effects/moon.png', gem: '../assets/sprites/items/gem.png',
  bg_day: '../assets_licensed/backgrounds/bg_day.png', bg_evening: '../assets_licensed/backgrounds/bg_evening.png',
  bg_night: '../assets_licensed/backgrounds/bg_night.png',
  face_normal: '../assets/sprites/faces/face_normal.png', face_damage: '../assets/sprites/faces/face_damage.png',
  face_levelup: '../assets/sprites/faces/face_levelup.png', face_awaken: '../assets/sprites/faces/face_awaken.png',
  king_sad: '../assets/sprites/story/king_sad.png', witch_normal: '../assets/sprites/story/witch_normal.png', witch_levelup: '../assets/sprites/story/witch_levelup.png',
  ui_heart: '../assets_licensed/ui/heart.png', ui_stamina: '../assets_licensed/ui/stamina.png', ui_gem: '../assets_licensed/ui/gem.png',
  ui_hit: '../assets_licensed/ui/hit.png', ui_warning: '../assets_licensed/ui/warning.png', ring5: '../assets_licensed/ui/magic_5.png',
};
const SND = {
  key: '../assets_licensed/se/menu.mp3', shot: '../assets_licensed/se/kira.mp3', boom: '../assets_licensed/se/fire.mp3',
  chain: '../assets_licensed/se/crit.mp3', miss: '../assets_licensed/se/cancel.mp3', combo: '../assets_licensed/se/combo.mp3',
  level: '../assets_licensed/se/statup.mp3', hurt: '../assets_licensed/se/hit.mp3', special: '../assets_licensed/se/thunder.mp3',
  ok: '../assets_licensed/se/ok.mp3', start: '../assets_licensed/se/start.mp3',
};
const BGM_SRC = '../assets_licensed/bgm/battle.mp3';
const IMG = {};
for (const k in SRC) { IMG[k] = new Image(); IMG[k].src = SRC[k]; }

// 敵：w,h=1コマ, n=コマ数, ms=1コマの時間, sp=速さ(px/秒), shw=影の幅, jump=コマごとの跳ぶ高さ（tools/clean_jump_shadow.py）
const EN = {
  slime:  { w: 32, h: 40, n: 10, ms: 90,  hp: 1, sp: 12, score: 10,   dmg: 1, shw: 26, jump: [0,0,3,9,16,12,3,0,0,0] },
  bird:   { w: 31, h: 48, n: 8,  ms: 80,  hp: 1, sp: 22, score: 30,   dmg: 1, shw: 16, fly: 34 },
  boar:   { w: 69, h: 48, n: 12, ms: 70,  hp: 1, sp: 23, score: 30,   dmg: 1, shw: 52 },
  mimic:  { w: 44, h: 52, n: 10, ms: 100, hp: 1, sp: 10, score: 30,   dmg: 1, shw: 30, jump: [0,0,0,10,14,11,0,0,0,0] },
  knight: { w: 62, h: 72, n: 6,  ms: 140, hp: 3, sp: 8, score: 30,   dmg: 2, shw: 36 },
  demon:  { w: 73, h: 80, n: 8,  ms: 130, hp: 8, sp: 6,  score: 1000, dmg: 3, shw: 48, boss: true },
};
const WITCH = { w: 71, h: 109, n: 4, ms: 200 };
const SHADOW = { // 影の色・濃さ・横の長さ（背景に合わせる）
  day: { c: '20,50,12', a: .40, sx: 1, dx: 0 },
  evening: { c: '70,38,16', a: .40, sx: 1.25, dx: 3 },
  night: { c: '14,22,70', a: .30, sx: 1, dx: 0 },
};

// ---------- コースと問題（答えを先に決めて、その答えになる式を作る） ----------
const tryAnswer = (rand, exprs, need = 2) => {
  let best = null;
  for (let i = 0; i < 40; i++) { const a = rand(); const ex = exprs(a); if (ex.length >= need) return { a, ex }; if (ex.length && (!best || ex.length > best.ex.length)) best = { a, ex }; }
  return best;
};
const COURSES = [
  { id: 'add1', name: 'たし算1', gen(d) {
      const lo = d < .35 ? 2 : d < .7 ? 6 : 11, hi = d < .35 ? 10 : d < .7 ? 14 : 18;
      return tryAnswer(() => ri(lo, hi), s => { const r = []; for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9) r.push(`${a}＋${b}`); } return r; });
  } },
  { id: 'add2', name: 'たし算2', gen(d) {
      if (d < .7) return tryAnswer(() => ri(d < .35 ? 15 : 20, d < .35 ? 99 : 99), s => {
        const r = []; for (let b = 1; b <= 9; b++) { const a = s - b; if (a < 10 || a > 99) continue; if (d < .35 && a % 10 + b >= 10) continue; r.push(`${a}＋${b}`); } return r; }, 3);
      return tryAnswer(() => ri(30, 99), s => { const r = []; for (let a = 10; a <= 89; a++) { const b = s - a; if (b >= 10 && b <= 89 && a >= b) r.push(`${a}＋${b}`); } return shuffle(r).slice(0, 8); }, 3);
  } },
  { id: 'kuku', name: '九九', gen(d) {
      const dans = d < .3 ? [2, 5] : d < .6 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9];
      return tryAnswer(() => pick(dans) * ri(1, 9), s => { const r = []; for (const x of dans) if (s % x === 0 && s / x <= 9) r.push(`${x}×${s / x}`); return r; });
  } },
  { id: 'mul21', name: '2けた×1けた', gen(d) {
      const ok = (m, k) => d >= .5 || (Math.floor(m / 10) * k < 10 && (m % 10) * k < 10);
      return tryAnswer(() => { const k = ri(2, 9); let m = ri(10, 49); if (d < .5) m = ri(1, Math.floor(9 / k)) * 10 + ri(0, Math.floor(9 / k)); return m * k; },
        s => { const r = []; for (let k = 2; k <= 9; k++) { if (s % k) continue; const m = s / k; if (m >= 10 && m <= 99 && ok(m, k)) r.push(`${m}×${k}`); } return r; });
  } },
  { id: 'div', name: 'わり算', gen(d) {
      if (d < .5) return tryAnswer(() => ri(1, 9), q => { const r = []; for (let b = 2; b <= 9; b++) r.push(`${b * q}÷${b}`); return r; });
      return tryAnswer(() => ri(3, 30), q => { const r = []; for (let b = 2; b <= 9; b++) { const n = b * q; if (n >= 10 && n <= 99) r.push(`${n}÷${b}`); } return r; });
  } },
  { id: 'dec', name: '小数のかけ算', off: true },
  { id: 'frac1', name: '分数（約分なし）', off: true },
  { id: 'frac2', name: '分数（約分あり）', off: true },
];

// ---------- 5分間の移り変わり ----------
const PHASES = [
  { to: 60,  gap: 2.6, size: [2, 3], kinds: { slime: 1 }, d: 0, kindsMax: 3, top: .1 },
  { to: 120, gap: 2.3, size: [3, 5], kinds: { slime: 5, mimic: 1 }, d: .25, kindsMax: 4, top: .2 },
  { to: 180, gap: 2.1, size: [3, 5], kinds: { slime: 4, mimic: 1, bird: 2, boar: 2 }, d: .5, kindsMax: 4, top: .2 },
  { to: 240, gap: 2.0, size: [3, 6], kinds: { slime: 3, mimic: 1, bird: 2, boar: 2, knight: 2 }, d: .72, kindsMax: 5, top: .2 },
  { to: 270, gap: 1.6, size: [3, 6], kinds: { slime: 3, mimic: 1, bird: 2, boar: 2, knight: 2 }, d: .85, kindsMax: 5, top: .34 },
  { to: 300, gap: 2.0, size: [3, 5], kinds: { slime: 3, bird: 2, boar: 2, knight: 2 }, d: 1, kindsMax: 5, top: .2 },
];
const phaseAt = t => PHASES.find(p => t < p.to) || PHASES[PHASES.length - 1];
const wpick = obj => { let s = 0; for (const k in obj) s += obj[k]; let r = Math.random() * s; for (const k in obj) { r -= obj[k]; if (r < 0) return k; } return Object.keys(obj)[0]; };
const COMBO_STEPS = [[50, 3], [25, 2], [10, 1.5], [0, 1]];
const mult = c => COMBO_STEPS.find(s => c >= s[0])[1];

// ---------- 効果音（仮：WebAudioで合成。過去作の音が届いたら SE の中身を差しかえる） ----------
let AC = null, master = null;
const BUF = {};
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); loadSnd(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
}
function loadSnd() {
  for (const k in SND) fetch(SND[k]).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(buf => { BUF[k] = buf; }).catch(() => {});
}
function play(k, rate = 1, vol = 1) {
  if (!AC || !BUF[k]) return false;
  const s = AC.createBufferSource(), gn = AC.createGain(); s.buffer = BUF[k]; s.playbackRate.value = rate; gn.gain.value = vol;
  s.connect(gn); gn.connect(master); s.start(); return true;
}
const bgm = new Audio(BGM_SRC); bgm.loop = true; bgm.volume = .32;
function music(on) { try { if (on) { bgm.play().catch(() => {}); } else bgm.pause(); } catch (e) {} }
function tone(type, f0, f1, dur, vol = .5, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
let noiseBuf = null;
function noise(dur, vol = .5, lp = 1800, delay = 0) {
  if (!AC) return; if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = lp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
}
const seLast = {};
const SE = {
  key: () => play('key', 1.15, .5) || tone('square', 900, 900, .03, .12),
  shot: () => play('shot', 1.1, .7) || tone('sine', 700, 1500, .15, .3),
  boom: () => play('boom', rnd(.9, 1.1), .8) || noise(.25, .55, 1400),
  chain: n => play('chain', Math.min(2, .9 + n * .06), .6) || tone('square', 500 + Math.min(n, 20) * 60, 900, .12, .18),
  miss: () => play('miss') || tone('square', 220, 140, .18, .3),
  combo: () => play('combo') || [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, .14, .3, i * .07)),
  level: () => play('level') || [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, .16, .3, i * .08)),
  hurt: () => play('hurt') || noise(.2, .5, 900),
  special: () => { play('special') || tone('sawtooth', 120, 1200, .9, .25); noise(1.2, .3, 3000, .5); },
  ok: () => play('ok'), start: () => play('start'),
  warn: () => [0, .35, .7].forEach(d => tone('square', 440, 440, .22, .25, d)),
  tick: () => tone('square', 1200, 1200, .06, .2),
  gem: () => tone('sine', 1500, 2200, .06, .1),
};
function se(k, ...a) { const now = performance.now(); if (seLast[k] && now - seLast[k] < 45) return; seLast[k] = now; try { SE[k](...a); } catch (e) {} }

// ---------- 状態 ----------
const cv = $('cv'), g = cv.getContext('2d');
const opt = { course: 'kuku', bg: 'day', start: 0, low: false };
let S = null;     // バトルの状態
let mode = 'start';

function newGame() {
  S = {
    t: opt.start, spawnT: 0, enemies: [], bullets: [], parts: [], rings: [], gems: [], texts: [], bolts: [], flashes: [], bub: 0, bubNg: 0,
    hp: 10, hpMax: 10, sp: 0, exp: 0, lv: 1, score: 0, combo: 0, comboT: 0, maxCombo: 0, maxChain: 0,
    kills: 0, correct: 0, tries: 0, atk: 1, input: '', castT: -9, circleT: -9, face: 1, inv: 0,
    hitstop: 0, shake: 0, flash: 0, white: 0, dark: 0, edge: 0, edgeC: '#ffd35a', lvT: -9,
    special: null, bossOut: false, warnT: -9, lastTick: 99, cast: 0, faceKey: 'face_normal', faceT: 0,
  };
  if (S.t >= 270) S.bossOut = false;
  setFace('face_normal');
}

// ---------- 敵を出す ----------
function activeAnswers() { const m = {}; for (const e of S.enemies) if (!e.dead) m[e.a] = (m[e.a] || 0) + 1; return m; }
function course() { return COURSES.find(c => c.id === opt.course); }
function newAnswer(d, avoid) {
  for (let i = 0; i < 20; i++) { const r = course().gen(d); if (r && !avoid[String(r.a)]) return r; }
  return course().gen(d);
}
function chooseAnswer(ph, d) {
  const act = activeAnswers(), keys = Object.keys(act);
  if (keys.length < 3 || (keys.length < ph.kindsMax && Math.random() < .45)) return newAnswer(d, act);
  const a = pick(keys); // 今いる答えの群れをふやす
  const r = course().gen(d); // 式のリストを作り直す
  for (let i = 0; i < 30; i++) { const c = course().gen(d); if (c && String(c.a) === a) return c; }
  return r;
}
function exprFor(a, d) { // 答えaの式を1つ（硬い敵の式がわりに使う）
  for (let i = 0; i < 40; i++) { const c = course().gen(d); if (c && String(c.a) === String(a)) return pick(c.ex); }
  return null;
}
function spawnGroup() {
  const ph = phaseAt(S.t), d = ph.d;
  const k = wpick(ph.kinds), def = EN[k];
  const n = Math.min(ri(ph.size[0], ph.size[1]), k === 'knight' ? 3 : 9);
  if (S.enemies.length + n > 34) return;
  const q = chooseAnswer(ph, d); if (!q) return;
  const ex = shuffle(q.ex.slice());
  const side = Math.random() < .5 ? -1 : 1; // 出現は必ず左右の画面の端から
  for (let i = 0; i < n; i++) {
    const e = mkEnemy(k, String(q.a), ex[i % ex.length]);
    // 群れは間をあけて、奥行きの帯いっぱいにばらす（端でかたまらないように）
    const gap = 36 + rnd(0, 22);
    e.x = side < 0 ? -24 - i * gap : W + 24 + i * gap; e.y = BT + (BB - BT) * ((i + rnd(.15, .85)) / n);
    S.enemies.push(e);
  }
}
let enemyId = 0;
function mkEnemy(k, a, q) {
  const def = EN[k];
  return { id: ++enemyId, k, a, q, x: 0, y: 0, hp: def.hp, hpMax: def.hp, ofs: ri(0, 999), fade: 1, kb: 0, kby: 0, white: 0, dead: false, flip: false, wob: rnd(0, 6.28) };
}
function spawnBoss() {
  const q = newAnswer(1, activeAnswers()); const e = mkEnemy('demon', String(q.a), pick(q.ex));
  e.x = Math.random() < .5 ? -40 : W + 40; e.y = (BT + BB) / 2; S.enemies.push(e);
}

// ---------- 入力 ----------
function flashKey(k) { const b = document.querySelector(`#keys button[data-k="${k}"]`); if (!b) return; b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 90); }
function press(k) {
  if (mode === 'story') { if (k === 'enter') storyNext(); return; }
  if (mode !== 'play') { if (mode === 'start' && k === 'enter') go(); return; }
  flashKey(k);
  audio();
  if (k === 'enter') return submit();
  if (k === 'back') { S.input = S.input.slice(0, -1); se('key'); return; }
  if (k === '/' || k === '.') return; // 小数・分数コースはつぎの試作
  if (S.input.length >= 5) return;
  S.input += k; se('key');
}
function submit() {
  if (!S.input || S.special) return;
  const v = String(parseInt(S.input, 10)); S.input = ''; S.tries++;
  const targets = S.enemies.filter(e => !e.dead && !e.lock && e.a === v && e.x > -10 && e.x < W + 10 && e.fade > .6);
  const ans = $('ansBox'); S.bub = .35;
  ans.classList.remove('ok', 'ng'); void ans.offsetWidth;
  if (!targets.length) { // ミス
    ans.classList.add('ng'); S.bubNg = .4; se('miss'); S.combo = 0; S.comboT = 0; setFace('face_damage', 1);
    return;
  }
  ans.classList.add('ok'); S.correct++;
  S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.comboT = 6;
  if (S.combo === 10 || S.combo === 25 || S.combo === 50) {
    se('combo'); S.edge = 1; S.edgeC = S.combo >= 50 ? '#ff5ad2' : S.combo >= 25 ? '#ff9a3c' : '#ffd35a';
    bigText(`${S.combo} COMBO`, W / 2, 120, S.edgeC, 34, 1.4); setFace('face_levelup', 1.6);
  }
  const cast = { id: ++S.cast, kills: 0 };
  S.castT = S.t; S.circleT = performance.now() / 1000; se('shot');
  let cx = 0; targets.forEach(e => cx += e.x); S.faceDir = cx / targets.length < WX ? -1 : 1;
  targets.forEach((e, i) => {
    const sx = WX + 20 * S.faceDir, sy = WY - 84;
    const ang = -Math.PI / 2 + rnd(-1.1, 1.1);
    S.bullets.push({ x: sx, y: sy, vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320, e, wait: i * .012, cast, life: 1.2 });
    e.lock = (e.lock || 0) + 1;
  });
}

// ---------- ダメージ・爆発・チェーン ----------
function hit(e, dmg, cast, depth) {
  if (e.dead) return;
  e.hp -= dmg; e.white = .12;
  addText(String(dmg), e.x + rnd(-4, 4), e.y - EN[e.k].h - 4, '#ffffff', 11, .6, -30);
  if (e.hp <= 0) return kill(e, cast, depth);
  // 硬い敵：式が変わる（同じ答えのまま別の式か、今いる別の答え）
  const act = Object.keys(activeAnswers()).filter(a => a !== e.a);
  const d = phaseAt(S.t).d;
  let q = null, a = e.a;
  if (act.length && Math.random() < .6) { a = pick(act); q = exprFor(a, d); }
  if (!q) { const r = newAnswer(d, {}); a = String(r.a); q = pick(r.ex); }
  e.a = a; e.q = q; e.kb = e.x < WX ? -40 : 40;
  burst(e.x, e.y - EN[e.k].h / 2, 6, ['#ffffff', '#e0b3ff']);
}
function kill(e, cast, depth) {
  const def = EN[e.k];
  e.dead = true; S.kills++; cast.kills++;
  S.maxChain = Math.max(S.maxChain, cast.kills);
  const m = mult(S.combo);
  S.score += Math.round(def.score * m) + (cast.kills >= 5 ? 20 * cast.kills : 0);
  S.sp = Math.min(100, S.sp + (S.special ? 0 : 3 + Math.min(depth, 6) * 2));
  S.hitstop = Math.min(.07, S.hitstop + .035);
  const cy = e.y - (def.fly || 0) - def.h * .45;
  burst(e.x, cy, opt.low ? 8 : 22, ['#ffd35a', '#ff9a3c', '#ffffff', '#ff6fa8']);
  shards(e.x, cy, opt.low ? 3 : 8);
  se('boom');
  S.rings.push({ x: e.x, y: e.y, t: 0, r: blastR(), c: chainColor(cast.kills) });
  S.flashes.push({ x: e.x, y: cy, t: 0, big: !!def.boss });
  S.gems.push({ x: e.x, y: e.y - 4, y0: e.y - 4, t: 0, vx: rnd(-30, 30), vy: -60 });
  if (cast.kills >= 2) {
    S.shake = Math.min(6, S.shake + .6 + cast.kills * .15);
    se('chain', cast.kills);
    const old = S.texts.find(t => t.cast === cast);
    if (old) { old.text = `CHAIN ×${cast.kills}`; old.t = 0; old.c = chainColor(cast.kills); old.size = Math.min(40, 22 + cast.kills); }
    else { const t = bigText(`CHAIN ×${cast.kills}`, e.x < 120 ? 120 : e.x > W - 120 ? W - 120 : e.x, Math.max(70, e.y - 100), chainColor(cast.kills), 24, 1.2); t.cast = cast; }
  } else S.shake = Math.min(6, S.shake + .8);
  if (def.boss) { S.shake = 8; S.white = .6; bigText('まおうを たおした', W / 2, 140, '#ffd35a', 30, 2); }
  // 爆風：まわりの敵を巻きこむ（少しおくれて連鎖）
  // 爆風：はじめは小さく、レベルで広がる（強化カードができたら「ばくふう拡大」に置きかえる）。威力は1で、硬い敵には何回か必要
  const R = blastR(), dmg = 1;
  if (!S.special) setTimeout(() => {
    if (!S || mode !== 'play') return;
    for (const o of S.enemies) {
      if (o.dead || o === e) continue;
      const dx = o.x - e.x, dy = (o.y - e.y) * 1.6;
      if (dx * dx + dy * dy < R * R) hit(o, dmg, cast, depth + 1);
    }
  }, 110);
}
const blastR = () => Math.min(40, 16 + (S.lv - 1) * 4);
const chainColor = n => n >= 20 ? `hsl(${(performance.now() / 4) % 360},100%,65%)` : n >= 10 ? '#ff5ad2' : n >= 5 ? '#ff9a3c' : '#ffe27a';

// ---------- 必殺技（ビーム） ----------
function trySpecial() {
  if (mode !== 'play' || S.sp < 100 || S.special) return;
  audio(); S.sp = 0; S.special = { t: 0, done: false, cast: { id: ++S.cast, kills: 0 } };
  S.circleT = performance.now() / 1000; S.castT = S.t; setFace('face_awaken', 2.6); se('special');
}
function updateSpecial(dt) {
  const sp = S.special; sp.t += dt;
  S.dark = Math.min(.6, sp.t / .3 * .6);
  if (sp.t > .6 && !sp.done) {
    sp.done = true;
    const list = S.enemies.filter(e => !e.dead && e.x > -10 && e.x < W + 10);
    list.forEach(e => setTimeout(() => { if (S && !e.dead) hit(e, 10, sp.cast, 0); }, Math.abs(e.x - WX) * 1.6));
    S.shake = 7;
  }
  if (sp.t > 1.7) { S.white = .9; S.dark = 0; S.special = null; }
}

// ---------- パーティクル ----------
const PMAX = () => opt.low ? 160 : 520;
function burst(x, y, n, cols) {
  for (let i = 0; i < n && S.parts.length < PMAX(); i++) {
    const a = rnd(0, 6.28), v = rnd(40, 170);
    S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(.35, .8), m: .8, c: pick(cols), s: ri(2, 3), g: 180 });
  }
}
function shards(x, y, n) {
  for (let i = 0; i < n && S.parts.length < PMAX(); i++) {
    const a = rnd(-3, -.1), v = rnd(80, 200);
    S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.5, 1), m: 1, c: '#5a4a3a', s: 2, g: 420 });
  }
}
function addText(text, x, y, c, size, life, vy = -20) { const t = { text, x, y, c, size, life, t: 0, vy }; S.texts.push(t); return t; }
function bigText(text, x, y, c, size, life) { const t = addText(text, x, y, c, size, life, 0); t.big = true; return t; }

// ---------- 顔 ----------
function setFace(k, dur = 0) { if (S) { S.faceKey = k; S.faceT = dur; } const img = $('faceImg'); if (img.dataset.k !== k) { img.src = IMG[k].src; img.dataset.k = k; } }

// ---------- 更新 ----------
function update(dt) {
  if (S.hitstop > 0) { S.hitstop -= dt; updateFx(dt); return; }
  if (S.special) { updateSpecial(dt); updateFx(dt); updateBullets(dt); return; }
  S.t += dt;
  if (S.t >= GAME_LEN) return endGame(true);
  // 出現
  const ph = phaseAt(S.t);
  if (S.t < 270 || S.bossOut) { S.spawnT -= dt; if (S.spawnT <= 0) { spawnGroup(); S.spawnT = ph.gap * rnd(.8, 1.2); } }
  if (S.t >= 270 && !S.bossOut) {
    if (S.warnT < 0) { S.warnT = 0; se('warn'); S.shake = 5; }
    S.warnT += dt; if (S.warnT > 2.4) { S.bossOut = true; spawnBoss(); }
  }
  // コンボの時間ぎれ
  if (S.combo > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  // ラスト10秒
  const left = Math.ceil(GAME_LEN - S.t); if (left <= 10 && left !== S.lastTick) { S.lastTick = left; se('tick'); }
  // 敵
  const es = S.enemies;
  for (const e of es) {
    if (e.dead) continue;
    const def = EN[e.k];
    if (e.fade < 1) e.fade = Math.min(1, e.fade + dt * 1.5);
    if (e.kb) { const s = Math.sign(e.kb) * Math.min(Math.abs(e.kb), 200 * dt); e.x += s; e.kb -= s; }
    const dx = WX - e.x, dy = WY - e.y, dist = Math.hypot(dx, dy * 2) || 1;
    if (dist > 18) { e.x += dx / dist * def.sp * dt; e.y += (dy / dist) * def.sp * dt * .5 * (Math.abs(dx) < 90 ? 1.6 : .4); }
    e.flip = e.x > WX;
    e.white = Math.max(0, e.white - dt);
  }
  // 敵どうしはなれる（式の重なりを減らす）
  for (let i = 0; i < es.length; i++) {
    const a = es[i]; if (a.dead) continue;
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]; if (b.dead) continue;
      const ddx = b.x - a.x, ddy = (b.y - a.y) * 1.8, d2 = ddx * ddx + ddy * ddy, min = 26;
      if (d2 < min * min && d2 > .01) { const d = Math.sqrt(d2), p = (min - d) / d * .5 * Math.min(1, dt * 8); a.x -= ddx * p; b.x += ddx * p; a.y -= ddy * p * .3; b.y += ddy * p * .3; }
    }
  }
  for (const e of es) if (!e.dead) e.y = Math.max(BT, Math.min(BB, e.y));
  // 魔女にふれる
  S.inv = Math.max(0, S.inv - dt);
  for (const e of es) {
    if (e.dead || e.fade < 1) continue;
    const def = EN[e.k];
    if (Math.abs(e.x - WX) < 16 + def.w * .25 && Math.abs(e.y - WY) < 16 && !def.fly || def.fly && Math.abs(e.x - WX) < 18 && Math.abs(e.y - WY) < 20) {
      e.kb = e.x < WX ? -70 : 70;
      if (S.inv <= 0) {
        S.hp -= def.dmg; S.inv = 1; S.flash = .5; S.shake = 5; se('hurt'); setFace('face_damage', 1.2);
        if (S.hp <= 0) { S.hp = 0; return endGame(false); }
      }
    }
  }
  S.enemies = es.filter(e => !e.dead);
  // 経験値ジェム
  for (const gm of S.gems) {
    gm.t += dt;
    if (gm.t < .45) { gm.x += gm.vx * dt; gm.y += gm.vy * dt; gm.vy += 260 * dt; if (gm.y > gm.y0) gm.y = gm.y0; }
    else { const tx = WX, ty = WY - 50, ddx = tx - gm.x, ddy = ty - gm.y, d = Math.hypot(ddx, ddy) || 1, v = 120 + (gm.t - .45) * 700; gm.x += ddx / d * Math.min(d, v * dt); gm.y += ddy / d * Math.min(d, v * dt); if (d < 6) { gm.got = true; gainExp(); } }
  }
  S.gems = S.gems.filter(gm => !gm.got);
  updateBullets(dt);
  updateFx(dt);
  if (S.faceT > 0) { S.faceT -= dt; if (S.faceT <= 0) setFace('face_normal'); }
}
function gainExp() {
  S.exp++; se('gem');
  const need = 4 + S.lv * 2;
  if (S.exp >= need) { S.exp -= need; S.lv++; S.lvT = S.t; se('level'); bigText('LEVEL UP', WX, WY - 130, '#8ae8ff', 26, 1.4); setFace('face_levelup', 1.4); }
}
function updateBullets(dt) {
  for (const b of S.bullets) {
    if (b.wait > 0) { b.wait -= dt; continue; }
    b.life -= dt;
    const e = b.e, tx = e.x, ty = e.y - (EN[e.k].fly || 0) - EN[e.k].h * .5;
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
    const sp = Math.hypot(b.vx, b.vy), want = Math.min(1400, sp + 3000 * dt);
    b.vx += (dx / d * want - b.vx) * Math.min(1, dt * 14); b.vy += (dy / d * want - b.vy) * Math.min(1, dt * 14);
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (!opt.low && S.parts.length < PMAX()) S.parts.push({ x: b.x, y: b.y, vx: rnd(-10, 10), vy: rnd(-10, 10), l: .25, m: .25, c: '#e0b3ff', s: 2, g: 0 });
    if (e.dead) { b.gone = true; continue; }
    if (d < 12 || b.life <= 0) { b.gone = true; e.lock = Math.max(0, (e.lock || 1) - 1); hit(e, Math.max(1, Math.floor(S.atk * mult(S.combo))), b.cast, 0); }
  }
  S.bullets = S.bullets.filter(b => !b.gone);
}
function updateFx(dt) {
  for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.l -= dt; }
  S.parts = S.parts.filter(p => p.l > 0);
  for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < .45);
  for (const f of S.flashes) f.t += dt; S.flashes = S.flashes.filter(f => f.t < .3);
  S.bub = Math.max(0, S.bub - dt); S.bubNg = Math.max(0, S.bubNg - dt);
  for (const t of S.texts) { t.t += dt; t.y += t.vy * dt; } S.texts = S.texts.filter(t => t.t < t.life);
  S.shake = Math.max(0, S.shake - dt * 14); S.flash = Math.max(0, S.flash - dt * 1.6);
  S.white = Math.max(0, S.white - dt * 1.4); S.edge = Math.max(0, S.edge - dt * .8);
  if (!S.special) S.dark = Math.max(0, S.dark - dt * 2);
}

// ---------- 描画 ----------
function drawSprite(img, def, frame, x, y, flip, alpha = 1, white = 0) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.globalAlpha = alpha;
  g.drawImage(img, frame * def.w, 0, def.w, def.h, -Math.round(def.w / 2), -def.h, def.w, def.h);
  if (white > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * Math.min(1, white * 8); g.drawImage(img, frame * def.w, 0, def.w, def.h, -Math.round(def.w / 2), -def.h, def.w, def.h); }
  g.restore();
}
function shadow(x, y, w, k = 1) {
  const s = SHADOW[opt.bg]; g.fillStyle = `rgba(${s.c},${s.a * k})`;
  g.beginPath(); g.ellipse(x + s.dx, y, w / 2 * s.sx * (.6 + .4 * k), w / 7 * (.6 + .4 * k), 0, 0, 6.29); g.fill();
}
function drawCircle(now) {
  const e = now - S.circleT, IN = .45, HOLD = .75, END = HOLD + .6; if (e > END) return;
  const ease = x => 1 - Math.pow(1 - x, 3);
  let s, a; if (e < IN) { s = ease(e / IN); a = e / IN; } else if (e < HOLD) { s = 1; a = 1; } else { const k = (e - HOLD) / .6; s = 1 + .15 * k; a = 1 - k; }
  const R = (S.special ? 70 : 44) * s;
  g.save(); g.translate(WX, WY); g.scale(1, .38); g.rotate(e * 1.2); g.imageSmoothingEnabled = true;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, a) * .55; g.save(); g.rotate(-e * 2.6); g.drawImage(IMG.ring5, -R * 1.45, -R * 1.45, R * 2.9, R * 2.9); g.restore();
  g.globalAlpha = Math.max(0, a) * (.5 + .3 * Math.sin(e * 10));
  g.drawImage(IMG.moon, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.max(0, a); g.drawImage(IMG.moon, -R, -R, R * 2, R * 2);
  g.restore(); g.imageSmoothingEnabled = false;
  if (e < HOLD && S.parts.length < PMAX() && Math.random() < (opt.low ? .2 : .6)) { const an = rnd(0, 6.28), r = rnd(0, R); S.parts.push({ x: WX + Math.cos(an) * r, y: WY + Math.sin(an) * r * .38, vx: 0, vy: rnd(-90, -50), l: .9, m: .9, c: '#c77dff', s: 2, g: 0 }); }
}
function plates(list) {
  g.font = '800 12px MPR, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ps = [];
  for (const e of list) {
    if (e.x < -10 || e.x > W + 10) continue;
    const def = EN[e.k], tw = Math.ceil(g.measureText(e.q).width) + 10, h = def.hpMax > 1 ? 20 : 16;
    ps.push({ e, x: Math.round(e.x - tw / 2), y: Math.round(e.y - (def.fly || 0) - def.h - h - 2), w: tw, h, boss: def.boss });
  }
  // 重なったときにずらす順番は、出てきた順（古い敵が先）で固定する。
  // 足元のyの順にすると、ほぼ同じ高さの2体の順番が毎フレーム入れかわり、式がちらつく
  ps.sort((a, b) => a.e.id - b.e.id);
  const placed = [];
  for (const p of ps) {
    for (let n = 0, moved = true; moved && n < 24; n++) { moved = false; for (const q of placed) if (p.x < q.x + q.w + 2 && p.x + p.w + 2 > q.x && p.y < q.y + q.h + 2 && p.y + p.h + 2 > q.y) { p.y = q.y - p.h - 2; moved = true; } }
    p.y = Math.max(30, p.y); placed.push(p);
  }
  for (const p of placed) p.x = Math.max(2, Math.min(W - p.w - 2, p.x)); // 画面から切れないように
  for (const p of placed) {
    g.globalAlpha = p.e.fade;
    g.fillStyle = 'rgba(20,14,32,.9)'; g.fillRect(p.x, p.y, p.w, p.h);
    if (p.e.lock) { g.fillStyle = 'rgba(255,211,90,.9)'; g.fillRect(p.x, p.y, p.w, p.h); }
    g.strokeStyle = p.boss || p.e.lock ? '#ffd35a' : '#e0b3ff'; g.lineWidth = 1; g.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
    g.fillStyle = p.e.lock ? '#2a1a00' : '#fff'; g.fillText(p.e.q, p.x + p.w / 2, p.y + 8.5);
    if (p.e.hpMax > 1) { // のこりHPの目もり
      const n = p.e.hpMax, bw = Math.min(6, (p.w - 8) / n - 1), sx = p.x + p.w / 2 - (n * (bw + 1) - 1) / 2;
      for (let i = 0; i < n; i++) { g.fillStyle = i < p.e.hp ? '#ff6f7d' : '#4a3f66'; g.fillRect(sx + i * (bw + 1), p.y + p.h - 4, bw, 2); }
    }
  }
  g.globalAlpha = 1;
}
function text(t, x, y, size, c, a = 1, fancy = false) {
  g.globalAlpha = a; g.font = `800 ${size}px MPR, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (fancy) {
    g.lineJoin = 'round'; g.lineWidth = size / 3.2; g.strokeStyle = '#2a0f4a'; g.strokeText(t, x, y);
    g.lineWidth = size / 8; g.strokeStyle = '#ffffff'; g.strokeText(t, x, y);
    const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, c); gr.addColorStop(1, '#b03a8a');
    g.fillStyle = gr; g.fillText(t, x, y);
  } else { g.lineWidth = Math.max(2, size / 6); g.strokeStyle = '#1b1030'; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
  g.globalAlpha = 1;
}
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bubble() { // 魔女の頭上に、入力中の答え
  const txt = S.input || '', size = 22; g.font = `800 ${size}px MPR, sans-serif`;
  const w = Math.max(64, Math.ceil(g.measureText(txt).width) + 28), h = 32, sx = S.bubNg ? Math.sin(S.bubNg * 60) * 5 : 0;
  const x = Math.round(WX - w / 2 + sx), y = WY - 150;
  rrect(x, y, w, h, 10); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#4a2c7a'); gr.addColorStop(1, '#1e1238');
  g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = S.bubNg ? '#ff5a6a' : S.bub ? '#ffe9a0' : '#c99a3a'; g.stroke();
  g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(WX - 6 + sx, y + h); g.lineTo(WX + 6 + sx, y + h); g.lineTo(WX + sx, y + h + 7); g.fill();
  if (S.bub) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = S.bub * 2; rrect(x - 3, y - 3, w + 6, h + 6, 12); g.strokeStyle = '#ffd35a'; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (txt) text(txt, WX + sx, y + h / 2 + 1, size, '#ffffff');
  else { g.font = '800 12px MPR, sans-serif'; g.fillStyle = '#b9a6dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('こたえ', WX, y + h / 2 + 1); }
}
function render() {
  g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
  const sh = S.shake, ox = sh ? rnd(-sh, sh) : 0, oy = sh ? rnd(-sh, sh) : 0;
  g.translate(ox, oy);
  const bg = IMG['bg_' + opt.bg];
  g.imageSmoothingEnabled = true; g.drawImage(bg, (W - 683) / 2 - 8, -8, 683 + 16, H + 16); g.imageSmoothingEnabled = false;
  const now = performance.now() / 1000, ms = performance.now();
  if (S.dark > 0) { g.fillStyle = `rgba(10,5,25,${S.dark})`; g.fillRect(-10, -10, W + 20, H + 20); }
  if (opt.bg === 'night') { // 魔女のまわりをほんのり明るく
    g.save(); g.translate(WX, WY - 10); g.scale(1, .55); const gr = g.createRadialGradient(0, 0, 4, 0, 0, 90);
    gr.addColorStop(0, 'rgba(255,230,190,.28)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.globalCompositeOperation = 'lighter'; g.fillRect(-90, -90, 180, 180); g.restore();
  }
  drawCircle(now);
  if (S.sp >= 100 && !S.special && S.parts.length < PMAX() && Math.random() < .5) S.parts.push({ x: WX + rnd(-22, 22), y: WY - rnd(0, 20), vx: 0, vy: rnd(-70, -40), l: .9, m: .9, c: pick(['#ffd35a', '#e0b3ff']), s: 2, g: 0 });
  // 影
  shadow(WX, WY, 34);
  for (const e of S.enemies) {
    const def = EN[e.k], fr = Math.floor((ms + e.ofs) / def.ms) % def.n, j = def.jump ? def.jump[fr] : 0;
    const k = def.fly ? .55 : Math.max(.35, 1 - j / 26);
    if (e.x > -40 && e.x < W + 40) { g.globalAlpha = e.fade; shadow(e.x, e.y, def.shw * (def.fly ? .8 : 1), k); g.globalAlpha = 1; }
  }
  // 爆風のリング（地面）
  // ねらった敵の足元に、爆風の範囲の輪（巻きこめる敵が分かる）
  g.setLineDash([4, 3]); g.lineDashOffset = -ms / 40;
  for (const e of S.enemies) {
    if (!e.lock) continue; const R = blastR();
    g.globalAlpha = .9; g.strokeStyle = '#ffd35a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y, R, R / 1.6, 0, 0, 6.29); g.stroke();
    g.globalAlpha = .16; g.fillStyle = '#ffd35a'; g.fill();
  }
  g.setLineDash([]); g.globalAlpha = 1;
  for (const r of S.rings) {
    const k = Math.min(1, r.t / .08), a = 1 - Math.max(0, (r.t - .08) / .37), R = r.r * (.4 + .6 * k);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .28 * a; g.fillStyle = r.c; g.beginPath(); g.ellipse(r.x, r.y, R, R / 1.6, 0, 0, 6.29); g.fill();
    g.globalAlpha = a; g.strokeStyle = r.c; g.lineWidth = 2.5; g.stroke();
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
  // キャラ（下にいるほど手前）
  const objs = S.enemies.map(e => ({ y: e.y, e }));
  objs.push({ y: WY + .1, witch: true });
  objs.sort((a, b) => a.y - b.y);
  for (const o of objs) {
    if (o.witch) {
      const casting = S.t - S.castT < .5 || S.special;
      const blink = S.inv > 0 && Math.floor(S.inv * 12) % 2 === 0;
      const fr = Math.floor(ms / WITCH.ms) % WITCH.n;
      drawSprite(casting ? IMG.witch_cast : IMG.witch_idle, WITCH, fr, WX, WY, (S.faceDir || 1) < 0, blink ? .35 : 1);
      continue;
    }
    const e = o.e, def = EN[e.k]; if (e.x < -40 || e.x > W + 40) continue;
    const fr = Math.floor((ms + e.ofs) / def.ms) % def.n;
    const fy = def.fly ? def.fly + Math.sin(now * 4 + e.wob) * 3 : 0;
    drawSprite(IMG[e.k], def, fr, e.x, e.y - fy, e.flip, e.fade, e.white);
  }
  // 爆発の閃光とヒットの星
  g.globalCompositeOperation = 'lighter';
  for (const f of S.flashes) {
    const k = f.t / .3, R = (f.big ? 60 : 26) * (.5 + k), gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    gr.addColorStop(0, `rgba(255,255,230,${1 - k})`); gr.addColorStop(.4, `rgba(255,170,60,${.7 * (1 - k)})`); gr.addColorStop(1, 'rgba(255,80,160,0)');
    g.fillStyle = gr; g.fillRect(f.x - R, f.y - R, R * 2, R * 2);
  }
  g.globalCompositeOperation = 'source-over';
  for (const f of S.flashes) {
    const k = f.t / .3, sz = (f.big ? 56 : 30) * (.6 + .5 * Math.min(1, k * 3));
    g.globalAlpha = 1 - k; g.imageSmoothingEnabled = true; g.drawImage(IMG.ui_hit, f.x - sz / 2, f.y - sz / 2, sz, sz); g.imageSmoothingEnabled = false;
  }
  g.globalAlpha = 1;
  // ジェム
  for (const gm of S.gems) g.drawImage(IMG.gem, Math.round(gm.x - 6), Math.round(gm.y - 12), 12, 12.5);
  // 光弾
  g.globalCompositeOperation = 'lighter';
  for (const b of S.bullets) {
    if (b.wait > 0) continue;
    const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, 11); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,150,255,.8)'); gr.addColorStop(1, 'rgba(140,60,255,0)');
    g.fillStyle = gr; g.fillRect(b.x - 11, b.y - 11, 22, 22);
    g.fillStyle = '#fff'; g.fillRect(b.x - 6, b.y - .5, 12, 1); g.fillRect(b.x - .5, b.y - 6, 1, 12);
  }
  g.globalCompositeOperation = 'source-over';
  for (const p of S.parts) { g.globalAlpha = Math.min(1, p.l / p.m * 1.5); g.fillStyle = p.c; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  g.globalAlpha = 1;
  // レベルアップの光の柱
  const lv = S.t - S.lvT; if (lv < .8) { const a = 1 - lv / .8; const gr = g.createLinearGradient(WX - 24, 0, WX + 24, 0); gr.addColorStop(0, 'rgba(138,232,255,0)'); gr.addColorStop(.5, `rgba(200,245,255,${.6 * a})`); gr.addColorStop(1, 'rgba(138,232,255,0)'); g.fillStyle = gr; g.fillRect(WX - 24, 0, 48, WY); }
  // 必殺技のビーム
  if (S.special) {
    const t = S.special.t, by = WY - 70;
    g.globalCompositeOperation = 'lighter';
    if (t < .6) { // ためる：杖の先に光が集まる
      const r = 6 + t * 30, gr = g.createRadialGradient(WX, by, 0, WX, by, r * 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(220,140,255,.8)'); gr.addColorStop(1, 'rgba(120,40,255,0)');
      g.fillStyle = gr; g.fillRect(WX - r * 2, by - r * 2, r * 4, r * 4);
      if (S.parts.length < PMAX()) for (let i = 0; i < 3; i++) { const an = rnd(0, 6.28), d = rnd(40, 90); S.parts.push({ x: WX + Math.cos(an) * d, y: by + Math.sin(an) * d, vx: -Math.cos(an) * d * 2.2, vy: -Math.sin(an) * d * 2.2, l: .4, m: .4, c: pick(['#ffffff', '#e0b3ff', '#ffd35a']), s: 2, g: 0 }); }
    } else { // ビーム
      const k = Math.min(1, (t - .6) / .3), len = (W / 2 + 40) * k, a = t > 1.4 ? Math.max(0, 1 - (t - 1.4) / .3) : 1, hh = 30 + Math.sin(t * 50) * 3;
      const gr = g.createLinearGradient(0, by - hh, 0, by + hh);
      gr.addColorStop(0, 'rgba(120,40,255,0)'); gr.addColorStop(.25, `rgba(170,80,255,${.55 * a})`); gr.addColorStop(.42, `rgba(255,170,255,${.9 * a})`);
      gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(.58, `rgba(255,170,255,${.9 * a})`); gr.addColorStop(.75, `rgba(170,80,255,${.55 * a})`); gr.addColorStop(1, 'rgba(120,40,255,0)');
      g.fillStyle = gr; g.fillRect(WX - len, by - hh, len * 2, hh * 2);
      g.fillStyle = `rgba(255,255,255,${.5 * a})`; for (let i = 0; i < 6; i++) { const yy = by + rnd(-hh * .6, hh * .6); g.fillRect(WX - len, yy, len * 2, 1); }
      const r = 34, gr2 = g.createRadialGradient(WX, by, 0, WX, by, r); gr2.addColorStop(0, `rgba(255,255,255,${a})`); gr2.addColorStop(1, 'rgba(200,120,255,0)'); g.fillStyle = gr2; g.fillRect(WX - r, by - r, r * 2, r * 2);
      if (S.parts.length < PMAX()) for (let i = 0; i < 4; i++) S.parts.push({ x: WX + rnd(-len, len), y: by + rnd(-hh, hh), vx: rnd(-20, 20), vy: rnd(-80, 80), l: .5, m: .5, c: pick(['#ffffff', '#e0b3ff', '#ff9ad8']), s: 2, g: 0 });
    }
    g.globalCompositeOperation = 'source-over';
  }
  // 式プレート（いちばん上）
  plates(S.enemies);
  for (const t of S.texts) {
    const a = t.t > t.life - .3 ? (t.life - t.t) / .3 : 1, pop = t.big ? 1 + Math.max(0, .35 - t.t) * 1.2 : 1;
    text(t.text, t.x, t.y, Math.round(t.size * pop), t.c, a, t.big);
  }
  if (!S.special) bubble();
  g.setTransform(2, 0, 0, 2, 0, 0);
  // 画面のふち・赤・白
  if (S.edge > 0) {
    g.globalAlpha = S.edge; g.globalCompositeOperation = 'lighter';
    for (const [x, y, w, h, x0, y0, x1, y1] of [[0, 0, W, 40, 0, 0, 0, 40], [0, H - 40, W, 40, 0, H, 0, H - 40], [0, 0, 40, H, 0, 0, 40, 0], [W - 40, 0, 40, H, W, 0, W - 40, 0]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, S.edgeC); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  if (S.flash > 0) { g.fillStyle = `rgba(255,40,60,${S.flash * .45})`; g.fillRect(0, 0, W, H); }
  if (S.white > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, S.white)})`; g.fillRect(0, 0, W, H); }
  // WARNING
  if (S.warnT >= 0 && S.warnT < 2.4) {
    const a = Math.min(1, S.warnT * 4, (2.4 - S.warnT) * 4);
    g.fillStyle = `rgba(160,0,20,${.75 * a})`; g.fillRect(0, 122, W, 46);
    g.fillStyle = `rgba(255,210,0,${a})`; for (let x = -40 + (S.warnT * 120) % 40; x < W; x += 40) { g.fillRect(x, 122, 20, 4); g.fillRect(x + 10, 164, 20, 4); }
    if (Math.floor(S.warnT * 5) % 2 === 0) { text('WARNING', W / 2, 146, 30, '#ffe27a', a, true); g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(IMG.ui_warning, W / 2 - 130, 130, 32, 32); g.drawImage(IMG.ui_warning, W / 2 + 98, 130, 32, 32); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
  }
  // ラスト10秒
  const left = GAME_LEN - S.t;
  if (left <= 10 && left > 0) { const n = Math.ceil(left), f = left - Math.floor(left); text(String(n), W / 2, 110, Math.round(44 + f * 24), '#ffe9a0', .4 + f * .6, true); }
}

// ---------- 画面のUI（上・下の帯） ----------
let uiCache = {};
function setUI(id, v, prop = 'textContent') { const key = id + prop; if (uiCache[key] === v) return; uiCache[key] = v; if (prop === 'width') $(id).style.width = v; else $(id)[prop] = v; }
function ui() {
  const left = Math.max(0, Math.ceil(GAME_LEN - S.t));
  setUI('vTime', `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
  setUI('vScore', String(S.score)); setUI('vCombo', S.combo ? `${S.combo}（×${mult(S.combo)}）` : '0'); setUI('vLv', String(S.lv));
  setUI('gHP', `${S.hp / S.hpMax * 100}%`, 'width'); setUI('tHP', `${S.hp}/${S.hpMax}`);
  $('gHP').classList.toggle('low', S.hp <= 3);
  setUI('gSP', `${S.sp}%`, 'width'); setUI('tSP', S.sp >= 100 ? 'MAX' : `${Math.floor(S.sp)}%`);
  const need = 4 + S.lv * 2; setUI('gEX', `${S.exp / need * 100}%`, 'width'); setUI('tEX', `${S.exp}/${need}`);
  $('bSP').classList.toggle('full', S.sp >= 100);
  const ready = S.sp >= 100 && !S.special; $('sp').disabled = !ready; $('sp').classList.toggle('ready', ready);
  setUI('ansV', S.input);
}

// ---------- 画面の切りかえ ----------
// ---------- おはなし ----------
const STORY = [
  { who: '王さま', img: 'king_sad', t: 'まじょどの、たのむ！\nけいさんの まものが、おうこくに せめてくるのじゃ……' },
  { who: 'まじょ', img: 'witch_normal', t: 'えー……めんどくさい' },
  { who: '王さま', img: 'king_sad', t: 'おれいに、おかしを 1ねんぶん だすぞ！' },
  { who: 'まじょ', img: 'witch_levelup', t: '……5ふんだけね' },
];
let storyPage = 0, storyAfter = null;
const seen = () => { try { return localStorage.getItem('km_story') === '1'; } catch (e) { return true; } };
function showStory(after) {
  audio(); storyAfter = after; storyPage = 0; mode = 'story';
  $('start').classList.remove('show'); $('story').classList.add('show'); $('storyBg').src = IMG.bg_day.src; drawStory();
}
function drawStory() {
  const p = STORY[storyPage];
  $('who').textContent = p.who; $('line').innerHTML = p.t.replace(/\n/g, '<br>'); $('portrait').src = IMG[p.img].src;
  $('pageNo').textContent = `${storyPage + 1} / ${STORY.length}`;
  $('nextBtn').textContent = storyPage === STORY.length - 1 ? 'バトルへ（Enter）' : 'つぎへ（Enter）';
}
function storyNext() { se('ok'); if (++storyPage >= STORY.length) return storyEnd(); drawStory(); }
function storyEnd() {
  try { localStorage.setItem('km_story', '1'); } catch (e) {}
  $('story').classList.remove('show');
  if (storyAfter === 'battle') startGame(); else toStart();
}
function go() { if (!seen()) showStory('battle'); else startGame(); }

function startGame() {
  audio(); newGame(); uiCache = {}; mode = 'play'; se('start'); bgm.currentTime = 0; music(true);
  $('start').classList.remove('show'); $('end').classList.remove('show'); $('pause').classList.remove('show');
  for (let i = 0; i < 2; i++) spawnGroup();
  S.enemies.forEach(e => { if (e.x < 0) e.x = Math.min(e.x + 40, -12); else e.x = Math.max(e.x - 40, W + 12); }); // 画面のすぐ外から
}
function endGame(clear) {
  mode = 'end'; music(false);
  if (clear) S.score += S.hp * 300;
  $('endTitle').textContent = clear ? 'クリア' : 'ゲームオーバー';
  const rows = [['スコア', S.score], ['たおした数', S.kills], ['最大コンボ', S.maxCombo], ['最大チェーン', S.maxChain],
    ['正解数（正答率）', `${S.correct}（${S.tries ? Math.round(S.correct / S.tries * 100) : 0}%）`], ['レベル', S.lv], ['生存時間', `${Math.floor(Math.min(S.t, 300) / 60)}:${String(Math.floor(Math.min(S.t, 300) % 60)).padStart(2, '0')}`]];
  $('stats').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  $('end').classList.add('show');
}
function pause(on) {
  if (on && mode === 'play') { mode = 'pause'; music(false); $('pause').classList.add('show'); }
  else if (!on && mode === 'pause') { mode = 'play'; music(true); $('pause').classList.remove('show'); }
}
function toStart() { mode = 'start'; music(false); $('story').classList.remove('show'); $('pause').classList.remove('show'); $('end').classList.remove('show'); $('start').classList.add('show'); }

// ---------- イベント ----------
function fit() {
  const s = Math.min(innerWidth / 1366, innerHeight / 768), app = $('app');
  app.style.transform = `scale(${s})`; app.style.left = `${(innerWidth - 1366 * s) / 2}px`; app.style.top = `${(innerHeight - 768 * s) / 2}px`;
}
addEventListener('resize', fit); fit();
addEventListener('keydown', ev => {
  const k = ev.key;
  if (/^[0-9]$/.test(k)) press(k);
  else if (k === 'Backspace' || k === 'Delete') press('back');
  else if (k === 'Enter') press('enter');
  else if (k === ' ') trySpecial();
  else if (k === '/' || k === '.') press(k);
  else if (k === 'Escape') { if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); else if (mode === 'story') storyEnd(); }
  else return;
  ev.preventDefault();
});
document.querySelectorAll('#keys button').forEach(b => b.addEventListener('pointerdown', ev => { ev.preventDefault(); press(b.dataset.k); }));
$('sp').addEventListener('pointerdown', ev => { ev.preventDefault(); trySpecial(); });
$('back').onclick = () => { if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); };
$('resume').onclick = () => pause(false);
$('quit').onclick = toStart; $('toStart').onclick = toStart; $('again').onclick = startGame;
$('goBtn').onclick = go;
$('storyBtn').onclick = () => showStory('start');
$('nextBtn').onclick = storyNext;
$('skip').onclick = () => { se('ok'); storyEnd(); };
const cb = $('courseBtns');
COURSES.forEach(c => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = c.name; b.dataset.c = c.id; b.disabled = !!c.off; cb.appendChild(b); });
document.querySelectorAll('[data-c],[data-bg],[data-st],[data-fx]').forEach(b => b.classList.add('opt'));
function sel(attr, key, val) { document.querySelectorAll(`[data-${attr}]`).forEach(b => b.classList.toggle('on', b.dataset[attr] === String(val))); }
document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { opt.course = b.dataset.c; sel('c', 'course', opt.course); });
document.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { opt.bg = b.dataset.bg; sel('bg', 'bg', opt.bg); });
document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { opt.start = +b.dataset.st; sel('st', 'start', opt.start); });
document.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { opt.low = b.dataset.fx === '1'; sel('fx', 'fx', opt.low ? 1 : 0); });
sel('c', 0, opt.course); sel('bg', 0, opt.bg); sel('st', 0, opt.start); sel('fx', 0, 0);
$('kSlash').disabled = true; $('kDot').disabled = true;
$('faceImg').src = IMG.face_normal.src;
$('icHP').src = IMG.ui_heart.src; $('icSP').src = IMG.ui_stamina.src; $('icEX').src = IMG.ui_gem.src; $('icSP2').src = IMG.ui_stamina.src;

// ---------- ループ ----------
let prev = performance.now();
newGame();
function loop(t) {
  const dt = Math.min(.05, (t - prev) / 1000); prev = t;
  if (mode === 'play') update(dt);
  if (S) { render(); ui(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__km = { get S() { return S; }, opt, press, trySpecial }; // 確認用
})();
