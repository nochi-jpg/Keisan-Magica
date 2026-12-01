// けいさんマギカ v0.6
// 論理解像度 523×384（フィールド）。キャンバスは2倍（1046×768）。ドット絵は等倍を2倍に拡大して描く。
// 主人公はアーネシ（左）、敵は右からだけ（タワーディフェンス）。WAVE1 60秒・WAVE2 90秒・WAVE3 150秒＝5分。
(() => {
'use strict';
const { COURSES, shuffle, pick, ri, rnd } = window.KM_Q;
const D = window.KM_D;
const W = 523, H = 384;
const WX = 62, WY = 244;              // アーネシの足元（手前寄り）
// 疑似3D（11/30）：見えないレーン8本。奥（上）のレーンほど小さく、レーンの間もせまい
const BT = 176, BB = 286, BY = 231;   // いちばん奥・いちばん手前・まん中のレーン（足元のy）
const GR = .5;                        // 地面にねかせた円のつぶれ方（魔法陣・ばくふう・宝箱の光）。ぜんぶこれでそろえる
const dsc = y => .7 + .5 * Math.max(0, Math.min(1, (y - BT) / (BB - BT)));   // 奥行きの大きさ：奥0.7倍〜手前1.2倍
const LANES = (() => { const w = [], n = 8; let s = 0; for (let i = 0; i < n - 1; i++) { const m = .7 + .5 * (i + .5) / (n - 1); w.push(m); s += m; } const out = [BT]; let y = BT; for (const m of w) { y += m / s * (BB - BT); out.push(Math.round(y * 10) / 10); } return out; })();
const psc = y => .85 + .2 * (dsc(y) - .7) / .5;   // 式プレート・数字：奥0.85倍〜手前1.05倍（読めるように小さくしすぎない）
const WAVE_END = [50, 125, 215], WAVE_START = [0, 50, 125], GAME_LEN = 215;   // WAVE1 50秒・WAVE2 75秒・WAVE3 90秒（11/30 5分→3分35秒）
const BOSS_AT = WAVE_END.map(t => t - 30);   // 各WAVEの残り30秒でボス
const CAM0 = { x: W / 2, y: 160, z: 1 }, CY = 160;
const NAME = 'アーネシ';
const $ = id => document.getElementById(id);

// ---------- 画像・音 ----------
const SRC = {
  witch_idle: '../assets/sprites/witch/witch_idle_hd.png', witch_cast: '../assets/sprites/witch/witch_cast_hd.png',
  witch_defeat: '../assets/sprites/witch/witch_defeat_hd.png',
  slime: '../assets/sprites/enemies/slime.png', bird: '../assets/sprites/enemies/bird.png',
  boar: '../assets/sprites/enemies/boar.png', mimic: '../assets/sprites/enemies/mimic.png',
  knight: '../assets/sprites/enemies/knight.png', demon: '../assets/sprites/enemies/demon.png',
  moon: '../assets/sprites/effects/moon.png', water: '../assets/sprites/effects/water.png', fire: '../assets/sprites/effects/fire.png', sun: '../assets/sprites/effects/sun.png',
  gem: '../assets/sprites/items/gem.png',
  bg_day: '../assets_licensed/backgrounds/bg_day.png', bg_evening: '../assets_licensed/backgrounds/bg_evening.png',
  bg_night: '../assets_licensed/backgrounds/bg_night.png', bg_house: '../assets/sprites/story/bg_house.jpg',
  fg_day: '../assets_licensed/backgrounds/fg_day.png', fg_evening: '../assets_licensed/backgrounds/fg_evening.png', fg_night: '../assets_licensed/backgrounds/fg_night.png',
  face_normal: '../assets/sprites/faces/face_normal.png', face_damage: '../assets/sprites/faces/face_damage.png',
  face_levelup: '../assets/sprites/faces/face_levelup.png', face_awaken: '../assets/sprites/faces/face_awaken.png',
  face_itemget: '../assets/sprites/faces/face_itemget.png', result_win: '../assets/sprites/faces/result_win.png', result_lose: '../assets/sprites/witch/result_lose.png', cutin_big: '../assets/sprites/faces/cutin_big.png',
  logo: '../assets/sprites/story/logo.png',
  arnesi_pout: '../assets/sprites/story/arnesi_pout.png', arnesi_happy: '../assets/sprites/story/arnesi_happy.png', arnesi_worry: '../assets/sprites/story/arnesi_worry.png',
  demon_smug: '../assets/sprites/story/demon_smug.png', demon_scared: '../assets/sprites/story/demon_scared.png', demon_happy: '../assets/sprites/story/demon_happy.png', demon_sad: '../assets/sprites/story/demon_sad.png',
  bg_throne: '../assets/sprites/story/bg_throne.jpg', bg_throne_evening: '../assets/sprites/story/bg_throne_evening.jpg', bg_road_evening: '../assets/sprites/story/bg_road_evening.jpg', bg_house_evening: '../assets/sprites/story/bg_house_evening.jpg',
  cg_sweets: '../assets/sprites/story/cg_sweets.jpg',
  king_normal: '../assets/sprites/story/king_normal.png', king_cry: '../assets/sprites/story/king_cry.png', king_laugh: '../assets/sprites/story/king_laugh.png', witch_normal: '../assets/sprites/story/witch_normal.png', witch_levelup: '../assets/sprites/story/witch_levelup.png',
  ui_heart: '../assets_licensed/ui/heart.png', ui_stamina: '../assets_licensed/ui/stamina.png', ui_gem: '../assets_licensed/ui/gem.png',
  ui_shield: '../assets_licensed/ui/shield.png', ui_trophy: '../assets_licensed/ui/trophy.png', ui_book: '../assets_licensed/ui/book.png', ui_new: '../assets_licensed/ui/new.png',
  ui_hit: '../assets_licensed/ui/hit.png', ui_warning: '../assets_licensed/ui/warning.png', chest: '../assets_licensed/ui/chest.png',
  u_power: '../assets/sprites/icons/u_power.png', u_blast: '../assets/sprites/icons/u_blast.png', u_special: '../assets/sprites/icons/u_special.png',
  b_chain: '../assets/sprites/icons/b_chain.png', b_pierce: '../assets/sprites/icons/b_pierce.png', b_crit: '../assets/sprites/icons/b_crit.png',
  b_gauge: '../assets/sprites/icons/b_gauge.png', b_keep: '../assets/sprites/icons/b_keep.png', b_maxhp: '../assets/sprites/icons/b_maxhp.png',
  b_regen: '../assets/sprites/icons/b_regen.png', b_meteor: '../assets/sprites/icons/b_meteor.png', b_thunder: '../assets/sprites/icons/b_thunder.png',
  b_heal: '../assets/sprites/icons/b_heal.png',
  k_add1: '../assets/sprites/icons/k_add1.png', k_add2: '../assets/sprites/icons/k_add2.png', k_kuku: '../assets/sprites/icons/k_kuku.png',
  k_mul21: '../assets/sprites/icons/k_mul21.png', k_div: '../assets/sprites/icons/k_div.png',
  k_mix: '../assets/sprites/icons/k_frac2.png',
};
const SND = {
  key: '../assets_licensed/se/menu.mp3', shot: '../assets_licensed/se/kira.mp3', boom: '../assets_licensed/se/fire.mp3',
  chain: '../assets_licensed/se/crit.mp3', miss: '../assets_licensed/se/cancel.mp3', combo: '../assets_licensed/se/combo.mp3',
  level: '../assets_licensed/se/statup.mp3', hurt: '../assets_licensed/se/hit.mp3', special: '../assets_licensed/se/thunder.mp3',
  ok: '../assets_licensed/se/ok.mp3', start: '../assets_licensed/se/start.mp3', wave: '../assets_licensed/se/money.mp3',
  chest: '../assets_licensed/se/chest.mp3', heal: '../assets_licensed/se/heart.mp3',
};
const BGM = {};   // 曲は ぜんぶ 内蔵音源（src/bgm.js）
const IMG = {};
for (const k in SRC) { IMG[k] = new Image(); IMG[k].src = SRC[k]; }

// ---------- 敵（HPは仕様v0.6の仮の数字） ----------
// w,h=1コマ, n=コマ数, ms=1コマの時間, sp=速さ(px/秒), shw=影の幅, jump=コマごとの跳ぶ高さ（tools/clean_jump_shadow.py）
const EN = {
  slime:  { w: 32, h: 40, n: 10, ms: 90,  hp: 1,  sp: 20, score: 10,   dmg: 1, shw: 26, jump: [0,0,3,9,16,12,3,0,0,0] },
  bird:   { w: 31, h: 48, n: 8,  ms: 80,  hp: 1,  sp: 28, score: 20,   dmg: 1, shw: 16, fly: 34 },
  boar:   { w: 69, h: 48, n: 12, ms: 70,  hp: 3,  sp: 24, score: 40,   dmg: 1, shw: 52 },
  mimic:  { w: 44, h: 52, n: 10, ms: 100, hp: 3,  sp: 15, score: 60,   dmg: 1, shw: 30, jump: [0,0,0,10,14,11,0,0,0,0] },
  knight: { w: 62, h: 72, n: 6,  ms: 140, hp: 6,  sp: 12, score: 60,   dmg: 2, shw: 36 },
  demon:  { w: 73, h: 80, n: 8,  ms: 130, hp: 60, sp: 8,  score: 2000, dmg: 3, shw: 48, boss: true },
};
const WITCH = { w: 64, h: 98, sw: 128, sh: 196, n: 4, ms: 200 };   // 画面の画素で0.9倍にした絵（tools/make_hd.py）
const SHADOW = { day: { c: '20,50,12', a: .40, sx: 1, dx: 0 }, evening: { c: '70,38,16', a: .40, sx: 1.25, dx: 3 }, night: { c: '14,22,70', a: .30, sx: 1, dx: 0 } };
const WAVES = [{ bg: 'day' }, { bg: 'evening' }, { bg: 'night' }];

// ---------- 強化（レベルアップ3種×3段階・宝箱9種は各1回） ----------
const ATK = [100, 150, 200, 300], BLAST = [28, 36, 46, 58], SPMUL = [1, 2.4, 4, 6];   // ばくふうは奥行きの大きさをかけた円（たて GR）
const UPS = [
  { id: 'power', name: 'いりょくアップ', icon: 'u_power', desc: l => `まほうの たまの ダメージが ${ATK[l]} → ${ATK[Math.min(3, l + 1)]}` },
  { id: 'blast', name: 'ばくふうアップ', icon: 'u_blast', desc: () => 'たおした てきの ばくふうが ひろがる。まわりを まきこもう' },
  { id: 'special', name: 'ひっさつわざきょうか', icon: 'u_special', desc: () => 'ゲージが たまりやすく、わざも つよくなる。いまの ゲージ ＋50%' },
];
const BOXES = [
  { id: 'chain', name: 'らいうんのくも', eff: 'チェーンレイ', icon: 'b_chain', desc: 'たおした てきから ちかくの てきに でんげき' },
  { id: 'pierce', name: 'でんせつの ゆみ', eff: 'かんつうだん', icon: 'b_pierce', desc: 'うしろの てきにも あたる（いりょくは はんぶん）' },
  { id: 'crit', name: 'ねらいのメガネ', eff: 'クリティカル', icon: 'b_crit', desc: 'ときどき ダメージ 3ばい' },
  { id: 'gauge', name: 'ドラゴンの うろこ', eff: 'ゲージブースト', icon: 'b_gauge', desc: 'ひっさつゲージが たまりやすい' },
  { id: 'keep', name: 'ふしぎなウォッチ', eff: 'コンボキープ', icon: 'b_keep', desc: 'コンボが きれにくい。ミスしても はんぶん のこる' },
  { id: 'maxhp', name: 'きょじんの ハート', eff: 'マックスHP', icon: 'b_maxhp', desc: 'さいだいの たいりょく＋5、ぜんぶ かいふく' },
  { id: 'regen', name: 'いのちの きのみ', eff: 'じどうかいふく', icon: 'b_regen', desc: '12びょうごとに たいりょく＋1' },
  { id: 'meteor', name: 'メテオのかけら', eff: 'メテオストームに チェンジ', icon: 'b_meteor', desc: 'ひっさつわざが メテオストームに なる（かたい てきに つよい）' },
  { id: 'thunder', name: 'かみなりぐも', eff: 'サンダーレインに チェンジ', icon: 'b_thunder', desc: 'ひっさつわざが サンダーレインに なる（ざこの むれに つよい）' },
];
const HEAL = { id: 'heal', name: 'あかい ポーション', eff: 'かいふく', icon: 'b_heal', desc: 'たいりょく＋5', repeat: true };
const SPK = {
  beam: { name: 'マジカルビーム', circle: 'moon', col: '#c77dff' },
  meteor: { name: 'メテオストーム', circle: 'fire', col: '#ff6a3a' },
  thunder: { name: 'サンダーレイン', circle: 'sun', col: '#ffd84a' },
};
const SP_DMG = [1, 1.25, 1.5, 1.9];   // 必殺技強化で威力も上がる
const BEAM_H = [30, 40, 50, 60], METEOR_N = [5, 7, 9, 12], METEOR_R = [40, 48, 56, 66], THUNDER_N = [3, 4, 5, 6];
const need = lv => 12 + lv * 7;   // 3分35秒で：3びょうに1回の子が WAVE3の はじめに Lv6、さいごに Lv8くらい
const MAX_LV = 10;

// ---------- 時間の流れ ----------
const PHASES = [
  { to: 25,  gap: 2.4, size: [2, 3], kinds: { slime: 1 }, d: 0, kindsMax: 3 },
  { to: 50,  gap: 2.2, size: [3, 4], kinds: { slime: 1 }, d: .15, kindsMax: 3 },
  { to: 88,  gap: 2.3, size: [3, 5], kinds: { slime: 4, bird: 2, boar: 1 }, d: .35, kindsMax: 4 },
  { to: 125, gap: 2.1, size: [3, 5], kinds: { slime: 3, bird: 2, boar: 2 }, d: .5, kindsMax: 4 },
  { to: 155, gap: 2.0, size: [3, 6], kinds: { slime: 3, bird: 2, boar: 2, knight: 2 }, d: .65, kindsMax: 5 },
  { to: 185, gap: 1.85, size: [4, 6], kinds: { slime: 3, bird: 2, boar: 3, knight: 2 }, d: .8, kindsMax: 5 },
  { to: 215, gap: 1.7, size: [4, 7], kinds: { slime: 3, bird: 3, boar: 3, knight: 3 }, d: .95, kindsMax: 5 },
];
const MIMIC_T = [32, 72, 108, 145, 178];   // 宝箱オバケが出る時間（1体ずつ）
const phaseAt = t => PHASES.find(p => t < p.to) || PHASES[PHASES.length - 1];
const wpick = obj => { let s = 0; for (const k in obj) s += obj[k]; let r = Math.random() * s; for (const k in obj) { r -= obj[k]; if (r < 0) return k; } return Object.keys(obj)[0]; };
const COMBO_STEPS = [[50, 3], [25, 2], [10, 1.5], [0, 1]];
const mult = c => COMBO_STEPS.find(s => c >= s[0])[1];
const waveOf = t => t < WAVE_END[0] ? 0 : t < WAVE_END[1] ? 1 : 2;

// ---------- 音 ----------
let AC = null, master = null;
const BUF = {};
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5 * vol.se / 7; master.connect(AC.destination); for (const k in SND) fetch(SND[k]).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(buf => { BUF[k] = buf; }).catch(() => {}); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
}
function play(k, rate = 1, vol = 1) {
  if (!AC || !BUF[k]) return false;
  const s = AC.createBufferSource(), gn = AC.createGain(); s.buffer = BUF[k]; s.playbackRate.value = rate; gn.gain.value = vol;
  s.connect(gn); gn.connect(master); s.start(); return true;
}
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
const bgmEl = {}; let bgmNow = null;
// たたかいの曲は 内蔵音源（src/bgm.js）。k が w0・w0b・w1… のとき。タイトルの曲は mp3
let bgmGain = null;
function music(k) {
  const synth = !!(k && window.KM_BGM && KM_BGM.SONGS[k]);
  if (bgmNow === k) { if (k && !synth && bgmEl[k].paused) bgmEl[k].play().catch(() => {}); return; }
  for (const n in bgmEl) bgmEl[n].pause();
  if (window.KM_BGM) KM_BGM.stop();
  bgmNow = k; if (!k) return;
  if (synth) { if (!AC) return; if (!bgmGain) { bgmGain = AC.createGain(); bgmGain.gain.value = .45 * vol.bgm / 7; bgmGain.connect(AC.destination); } KM_BGM.play(AC, bgmGain, k); return; }
  if (!bgmEl[k]) { bgmEl[k] = new Audio(BGM[k]); bgmEl[k].loop = true; bgmEl[k].volume = k === 'title' ? .28 : .32; }
  bgmEl[k].currentTime = 0; bgmEl[k].play().catch(() => {});
}
function musicPause(on) { if (bgmNow && window.KM_BGM && KM_BGM.SONGS[bgmNow]) { KM_BGM.pause(on); return; } if (bgmNow && bgmEl[bgmNow]) { if (on) bgmEl[bgmNow].pause(); else bgmEl[bgmNow].play().catch(() => {}); } }
const seLast = {};
const SE = {
  key: () => play('key', 1.15, .5) || tone('square', 900, 900, .03, .12),
  shot: () => play('shot', 1.1, .7) || tone('sine', 700, 1500, .15, .3),
  boom: () => play('boom', rnd(.9, 1.1), .8) || noise(.25, .55, 1400),
  chain: n => play('chain', Math.min(2, .9 + n * .06), .6) || tone('square', 500 + Math.min(n, 20) * 60, 900, .12, .18),
  miss: () => play('miss') || tone('square', 220, 140, .18, .3),
  combo: () => play('combo') || tone('triangle', 880, 1320, .2, .3),
  level: () => play('level') || tone('triangle', 523, 1046, .3, .3),
  hurt: () => play('hurt') || noise(.2, .5, 900),
  special: () => { play('special') || tone('sawtooth', 120, 1200, .9, .25); noise(1.2, .3, 3000, .5); },
  ok: () => play('ok') || tone('triangle', 880, 880, .08, .2), start: () => play('start'), wave: () => play('wave'),
  chest: () => play('chest') || tone('triangle', 660, 1320, .3, .3), heal: () => play('heal'),
  warn: () => [0, .35, .7].forEach(d => tone('square', 440, 440, .22, .25, d)),
  tick: () => tone('square', 1200, 1200, .06, .2), gem: () => tone('sine', 1500, 2200, .06, .1),
  zap: () => tone('sawtooth', 1800, 300, .12, .12), whoosh: () => noise(.4, .25, 2500),
  down: () => { tone('sawtooth', 400, 60, 1.2, .3); noise(.6, .3, 600); },
};
function se(k, ...a) { const now = performance.now(); if (seLast[k] && now - seLast[k] < 45) return; seLast[k] = now; try { SE[k](...a); } catch (e) {} }

// ---------- UIの動き：決まった位置に着くまで、マウスに反応しない（ことばポーカーと同じ工夫） ----------
function anim(el, cls, delay = 0) {
  if (!el) return;
  el.style.pointerEvents = 'none'; el.classList.remove('a-l', 'a-r', 'a-u', 'a-d', 'a-pop', 'a-flip');
  el.style.animationDelay = `${delay}s`; void el.offsetWidth; el.classList.add(cls);
  const done = () => { el.style.pointerEvents = ''; el.classList.remove(cls); el.style.animationDelay = ''; };
  el.addEventListener('animationend', done, { once: true });
  setTimeout(() => { if (el.style.pointerEvents === 'none') done(); }, (delay + 1.2) * 1000);   // 念のため
}
const animAll = (sel, cls, step = .06, base = 0) => document.querySelectorAll(sel).forEach((el, i) => anim(el, cls, base + i * step));

// ---------- 状態 ----------
const cv = $('cv'), g = cv.getContext('2d');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const params = new URLSearchParams(location.search);
const vol = { bgm: +store.get('km_vol_bgm', '7'), se: +store.get('km_vol_se', '7') };   // 0〜10
if (store.get('km_costume', '') === 'white') store.set('km_costume', 'sun');   // まえの セーブ（ゆきの ローブ）
const opt = { keepIn: store.get('km_keepin', '0') === '1', costume: store.get('km_costume', 'none'), course: store.get('km_course', 'kuku'), low: store.get('km_fx', '0') === '1', startWave: Math.max(0, Math.min(2, (+params.get('wave') || 1) - 1)), speed: Math.max(1, Math.min(8, +params.get('speed') || 1)) };   // ?wave=2・?speed=4 は確認用
let S = null, mode = 'title', enemyId = 0, pausedFrom = 'play';
opt.diff = store.get('km_diff', 'normal');
const DIFF = () => (S && S.tut) ? D.DIFFS[1] : (D.DIFFS.find(d => d.id === opt.diff) || D.DIFFS[1]);
const course = () => COURSES.find(c => c.id === opt.course);

function newGame(tut) {
  const t0 = tut ? 0 : WAVE_START[opt.startWave];
  S = {
    tut: !!tut, t: t0, wave: waveOf(t0), spawnT: 1.5, enemies: [], bullets: [], parts: [], rings: [], gems: [], texts: [], flashes: [], bolts: [], meteors: [], chests: [],
    hp: DIFF().php, hpMax: DIFF().php, sp: 0, exp: 0, lv: 1, score: 0, combo: 0, comboT: 0, maxCombo: 0, maxChain: 0,
    kills: 0, correct: 0, tries: 0, input: '', castT: -9, circleT: -9, circleK: 'moon', inv: 0,
    hitstop: 0, shake: 0, flash: 0, white: 0, dark: 0, edge: 0, edgeC: '#ffd35a', lvT: -9, bub: 0, bubNg: 0,
    special: null, dying: -1, warnT: -1, lastTick: 99, cast: 0, faceT: 0, regenT: 0,
    bgFrom: null, bgK: 1, cine: false, waits: [], pickQ: [], mimicI: MIMIC_T.findIndex(x => x >= t0),
    up: { power: 0, blast: 0, special: 0 }, box: {}, boxOrder: [], spKind: 'beam',
    bossI: BOSS_AT.findIndex(x => x >= t0), focus: null, barT: 0, dmgs: [], totalDmg: 0, maxHit: 0, recentA: {}, missW: 0, nomiss: false, talkT: 0, bossKills: [],
    cam: { ...CAM0 }, camQ: [], camCur: null,
  };
  if (S.mimicI < 0) S.mimicI = MIMIC_T.length;
  if (S.bossI < 0) S.bossI = BOSS_AT.length;
  setFace('face_normal'); renderItems();
}

// ---------- 時間待ち（ゲームの時計で進む。一時停止中は止まる） ----------
const wait = sec => new Promise(res => S.waits.push({ t: sec, res }));
function tickWaits(dt) { const ws = S.waits; S.waits = []; for (const w of ws) { w.t -= dt; if (w.t <= 0) w.res(); else S.waits.push(w); } }

// ---------- カメラ ----------
function camTo(x, y, z, dur) { S.camQ.push({ x, y, z, dur }); }
function camSet(x, y, z) { S.cam = { x, y, z }; S.camQ = []; S.camCur = null; }
function updateCam(dt) {
  if (!S.camCur && S.camQ.length) { const c = S.camQ.shift(); S.camCur = { ...c, fx: S.cam.x, fy: S.cam.y, fz: S.cam.z, t: 0 }; }
  const c = S.camCur; if (!c) return;
  c.t += dt; const k = c.dur ? Math.min(1, c.t / c.dur) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  S.cam.x = c.fx + (c.x - c.fx) * e; S.cam.y = c.fy + (c.y - c.fy) * e; S.cam.z = c.fz + (c.z - c.fz) * e;
  if (k >= 1) S.camCur = null;
}
function camClamp(c) { // 背景（x -206〜530・y -14〜400）の外を映さない
  const hw = W / 2 / c.z, top = CY / c.z, bot = (H - CY) / c.z;
  return { x: Math.max(-206 + hw, Math.min(530 - hw, c.x)), y: Math.max(-14 + top, Math.min(400 - bot, c.y)), z: c.z };
}
const camHome = dur => camTo(CAM0.x, CAM0.y, CAM0.z, dur);

// ---------- 敵を出す ----------
function activeAnswers() { const m = {}; for (const e of S.enemies) if (!e.dead) m[e.a] = (m[e.a] || 0) + 1; return m; }
// 問題の レベル：いまの WAVE と なんいど（チュートリアルは やさしいの WAVE1）
const qL = () => ({ w: !S || S.tut ? 0 : waveOf(S.t), diff: !S || S.tut ? 'easy' : opt.diff });
function newAnswer(d, avoid) { for (let i = 0; i < 20; i++) { const r = course().gen(qL()); if (r && !avoid[r.a]) return r; } return course().gen(qL()); }
function chooseAnswer(ph, d) {
  const act = activeAnswers(), keys = Object.keys(act);
  if (keys.length < 3 || (keys.length < ph.kindsMax && Math.random() < .45)) return newAnswer(d, act);
  const a = pick(keys);
  for (let i = 0; i < 250; i++) { const c = course().gen(qL()); if (c && c.a === a) return c; }
  return course().gen(qL());
}
function exprFor(a, d) { for (let i = 0; i < 250; i++) { const c = course().gen(qL()); if (c && c.a === a) return pick(c.ex); } return null; }
// 敵をつくる。o.v＝色（0〜2）、o.boss＝ボスのid、o.sc＝大きさ、o.hp＝体力を直接きめる（ぶんれつ・こイノシシ）
function mkEnemy(k, a, q, o = {}) {
  const def = EN[k], B = o.boss ? D.BOSSES[o.boss] : null, v = o.v || 0, V = !B && D.VARIANTS[k] ? D.VARIANTS[k][v] : null;
  let hp = o.hp || (B ? B.hp : V ? V.hp : def.hp * 100);
  if (hp > 100) hp = Math.round(hp * DIFF().hp);   // 1ぱつで たおせる スライムは そのまま
  return { id: ++enemyId, k, a, q, x: 0, y: 0, hp, hpMax: hp, ofs: ri(0, 999), kb: 0, white: 0, dead: false, lock: 0, wob: rnd(0, 6.28),
    v, boss: o.boss || null, f: B ? (o.f || 'none') : (V ? V.f : 'none'), sc: o.sc || (B ? B.scale : 1),
    spd: (B ? B.sp : (V && V.sp) || 1) * DIFF().spd, dmg: B ? (k === 'demon' ? 3 : D.BOSS_POOL[0].includes(o.boss) ? 1 : 2) : def.dmg * ((V && V.dmg) || 1), gems: B ? 10 : (V && V.gems) || 1,
    dash: !!(V && V.dash), zig: !!(B && B.zig), dive: B && B.dive ? { st: 'in', t: 0 } : null, split: o.split != null ? o.split : (B && B.split) || 0,
    air: 0, stun: 0, t: 0, y0: 0, small: !!o.small };
}
const esc = e => e.sc * dsc(e.y), eh = e => EN[e.k].h * esc(e), ew = e => EN[e.k].w * esc(e), efly = e => (EN[e.k].fly || 0) * esc(e) + (e.air || 0);
// 地面の円の中？（cx,cy をまん中に、横の半径 R・たて R×GR）
const inGround = (o, cx, cy, R) => { const dx = (o.x - cx) / R, dy = (o.y - cy) / (R * GR); return dx * dx + dy * dy < 1; };
function pickVar() { const r = D.VAR_RATE[S.wave], n = Math.random() * 100; return n < r[0] ? 0 : n < r[0] + r[1] ? 1 : 2; }
function spawnGroup(kind, n0) {
  const ph = phaseAt(S.t), d = ph.d, k = kind || wpick(ph.kinds);
  const n = n0 || Math.min(ri(ph.size[0], ph.size[1]), k === 'knight' ? 3 : 9);
  if (S.enemies.length + n > 34) return [];   // 敵の数の上限
  let q = chooseAnswer(ph, d), weak = null;
  if (!S.tut && (k === 'boar' || k === 'knight') && Math.random() < .35) {   // にがての しきは かたい 敵に（なにも 出さずに こっそり）
    const L = jget(missKey(), []); if (L.length) { weak = pick(L); const c = (() => { for (let i = 0; i < 250; i++) { const c = course().gen(qL()); if (c && c.a === weak.a) return c; } return null; })(); q = { a: weak.a, ex: c ? c.ex : [weak.q] }; }
  }
  if (!q) return [];
  const ex = shuffle(q.ex.filter(x => !weak || x !== weak.q)); if (weak) ex.unshift(weak.q);
  const out = [], span = Math.min(8, Math.max(2, Math.ceil(n * .6))), lane0 = ri(0, 8 - span);
  for (let i = 0; i < n; i++) {
    const e = mkEnemy(k, q.a, ex[i % ex.length], { v: S.tut ? 0 : pickVar() });
    e.x = W + 24 + i * (36 + rnd(0, 22)); e.y = LANES[lane0 + Math.floor(i * span / n)] + rnd(-1.5, 1.5);   // 右の端から、となりあうレーンに
    S.enemies.push(e); out.push(e);
  }
  return out;
}
function spawnBoss(w) {
  const id = pick(D.BOSS_POOL[w]), B = D.BOSSES[id], q = newAnswer(phaseAt(S.t).d, activeAnswers());
  const e = mkEnemy(B.base, q.a, pick(q.ex), { boss: id, f: B.f || 'none' });   // ボスは いつも おなじ こゆうの 色
  e.x = W - 110; e.y = BY; e.y0 = BY; S.enemies.push(e);
  if (B.leader) for (let i = 0; i < 5; i++) { // こイノシシを つれてくる
    const r = newAnswer(phaseAt(S.t).d, {}), c = mkEnemy('boar', r.a, pick(r.ex), { sc: .5, hp: 100 });
    c.x = e.x + 30 + i * 22; c.y = LANES[1 + i + (i > 2 ? 1 : 0)]; S.enemies.push(c);
  }
  return e;
}

// ---------- 入力 ----------
function flashKey(k) { const b = document.querySelector(`#keys button[data-k="${k}"]`); if (!b) return; b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 90); }
function press(k, auto) {
  if (mode === 'story') { if (k === 'enter') storyNext(); return; }
  if (mode === 'bstory') { if (k === 'enter') bTalkNext(); return; }
  if (mode === 'title') { if (k === 'enter') titleStart(); return; }
  if (mode === 'end' && $('costGet').classList.contains('show')) { if (k === 'enter') { se('ok'); costNext(); } return; }
  if (mode === 'course') { const n = +k; if (n >= 1 && n <= COURSES.length) chooseCourse(COURSES[n - 1].id); return; }
  if (mode === 'diff') { const n = +k; const ds = D.DIFFS.filter(d => d.id !== 'extreme' || diffOpen('extreme')); if (n >= 1 && n <= ds.length) chooseDiff(ds[n - 1].id); return; }
  if (mode === 'pick') return;   // けいさん中の うちまちがいで えらばれないように、カードは クリックだけ
  if (mode !== 'play') return;
  if (S.tut && !auto) { if (k === 'enter') tutNext(); return; }
  if (busy()) return;
  audio(); flashKey(k);
  if (k === 'enter') return submit();
  if (k === 'back') { S.input = S.input.slice(0, -1); se('key'); return; }
  const c = course();
  if (k === '/' && (!c.slash || S.input.includes('/') || !S.input)) return;
  if (k === '.' && (!c.dot || S.input.includes('.'))) return;
  if (S.input.length >= 6) return;
  S.input += k; se('key');
}
function busy() { return !!(S.special || S.cine || S.dying >= 0); }
// まちがえた しき（コースごとに さいご 20こ）。ミスの とき、いちばん まえの 敵の しきを のこす。せいかいを 2かい すると きえる
const missKey = () => 'km_miss_' + opt.course;
// どの しきを まちがえたか：がめんの こたえの なかで、いれた かずに いちばん ちかい もの（56 と 54、56 と 65 など）。
// ちかい ものが なければ（111 のような うちまちがい）のこさない。おなじ くらいなら まえの 敵
function missGuess(inp) {
  const v = +inp; if (!inp || isNaN(v)) return null; const rev = s => s.split('').reverse().join('');
  let best = null, bd = 1e9;
  for (const e of S.enemies) {
    if (e.dead || e.boss || !e.q || e.x > W || (e.air || 0) > 30) continue;
    const a = +e.a, d = rev(e.a) === inp && inp.length > 1 ? .5 : Math.abs(a - v);   // じゅんばんの いれかえも ちかい
    if (d > Math.max(2, a * .2)) continue;
    const sc = d + e.x / 1000; if (sc < bd) { bd = sc; best = e; }
  }
  return best;
}
function missAdd(inp) {
  if (S.tut) return; const e = missGuess(inp); if (!e) return;
  const L = jget(missKey(), []).filter(m => m.q !== e.q); L.push({ q: e.q, a: e.a, n: 2 }); jset(missKey(), L.slice(-20));
}
function missHit(qs) {
  if (S.tut) return; const L = jget(missKey(), []); if (!L.length) return; let ch = false;
  for (const m of L) if (qs.includes(m.q)) { m.n--; ch = true; }
  if (ch) jset(missKey(), L.filter(m => m.n > 0));
}
function submit() {
  if (!S.input || busy()) return;
  const inp = S.input, key = course().key(S.input); S.input = ''; S.tries++;
  const targets = key ? S.enemies.filter(e => !e.dead && !e.lock && e.a === key && e.x < W + 10 && (e.air || 0) <= 30) : [];
  const ans = $('ansBox');
  ans.classList.remove('ok', 'ng'); void ans.offsetWidth;
  const late = key && !targets.length && (S.enemies.some(e => !e.dead && e.a === key && e.lock) || (S.recentA[key] || -9) > S.t - 1.5);
  if (late) { // 答えは合っている。弾やばくふうで もう たおれる／たおれた敵：ミスにしない（コンボも つづく）
    ans.classList.add('ok'); S.bub = .35; S.correct++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.comboT = S.box.keep ? 16 : 10; se('key'); return;
  }
  if (!targets.length) {
    missAdd(key || inp); ans.classList.add('ng'); S.bubNg = .4; se('miss'); setFace('face_damage', 1); S.missW++; if (S.talkT < 2.5) talk('miss', true);
    S.combo = S.box.keep ? Math.floor(S.combo / 2) : 0; if (!S.combo) S.comboT = 0;
    return;
  }
  missHit(targets.map(e => e.q)); ans.classList.add('ok'); S.bub = .35; S.correct++;
  S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.comboT = S.box.keep ? 16 : 10;
  if (S.combo === 10 || S.combo === 25 || S.combo === 50) {
    se('combo'); talk('combo', true); S.edge = 1; S.edgeC = S.combo >= 50 ? '#ff5ad2' : S.combo >= 25 ? '#ff9a3c' : '#ffd35a';
    stampText(`${S.combo} COMBO`, W / 2, 110, S.edgeC, 34, 1.4); setFace('face_levelup', 1.6);
  }
  const cast = { id: ++S.cast, kills: 0 };
  S.castT = S.t; S.circleT = performance.now() / 1000; S.circleK = 'moon'; se('shot');
  targets.forEach((e, i) => {
    const ang = -Math.PI / 4 + rnd(-.9, .6);
    S.bullets.push({ x: WX + 18, y: WY - 76, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, e, wait: i * .012, cast, life: 1.2 });
    e.lock++;
  });
}

// ---------- ダメージ・爆発・チェーン ----------
const atk = () => ATK[S.up.power];
const blastR = () => BLAST[S.up.blast];
const chainColor = n => n >= 20 ? `hsl(${(performance.now() / 4) % 360},100%,65%)` : n >= 10 ? '#ff5ad2' : n >= 5 ? '#ff9a3c' : '#ffe27a';
const fmtD = v => String(Math.round(v * 10) / 10);
// dmg は100倍の数字。fixed＝ゆらがない（ばくふう・チェーンレイ）
function hit(e, dmg, cast, depth, noCrit, fixed) {
  if (e.dead || (e.air || 0) > 30) return;
  let crit = false;
  if (!fixed) dmg = Math.round(dmg * rnd(1, 1.12));   // 上にだけゆらぐ（スライムは必ず1ぱつ）
  if (!noCrit && S.box.crit && Math.random() < .15) { dmg *= 3; crit = true; }
  if (e.boss && cast && cast.sp) { e.spc = e.spc || {}; const got = e.spc[cast.id] || 0, cap = Math.round(e.hpMax * .3); dmg = Math.min(dmg, cap - got); if (dmg <= 0) return; e.spc[cast.id] = got + dmg; }   // 必殺技1回でボスにあたえるのは さいだい3わり
  e.hp -= dmg; e.white = .12; S.totalDmg += dmg; S.maxHit = Math.max(S.maxHit, dmg);
  dmgNum(e, dmg, crit);
  if (e.hp <= 0) return kill(e, cast, depth);
  // 硬い敵：式が変わる（同じ答えのまま別の式か、今いる別の答え）
  const act = Object.keys(activeAnswers()).filter(a => a !== e.a), d = phaseAt(S.t).d;
  let q = null, a = e.a;
  if (act.length && Math.random() < .6) { a = pick(act); q = exprFor(a, d); }
  if (!q) { const r = newAnswer(d, {}); a = r.a; q = pick(r.ex); }
  e.a = a; e.q = q; e.kb = 30;
  burst(e.x, e.y - eh(e) / 2, 6, ['#ffffff', '#e0b3ff']);
}
function gainSp(cast) {
  if (S.special || (S.tut && !S.tutSp)) return;
  const chainB = Math.min(2, 1 + (cast.kills - 1) * .1), comboB = 1 + Math.min(S.combo, 30) * .02;
  const v = .45 * chainB * comboB * SPMUL[S.up.special] * (S.box.gauge ? 1.3 : 1) * (S.hp <= 3 ? 2 : 1);   // ピンチは2倍   // 必殺技強化0なら1ゲーム数回、3まで上げると十数回
  const before = S.sp; S.sp = Math.min(100, S.sp + v);
  if (S.sp > before) pulse('rowSP');
}
function kill(e, cast, depth, quiet) {
  const def = EN[e.k];
  e.dead = true; S.kills++; S.recentA[e.a] = S.t;
  const cy = e.y - efly(e) - eh(e) * .45;
  burst(e.x, cy, opt.low ? 8 : 22, ['#ffd35a', '#ff9a3c', '#ffffff', '#ff6fa8']);
  shards(e.x, cy, opt.low ? 3 : 8); se('boom');
  S.flashes.push({ x: e.x, y: cy, t: 0, big: !!e.boss });
  if (quiet) return;  // WAVEの切りかえで片づけるとき
  if (e.k === 'mimic') S.chests.push({ x: e.x, y: e.y, t: 0 });
  if (!e.boss && !e.small && e.split === 0 && D.VARIANTS[e.k]) seeZukan(`${e.k}${e.v}`);
  if (e.boss === 'demon' && !S.tut && ST.S[`${opt.diff}_down`] && !seenStory(`${opt.diff}_down`)) { S.cine = true; const sid = S; setTimeout(async () => { if (S !== sid) return; await battleTalk(`${opt.diff}_down`); if (S === sid) S.cine = false; }, 1100); }
  if (e.boss) { seeZukan(e.boss); if (!S.bossKills.includes(e.boss)) S.bossKills.push(e.boss); }
  if (e.split > 0) { // ぶんれつ：中スライム→小スライム
    for (let i = 0; i < 2; i++) { const r = newAnswer(phaseAt(S.t).d, {}), c = mkEnemy('slime', r.a, pick(r.ex), { sc: e.split === 2 ? 1 : .5, hp: e.split === 2 ? 300 : 100, split: e.split - 1 }); c.x = e.x + (i ? 16 : -6); c.y = Math.max(BT, Math.min(BB, e.y + (i ? 16 : -16))); c.kb = 40; S.enemies.push(c); }
  }
  cast.kills++; S.maxChain = Math.max(S.maxChain, cast.kills);
  const m = mult(S.combo);
  S.score += Math.round((e.boss ? (e.k === 'demon' ? 3000 : 1000) : Math.max(10, e.hpMax / 10)) * m) + (cast.kills >= 5 ? 20 * cast.kills : 0);
  gainSp(cast);
  S.hitstop = Math.min(.07, S.hitstop + .035);
  if (depth < 2) S.rings.push({ x: e.x, y: e.y, t: 0, r: blastR() * dsc(e.y), c: chainColor(cast.kills) });
  for (let i = 0; i < e.gems; i++) S.gems.push({ x: e.x + rnd(-8, 8), y: e.y - 4, y0: e.y - 4 + rnd(-4, 4), t: -i * .04, vx: rnd(-40, 40), vy: rnd(-90, -50) });
  if (cast.kills >= 2) {
    S.shake = Math.min(6, S.shake + .6 + cast.kills * .15); se('chain', cast.kills);
    const old = S.texts.find(t => t.chain), txt = `CHAIN ×${cast.kills}`, sz = Math.min(32, 20 + cast.kills);   // タイマーの下に1つだけ（ダメージの数字をかくさない）
    if (old) { old.text = txt; old.t = 0; old.c = chainColor(cast.kills); old.size = sz; }
    else { const t = bigText(txt, W / 2, 52, chainColor(cast.kills), sz, 1.2); t.chain = true; }
    if (cast.kills === 5) { setFace('face_levelup', 1); talk('chain', true); }
    if (cast.kills === 12) talk('chainBig', true);
  } else S.shake = Math.min(6, S.shake + .8);
  if (e.boss) { S.shake = 8; S.white = .6; S.hitstop = .2; stampText(`${D.BOSSES[e.boss].n}を たおした！`, W / 2, 140, '#ffd35a', 28, 2.2); talk('bossDown', true); }
  if (S.special || depth >= 2) return;   // ばくふうの連鎖は2段まで（ばくふうで たおれた敵の ばくふう まで）
  // ばくふう：まわりの敵を巻きこむ（少しおくれて連鎖）。威力は100
  const R = blastR() * dsc(e.y), sid = S;
  setTimeout(() => {
    if (S !== sid || mode !== 'play') return;
    for (const o of S.enemies) { if (o.dead || o === e) continue; if (inGround(o, e.x, e.y, R)) hit(o, 100, cast, depth + 1, true, true); }
    if (S.box.chain && depth === 0) { // チェーンレイ：光弾で たおした敵から、近くの1体へ電撃
      const near = S.enemies.filter(o => !o.dead && o !== e && Math.hypot(o.x - e.x, (o.y - e.y) / GR) < 80 && o.x < W + 5).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, 1);
      near.forEach(o => { S.bolts.push({ x1: e.x, y1: cy, x2: o.x, y2: o.y - eh(o) / 2, t: 0, c: '#8ae8ff' }); hit(o, 100, cast, depth + 1, true, true); });
      if (near.length) se('zap');
    }
  }, 60);
}

// ---------- 必殺技 ----------
function trySpecial() { if (mode !== 'play' || S.tut || S.sp < 100 || busy()) return; fireSpecial(); }
function fireSpecial() {
  audio(); S.sp = 0;
  const kind = S.spKind, stage = S.up.special, info = SPK[kind];
  S.special = { t: 0, kind, stage, done: {}, cast: { id: ++S.cast, kills: 0, sp: true } };
  S.input = ''; setFace('face_awaken', 3.2); se('special'); se('whoosh'); talk('special', true);
  // カットイン：技の名前とレベル。カメラはアーネシに寄る
  $('cutName').textContent = info.name; $('cutLv').textContent = `Lv.${stage + 1}`; $('cutImg').src = IMG.cutin_big.src;
  const c = $('cutin'); c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
  camTo(WX + 40, WY - 49, 2, .35);
}
function updateSpecial(dt) {
  const sp = S.special, t = (sp.t += dt), D = sp.done;
  S.dark = Math.min(.6, t / .3 * .6);
  if (t > 1.15 && !D.cam) { D.cam = 1; $('cutin').classList.remove('show'); camHome(.35); S.circleT = performance.now() / 1000; S.circleK = SPK[sp.kind].circle; S.castT = S.t; }
  const on = S.enemies.filter(e => !e.dead && e.x < W + 10);
  if (sp.kind === 'beam' && t > 1.9 && !D.hit) { // 横一直線（必殺技強化で太く）
    D.hit = 1; const hh = BEAM_H[sp.stage];
    on.filter(e => Math.abs(e.y - BY) < hh).forEach(e => setTimeout(() => { if (S && !e.dead) hit(e, 800 * SP_DMG[sp.stage], sp.cast, 0, true); }, (e.x - WX) * 1.1));
    S.shake = 7;
  }
  if (sp.kind === 'meteor' && t > 1.6 && !D.hit) { // 落ちた所のまわりだけ・特大
    D.hit = 1; const n = METEOR_N[sp.stage], targets = shuffle(on.slice()).sort((a, b) => b.hp - a.hp);
    for (let i = 0; i < n; i++) { const e = targets[i]; S.meteors.push({ x: e ? e.x : rnd(160, W - 30), y: e ? e.y : rnd(BT, BB), t: -i * .11, R: METEOR_R[sp.stage], dmg: 1200 * SP_DMG[sp.stage], cast: sp.cast }); }
  }
  if (sp.kind === 'thunder' && t > 1.6) { // 全員に小ダメージ×数回
    const n = THUNDER_N[sp.stage], idx = Math.floor((t - 1.6) / .22);
    if (idx < n && !D['t' + idx]) {
      D['t' + idx] = 1; S.white = .35; S.shake = 4; se('zap');
      on.forEach(e => { S.bolts.push({ x1: e.x + rnd(-30, 30), y1: -10, x2: e.x, y2: e.y - eh(e) / 2, t: 0, c: '#ffe27a', big: true }); hit(e, 100 * SP_DMG[sp.stage], sp.cast, 0, true); });
    }
  }
  if (t > 3.0) { S.white = Math.max(S.white, .8); S.special = null; S.dark = 0; }
}
function updateMeteors(dt) {
  for (const m of S.meteors) {
    m.t += dt;
    if (m.t >= .45 && !m.hit) {
      m.hit = true; S.shake = Math.min(8, S.shake + 3); se('boom');
      S.flashes.push({ x: m.x, y: m.y - 10, t: 0, big: true }); S.rings.push({ x: m.x, y: m.y, t: 0, r: m.R, c: '#ff6a3a' });
      burst(m.x, m.y - 10, opt.low ? 8 : 24, ['#ffd35a', '#ff6a3a', '#ffffff']);
      for (const o of S.enemies) { if (o.dead) continue; if (inGround(o, m.x, m.y, m.R * dsc(m.y))) hit(o, m.dmg, m.cast, 0, true); }
    }
  }
  S.meteors = S.meteors.filter(m => m.t < .7);
}

// ---------- レベルアップ・宝箱（時間を止めて3つから1つ。20秒で自動） ----------
let pickOpts = [], pickKind = '', pickT = 0, pickDone = null;
const descOf = o => typeof o.desc === 'function' ? o.desc(o.stage || 0) : o.desc;
function pickOptions(kind) {
  if (kind === 'lv') return UPS.filter(u => S.up[u.id] < 3).map(u => ({ ...u, kind: 'lv', stage: S.up[u.id] }));   // ならびは いつも いりょく → ばくふう → ひっさつ
  const left = shuffle(BOXES.filter(b => !S.box[b.id]).slice()).slice(0, 3).map(b => ({ ...b, kind: 'box' }));
  while (left.length < 3) left.push({ ...HEAL, kind: 'box' });
  return left;
}
// とまったときに うちかけの こたえを けす（せっていで「のこす」も えらべる）
function stopInput() { if (!opt.keepIn && S) { S.input = ''; if (typeof drawInput === 'function') drawInput(); } }
function openPick(kind) {
  const opts = pickOptions(kind); if (!opts.length) return Promise.resolve();
  pickOpts = opts; pickKind = kind; pickT = 20; mode = 'pick'; stopInput();
  if ($('talk').classList.contains('show')) { $('talk').classList.remove('show'); clearTimeout(talk.tm); talk.held = talk.kind; }
  $('pickHead').textContent = kind === 'lv' ? 'LEVEL UP' : 'たからばこ'; $('pick').classList.toggle('box', kind !== 'lv'); $('pick').classList.toggle('lv', kind === 'lv');
  $('pickSub').textContent = kind === 'lv' ? `レベル ${S.lv}！ つよくなる ほうほうを えらんでね（カードを クリック）` : 'なかみを 1つ えらんでね（カードを クリック）';
  $('cards').innerHTML = opts.map((o, i) => {
    const lv = o.kind === 'lv' ? `<div class="lv">${[0, 1, 2].map(j => `<i class="${j < o.stage ? 'on' : j === o.stage ? 'next' : ''}"></i>`).join('')}<span>${o.stage} → ${o.stage + 1} / 3</span></div>`
      : `<div class="lv"><span>${o.eff}</span></div>`;
    return `<button class="card${o.kind === 'box' ? ' chest' : ''}" data-i="${i}"><img src="${IMG[o.icon].src}" alt=""><div class="n">${o.name}</div><div class="d">${descOf(o)}</div>${lv}</button>`;
  }).join('');
  $('cards').querySelectorAll('.card').forEach(b => b.onclick = () => choosePick(+b.dataset.i));
  $('pick').classList.add('show');
  anim($('pickHead'), 'a-d'); anim($('pickSub'), 'a-d', .05); animAll('#cards .card', 'a-flip', .1, .1); anim($('pickTimer'), 'a-u', .3);
  se(kind === 'lv' ? 'level' : 'chest'); if (kind === 'box') talk('chest');
  return new Promise(res => { pickDone = res; });
}
function choosePick(i) {
  if (mode !== 'pick' || !pickOpts[i]) return;
  const o = pickOpts[i]; se('ok');
  if (o.kind === 'lv') { S.up[o.id]++; if (o.id === 'special') { S.sp = Math.min(100, S.sp + 50); pulse('rowSP'); } bigText(`${o.name}！`, W / 2, 120, '#8ae8ff', 26, 1.4); }
  else {
    if (!o.repeat) { S.box[o.id] = true; S.boxOrder.push(o.id); }
    if (o.id === 'maxhp') { S.hpMax += 5; S.hp = S.hpMax; }
    if (o.id === 'heal') { S.hp = Math.min(S.hpMax, S.hp + 5); se('heal'); }
    if (o.id === 'meteor') S.spKind = 'meteor';
    if (o.id === 'thunder') S.spKind = 'thunder';
    setFace('face_itemget', 1.6); bigText(`${o.eff}！`, W / 2, 120, '#ffe27a', 26, 1.4);
  }
  renderItems(o.kind === 'lv' ? 'u_' + o.id : o.repeat ? null : o.id);
  $('pick').classList.remove('show'); mode = 'play';
  if (talk.held) { const k = talk.held; talk.held = null; const sid = S; setTimeout(() => { if (S === sid && mode === 'play') talk(k, true); }, 350); }
  const d = pickDone; pickDone = null; if (d) d();
}
function updatePick(dt) {
  pickT -= dt; setUI('pickSec', `${Math.max(0, Math.ceil(pickT))}`); setUI('pickBar', `${Math.max(0, pickT / 20 * 100)}%`, 'width');
  if (pickT <= 0 && !S.tut) choosePick(ri(0, pickOpts.length - 1));
}

// ---------- もちもの（下の帯）。マウスを乗せると効果 ----------
function itemList() {
  const out = UPS.filter(u => S.up[u.id] > 0).map(u => ({ key: 'u_' + u.id, icon: u.icon, name: `${u.name}（${S.up[u.id]}/3）`, desc: descOf({ ...u, stage: Math.max(0, S.up[u.id] - 1) }), stage: S.up[u.id] }));
  for (const id of S.boxOrder) { const b = BOXES.find(x => x.id === id); out.push({ key: id, icon: b.icon, name: `${b.name}（${b.eff}）`, desc: b.desc }); }
  out.push({ key: 'sp', icon: S.spKind === 'beam' ? 'u_special' : S.spKind === 'meteor' ? 'b_meteor' : 'b_thunder', name: `${SPK[S.spKind].name} Lv.${S.up.special + 1}`, desc: S.spKind === 'beam' ? 'まえに よこ いっちょくせんの ビーム' : S.spKind === 'meteor' ? 'おちた ところの まわりに だいダメージ' : 'がめんの てき ぜんぶに なんども でんげき', sp: true });
  return out;
}
function renderItems(fresh) {
  const box = $('items'); if (!box || !S) return;
  const list = itemList(), slots = [];
  for (let i = 0; i < 13; i++) {   // 強化3＋宝箱9＋いまの必殺技
    const it = list[i];
    slots.push(it ? `<div class="slot${it.sp ? ' spk' : ''}" data-i="${i}"><img src="${IMG[it.icon].src}" alt="">${it.stage ? `<b>${it.stage}</b>` : ''}</div>` : '<div class="slot empty"></div>');
  }
  box.innerHTML = slots.join('');
  box.querySelectorAll('.slot[data-i]').forEach(el => {
    const it = list[+el.dataset.i];
    el.onmouseenter = () => { if (mode === 'pause') return; $('tipName').textContent = it.name; $('tipDesc').textContent = it.desc; $('tip').classList.add('show'); };
    el.onmouseleave = () => $('tip').classList.remove('show');
    if (fresh && it.key === fresh) anim(el, 'a-pop');
  });
}

// ---------- WAVEの始まりと終わり（カメラが動く） ----------
async function waveIntro(w) {
  music(`w${w}`);
  const sid = S; S.cine = true; S.input = '';
  const first = spawnGroup(['slime', pick(['bird', 'boar']), 'knight'][w])[0];   // 前のWAVEの最初の敵とは かならず ちがう種類
  if (first) first.x = W - 150;
  camSet(WX + 34, WY - 49, 2); setFace('face_normal');
  await wait(.8); if (S !== sid) return;
  if (first) { S.hand = 1; camTo(first.x - 60, first.y - 40, 2, .9); se('whoosh'); await wait(1.3); if (S !== sid) return; }
  camHome(.6); S.hand = 0; await wait(.45); if (S !== sid) return;
  if (w === 0 && !S.tut) { // はじめの ひとこと
    bigText('しろにむかう　まもののむれを　やっつけよう！', W / 2, 128, '#ffe9a0', 20, 2.1); se('ok');
    await wait(1.9); if (S !== sid) return;
  }
  stampText(`WAVE ${w + 1}`, W / 2, 130, '#e0b3ff', 44, 1.5); se('start'); talk(['start', 'wave2', 'wave3'][w], true);
  await wait(.3); if (S !== sid) return;
  S.cine = false; S.spawnT = 1.6;
}
// ボス登場：一瞬時間を止め、ほかの敵と式をかくして、ボスにカメラが寄る（短く）
async function bossIntro(w) {
  music(`w${w}b`);
  const sid = S, e = spawnBoss(w); S.cine = true; S.focus = e; S.input = '';
  camTo(e.x - 30, e.y - eh(e) * .5 - 10, 2, .4); se('whoosh');
  const bn = $('bossBanner'); $('bossName').textContent = D.BOSSES[e.boss].n; bn.classList.remove('show'); void bn.offsetWidth; bn.classList.add('show');
  await wait(.55); if (S !== sid) return; talk('boss', true); S.shake = 4; se('boom');
  await wait(.75); if (S !== sid) return;
  if (w === 2) { await battleTalk(`${opt.diff}_boss`); if (S !== sid) return; }
  camHome(.35); await wait(.3); if (S !== sid) return;
  bn.classList.remove('show'); S.focus = null; S.cine = false;
}
async function waveOutro(w) {
  const sid = S; S.cine = true; S.input = ''; S.bullets = [];
  for (const e of S.enemies) e.lock = 0;
  const bonus = 300 * (w + 1); S.score += bonus;
  camTo(WX + 74, WY - 49, 2, .6); setFace('face_levelup', 3);   // アーネシを ひだりに よせて、もじは みぎに se('wave'); talk(w >= 2 ? 'clear' : 'wave', true);
  if (!S.missW) S.nomiss = true; S.missW = 0;
  const wc = stampText('WAVE CLEAR', 360, 118, '#ffe27a', 36, 1.8); wc.bandL = 215; const bt = addText(`ボーナス ＋${bonus}`, 360, 162, '#ffd23f', 18, 1.8, -30); bt.big = true; bt.noBand = true;
  S.enemies.forEach((e, i) => setTimeout(() => { if (S === sid && !e.dead) kill(e, null, 0, true); }, 400 + i * 40));
  await wait(1.8); if (S !== sid) return;
  S.enemies = S.enemies.filter(e => !e.dead); S.gems.forEach(gm => { gm.t = Math.max(gm.t, .45); });
  camHome(.6); await wait(.7); if (S !== sid) return;
  if (w >= 2) return endGame(true);
  await openPick('box'); if (S !== sid) return;
  S.bgFrom = WAVES[S.wave].bg; S.bgK = 0; S.wave = w + 1; S.t = WAVE_START[w + 1];
  await wait(.9); if (S !== sid) return;
  waveIntro(w + 1);
}

// ---------- パーティクル・文字 ----------
const PMAX = () => opt.low ? 160 : 520;
function burst(x, y, n, cols) { for (let i = 0; i < n && S.parts.length < PMAX(); i++) { const a = rnd(0, 6.28), v = rnd(40, 170); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(.35, .8), m: .8, c: pick(cols), s: ri(2, 3), g: 180 }); } }
function shards(x, y, n) { for (let i = 0; i < n && S.parts.length < PMAX(); i++) { const a = rnd(-3, -.1), v = rnd(80, 200); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.5, 1), m: 1, c: '#5a4a3a', s: 2, g: 420 }); } }
function addText(text, x, y, c, size, life, vy = -20, world = false) { const t = { text, x, y, c, size, life, t: 0, vy, world }; S.texts.push(t); return t; }
function bigText(text, x, y, c, size, life) { const t = addText(text, x, y, c, size, life, 0); t.big = true; return t; }
function stampText(text, x, y, c, size, life) { const t = bigText(text, x, y, c, size, life); t.stamp = true; return t; }
function setFace(k, dur = 0) { if (S) S.faceT = dur; const img = $('faceImg'); if (img.dataset.k !== k) { img.src = IMG[k].src; img.dataset.k = k; } }
// アーネシのひとこと（顔グラのとなりのふきだし）
function talk(kind, force) {
  if (!S || S.tut || (!force && S.talkT > 0)) return;
  if (mode === 'pick') { talk.held = kind; return; }   // えらぶ 画面に かぶるので、えらんだ あとに しゃべる
  talk.kind = kind;
  const ls = D.LINES[kind].filter(l => l !== talk.last), line = pick(ls.length ? ls : D.LINES[kind]); talk.last = line;
  S.talkT = 4; const el = $('talk'); $('talkText').textContent = line;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(talk.tm); talk.tm = setTimeout(() => el.classList.remove('show'), 2300);
}
// まものずかん・きろく（ブラウザに保存）
const jget = (k, d) => { try { return JSON.parse(store.get(k, '')) || d; } catch (e) { return d; } };
const jset = (k, v) => store.set(k, JSON.stringify(v));
function seeZukan(id) { if (S.tut) return; const z = jget('km_zukan', []); if (!z.includes(id)) { z.push(id); jset('km_zukan', z); } }
// ダメージの数字（ドゥン！）。式プレートより下に描く
function dmgNum(e, v, crit) {
  const big = v >= 1000, mid = v >= 300, x = e.x + rnd(-8, 8), y = e.y - efly(e) - eh(e) * .55;
  S.dmgs.push({ x, y, v, t: 0, vy: -130 * dsc(e.y), crit, size: Math.round((13 + Math.min(16, Math.log2(v / 100) * 5) + (crit ? 3 : 0)) * (.8 + .35 * (dsc(e.y) - .7) / .5)),
    c: crit ? '#ffd23f' : mid ? '#ff9a3c' : pick(['#ffffff', '#ffe98a', '#8fd3ff', '#ffb3d6']) });
  if (mid || crit) burst(x, y, big ? 14 : 6, ['#ffffff', '#ffe98a', '#ffd23f', '#ff9ccc']);
  if (big) { S.shake = Math.min(8, S.shake + 3); S.hitstop = Math.min(.09, S.hitstop + .05); if (!S.special) talk('big'); }
  else if (mid || crit) S.shake = Math.min(6, S.shake + 1.2);
}
const pulseLast = {};
function pulse(id) { const now = performance.now(); if (pulseLast[id] && now - pulseLast[id] < 250) return; pulseLast[id] = now; const el = $(id); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }

// ---------- 更新 ----------
function update(dt) {
  tickWaits(dt); updateCam(dt);
  if (S.dying >= 0) { S.dying += dt; updateFx(dt * .4); if (S.dying > 2.2) endGame(false); return; }
  if (S.hitstop > 0) { S.hitstop -= dt; updateFx(dt); return; }
  if (S.bgK < 1) S.bgK = Math.min(1, S.bgK + dt / 1.2);
  if (S.special) { updateSpecial(dt); updateMeteors(dt); updateFx(dt); updateBullets(dt); updateEnemies(dt, true); return; }
  if (S.meteors.length) updateMeteors(dt);   // ひっさつわざが おわった あとに おちる メテオも うごかす（のこらないように）
  if (S.cine) { updateFx(dt); updateEnemies(dt, true); updateGems(dt); return; }
  if (S.tut) { updateEnemies(dt, false); updateGems(dt); updateBullets(dt); updateFx(dt); return; }
  const before = S.t; S.t += dt;
  const w = S.wave;
  if (before < WAVE_END[w] && S.t >= WAVE_END[w]) { S.t = WAVE_END[w]; waveOutro(w); return; }
  const ph = phaseAt(S.t), warn = S.warnT >= 0, lastFive = S.t > WAVE_END[w] - 5;   // 残り5秒は新しい敵を出さない
  if (S.mimicI < MIMIC_T.length && S.t >= MIMIC_T[S.mimicI]) { S.mimicI++; if (!lastFive) spawnGroup('mimic', 1); }
  if (S.bossI < BOSS_AT.length && S.t >= BOSS_AT[S.bossI] && !warn) { S.warnT = 0; S.bossW = S.bossI; S.bossI++; se('warn'); S.shake = 5; }
  if (warn) { S.warnT += dt; if (S.warnT > 1.6) { S.warnT = -1; bossIntro(S.bossW); return; } }
  else if (!lastFive) { S.spawnT -= dt; if (S.spawnT <= 0) { spawnGroup(); S.spawnT = ph.gap * (course().pace || 1) / DIFF().cnt * rnd(.8, 1.2); } }
  if (S.combo > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  S.barT = Math.max(0, S.barT - dt); S.talkT = Math.max(0, S.talkT - dt);
  const mid = (WAVE_START[w] + WAVE_END[w]) / 2; if (before < mid && S.t >= mid) talk('half', true);   // WAVEの はんぶん
  if (before < WAVE_END[w] - 10 && S.t >= WAVE_END[w] - 10 && !bossAlive()) talk('end10', true);
  if (S.hp <= 3 && Math.random() < dt * .15) talk('pinch');
  if (S.box.regen) { S.regenT += dt; if (S.regenT >= 12) { S.regenT = 0; if (S.hp < S.hpMax) { S.hp++; pulse('rowHP'); addText('＋1', WX, WY - 104, '#7dff9a', 14, .9, -20, true); } } }
  const left = Math.ceil(WAVE_END[w] - S.t), tk = w * 100 + left; if (left <= 10 && tk !== S.lastTick) { S.lastTick = tk; se('tick'); }   // どの WAVEも のこり 10びょうで カウントダウン
  updateEnemies(dt, false);
  if (S.dying >= 0) return;
  updateGems(dt); updateBullets(dt); updateFx(dt);
  for (const c of S.chests) { c.t += dt; if (c.t > .9 && !c.open) { c.open = true; S.pickQ.push('box'); } }   // 宝箱：光って開いてから選択画面へ
  S.chests = S.chests.filter(c => c.t < 1.2);
  if (S.pickQ.length && !busy()) openPick(S.pickQ.shift());
  if (S.faceT > 0) { S.faceT -= dt; if (S.faceT <= 0) setFace(S.hp <= 3 ? 'face_damage' : 'face_normal'); }
}
function updateGems(dt) {
  for (const gm of S.gems) {
    gm.t += dt;
    if (gm.t < .45) { gm.x += gm.vx * dt; gm.y += gm.vy * dt; gm.vy += 260 * dt; if (gm.y > gm.y0) gm.y = gm.y0; }
    else { const ddx = WX - gm.x, ddy = WY - 50 - gm.y, d = Math.hypot(ddx, ddy) || 1, v = 160 + (gm.t - .45) * 900; gm.x += ddx / d * Math.min(d, v * dt); gm.y += ddy / d * Math.min(d, v * dt); if (d < 6) { gm.got = true; gainExp(); } }
  }
  S.gems = S.gems.filter(gm => !gm.got);
}
function updateEnemies(dt, frozen) {
  const es = S.enemies;
  for (const e of es) {
    if (e.dead) continue;
    e.white = Math.max(0, e.white - dt);
    if (e.kb) { const s = Math.min(e.kb, 220 * dt); e.x += s; e.kb -= s; if (e.kb < .5) e.kb = 0; }
    if (e.stun > 0) { e.stun -= dt; continue; }
    if (frozen) continue;
    if (S.tut) { if (e.x > e.stopX) e.x = Math.max(e.stopX, e.x - 110 * dt); continue; }
    e.t += dt;
    let sp = EN[e.k].sp * e.spd;
    if (e.dash && e.t % 3 > 2.3) sp *= 2.6;                              // しろイノシシ：ときどき とっしん
    if (e.zig) { e.y = BY + Math.sin(e.t * 2.4) * 48; }                  // ジグザグボア
    if (e.dive) { if (moveDive(e, dt)) continue; }                       // ダイブどり
    e.x -= sp * dt;
  }
  for (let i = 0; i < es.length; i++) { // 敵どうしはなれる（式の重なりを減らす）
    const a = es[i]; if (a.dead) continue;
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]; if (b.dead) continue;
      const ddx = b.x - a.x, ddy = (b.y - a.y) / GR, d2 = ddx * ddx + ddy * ddy, min = (S.tut ? 18 : 26) * dsc((a.y + b.y) / 2);
      if (d2 < min * min && d2 > .01) { const d = Math.sqrt(d2), p = (min - d) / d * .5 * Math.min(1, dt * 8); a.x -= ddx * p; b.x += ddx * p; }   // たては動かさない（レーンのまま）
    }
  }
  for (const e of es) if (!e.dead) e.y = Math.max(BT, Math.min(BB, e.y));
  if (frozen || S.tut) { S.enemies = es.filter(e => !e.dead); return; }
  const barrierHit = [];
  S.inv = Math.max(0, S.inv - dt);
  for (const e of es) { // アーネシの前まで来た敵：たいりょくを減らしてはじき返される
    if (e.dead) continue;
    const line = WX + 20 + ew(e) * .3;
    if (e.x > line || (e.air || 0) > 30) continue;
    e.x = line; e.kb = e.boss ? 170 : 70;
    if (S.inv <= 0 && S.barT <= 0) { barrier(); continue; }   // まもりの結界：ダメージなし・まわりを押しもどす
    if (S.inv <= 0) {
      S.hp -= e.dmg; S.inv = 1; talk(S.hp <= 3 ? 'pinch' : 'hurt', true); S.flash = .5; S.shake = 5; se('hurt'); setFace('face_damage', 1.2); pulse('rowHP');
      if (S.hp <= 0) { S.hp = 0; S.dying = 0; S.input = ''; music(null); se('down'); setFace('face_damage'); camTo(WX + 40, WY - 30, 1.8, 1.2); return; }
    }
  }
  S.enemies = es.filter(e => !e.dead);
}
function barrier() {
  S.barT = 20; S.inv = 1; se('ok'); se('whoosh'); S.shake = 4; talk('barrier', true);
  S.rings.push({ x: WX, y: WY, t: 0, r: 120, c: '#8ae8ff' }); S.flashes.push({ x: WX + 20, y: WY - 40, t: 0, big: true });
  for (const o of S.enemies) if (!o.dead && o.x < WX + 150) { o.kb = 90; o.stun = 1; }
  pulse('rowHP');
}
// ダイブどり：右から来る → 空へにげる（UIの下をくぐる） → 影の場所に まいおりる → ゆっくり近づく
function moveDive(e, dt) {
  const d = e.dive; d.t += dt;
  if (d.st === 'in') { if (e.x < W - 150 || d.t > 2.5) { d.st = 'up'; d.t = 0; } return false; }
  if (d.st === 'up') { e.air = Math.min(260, d.t * 340); e.x += 40 * dt; if (d.t > .8) { d.st = 'hide'; d.t = 0; e.x = WX + 170; e.y = BY; } return true; }
  if (d.st === 'hide') { if (d.t > 1.8) { d.st = 'down'; d.t = 0; se('whoosh'); } return true; }
  if (d.st === 'down') { e.air = Math.max(0, 260 - d.t * 430); if (e.air <= 0) { d.st = 'walk'; e.air = 0; S.shake = 4; } return true; }
  return false;
}
function gainExp() {
  pulse('rowEX'); se('gem');
  if (S.lv >= MAX_LV) { S.score += 50; return; }
  S.exp++;
  if (S.exp >= need(S.lv)) {
    S.exp = 0; S.lv++; S.lvT = S.t;
    const b = $('lvBadge'); b.classList.remove('up'); void b.offsetWidth; b.classList.add('up');
    bigText('LEVEL UP', WX + 70, WY - 132, '#8ae8ff', 24, 1.4); setFace('face_levelup', 1.4); talk('level');
    if (!S.tut) S.pickQ.push('lv');
  }
}
function updateBullets(dt) {
  for (const b of S.bullets) {
    if (b.wait > 0) { b.wait -= dt; continue; }
    b.life -= dt;
    const e = b.e, tx = e.x, ty = e.y - efly(e) - eh(e) * .5;
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
    const sp = Math.hypot(b.vx, b.vy), want = Math.min(2200, sp + 6000 * dt);
    b.vx += (dx / d * want - b.vx) * Math.min(1, dt * 14); b.vy += (dy / d * want - b.vy) * Math.min(1, dt * 14);
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (!opt.low && S.parts.length < PMAX()) S.parts.push({ x: b.x, y: b.y, vx: rnd(-10, 10), vy: rnd(-10, 10), l: .25, m: .25, c: '#e0b3ff', s: 2, g: 0 });
    if (e.dead) { b.gone = true; continue; }
    if (d < 12 || b.life <= 0) {
      b.gone = true; e.lock = Math.max(0, e.lock - 1);
      const back = S.box.pierce ? S.enemies.find(o => !o.dead && o !== e && o.x > e.x && o.x - e.x < 90 && Math.abs(o.y - e.y) < 24) : null;
      hit(e, atk(), b.cast, 0);
      if (back) { S.bolts.push({ x1: e.x, y1: ty, x2: back.x, y2: back.y - eh(back) / 2, t: 0, c: '#e0b3ff', straight: true }); hit(back, Math.round(atk() / 2), b.cast, 0); }
    }
  }
  S.bullets = S.bullets.filter(b => !b.gone);
}
function updateFx(dt) {
  for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.l -= dt; }
  S.parts = S.parts.filter(p => p.l > 0);
  for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < .45);
  for (const f of S.flashes) f.t += dt; S.flashes = S.flashes.filter(f => f.t < .3);
  for (const b of S.bolts) b.t += dt; S.bolts = S.bolts.filter(b => b.t < .16);
  for (const d of S.dmgs) { d.t += dt; d.y += d.vy * dt; d.vy *= Math.exp(-3 * dt); } S.dmgs = S.dmgs.filter(d => d.t < .9);
  for (const t of S.texts) {
    t.t += dt; t.y += t.vy * dt; t.vy *= Math.exp(-1.2 * dt);
    if (t.stamp && !t.landed && t.t > .3) { t.landed = true; S.shake = Math.min(8, S.shake + 2.5); if (S.parts.length < PMAX()) burst(t.x, t.y, opt.low ? 8 : 26, ['#ffd23f', '#ffffff', '#ff9ccc', '#8fd3ff', '#3fdcb0']); }
  }
  S.texts = S.texts.filter(t => t.t < t.life);
  S.shake = Math.max(0, S.shake - dt * 14); S.flash = Math.max(0, S.flash - dt * 1.6);
  S.white = Math.max(0, S.white - dt * 1.4); S.edge = Math.max(0, S.edge - dt * .8);
  S.bub = Math.max(0, S.bub - dt); S.bubNg = Math.max(0, S.bubNg - dt);
  if (!S.special) S.dark = Math.max(S.dying >= 0 ? Math.min(.55, S.dying * .4) : 0, S.dark - dt * 2);
}

// ---------- 描画 ----------
// 色ちがいの絵：filter をかけたシートを1回だけ作っておく
const tintCache = {};
function tinted(k, f) {
  const img = IMG[k]; if (!f || f === 'none' || !img.complete || !img.naturalWidth) return img;
  const key = k + ':' + f; if (tintCache[key]) return tintCache[key];
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d');
  x.filter = D.F[f] || 'none'; x.drawImage(img, 0, 0); return (tintCache[key] = c);
}
function drawSprite(img, def, frame, x, y, flip, alpha = 1, white = 0, sc = 1) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); if (sc !== 1) g.scale(sc, sc); g.globalAlpha = alpha;
  g.drawImage(img, frame * def.w, 0, def.w, def.h, -Math.round(def.w / 2), -def.h, def.w, def.h);
  if (white > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * Math.min(1, white * 8); g.drawImage(img, frame * def.w, 0, def.w, def.h, -Math.round(def.w / 2), -def.h, def.w, def.h); }
  g.restore();
}
// いしょう：ぼうし・ローブ・くつ（くらい むらさき）だけ 色を かえる。はだ・かみ・つえは そのまま
const costumeCache = {};
function rgb2hsl(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return [h, s, l]; }
function hsl2rgb(h, s, l) { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [r + m, g + m, b + m]; }
function costumeImg(key, cid) {
  const C = D.COSTUMES.find(c => c.id === cid), im = IMG[key];
  if (!C || cid === 'none' || !im.complete || !im.naturalWidth) return im;
  const ck = key + ':' + cid; if (costumeCache[ck]) return costumeCache[ck];
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data;
  const W0 = cv.width, H0 = cv.height, M = new Uint8Array(W0 * H0), Cd = new Uint8Array(W0 * H0), HSL = [];
  for (let j = 0; j < W0 * H0; j++) {
    const i = j * 4; if (p[i + 3] < 128) continue;
    const [h, s, l] = rgb2hsl(p[i] / 255, p[i + 1] / 255, p[i + 2] / 255); HSL[j] = [h, s, l];
    let cloth = (l < .23 && (h > 230 || (h < 20 && l < .12))) || (h > 270 && h < 300 && s > .3 && l < .42);
    if (h > 0 && h < 40 && s > .3 && l > .12) cloth = false;   // つえ（ちゃいろ）
    if (cloth) M[j] = 1; else if (s > .1 && (h > 230 || h < 10) && l < .6) Cd[j] = 1;   // のこりの むらさき（かみの けも ここ）
  }
  for (let it = 0; it < 4; it++) {   // まわりが ほとんど いしょうの むらさきは いしょうに いれる（すそもよう など。かみは まわりが かみなので のこる）
    const add = [];
    for (let y = 1; y < H0 - 1; y++) for (let x = 1; x < W0 - 1; x++) { const j = y * W0 + x; if (!Cd[j] || M[j]) continue;
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += M[j + dy * W0 + dx] ? 1 : 0; if (n >= 5) add.push(j); }
    for (const j of add) M[j] = 2;
  }
  for (let j = 0; j < W0 * H0; j++) {
    if (!M[j]) continue; const i = j * 4, s = HSL[j][1], l = M[j] === 2 ? Math.min(HSL[j][2], .2 + (HSL[j][2] - .2) * .4) : HSL[j][2];
    const [r, g, b] = hsl2rgb(C.hue, Math.min(1, Math.max(s, .35) * C.sat), Math.min(1, l * C.light));
    p[i] = r * 255; p[i + 1] = g * 255; p[i + 2] = b * 255;
  }
  x.putImageData(d, 0, 0); return (costumeCache[ck] = cv);
}
const wImg = key => costumeImg(key, opt.costume);
function drawWitch(ms) {
  if (S.dying >= 0) { const im = wImg('witch_defeat'); g.drawImage(im, WX - im.width / 4 + 6, WY - im.height / 2, im.width / 2, im.height / 2); return; }
  const casting = S.t - S.castT < .5 || S.special, blink = S.inv > 0 && Math.floor(S.inv * 12) % 2 === 0;
  const fr = Math.floor(ms / WITCH.ms) % WITCH.n, im = wImg(casting ? 'witch_cast' : 'witch_idle');
  g.globalAlpha = blink ? .35 : 1;
  g.drawImage(im, fr * WITCH.sw, 0, WITCH.sw, WITCH.sh, WX - WITCH.w / 2, WY - WITCH.h, WITCH.w, WITCH.h);
  g.globalAlpha = 1;
}
function shadow(x, y, w, k = 1) { const s = SHADOW[WAVES[S.wave].bg]; g.fillStyle = `rgba(${s.c},${s.a * k})`; g.beginPath(); g.ellipse(x + s.dx, y, w / 2 * s.sx * (.6 + .4 * k), w / 7 * (.6 + .4 * k), 0, 0, 6.29); g.fill(); }
// 手前の木：カメラが引いているときは、画面の下の帯だけを画面の画素で1回描いておいたものを使う（軽い）
const fgCache = {};
function fgCanvas(key) {
  const im = IMG['fg_' + key]; if (!im.complete || !im.naturalWidth) return null;
  if (fgCache[key]) return fgCache[key];
  const c = document.createElement('canvas'); c.width = 1046 + 40; c.height = 360; const x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.drawImage(im, (-206) * 2 + 20, (-14) * 2 + 20 - 440, 736 * 2, 414 * 2); return (fgCache[key] = c);
}
function drawFg(key, a, home, ox, oy) {
  const im = IMG['fg_' + key]; if (!im.complete || !im.naturalWidth) return;
  const fc = home && fgCanvas(key);
  if (fc) { g.save(); g.setTransform(1, 0, 0, 1, Math.round(ox * 2) - 20, Math.round(oy * 2) + 440 - 20); g.globalAlpha = a; g.drawImage(fc, 0, 0); g.restore(); g.globalAlpha = 1; return; }
  g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(im, -206, -14, 736, 414); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
function drawBg(key, a) { g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(IMG['bg_' + key], -206, -14, 736, 414); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
// 背景は画面の画素の大きさで1回だけ描いておく（毎フレーム拡大して描くと重い）。カメラが引いているときだけ使う
const bgCache = {};
function bgCanvas(key) {
  const im = IMG['bg_' + key]; if (!im.complete || !im.naturalWidth) return null;
  if (bgCache[key]) return bgCache[key];
  const c = document.createElement('canvas'); c.width = 1046 + 40; c.height = 768 + 40; const x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.drawImage(im, (-206) * 2 + 20, (-14) * 2 + 20, 736 * 2, 414 * 2); return (bgCache[key] = c);
}
function drawCircle(now) {
  const e = now - S.circleT, IN = .45, HOLD = S.special ? 1.6 : .75, END = HOLD + .6; if (e > END) return;
  const ease = x => 1 - Math.pow(1 - x, 3);
  let s, a; if (e < IN) { s = ease(e / IN); a = e / IN; } else if (e < HOLD) { s = 1; a = 1; } else { const k = (e - HOLD) / .6; s = 1 + .15 * k; a = 1 - k; }
  const R = (S.special ? 62 : 40) * s, im = IMG[S.circleK];
  g.save(); g.translate(WX, WY); g.scale(1, GR); g.imageSmoothingEnabled = true;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, a) * .55; g.save(); g.rotate(-e * 2.6); g.drawImage(IMG[S.circleK === 'moon' ? 'water' : 'moon'], -R * 1.45, -R * 1.45, R * 2.9, R * 2.9); g.restore();   // 外の輪も 自作の 魔法陣
  g.rotate(e * 1.2); g.globalAlpha = Math.max(0, a) * (.5 + .3 * Math.sin(e * 10)); g.drawImage(im, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.max(0, a); g.drawImage(im, -R, -R, R * 2, R * 2);
  g.restore(); g.imageSmoothingEnabled = false;
  const col = S.circleK === 'fire' ? '#ff8a5a' : S.circleK === 'sun' ? '#ffe27a' : '#c77dff';
  if (e < HOLD && S.parts.length < PMAX() && Math.random() < (opt.low ? .2 : .6)) { const an = rnd(0, 6.28), r = rnd(0, R); S.parts.push({ x: WX + Math.cos(an) * r, y: WY + Math.sin(an) * r * GR, vx: 0, vy: rnd(-90, -50), l: .9, m: .9, c: col, s: 2, g: 0 }); }
}
// 式：分数は分子と分母を上下に（縦の分数）
const isFrac = () => !!course().frac;
function exprToks(str) { return str.split(/([×÷＋])/).filter(s => s !== ''); }
function exprW(str, size) {
  g.font = `800 ${size}px MPR, sans-serif`; let w = 0;
  for (const t of exprToks(str)) { if (t.includes('/')) { const [n, d] = t.split('/'); w += Math.max(g.measureText(n).width, g.measureText(d || '0').width) + 4; } else w += g.measureText(t).width + (/[×÷＋]/.test(t) ? 2 : 0); }
  return w;
}
function drawExpr(str, cx, cy, size, color) {
  const w = exprW(str, size); let x = cx - w / 2; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = color;
  for (const t of exprToks(str)) {
    if (t.includes('/')) {
      const [n, d] = t.split('/'), tw = Math.max(g.measureText(n).width, g.measureText(d || '0').width) + 4;
      g.textAlign = 'center'; g.fillText(n, x + tw / 2, cy - size * .58); if (d) g.fillText(d, x + tw / 2, cy + size * .62);
      g.fillRect(x + 1, cy - .5, tw - 2, 1.2); g.textAlign = 'left'; x += tw;
    } else { const op = /[×÷＋]/.test(t); g.fillText(t, x + (op ? 1 : 0), cy); x += g.measureText(t).width + (op ? 2 : 0); }
  }
}
function plates(list) {
  const fr = isFrac();
  const ps = [];
  for (const e of list) {
    if (e.x > W + 10 || (e.air || 0) > 30) continue;
    const k = psc(e.y), size = Math.round((fr ? 11 : 12) * k * 2) / 2, hb = e.hpMax > 100 ? Math.round(5 * k) : 0;
    const tw = Math.max(Math.ceil(exprW(e.q, size)) + Math.round(10 * k), hb ? Math.round(30 * k) : 0), h = Math.round((fr ? 28 : 16) * k) + hb;
    ps.push({ e, x: Math.round(e.x - tw / 2), y: Math.round(e.y - efly(e) - eh(e) - h - 2), w: tw, h, hb, size, boss: !!e.boss });
  }
  // 重なったときにずらす順番は、出てきた順（古い敵が先）で固定する（足元のyの順だと、式がちらつく）
  ps.sort((a, b) => a.e.id - b.e.id);
  const placed = [];
  for (const p of ps) {
    const y0 = p.y, m = p.e.stack ? 8 : 2;   // 前のフレームでずらしていた式は、少しはなれるまで ずらしたまま（行ったり来たりしない）
    for (let n = 0, moved = true; moved && n < 24; n++) { moved = false; for (const q of placed) if (p.x < q.x + q.w + m && p.x + p.w + m > q.x && p.y < q.y + q.h + 2 && p.y + p.h + 2 > q.y) { p.y = q.y - p.h - 2; moved = true; } }
    p.e.stack = p.y !== y0; p.y = Math.max(62, p.y); placed.push(p);
  }
  for (const p of placed) p.x = Math.max(2, Math.min(W - p.w - 2, p.x)); // 画面から切れないように
  const nowT = performance.now(), pdt = Math.min(.05, (nowT - (plates.t || nowT)) / 1000); plates.t = nowT;
  for (const p of placed) { const e = p.e; e.py = e.py == null || Math.abs(e.py - p.y) > 60 ? p.y : e.py + (p.y - e.py) * Math.min(1, pdt * 14); p.y = Math.round(e.py); }   // ずれるときは すっと動く
  for (const p of placed) {
    g.fillStyle = p.e.lock ? 'rgba(255,211,90,.92)' : 'rgba(20,14,32,.9)'; g.fillRect(p.x, p.y, p.w, p.h);
    g.strokeStyle = p.boss || p.e.lock ? '#ffd35a' : '#e0b3ff'; g.lineWidth = 1; g.strokeRect(p.x + .5, p.y + .5, p.w - 1, p.h - 1);
    const ty = p.y + (p.h - p.hb) / 2 + .5;
    g.font = `800 ${p.size}px MPR, sans-serif`; drawExpr(p.e.q, p.x + p.w / 2, ty, p.size, p.e.lock ? '#2a1a00' : '#ffffff');
    if (p.hb) { // のこりHPのバー（プレートの下）
      const bw = p.w - 6, k = Math.max(0, p.e.hp / p.e.hpMax), bh = Math.max(2, p.hb - 2);
      g.fillStyle = '#3a2f55'; g.fillRect(p.x + 3, p.y + p.h - p.hb, bw, bh);
      g.fillStyle = k > .5 ? '#7dff9a' : k > .25 ? '#ffd35a' : '#ff6f7d'; g.fillRect(p.x + 3, p.y + p.h - p.hb, Math.max(1, bw * k), bh);
    }
  }
}
const bossAlive = () => S.enemies.find(e => e.boss && !e.dead);
// ドパドリル風の文字：ポンと出て（0.6→1.1→1倍）、太いふちどり、すっと上へ、最後の4分の1で消える
const popK = k => k < .12 ? .6 + k / .12 * .5 : k < .2 ? 1.1 - (k - .12) / .08 * .1 : 1;
const fadeK = k => k > .75 ? Math.max(0, 1 - (k - .75) / .25) : 1;
// はんこ：2.6倍・ななめから ドン と着地（WAVE・ボス撃破など）
const backOut = e => 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2);
function drawDmgs() { // ドゥン！
  for (const d of S.dmgs) {
    const k = d.t / .9, sc = popK(k) * (d.v >= 1000 && k < .2 ? 1.15 : 1), sx = d.v >= 300 && k < .2 ? rnd(-1.5, 1.5) : 0;
    const c = d.v >= 1000 ? `hsl(${(performance.now() / 3 + d.x * 4) % 360},100%,66%)` : d.c;
    text(String(d.v), d.x + sx, d.y, d.size, c, fadeK(k), false, sc);
    if (d.crit) text('CRITICAL!', d.x, d.y - d.size * .85, 9, '#ffe27a', fadeK(k), false, sc);
  }
}
function text(t, x, y, size, c, a = 1, fancy = false, sc = 1, rot = 0) {
  if (a <= 0) return;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sc !== 1) g.scale(sc, sc);
  g.globalAlpha = Math.min(1, a); g.font = `800 ${size}px MPR, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = Math.max(2.5, size * .3); g.strokeStyle = '#1b1030'; g.strokeText(t, 0, 0);   // 太いふちどり
  if (fancy) {
    g.lineWidth = Math.max(1, size / 10); g.strokeStyle = '#ffffff'; g.strokeText(t, 0, 0);
    const gr = g.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, c); gr.addColorStop(1, '#b03a8a');
    g.fillStyle = gr;
  } else g.fillStyle = c;
  g.fillText(t, 0, 0); g.restore(); g.globalAlpha = 1;
}
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bubble() { // アーネシの頭上：答えを打っているあいだだけ
  const txt = S.input; if (!txt && !S.bubNg && !S.bub) return;
  const fr = txt.includes('/'), size = fr ? 15 : 22;
  const w = Math.max(48, Math.ceil(txt ? exprW(txt, size) : 20) + 28), h = fr ? 42 : 32, sx = S.bubNg ? Math.sin(S.bubNg * 60) * 5 : 0;
  const cx = Math.max(w / 2 + 6, WX), x = Math.round(cx - w / 2 + sx), y = WY - WITCH.h - h - 10;
  rrect(x, y, w, h, 10); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#4a2c7a'); gr.addColorStop(1, '#1e1238');
  g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = S.bubNg ? '#ff5a6a' : S.bub ? '#ffe9a0' : '#c99a3a'; g.stroke();
  g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(WX - 6 + sx, y + h); g.lineTo(WX + 6 + sx, y + h); g.lineTo(WX + sx, y + h + 7); g.fill();
  if (txt) { g.font = `800 ${size}px MPR, sans-serif`; drawExpr(txt, cx + sx, y + h / 2 + 1, size, '#ffffff'); }
}
function drawBolts() {
  g.globalCompositeOperation = 'lighter';
  for (const b of S.bolts) {
    g.strokeStyle = b.c; g.globalAlpha = 1 - b.t / .16; g.lineWidth = b.big ? 3 : 2; g.beginPath(); g.moveTo(b.x1, b.y1);
    const n = b.straight ? 1 : 6; for (let i = 1; i <= n; i++) { const k = i / n; g.lineTo(b.x1 + (b.x2 - b.x1) * k + (i < n ? rnd(-6, 6) : 0), b.y1 + (b.y2 - b.y1) * k + (i < n ? rnd(-4, 4) : 0)); }
    g.stroke(); g.lineWidth = 1; g.strokeStyle = '#fff'; g.stroke();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function render() {
  const tt = performance.now() / 1000, hd = S.hand ? 2.2 : 0;   // 手ぶれ：ゆっくり不規則にゆれる
  const sh = S.shake, ox = (sh ? rnd(-sh, sh) : 0) + hd * (Math.sin(tt * 5.3) + Math.sin(tt * 11.7) * .5), oy = (sh ? rnd(-sh, sh) : 0) + hd * (Math.sin(tt * 6.1 + 1) + Math.sin(tt * 13.3) * .5), c = camClamp(S.cam);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0d0818'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(2 * c.z, 0, 0, 2 * c.z, 2 * (W / 2 - c.x * c.z + ox), 2 * (CY - c.y * c.z + oy)); g.imageSmoothingEnabled = false;
  const now = performance.now() / 1000, ms = performance.now(), bgKey = WAVES[S.wave].bg;
  const home = c.z === 1 && c.x === CAM0.x && c.y === CAM0.y, bc = home && bgCanvas(bgKey);
  if (S.bgK < 1 && S.bgFrom) { drawBg(S.bgFrom, 1); drawBg(bgKey, S.bgK); }
  else if (bc) { g.setTransform(1, 0, 0, 1, Math.round(ox * 2) - 20, Math.round(oy * 2) - 20); g.drawImage(bc, 0, 0); g.setTransform(2 * c.z, 0, 0, 2 * c.z, 2 * (W / 2 - c.x * c.z + ox), 2 * (CY - c.y * c.z + oy)); }
  else drawBg(bgKey, 1);
  if (S.dark > 0) { g.fillStyle = `rgba(10,5,25,${S.dark})`; g.fillRect(-220, -20, W + 240, H + 40); }
  if (bgKey === 'night') { g.save(); g.translate(WX, WY - 10); g.scale(1, .55); const gr = g.createRadialGradient(0, 0, 4, 0, 0, 90); gr.addColorStop(0, 'rgba(255,230,190,.28)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.globalCompositeOperation = 'lighter'; g.fillRect(-90, -90, 180, 180); g.restore(); }
  drawCircle(now);
  if (S.sp >= 100 && !busy() && !S.tut && S.parts.length < PMAX() && Math.random() < .5) S.parts.push({ x: WX + rnd(-20, 20), y: WY - rnd(0, 20), vx: 0, vy: rnd(-70, -40), l: .9, m: .9, c: pick(['#ffd35a', '#e0b3ff']), s: 2, g: 0 });
  shadow(WX, WY, S.dying >= 0 ? 60 : 32);
  const vis = e => e.x < W + 40 && (!S.focus || e === S.focus);
  for (const e of S.enemies) {
    if (!vis(e)) continue; const def = EN[e.k], fr = Math.floor((ms + e.ofs) / def.ms) % def.n, j = def.jump ? def.jump[fr] : 0;
    if (e.dive && e.dive.st !== 'in' && e.dive.st !== 'walk') { // まいおりる場所の影（点めつ）
      const k = e.dive.st === 'up' ? 0 : e.dive.st === 'hide' ? Math.min(1, e.dive.t / .6) : 1; if (k <= 0) continue;
      shadow(e.x, e.y, def.shw * esc(e) * (.6 + .4 * k), .4 + .5 * k * (.5 + .5 * Math.sin(now * 14)));
      g.globalAlpha = .7 * k * (.5 + .5 * Math.sin(now * 14)); g.strokeStyle = '#ff5a6a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y, 18 * esc(e), 18 * esc(e) * GR, 0, 0, 6.29); g.stroke(); g.globalAlpha = 1;
      continue;
    }
    shadow(e.x, e.y, def.shw * esc(e) * (def.fly ? .8 : 1), def.fly ? .55 : Math.max(.35, 1 - j / 26));
  }
  g.setLineDash([4, 3]); g.lineDashOffset = -ms / 40;   // ねらった敵の足元に、ばくふうの範囲の輪
  for (const e of S.enemies) { if (!e.lock) continue; const R = blastR() * dsc(e.y); g.globalAlpha = .9; g.strokeStyle = '#ffd35a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y, R, R * GR, 0, 0, 6.29); g.stroke(); g.globalAlpha = .16; g.fillStyle = '#ffd35a'; g.fill(); }
  g.setLineDash([]); g.globalAlpha = 1;
  for (const r of S.rings) {
    const k = Math.min(1, r.t / .08), a = 1 - Math.max(0, (r.t - .08) / .37), R = r.r * (.4 + .6 * k);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .28 * a; g.fillStyle = r.c; g.beginPath(); g.ellipse(r.x, r.y, R, R * GR, 0, 0, 6.29); g.fill();
    g.globalAlpha = a; g.strokeStyle = r.c; g.lineWidth = 2.5; g.stroke(); g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
  for (const ch of S.chests) { // 宝箱：光って開く
    const k = Math.min(1, ch.t / .9), s = 1 + k * .3, y = ch.y - 6 - Math.sin(k * 3.14) * 10;
    g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(ch.x, y - 10, 0, ch.x, y - 10, 30 * s); gr.addColorStop(0, `rgba(255,240,170,${.8 * Math.min(1, k * 2)})`); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(ch.x - 40, y - 50, 80, 80); g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = true; g.drawImage(IMG.chest, ch.x - 14 * s, y - 26 * s, 28 * s, 26 * s); g.imageSmoothingEnabled = false;
  }
  const objs = S.enemies.filter(vis).map(e => ({ y: e.y, e })); objs.push({ y: WY + .1, witch: true }); objs.sort((a, b) => a.y - b.y);
  for (const o of objs) {
    if (o.witch) { drawWitch(ms); continue; }
    const e = o.e, def = EN[e.k], fr = Math.floor((ms + e.ofs) / def.ms) % def.n, fy = (def.fly ? def.fly * esc(e) + Math.sin(now * 4 + e.wob) * 3 : 0) + (e.air || 0);
    if (e.boss && !S.focus) { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(e.x, e.y - fy - eh(e) * .45, 0, e.x, e.y - fy - eh(e) * .45, eh(e) * .7); gr.addColorStop(0, 'rgba(255,80,120,.16)'); gr.addColorStop(1, 'rgba(255,80,120,0)'); g.fillStyle = gr; g.fillRect(e.x - eh(e), e.y - fy - eh(e) * 1.2, eh(e) * 2, eh(e) * 1.6); g.globalCompositeOperation = 'source-over'; }
    drawSprite(tinted(e.k, e.f), def, (S.cine || S.special || e.stun > 0) && !def.fly ? 0 : fr, e.x, e.y - fy, true, 1, e.white, esc(e));  // 絵は右向きなので反転（左へ歩く）
  }
  // 手前の木の先っぽ（敵より手前）
  if (S.bgK < 1 && S.bgFrom) { drawFg(S.bgFrom, 1 - S.bgK); drawFg(bgKey, S.bgK); } else drawFg(bgKey, 1, home, ox, oy);
  g.globalCompositeOperation = 'lighter';
  for (const f of S.flashes) { const k = f.t / .3, R = (f.big ? 60 : 26) * (.5 + k), gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); gr.addColorStop(0, `rgba(255,255,230,${1 - k})`); gr.addColorStop(.4, `rgba(255,170,60,${.7 * (1 - k)})`); gr.addColorStop(1, 'rgba(255,80,160,0)'); g.fillStyle = gr; g.fillRect(f.x - R, f.y - R, R * 2, R * 2); }
  g.globalCompositeOperation = 'source-over';
  for (const f of S.flashes) { const k = f.t / .3, sz = (f.big ? 56 : 30) * (.6 + .5 * Math.min(1, k * 3)); g.globalAlpha = 1 - k; g.imageSmoothingEnabled = true; g.drawImage(IMG.ui_hit, f.x - sz / 2, f.y - sz / 2, sz, sz); g.imageSmoothingEnabled = false; }
  g.globalAlpha = 1;
  for (const gm of S.gems) g.drawImage(IMG.gem, Math.round(gm.x - 6), Math.round(gm.y - 12), 12, 12.5);
  g.globalCompositeOperation = 'lighter';
  for (const b of S.bullets) { if (b.wait > 0) continue; const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, 11); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,150,255,.8)'); gr.addColorStop(1, 'rgba(140,60,255,0)'); g.fillStyle = gr; g.fillRect(b.x - 11, b.y - 11, 22, 22); g.fillStyle = '#fff'; g.fillRect(b.x - 6, b.y - .5, 12, 1); g.fillRect(b.x - .5, b.y - 6, 1, 12); }
  for (const m of S.meteors) { // 隕石
    if (m.t < 0 || m.hit) continue; const k = m.t / .45, x = m.x + (1 - k) * 140, y = m.y - 10 - (1 - k) * 260;
    const gr = g.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(.4, 'rgba(255,140,40,.9)'); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; g.fillRect(x - 18, y - 18, 36, 36);
    g.strokeStyle = 'rgba(255,120,40,.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y - 74); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  drawBolts();
  for (const p of S.parts) { g.globalAlpha = Math.min(1, p.l / p.m * 1.5); g.fillStyle = p.c; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  g.globalAlpha = 1;
  const lv = S.t - S.lvT; if (lv < .8 && lv >= 0) { const a = 1 - lv / .8, gr = g.createLinearGradient(WX - 22, 0, WX + 22, 0); gr.addColorStop(0, 'rgba(138,232,255,0)'); gr.addColorStop(.5, `rgba(200,245,255,${.6 * a})`); gr.addColorStop(1, 'rgba(138,232,255,0)'); g.fillStyle = gr; g.fillRect(WX - 22, -20, 44, WY + 20); }
  if (S.special && S.special.kind === 'beam') drawBeam();
  if (S.special && S.special.t < 1.9) drawCharge();
  // 式プレート：一時停止・選択・カメラ演出・必殺技のあいだは出さない
  const showPlates = mode === 'play' && S.dying < 0 && !S.cine && !S.special;
  drawDmgs();
  if (showPlates) plates(S.enemies);
  for (const t of S.texts) if (t.world) { const k = t.t / t.life; text(t.text, t.x, t.y, t.size, t.c, fadeK(k), false, popK(k)); }
  if (showPlates) bubble();
  // ここから画面に固定（カメラに関係なく）
  g.setTransform(2, 0, 0, 2, 0, 0);
  for (const t of S.texts) {
    if (t.world) continue; const k = t.t / t.life;
    if (t.big && !t.chain && !t.noBand && (t.x === W / 2 || t.bandL != null)) { // 大きいメッセージの下に 半とうめいの黒い帯（よこは画面いっぱい・テンキーには かからない）
      const a = Math.min(1, t.t / .12) * fadeK(k), h = Math.round(t.size * 1.55);
      const bl = t.bandL || 0;
      if (bl) { const gr = g.createLinearGradient(bl, 0, bl + 60, 0); gr.addColorStop(0, '#07050d00'); gr.addColorStop(1, '#07050d'); g.globalAlpha = .55 * a; g.fillStyle = gr; g.fillRect(bl, t.y - h / 2, 60, h); g.fillStyle = '#07050d'; g.fillRect(bl + 60, t.y - h / 2, W - bl - 60, h); }
      else { g.globalAlpha = .55 * a; g.fillStyle = '#07050d'; g.fillRect(0, t.y - h / 2, W, h); }
      g.globalAlpha = .7 * a; g.fillStyle = '#f3c969'; g.fillRect(bl, t.y - h / 2, W - bl, 1); g.fillRect(bl, t.y + h / 2 - 1, W - bl, 1); g.globalAlpha = 1;
    }
    if (t.stamp) { const e = Math.min(1, t.t / .3), b = backOut(e); text(t.text, t.x, t.y, t.size, t.c, Math.min(1, t.t / .1) * fadeK(k), true, 2.6 - 1.6 * b, -.44 * (1 - b)); }
    else text(t.text, t.x, t.y, t.size, t.c, fadeK(k), t.big, t.big ? popK(Math.min(k, t.t / .9)) : 1);
  }
  if (S.edge > 0) {
    g.globalAlpha = S.edge; g.globalCompositeOperation = 'lighter';
    for (const [x, y, w, h, x0, y0, x1, y1] of [[0, 0, W, 40, 0, 0, 0, 40], [0, 271, W, 40, 0, 311, 0, 271], [0, 0, 40, 311, 0, 0, 40, 0], [W - 40, 0, 40, 311, W, 0, W - 40, 0]]) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, S.edgeC); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  if (S.hp <= 3 && S.dying < 0 && !S.tut) { // ピンチ：赤くどくどく
    const a = .22 + .14 * Math.sin(now * 6), gr = g.createRadialGradient(W / 2, 155, 150, W / 2, 155, 330); gr.addColorStop(0, 'rgba(255,0,40,0)'); gr.addColorStop(1, `rgba(255,0,40,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, 311);
  }
  const bo = bossAlive();
  if (bo && !S.focus && mode === 'play' && S.dying < 0) { // ボスのHPバー（上）
    const x = 336, y = 9, w = W - 346, k = Math.max(0, bo.hp / bo.hpMax);
    g.fillStyle = 'rgba(20,10,34,.85)'; rrect(x - 4, y - 3, w + 8, 18, 5); g.fill(); g.strokeStyle = '#ffd35a'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#3a2f55'; g.fillRect(x, y + 9, w, 4); const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#ff4a7a'); gr.addColorStop(1, '#ffb04a'); g.fillStyle = gr; g.fillRect(x, y + 9, w * k, 4);
    g.font = '800 8px MPR, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffe9a0'; g.fillText(D.BOSSES[bo.boss].n, x + 2, y + 3);
    g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.fillText(`${Math.max(0, Math.ceil(bo.hp))} / ${bo.hpMax}`, x + w - 2, y + 3);
  }
  if (S.flash > 0) { g.fillStyle = `rgba(255,40,60,${S.flash * .45})`; g.fillRect(0, 0, W, H); }
  if (S.white > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, S.white)})`; g.fillRect(0, 0, W, H); }
  if (S.warnT >= 0 && S.warnT < 2.4) {
    const a = Math.min(1, S.warnT * 4, (2.4 - S.warnT) * 4), cx = W / 2 + 30;
    g.fillStyle = `rgba(160,0,20,${.75 * a})`; g.fillRect(0, 122, W, 46);
    g.fillStyle = `rgba(255,210,0,${a})`; for (let x = -40 + (S.warnT * 120) % 40; x < W; x += 40) { g.fillRect(x, 122, 20, 4); g.fillRect(x + 10, 164, 20, 4); }
    if (Math.floor(S.warnT * 5) % 2 === 0) { text('WARNING', cx, 146, 30, '#ffe27a', a, true); g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(IMG.ui_warning, cx - 130, 130, 32, 32); g.drawImage(IMG.ui_warning, cx + 98, 130, 32, 32); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
  }
  const left = WAVE_END[S.wave] - S.t;
  if (left <= 10 && left > 0 && !S.cine && !S.tut) { const n = Math.ceil(left), f = left - Math.floor(left); text(String(n), W / 2 + 30, 100, Math.round(44 + f * 24), '#ffe9a0', .4 + f * .6, true); }
}
function drawCharge() { // 杖の先に光が集まる
  const t = S.special.t - 1.15; if (t < 0) return; const bx = WX + 20, by = WY - 72, col = SPK[S.special.kind].col;
  g.globalCompositeOperation = 'lighter';
  const r = 6 + Math.min(.6, t) * 30, gr = g.createRadialGradient(bx, by, 0, bx, by, r * 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, col); gr.addColorStop(1, 'rgba(120,40,255,0)');
  g.fillStyle = gr; g.fillRect(bx - r * 2, by - r * 2, r * 4, r * 4);
  if (S.parts.length < PMAX()) for (let i = 0; i < 3; i++) { const an = rnd(0, 6.28), d = rnd(40, 90); S.parts.push({ x: bx + Math.cos(an) * d, y: by + Math.sin(an) * d, vx: -Math.cos(an) * d * 2.2, vy: -Math.sin(an) * d * 2.2, l: .4, m: .4, c: pick(['#ffffff', col, '#ffd35a']), s: 2, g: 0 }); }
  g.globalCompositeOperation = 'source-over';
}
function drawBeam() {
  const t = S.special.t - 1.9; if (t < 0) return; const bx = WX + 20, by = BY - 24, hh = BEAM_H[S.special.stage];
  g.globalCompositeOperation = 'lighter';
  const k = Math.min(1, t / .3), len = (W - bx + 20) * k, a = t > .8 ? Math.max(0, 1 - (t - .8) / .3) : 1, h2 = hh + Math.sin(t * 50) * 2;
  const gr = g.createLinearGradient(0, by - h2, 0, by + h2);
  gr.addColorStop(0, 'rgba(120,40,255,0)'); gr.addColorStop(.25, `rgba(170,80,255,${.55 * a})`); gr.addColorStop(.42, `rgba(255,170,255,${.9 * a})`);
  gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(.58, `rgba(255,170,255,${.9 * a})`); gr.addColorStop(.75, `rgba(170,80,255,${.55 * a})`); gr.addColorStop(1, 'rgba(120,40,255,0)');
  g.fillStyle = gr; g.fillRect(bx, by - h2, len, h2 * 2);
  g.fillStyle = `rgba(255,255,255,${.5 * a})`; for (let i = 0; i < 6; i++) g.fillRect(bx, by + rnd(-h2 * .6, h2 * .6), len, 1);
  if (S.parts.length < PMAX()) for (let i = 0; i < 4; i++) S.parts.push({ x: bx + rnd(0, len), y: by + rnd(-h2, h2), vx: rnd(-20, 20), vy: rnd(-80, 80), l: .5, m: .5, c: pick(['#ffffff', '#e0b3ff', '#ff9ad8']), s: 2, g: 0 });
  g.globalCompositeOperation = 'source-over';
}

// ---------- 画面のUI ----------
let uiCache = {};
function setUI(id, v, prop = 'textContent') { const key = id + prop; if (uiCache[key] === v) return; uiCache[key] = v; if (prop === 'width') $(id).style.width = v; else if (prop === 'height') $(id).style.height = v; else if (prop === 'display') $(id).style.display = v; else if (prop === 'html') $(id).innerHTML = v; else $(id)[prop] = v; }
function ui() {
  setUI('pauseBtn', ((mode === 'play' || mode === 'pick' || mode === 'pause') && !S.tut) ? 'flex' : 'none', 'display');
  const inWave = Math.max(0, Math.ceil(WAVE_END[S.wave] - S.t));
  setUI('vWave', S.tut ? 'れんしゅう' : `WAVE ${S.wave + 1}`); setUI('vTime', S.tut ? '-:--' : `${Math.floor(inWave / 60)}:${String(inWave % 60).padStart(2, '0')}`);
  setUI('vScore', String(S.score)); setUI('vCombo', S.combo ? `${S.combo}` : '0'); setUI('vMult', S.combo ? `×${mult(S.combo)}` : ''); setUI('vLvB', String(S.lv));
  setUI('gHP', `${S.hp / S.hpMax * 100}%`, 'width'); setUI('tHP', `${S.hp}/${S.hpMax}`);
  setUI('gSP', `${S.sp}%`, 'width'); setUI('tSP', S.sp >= 100 ? 'MAX' : `${Math.floor(S.sp)}%`);
  const n = need(S.lv); setUI('gEX', S.lv >= MAX_LV ? '100%' : `${S.exp / n * 100}%`, 'width'); setUI('tEX', S.lv >= MAX_LV ? 'MAX' : `${S.exp}/${n}`);
  $('bSP').classList.toggle('full', S.sp >= 100);
  setUI('barCd', `${S.barT / 20 * 100}%`, 'height'); setUI('barTip', S.barT <= 0 ? '' : `${Math.ceil(S.barT)}`); $('barIc').classList.toggle('ready', S.barT <= 0);
  const ready = S.sp >= 100 && !busy() && mode === 'play' && !S.tut; $('sp').disabled = !ready; $('sp').classList.toggle('ready', ready);
  const t = S.input, i = t.indexOf('/');
  setUI('ansV', i < 0 ? t : `<span class="fr"><b>${t.slice(0, i)}</b><i>${t.slice(i + 1) || '&nbsp;'}</i></span>`, 'html');
}

// ---------- おはなし ----------
const ST = window.KM_STORY;
const seenStory = id => jget('km_seen', []).includes(id);
function markSeen(id) { const z = jget('km_seen', []); if (!z.includes(id)) { z.push(id); jset('km_seen', z); } }
let story = null;
const SCREENS = ['press', 'title', 'setting', 'course', 'diff', 'records', 'story', 'slist', 'tutAsk', 'pause', 'end', 'pick'];
function showScreen(id) { SCREENS.forEach(s => $(s).classList.toggle('show', s === id)); $('tip').classList.remove('show'); if (id) { $('talk').classList.remove('show'); $('bossBanner').classList.remove('show'); } }
// おはなしの画面（はいけい・2人の たちえ・ことばの まど）
function showStory(id, after) {
  const def = ST.S[id]; audio(); story = { id, def, i: 0, after, L: null, R: null, cg: null };
  mode = 'story'; if (def.music) music(def.music);
  showScreen('story'); $('storyBg').src = IMG[def.bg].src; $('storyCg').classList.remove('show'); $('storyBlack').classList.remove('show');
  drawStory(); anim($('msg'), 'a-u'); anim($('skip'), 'a-l');
}
// ---------- おはなしの えんしゅつ（テンポは そのまま：もじは はやめに ながれ、おすと すぐ ぜんぶ 出る） ----------
let typ = null;
function typeLine(t) {
  clearInterval(typ && typ.iv); const chars = [...t], el = $('line'); let n = 0;
  const put = () => { el.innerHTML = chars.slice(0, n).join('').replace(/\n/g, '<br>') + `<span class="typ-rest">${chars.slice(n).join('').replace(/\n/g, '<br>')}</span>`; };   // のこりは とうめいで 場所を とっておく（がたつかない）
  typ = { chars, iv: setInterval(() => { n = Math.min(chars.length, n + 2); put(); if (n % 4 === 0 && chars[n - 1] && chars[n - 1].trim()) tone('square', 1100, 1100, .018, .025); if (n >= chars.length) { clearInterval(typ.iv); typ = null; } }, 28) };
  put();
}
function typeDone() { if (!typ) return false; clearInterval(typ.iv); $('line').innerHTML = typ.chars.join('').replace(/\n/g, '<br>'); typ = null; return true; }   // とちゅうで おしたら ぜんぶ 出すだけ
function porFx(el, cls) { if (!el) return; el.classList.remove('fx-hop', 'fx-shiver', 'fx-droop', 'fx-zoom', 'fx-jump'); void el.offsetWidth; el.classList.add(cls); }
function storyFx(w, f, t, ex) {
  const el = w === 'a' ? $('pL') : w ? $('pR') : null, big = /！！|ーー/.test(t), q = /？？|？$/.test(t);
  if (ex.cg) { $('storyFlash').classList.remove('on'); void $('storyFlash').offsetWidth; $('storyFlash').classList.add('on'); tone('triangle', 660, 1320, .35, .18); tone('triangle', 990, 1980, .35, .12, .08); }
  else if (ex.black === true) noise(.6, .12, 500);
  else if (ex.bg) se('whoosh');
  if (!w) return;
  if (f === 'happy' || f === 'laugh') { porFx(el, big ? 'fx-jump' : 'fx-hop'); tone('triangle', 880, 1320, .1, .12); tone('triangle', 1320, 1760, .1, .1, .07); }
  else if (f === 'pout') { porFx(el, 'fx-shiver'); tone('square', 320, 200, .12, .1); }
  else if (f === 'cry' || f === 'sad') { porFx(el, 'fx-droop'); tone('sine', 520, 330, .3, .14); }
  else if (f === 'worry' || f === 'scared') { porFx(el, 'fx-shiver'); if (q) { tone('sine', 600, 900, .14, .13); } else tone('sine', 440, 380, .18, .1); }
  else if (f === 'smug') { porFx(el, 'fx-zoom'); tone('square', 300, 450, .1, .08); tone('square', 450, 600, .1, .08, .08); }
  else if (q) tone('sine', 600, 900, .14, .12);
  if (big && !ex.shake) { $('story').classList.remove('a-shake-s'); void $('story').offsetWidth; $('story').classList.add('a-shake-s'); noise(.15, .12, 900); }   // 「！！」は かるく ゆらす
}
function drawStory() {
  const [w, f, t, ex = {}] = story.def.lines[story.i];
  if (ex.bg) { $('storyBg').src = IMG[ex.bg].src; anim($('storyBg'), 'a-fade'); }
  if (ex.cg) { story.cg = ex.cg; $('storyCg').src = IMG[ex.cg].src; $('storyCg').classList.add('show'); anim($('storyCg'), 'a-fade'); }
  else if (ex.cg === null && story.cg) { story.cg = null; $('storyCg').classList.remove('show'); }
  if (ex.black === true) $('storyBlack').classList.add('show'); else if (ex.black === false) $('storyBlack').classList.remove('show');   // あんてん（ナレーション）
  if (ex.shake) { anim($('story'), 'a-shake'); se('boom'); }
  if (ex.clearR) story.R = null;   // まおうが かえった あと など：みぎの たちえを けす
  if (w === 'a' && f) story.L = ST.FACE.a[f]; else if (w && f) story.R = ST.FACE[w][f];
  const pl = $('pL'), pr = $('pR'), cg = !!story.cg;
  pl.style.display = story.L && !cg ? '' : 'none'; pr.style.display = story.R && !cg ? '' : 'none';
  if (story.L) pl.src = IMG[story.L].src; if (story.R) pr.src = IMG[story.R].src;
  pl.classList.toggle('back', w !== 'a' && !!story.R); pr.classList.toggle('back', w === 'a' || !w);
  pl.classList.toggle('solo', !story.R);   // アーネシ ひとりの ときは まん中
  const who = w === 'a' ? $('pL') : w ? $('pR') : null; if (who) { who.classList.remove('in'); void who.offsetWidth; who.classList.add('in'); }
  $('who').textContent = ST.WHO[w]; $('who').style.display = w ? '' : 'none';
  typeLine(t); storyFx(w, f, t, ex);
  $('pageNo').textContent = `${story.i + 1} / ${story.def.lines.length}`;
  $('nextBtn').textContent = story.i === story.def.lines.length - 1 ? 'すすむ（Enter）' : 'つぎへ（Enter）';
}
function storyNext() { if (!story) return; if (typeDone()) return; se('ok'); if (++story.i >= story.def.lines.length) return storyEnd(); drawStory(); }
function storyEnd() {
  if (!story) return; if (typ) { clearInterval(typ.iv); typ = null; } const st = story; story = null; markSeen(st.id); $('storyCg').classList.remove('show');
  if (st.def.next) { $('storyBlack').classList.add('show'); setTimeout(() => { showStory(st.def.next, st.after); $('storyBlack').classList.remove('show'); }, 900); }   // つぎの はなしへは あんてんして つなぐ
  else { $('storyBlack').classList.remove('show'); st.after(); }
}
// バトルの とちゅうの 会話（まおう）：時間を止めて 上の まどに
let btalk = null;
function battleTalk(id) {
  if (S.tut || !ST.S[id] || seenStory(id)) return Promise.resolve();
  const def = ST.S[id]; markSeen(id); stopInput();
  return new Promise(res => {
    btalk = { def, i: 0, res, back: mode }; mode = 'bstory';
    $('tutBox').classList.add('show', 'talkbox'); anim($('tutBox'), 'a-d');
    $('tutQuit').textContent = 'スキップ'; $('tutQuit').classList.add('show'); drawBTalk();
  });
}
function drawBTalk() {
  const [w, f, t] = btalk.def.lines[btalk.i];
  $('tutFace').src = IMG[ST.FACE[w][f] || 'witch_normal'].src;
  $('tutText').innerHTML = `<span class="who">${ST.WHO[w]}</span><br>${t.replace(/\n/g, '<br>')}`; anim($('tutText'), 'a-u');
  $('tutNext').style.display = ''; $('tutNext').textContent = 'つぎへ（Enter）';
}
function bTalkNext(skip) {
  if (!btalk) return; se('ok');
  if (!skip && ++btalk.i < btalk.def.lines.length) return drawBTalk();
  const b = btalk; btalk = null; mode = b.back === 'bstory' ? 'play' : b.back;
  $('tutBox').classList.remove('show', 'talkbox'); $('tutQuit').classList.remove('show'); $('tutQuit').textContent = 'やめる'; b.res();
}
// せってい：おんがく・こうかおんの 大きさ、エフェクト、クレジット。「せ」を 20かい おすと デバッグモード
function toSetting() { resetArm = false; $('resetSave').textContent = 'しょきか（デバッグ）'; $('resetSave').classList.remove('warn'); mode = 'setting'; showScreen('setting'); drawSetting(); anim($('stBack'), 'a-l'); animAll('#stBody .row, #credits', 'a-u', .05, .05); }
function drawSetting() {
  for (const k of ['bgm', 'se']) { $('v_' + k).textContent = vol[k]; $('b_' + k).style.width = vol[k] * 10 + '%'; }
  const dbg = store.get('km_debug', '0') === '1'; sel(); $('dbgMark').style.display = dbg ? '' : 'none'; $('resetSave').style.display = dbg ? '' : 'none';
}
function setVol(k, d) {
  vol[k] = Math.max(0, Math.min(10, vol[k] + d)); store.set('km_vol_' + k, String(vol[k]));
  if (master) master.gain.value = .5 * vol.se / 7; if (bgmGain) bgmGain.gain.value = .45 * vol.bgm / 7;
  se('ok'); drawSetting();
}
// デバッグモードのときだけ：セーブデータを しょきか（2かい おして けってい）
let resetArm = false;
$('resetSave').onclick = () => {
  if (!resetArm) { resetArm = true; se('miss'); $('resetSave').textContent = 'もう1かい おすと けす'; $('resetSave').classList.add('warn'); return; }
  try { Object.keys(localStorage).filter(k => k.startsWith('km_') && k !== 'km_debug').forEach(k => localStorage.removeItem(k)); } catch (e) {}   // デバッグモードは のこす
  location.reload();
};
// ---------- セーブデータの かきだし・よみこみ（QRの がぞう） ----------
// なかみ：km_ で はじまる データ ぜんぶ（デバッグ いがい）を JSONにして ちぢめる（deflate）。さいしょの 3バイトは "KM" + しるし（1=ちぢめた 0=そのまま）
async function deflate(u8, inflate) {
  if (typeof CompressionStream === 'undefined') return null;
  const cs = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer());
}
async function packSave() {
  const o = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith('km_') && k !== 'km_debug') o[k.slice(3)] = localStorage.getItem(k); } catch (e) {}
  const raw = new TextEncoder().encode(JSON.stringify(o)), z = await deflate(raw);
  const body = z && z.length < raw.length ? z : raw, out = new Uint8Array(body.length + 3);
  out.set([75, 77, body === raw ? 48 : 49]); out.set(body, 3); return out;
}
async function unpackSave(u8) {
  if (!u8 || u8.length < 4 || u8[0] !== 75 || u8[1] !== 77) return null;
  let body = u8.slice(3); if (u8[2] === 49) body = await deflate(body, true); if (!body) return null;
  try { const o = JSON.parse(new TextDecoder().decode(body)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
const saveSummary = get => { const J = (k, d) => { try { return JSON.parse(get(k)) || d; } catch (e) { return d; } }; const t = J('titles', []);
  return [['しょうごう', `${t.length} / ${D.TITLES.length}`], ['いしょう', `${D.COSTUMES.filter(c => c.id === 'none' || t.includes(c.title)).length} / ${D.COSTUMES.length}`], ['おはなし', `${J('seen', []).length} / ${ST.ORDER.length}`], ['まものずかん', `${J('zukan', []).length} / ${D.ZUKAN.length}`]]; };
async function makeSaveImage() {
  const bytes = await packSave(); let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  const qr = qrcode(0, 'L'); qr.addData(s, 'Byte'); qr.make();
  try { await document.fonts.load('800 20px MPR'); } catch (e) {}
  const cv = document.createElement('canvas'); cv.width = 800; cv.height = 1060; const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 1060); gr.addColorStop(0, '#3a2468'); gr.addColorStop(1, '#140c28'); x.fillStyle = gr; x.fillRect(0, 0, 800, 1060);
  x.strokeStyle = '#f3c969'; x.lineWidth = 8; x.strokeRect(14, 14, 772, 1032); x.lineWidth = 2; x.strokeRect(26, 26, 748, 1008);
  const lg = IMG.logo, lw = 520, lh = lg.naturalHeight / lg.naturalWidth * lw; x.drawImage(lg, 400 - lw / 2, 34, lw, Math.min(lh, 200));
  x.textAlign = 'center'; x.fillStyle = '#ffe9a0'; x.font = "800 34px MPR, sans-serif"; x.fillText('セーブデータ', 400, 270);
  const d = new Date(); x.fillStyle = '#fff'; x.font = "800 26px MPR, sans-serif"; x.fillText(`${d.getFullYear()}ねん ${d.getMonth() + 1}がつ ${d.getDate()}にち　${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 400, 312);
  const n = qr.getModuleCount(), q = 540, cell = Math.floor(q / (n + 8)), size = cell * (n + 8), qx = 400 - size / 2, qy = 336;
  x.fillStyle = '#fff'; x.fillRect(qx, qy, size, size); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect(qx + (c + 4) * cell, qy + (r + 4) * cell, cell, cell);
  const wi = costumeImg('witch_idle', opt.costume), sw = (wi.naturalWidth || wi.width) / 4, sh = wi.naturalHeight || wi.height; x.imageSmoothingEnabled = false;
  const wk = 120 / sh; x.drawImage(wi, 0, 0, sw, sh, 70, 880, sw * wk, 120);
  x.textAlign = 'left'; x.font = "800 24px MPR, sans-serif";
  saveSummary(k => store.get('km_' + k, '')).forEach(([a, b], i) => { x.fillStyle = '#cdbde8'; x.fillText(a, 200 + (i % 2) * 280, 926 + Math.floor(i / 2) * 44); x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText(b, 440 + (i % 2) * 280, 926 + Math.floor(i / 2) * 44); x.textAlign = 'left'; });
  x.textAlign = 'center'; x.fillStyle = '#9d8fbd'; x.font = "800 18px MPR, sans-serif"; x.fillText('けいさんマギカの タイトル →「データを よみこむ」で つかえるよ', 400, 1024);
  return cv;
}
$('saveBtn').onclick = async () => {
  se('ok'); const cv = await makeSaveImage(), url = cv.toDataURL('image/png'), d = new Date();
  $('saveImg').src = url; $('saveDl').dataset.fn = `keisan-magica-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.png`;
  $('saveOv').classList.add('show'); anim(document.querySelector('#saveOv .panel'), 'a-pop');
};
$('saveDl').onclick = () => { se('ok'); const a = document.createElement('a'); a.href = $('saveImg').src; a.download = $('saveDl').dataset.fn; document.body.appendChild(a); a.click(); a.remove(); };
$('saveClose').onclick = () => { se('ok'); $('saveOv').classList.remove('show'); };
let loadData = null;
$('loadBtn').onclick = () => { audio(); se('ok'); $('loadFile').value = ''; $('loadFile').click(); };
$('loadFile').onchange = async () => {
  const f = $('loadFile').files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image(); im.src = url; try { await im.decode(); } catch (e) { return loadErr('がぞうを ひらけなかったよ'); }
  let code = null;
  for (const m of [1, 1600 / Math.max(im.width, im.height), 900 / Math.max(im.width, im.height)]) {   // 大きすぎる がぞうは ちぢめて ためす
    const w = Math.round(im.width * Math.min(1, m)), h = Math.round(im.height * Math.min(1, m)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0, w, h); code = jsQR(c.getImageData(0, 0, w, h).data, w, h); if (code) break;
  }
  URL.revokeObjectURL(url);
  if (!code) return loadErr('QRコードが よみとれなかったよ');
  const o = await unpackSave(new Uint8Array(code.binaryData)); if (!o) return loadErr('けいさんマギカの データじゃ ないみたい');
  loadData = o; $('loadH').textContent = 'この データを よみこむ？';
  $('loadInfo').innerHTML = saveSummary(k => o[k] || '').map(([a, b]) => `<p><span>${a}</span>${b}</p>`).join('');
  $('loadWarn').style.display = ''; $('loadOk').style.display = ''; $('loadNo').textContent = 'やめる';
  $('loadOv').classList.add('show'); se('chest'); anim(document.querySelector('#loadOv .panel'), 'a-pop');
};
function loadErr(t) { loadData = null; se('miss'); $('loadH').textContent = 'よみこめなかったよ'; $('loadInfo').innerHTML = `<p style="justify-content:center">${t}</p>`; $('loadWarn').style.display = 'none'; $('loadOk').style.display = 'none'; $('loadNo').textContent = 'とじる'; $('loadOv').classList.add('show'); }
$('loadNo').onclick = () => { se('ok'); loadData = null; $('loadOv').classList.remove('show'); };
$('loadOk').onclick = () => {
  if (!loadData) return; se('level');
  try { Object.keys(localStorage).filter(k => k.startsWith('km_') && k !== 'km_debug').forEach(k => localStorage.removeItem(k)); for (const k in loadData) localStorage.setItem('km_' + k, String(loadData[k])); } catch (e) {}
  location.reload();
};
$('dbgMark').onclick = () => { if (store.get('km_debug', '0') !== '1') return; store.set('km_debug', '0'); se('ok'); bigToast('デバッグモード オフ'); drawSetting(); };
let seTap = 0;
function tapSe() {
  if (++seTap < 20) return;
  seTap = 0; store.set('km_debug', '1'); jset('km_seen', ST.ORDER.slice()); jset('km_clear_diff', ['easy', 'normal', 'hard']); jset('km_titles', D.TITLES.map(t => t.id));
  se('level'); bigToast('デバッグモード オン'); drawSetting();
}
function bigToast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
// タイトルの「おはなし」：見た おはなしを えらんで 見なおす
// コースが 8→6 に なったので、しょうすう・ぶんすうの きろくは けす
try { Object.keys(localStorage).filter(k => /^km_hs_(dec|frac1|frac2)(_|$)/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
if (!COURSES.some(c => c.id === opt.course)) { opt.course = 'kuku'; store.set('km_course', 'kuku'); }
{ const st = jget('km_stats', null); if (st && st.clears) { st.clears = st.clears.filter(c => COURSES.some(q => q.id === c)); jset('km_stats', st); } }
{ const sn = jget('km_seen', []); if (sn.includes('hard_clear') && !sn.includes('ending')) { sn.push('ending'); store.set('km_seen', JSON.stringify(sn)); } }
function toStoryList() {
  mode = 'slist'; showScreen('slist'); music('title');
  const seen = jget('km_seen', []);
  const btn = id => `<button data-s="${id}" ${seen.includes(id) ? '' : 'disabled'}>${seen.includes(id) ? ST.S[id].name.replace(/^.*：/, '') : '？？？'}</button>`;
  $('slGrid').innerHTML = D.DIFFS.filter(d => d.id !== 'extreme').map(d => `<div class="slRow"><div class="slLab">${d.n}</div>${ST.ORDER.filter(id => id.startsWith(d.id + '_')).map(btn).join('')}</div>`).join('') + `<div class="slRow end">${btn('ending')}</div>`;
  $('slGrid').querySelectorAll('button').forEach(b => b.onclick = () => { se('ok'); playStory(b.dataset.s); });
  anim($('slBack'), 'a-l'); animAll('#slGrid button', 'a-pop', .03, .04);
}
function playStory(id) { // バトル中の会話も、ふつうの おはなし画面で 見る
  const def = ST.S[id]; if (def.battle) def.bg = id.endsWith('down') ? 'bg_road_evening' : 'bg_road_evening';
  showStory(id, toStoryList);
}

// ---------- 画面の流れ：タイトル →（初回）おはなし →（初回）あそびかた？ → コース選択 → バトル → リザルト ----------
function setTitleWitch() { const c = wImg('witch_idle'); const url = c instanceof HTMLCanvasElement ? c.toDataURL() : c.src; $('titleArt').style.backgroundImage = `url(${url})`; $('cWitch').style.backgroundImage = `url(${url})`; }
// Canva版だけ：20:00〜7:59は まじょが ねている（タイトルで そうさ できない）
const CANVA = window.KM_EDITION === 'canva';
const sleeping = () => { if (!CANVA) return false; const h = new Date().getHours(); return h >= 20 || h < 8; };
$('ver').textContent = CANVA ? 'バージョン1.0 canva版　8:00-19:59までプレイ可能です' : 'ver 1.0';
setInterval(() => { if ((mode === 'title' || mode === 'sleep') && (mode === 'sleep') !== sleeping()) toTitle(); }, 20000);
function toTitle() {
  setTitleWitch();
  const zz = sleeping(); $('title').classList.toggle('sleep', zz);
  mode = zz ? 'sleep' : 'title'; showScreen('title'); music('title'); battleUI(false);
  if (zz) { anim($('logo'), 'a-d'); anim($('sleepBox'), 'a-pop', .2); return; }
  anim($('logo'), 'a-d'); animAll('#titleBtns button', 'a-l', .08, .15); anim($('titleArt'), 'a-pop', .2); anim($('titleShadow'), 'a-pop', .2);
}
// はじめて ひらいた とき：プレススタート →「はじまり」→ あそびかたを 見るか きく → タイトル。そのあとの「はじめる」は すぐ コースへ
function titleStart() { audio(); se('ok'); toCourse(); }
function afterStory() { if (store.get('km_tut', '0') !== '1') { mode = 'ask'; showScreen('tutAsk'); anim(document.querySelector('#tutAsk .panel'), 'a-pop'); } else toTitle(); }
function toCourse() {
  mode = 'course'; showScreen('course'); music('title'); battleUI(false);
  $('courseGrid').innerHTML = COURSES.map((c, i) => {
    const hs = Math.max(0, ...D.DIFFS.map(d => hsGet(c.id, d.id).s)) || '';
    return `<button class="cc" data-c="${c.id}"><img src="${IMG['k_' + c.id].src}" alt=""><div class="r"><div class="n">${c.name}</div><div class="g">${c.grade}　${i + 1}キー</div><div class="hs"><span>ハイスコア</span><b>${hs || 'ー'}</b></div></div></button>`;
  }).join('');
  $('courseGrid').querySelectorAll('.cc').forEach(b => b.onclick = () => chooseCourse(b.dataset.c));
    courseBusy = false; $('cWitch').classList.remove('cast'); setTitleWitch();
  anim($('courseBack'), 'a-l'); anim($('cWitch'), 'a-l'); animAll('#courseGrid .cc', 'a-pop', .05, .05);
}
const spriteUrl = key => { const c = wImg(key); return c instanceof HTMLCanvasElement ? c.toDataURL() : c.src; };
// コースを えらぶと、アーネシが その ボタンに まほうを うちこむ
let courseBusy = false;
function chooseCourse(id) {
  if (courseBusy) return; courseBusy = true; se('ok'); opt.course = id; store.set('km_course', id);
  const app = $('course').getBoundingClientRect(), k = app.width / 1366, w = $('cWitch'), card = document.querySelector(`#courseGrid .cc[data-c="${id}"]`);
  w.style.backgroundImage = `url(${spriteUrl('witch_cast')})`; w.classList.add('cast');
  const wr = w.getBoundingClientRect(), cr = card.getBoundingClientRect();
  const x0 = (wr.right - app.left) / k - 30, y0 = (wr.top - app.top) / k + wr.height / k * .38, x1 = (cr.left - app.left) / k + cr.width / k / 2, y1 = (cr.top - app.top) / k + cr.height / k / 2;
  const b = $('cBolt'); b.style.display = 'block';
  setTimeout(() => se('shot'), 120);
  b.animate([{ transform: `translate(${x0 - 24}px,${y0 - 24}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0 - 24}px,${y0 - 24}px) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${x1 - 24}px,${y1 - 24}px) scale(1.2)`, opacity: 1 }], { duration: 420, easing: 'ease-in', fill: 'forwards' })
    .onfinish = () => { b.style.display = 'none'; se('boom'); card.classList.add('hitc'); setTimeout(() => { card.classList.remove('hitc'); toDiff(); }, 380); };
}
// ---------- ハイスコア（コース×難易度で いちばんよい 1けん）・きろく ----------
function hsGet(c, d) { const v = jget(`km_hs_${c}_${d}`, null); if (v) return v; if (d === 'normal') { const o = +store.get('km_hs_' + c, '0'); if (o) return { s: o, r: '' }; } return { s: 0, r: '' }; }
const rankOf = (score, clear) => { const r = (D.RANKS.find(x => score >= x[1] * DIFF().rank) || ['C'])[0]; return clear ? r : (r === 'S' || r === 'A' ? 'B' : r); };
const rkHtml = r => `<div class="rk ${r || 'none'}">${r || 'ー'}</div>`;
// なんいど画面：カードは 300×450 で そろえる。エクストリームは「むずかしい」クリアまで かくす。
// はじめて あらわれる ときは 3まいの ならびから 4まいの ならびへ うごく
const diffLeft = (n, i) => { const g = n === 4 ? 22 : 56, tot = n * 300 + (n - 1) * g; return (1366 - tot) / 2 + i * (300 + g); };
function toDiff() {
  mode = 'diff'; showScreen('diff'); battleUI(false);
  $('diffSub').textContent = `${course().name}コース（${course().grade}）`;
  const ext = diffOpen('extreme'), reveal = ext && !jget('km_ext_seen', 0), DS = D.DIFFS.filter(d => d.id !== 'extreme' || ext), n0 = reveal ? 3 : DS.length;
  $('diffCards').innerHTML = DS.map((d, i) => { const h = hsGet(opt.course, d.id), op = diffOpen(d.id), pv = D.DIFFS.find(x => x.id === PREV_DIFF[d.id]), ds = course().DESC[d.id];
    return `<button class="dc ${d.id}${op ? '' : ' lock'}${reveal && d.id === 'extreme' ? ' hid' : ''}" data-d="${d.id}" ${op ? '' : 'disabled'} style="left:${diffLeft(reveal && d.id === 'extreme' ? 4 : n0, i)}px"><div class="n">${d.n}</div><div class="k">${op ? `${i + 1}キー` : 'まだ えらべないよ'}</div>
      <div class="s">${op ? d.s : ''}</div><div class="q">${op ? 'でる もんだい' : ''}</div>
      <ul>${op ? ds.map((x, w) => `<li><i>${w + 1}</i><span>${x}</span></li>`).join('') : `<li class="lk">「${pv.n}」を<br>どれかの コースで<br>クリアすると あくよ</li>`}</ul>
      <div class="best"><div><span>ハイスコア</span><b>${h.s || 'ー'}</b></div>${rkHtml(h.r)}</div></button>`; }).join('');
  $('diffCards').querySelectorAll('.dc').forEach(b => b.onclick = () => chooseDiff(b.dataset.d));
  $('diffNote').textContent = `クリックか、1〜${n0}の キーで えらべるよ`;
  anim($('diffBack'), 'a-l'); animAll('#diffCards .dc:not(.hid)', 'a-pop', .06, .05);
  if (reveal) setTimeout(() => {
    if (mode !== 'diff') return; jset('km_ext_seen', 1);
    $('diffCards').querySelectorAll('.dc').forEach((b, i) => { b.style.left = diffLeft(4, i) + 'px'; });
    setTimeout(() => { const x = document.querySelector('#diffCards .dc.extreme'); if (!x) return; x.classList.remove('hid'); anim(x, 'a-pop'); se('level'); $('diffNote').textContent = 'あたらしい なんいど「エクストリーム」が あらわれた！'; anim($('diffNote'), 'a-pop'); }, 650);
  }, 900);
}
function chooseDiff(id) { if (!diffOpen(id)) return; se('ok'); opt.diff = id; store.set('km_diff', id); if (ST.S[id + '_op'] && !seenStory(id + '_op')) showStory(id + '_op', startGame); else startGame(); }
let recTab = 'hs', zPage = 0;
function toRecords(tab) {
  audio(); se('ok'); mode = 'records'; showScreen('records'); recTab = tab || recTab; zPage = 0; renderRec();
  anim($('recBack'), 'a-l'); animAll('#recTabs button', 'a-d', .05);
}
// ずかんの 絵：1コマめの「絵が ある ところ」を はかって 大きさを そろえる（すきまの おおい 絵も ちいさく ならない）。ボスは ひとまわり 大きく
const bboxCache = {};
function frameBox(k) {
  if (bboxCache[k]) return bboxCache[k];
  const def = EN[k], im = IMG[k], c = document.createElement('canvas'); c.width = def.w; c.height = def.h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, def.w, def.h, 0, 0, def.w, def.h);
  let d; try { d = x.getImageData(0, 0, def.w, def.h).data; } catch (e) { return { x: 0, y: 0, w: def.w, h: def.h }; }
  let x0 = def.w, y0 = def.h, x1 = 0, y1 = 0;
  for (let y = 0; y < def.h; y++) for (let xx = 0; xx < def.w; xx++) if (d[(y * def.w + xx) * 4 + 3] > 20) { x0 = Math.min(x0, xx); y0 = Math.min(y0, y); x1 = Math.max(x1, xx); y1 = Math.max(y1, y); }
  return (bboxCache[k] = x1 >= x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w: def.w, h: def.h });
}
function zThumb(cvs, z, seen) {
  const b = frameBox(z.base), im = tinted(z.base, z.f), x = cvs.getContext('2d'), W = cvs.width, H = cvs.height;
  const s = Math.min((z.boss ? 86 : 58) / Math.sqrt(b.w * b.h), (W - 10) / b.w, (H - 4) / b.h), dw = b.w * s, dh = b.h * s;   // めんせきで そろえる（ひらたい スライムも ほそい とりも おなじくらいの 見た目に）
  x.imageSmoothingEnabled = false; x.clearRect(0, 0, W, H); if (!seen) x.filter = 'brightness(0) opacity(.6)';
  x.save(); x.translate(W / 2, H - 2); x.scale(-1, 1); x.drawImage(im, b.x, b.y, b.w, b.h, -dw / 2, -dh, dw, dh); x.restore();
}
// いしょう：1コマめを canvas に。まだ もっていない いしょうは まっくろ
const costumeGot = c => c.id === 'none' || jget('km_titles', []).includes(c.title);
function drawCostume(cv, cid, locked) {
  const im = costumeImg('witch_idle', cid), sw = (im.naturalWidth || im.width) / 4, sh = im.naturalHeight || im.height, x = cv.getContext('2d');
  x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false;
  const k = Math.min(cv.width / sw, cv.height / sh), w = sw * k, h = sh * k;
  x.drawImage(im, 0, 0, sw, sh, (cv.width - w) / 2, cv.height - h, w, h);
  if (locked) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05030a'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; }
}
function wearCostume(id) { opt.costume = id; store.set('km_costume', id); setTitleWitch(); }
function renderRec() {
  document.querySelectorAll('#recTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === recTab));
  const body = $('recBody');
  if (recTab === 'hs') {
    const DS = D.DIFFS.filter(d => d.id !== 'extreme' || diffOpen('extreme'));
    body.innerHTML = `<table class="hsT${DS.length > 3 ? ' four' : ''}"><tr><th></th>${DS.map(d => `<th>${d.n}</th>`).join('')}</tr>${COURSES.map(c => `<tr><td><img src="${IMG['k_' + c.id].src}" alt="">${c.name}</td>${DS.map(d => { const h = hsGet(c.id, d.id); return `<td><div class="cell"><span class="sc">${h.s || 'ー'}</span>${rkHtml(h.r)}</div></td>`; }).join('')}</tr>`).join('')}</table>`;
  } else if (recTab === 'zukan') {
    const seen = jget('km_zukan', []), per = 10, pages = Math.ceil(D.ZUKAN.length / per); zPage = Math.min(zPage, pages - 1);
    const list = D.ZUKAN.slice(zPage * per, zPage * per + per);
    body.innerHTML = `<div class="recSum">みつけた まもの ${D.ZUKAN.filter(z => seen.includes(z.id)).length} / ${D.ZUKAN.length}</div>
      <div id="zGrid" style="margin-top:24px">${list.map(z => { const ok = seen.includes(z.id); return `<div class="zc${z.boss ? ' boss' : ''}${ok ? '' : ' no'}"><canvas width="220" height="104" data-z="${z.id}"></canvas><div class="n">${ok ? z.n : '？？？'}</div><div class="h">${ok ? `たいりょく ${z.hp}` : ''}</div><div class="t">${ok ? z.t : (z.boss ? 'ボス' : 'まだ みつけていない')}</div></div>`; }).join('')}</div>
      <div id="zNav"><button id="zPrev">まえへ</button><span>${zPage + 1} / ${pages}</span><button id="zNext">つぎへ</button></div>`;
    body.querySelectorAll('canvas').forEach(c => { const z = D.ZUKAN.find(q => q.id === c.dataset.z); zThumb(c, z, seen.includes(z.id)); });
    $('zPrev').disabled = zPage === 0; $('zNext').disabled = zPage >= pages - 1;
    $('zPrev').onclick = () => { se('ok'); zPage--; renderRec(); }; $('zNext').onclick = () => { se('ok'); zPage++; renderRec(); };
  } else if (recTab === 'cos') {
    const cur = D.COSTUMES.find(c => c.id === opt.costume) || D.COSTUMES[0];
    body.innerHTML = `<div class="recSum">いま きている いしょう：${cur.n}　（もっている いしょうを クリックすると きがえるよ）</div>
      <div id="cosGrid">${D.COSTUMES.map(c => { const ok = costumeGot(c), T = D.TITLES.find(t => t.id === c.title);
        return `<button class="cos${ok ? '' : ' no'}${c.id === opt.costume ? ' on' : ''}" data-c="${c.id}" ${ok ? '' : 'disabled'}><canvas width="120" height="150"></canvas><div class="n">${ok ? c.n : '？？？'}</div><div class="t">${c.id === opt.costume ? 'きている' : ok ? 'クリックで きがえる' : `しょうごう「${T.n}」<br>${T.t}`}</div></button>`; }).join('')}</div>`;
    body.querySelectorAll('.cos').forEach(b => { drawCostume(b.querySelector('canvas'), b.dataset.c, b.disabled); b.onclick = () => { se('level'); wearCostume(b.dataset.c); renderRec(); }; });
  } else {
    const got = jget('km_titles', []);
    body.innerHTML = `<div class="recSum">しょうごう ${got.length} / ${D.TITLES.length}　そうダメージ ${jget('km_stats', {}).total || 0}　そうせいかいすう ${jget('km_stats', {}).correct || 0}</div>
      <div id="tGrid" style="margin-top:24px;height:496px">${D.TITLES.map(t => { const ok = got.includes(t.id); return `<div class="tc${ok ? '' : ' no'}"><img src="${IMG.ui_trophy.src}" alt=""><div class="n">${ok ? t.n : '？？？'}</div><div class="t">${t.t}</div></div>`; }).join('')}</div>`;
  }
}
// 称号：ゲームのおわりに しらべる
function checkTitles(clear, rank) {
  const st = jget('km_stats', { total: 0, bosses: [], clears: [] });
  st.total = (st.total || 0) + S.totalDmg; st.correct = (st.correct || 0) + S.correct; st.bosses = [...new Set([...(st.bosses || []), ...S.bossKills])];
  if (clear) st.clears = [...new Set([...(st.clears || []), opt.course])];
  jset('km_stats', st);
  const zk = jget('km_zukan', []), got = jget('km_titles', []), add = [];
  const cond = { clear1: clear, chain10: S.maxChain >= 10, chain25: S.maxChain >= 20, combo30: S.maxCombo >= 30, combo60: S.maxCombo >= 60, nomiss: S.nomiss,
    fullhp: clear && S.hp >= S.hpMax, hard: clear && opt.diff === 'hard', dmg1000: S.maxHit >= 1000, extreme: clear && opt.diff === 'extreme', rankS: rank === 'S',
    bosses: Object.keys(D.BOSSES).every(b => st.bosses.includes(b)), zukan: D.ZUKAN.every(z => zk.includes(z.id)), total1m: st.total >= 1000000, allcourse: COURSES.every(c => st.clears.includes(c.id)) };
  for (const t of D.TITLES) if (cond[t.id] && !got.includes(t.id)) { got.push(t.id); add.push(t); }
  jset('km_titles', got); return add;
}
function battleUI(tut) {
  $('tutQuit').classList.toggle('show', !!tut);
  if (mode !== 'play') return;
  anim($('timeBox'), 'a-d'); anim(tut ? $('tutQuit') : $('pauseBtn'), 'a-d');
  ['hud', 'face', 'lvBadge', 'gauges', 'items'].forEach((id, i) => anim($(id), 'a-u', i * .05));
  animAll('.stat', 'a-u', .05, .1); anim($('pad'), 'a-r', .1);
}
function setKeys() {}   // 小数・分数の キーは なくした（せいすうだけ）
function startGame() {
  audio(); newGame(false); uiCache = {}; mode = 'play'; showScreen(null); battleUI(false); setKeys();
  waveIntro(S.wave);
}
// なんいどの かいほう：やさしいを クリア → ふつう、ふつうを クリア → むずかしい（おはなしの じゅんばん）
const PREV_DIFF = { normal: 'easy', hard: 'normal', extreme: 'hard' };
const diffOpen = id => !PREV_DIFF[id] || jget('km_clear_diff', []).includes(PREV_DIFF[id]);
if (jget('km_clear_diff', []).length || jget('km_seen', []).some(x => x.endsWith('_clear'))) jset('km_clear_once', 1);
{ const cd = jget('km_clear_diff', []), sn = jget('km_seen', []); for (const d of ['easy', 'normal', 'hard']) if (sn.includes(d + '_clear') && !cd.includes(d)) cd.push(d); jset('km_clear_diff', cd); }   // まえの セーブ
function endGame(clear) {
  if (mode === 'end' || mode === 'story') return;
  if (clear && !S.tut) { const cd = jget('km_clear_diff', []); if (!cd.includes(opt.diff)) { cd.push(opt.diff); jset('km_clear_diff', cd); } }
  const sid = `${opt.diff}_clear`;
  if (clear && !S.tut && ST.S[sid] && !seenStory(sid)) { music(null); $('cutin').classList.remove('show'); showStory(sid, () => showResult(true)); return; }   // はじめて クリア：おはなし → リザルト
  showResult(clear);
}
let costQ = [];
function costNext() {
  if (mode !== 'end') { costQ = []; return; }
  const c = costQ.shift(); if (!c) { $('costGet').classList.remove('show'); return; }
  $('costName').textContent = c.n; drawCostume($('costCv'), c.id, false);
  $('costGet').classList.add('show'); se('chest'); anim(document.querySelector('#costGet .panel'), 'a-pop');
}
function showResult(clear) {
  mode = 'end'; music(clear ? 'win' : 'lose'); $('cutin').classList.remove('show');
  if (clear) S.score += S.hp * 100;
  const rank = rankOf(S.score, clear), prevB = hsGet(opt.course, opt.diff), old = prevB.s, rec = S.score > old;
  if (rec) jset(`km_hs_${opt.course}_${opt.diff}`, { s: S.score, r: rank });
  const newT = checkTitles(clear, rank);
  costQ = D.COSTUMES.filter(c => newT.some(t => t.id === c.title)); if (costQ.length) setTimeout(costNext, 2300);
  $('endRank').innerHTML = rkHtml(rank);
  const shT = newT.length > 3 ? newT.slice(0, 2) : newT;   // 3つまで。4つ いじょうは「ほか ◯こ」
  $('newTitles').innerHTML = newT.length ? `<span>しょうごう</span>${shT.map(t => `<b>${t.n}</b>`).join('')}${newT.length > 3 ? `<i>ほか ${newT.length - 2}こ</i>` : ''}` : '';
  // アーネシの ふきだし
  const RL = D.RESULT_LINES, firstClear = clear && !jget('km_clear_once', 0);
  if (clear) jset('km_clear_once', 1);
  const kind = !clear ? 'lose' : firstClear ? 'first' : rec && S.score > 0 ? 'record' : (opt.diff === 'hard' || opt.diff === 'extreme') && Math.random() < .5 ? 'hard' : S.tries > 20 && S.tries === S.correct ? 'nomiss' : S.hp === 1 ? 'close' : rank;
  $('endTalk').textContent = pick(RL[kind] || RL.B); $('endTalk').classList.remove('show');
  setTimeout(() => { if (mode === 'end') { $('endTalk').classList.add('show'); anim($('endTalk'), 'a-pop'); } }, 1900);
  $('endTitle').textContent = clear ? 'クリア！' : 'ゲームオーバー';
  $('endCourse').textContent = `${course().name}コース・${DIFF().n}`;
  $('endImg').src = clear ? IMG.result_win.src : IMG.result_lose.src; $('endArt').classList.toggle('win', clear);
  $('newRec').classList.toggle('show', rec && S.score > 0);
  $('hiLine').textContent = rec ? `まえの ハイスコア ${old}` : `ハイスコア ${old}`;
  const tt = Math.min(S.t, GAME_LEN);
  const rows = [['たおした かず', S.kills], ['さいだいコンボ', S.maxCombo], ['さいだいチェーン', S.maxChain], ['せいかい（りつ）', `${S.correct}（${S.tries ? Math.round(S.correct / S.tries * 100) : 0}%）`], ['レベル', S.lv], ['そうダメージ', S.totalDmg], ['さいだいダメージ', S.maxHit], ['いきのこった じかん', `${Math.floor(tt / 60)}:${String(Math.floor(tt % 60)).padStart(2, '0')}`]];
  $('stats').innerHTML = rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  showScreen('end'); se(clear ? 'combo' : 'miss');
  anim(document.querySelector('#end .panel'), 'a-pop'); anim($('endArt'), 'a-l', .2); anim($('endScore'), 'a-r', .25); anim($('endRank'), 'a-pop', 1.5); anim($('newTitles'), 'a-u', 1.7); animAll('#stats div', 'a-u', .06, .35); animAll('#endBtns button', 'a-u', .08, .8);
  const final = S.score, t0 = performance.now(); $('vEndScore').textContent = '0';   // スコアがふえていく
  const step = () => { const k = Math.min(1, (performance.now() - t0) / 1200); $('vEndScore').textContent = String(Math.round(final * (1 - Math.pow(1 - k, 3)))); if (k < 1 && mode === 'end') requestAnimationFrame(step); };
  setTimeout(() => requestAnimationFrame(step), 300);
}
function pause(on) {
  if (on && (mode === 'play' || mode === 'pick') && S.dying < 0 && !S.tut) { pausedFrom = mode; mode = 'pause'; quitReset(); stopInput(); musicPause(true); se('ok'); $('pause').classList.add('show'); $('tip').classList.remove('show'); anim(document.querySelector('#pause .panel'), 'a-pop'); }
  else if (!on && mode === 'pause') { mode = pausedFrom; musicPause(false); se('ok'); $('pause').classList.remove('show'); }
}

// ---------- チュートリアル（アーネシがやってみせる。プレイヤーは操作しない） ----------
let tutRes = null, tutAbort = false;
const TUT_HL = ['rowHP', 'rowSP', 'rowEX', 'lvBadge', 'pad', 'sp', 'items'];
// チュートリアル：説明しているものに枠。ほかの所は ほんのり暗くする
function hl(ids) {
  TUT_HL.forEach(id => { const el = $(id), on = ids.includes(id); el.classList.toggle('hl', on); if (on && getComputedStyle(el).position === 'static') el.style.position = 'relative'; });
  $('tutDim').classList.toggle('show', ids.length > 0);
}
function say(txt, ids = [], btn = true) {
  if (tutAbort) throw 'abort';
  $('tutText').innerHTML = txt; hl(ids); $('tutNext').style.display = btn ? '' : 'none'; anim($('tutText'), 'a-u');
  if (!btn) return Promise.resolve();
  return new Promise(res => { tutRes = res; });
}
function tutNext() { if (tutRes) { se('ok'); $('tutNext').style.display = 'none'; const r = tutRes; tutRes = null; r(); } }
async function tw(sec) { await wait(sec); if (tutAbort) throw 'abort'; }
async function autoType(ans) { for (const ch of ans) { await tw(.35); press(ch, true); } await tw(.4); hl([]); await tw(.25); press('enter', true); }   // うったら 明るく もどしてから こうげき
async function arrive() { for (let i = 0; i < 60 && S.enemies.some(e => !e.dead && e.x > e.stopX + .5); i++) await tw(.1); }
function tutEnemy(k, a, q, x, y, stopX) { const e = mkEnemy(k, a, q); e.x = x; e.y = y; e.stopX = stopX; S.enemies.push(e); return e; }
async function runTutorial(after) {
  tutAbort = false; const saveCourse = opt.course; opt.course = 'add1';   // チュートリアルは たし算
  audio(); newGame(true); uiCache = {}; mode = 'play'; showScreen(null); battleUI(true); setKeys(); music('w0');
  $('tutFace').src = IMG.face_normal.src; $('tutBox').classList.add('show'); anim($('tutBox'), 'a-d');
  try {
    await say(`あたしは ${NAME}。あそびかたを おしえるね。<br>まずは したの ゲージから。`, []);
    await say('これは <b>たいりょく</b>ゲージ。<br>てきに さわられると へって、0で ゲームオーバー。', ['rowHP']);
    await say('これは <b>ひっさつ</b>ゲージ。てきを たおすと たまるよ。<br>チェーンや コンボで たおすと、たくさん たまる！', ['rowSP']);
    await say('これは <b>けいけんち</b>ゲージ。<br>ジェムを ひろうと たまるよ。', ['rowEX']);
    await say('いっぱいに なると、レベルが あがるよ。<br>いまは レベル1。', ['rowEX', 'lvBadge']);
    tutEnemy('slime', '6', '2＋4', W + 30, 200, 300); tutEnemy('slime', '6', '3＋3', W + 70, 236, 340); tutEnemy('slime', '6', '5＋1', W + 110, 214, 380); tutEnemy('slime', '8', '3＋5', W + 150, 246, 430);
    await say('てきが きたよ。あたまの うえの しきを みてね。', [], false); await arrive(); await tw(1.2);
    await say('こたえを いれて Enter。<br><b>おなじ こたえの てきは、ぜんぶ いっきに</b> たおせるよ。', ['pad']);
    await say('2＋4、3＋3、5＋1 は ぜんぶ 6。<br>やってみるね。', ['pad']);
    await say('「6」と いれて……', ['pad'], false); await autoType('6'); await tw(1.6);
    await say('3たい いっきに たおせた！<br>たおすと ジェムが でて、けいけんちが たまるよ。', ['rowEX']);
    await say('キーボードの すうじキーと Enter でも<br>こたえられるよ。やりやすい ほうで どうぞ。', ['pad']);
    S.up.blast = 2;
    tutEnemy('slime', '9', '4＋5', W + 30, 240, 452); tutEnemy('slime', '10', '3＋7', W + 60, 250, 410);
    await say('こんどは <b>ばくふう</b>。<br>たおした てきの まわりの てきも まきこめるよ。', [], false); await arrive(); await tw(1.6);
    await say('きいろい わが、ばくふうの とどく はんい。', [], false); await tw(1.6);
    await say('3＋5 の こたえ「8」を いれると……<br>となりの てきも まきこむよ。', ['pad'], false); await autoType('8'); await tw(1.8);
    await say('ばくふうで まとめて たおせた！<br>はんいは レベルアップで ひろげられるよ。', []);
    S.up.blast = 0;
    [['12', '5＋7'], ['14', '6＋8'], ['15', '7＋8'], ['16', '9＋7'], ['18', '9＋9']].forEach(([a, q], i) => tutEnemy('slime', a, q, W + 30 + i * 26, LANES[1 + i], 150 + i * 22));
    await arrive(); await tw(.4); setFace('face_damage', 2);
    await say('うわっ、かこまれて ピンチに なっちゃった……<br>でも こんな ときは！', []);
    S.tutSp = true; S.sp = 100; pulse('rowSP');
    await say('ひっさつゲージが いっぱいに なったら、<br><b>Spaceキー</b>か この ボタンで <b>ひっさつわざ</b>！', ['sp', 'rowSP']);
    hl([]); $('tutBox').classList.remove('show'); fireSpecial(); await tw(3.4); $('tutBox').classList.add('show');
    await say('まとめて ふきとばせた！<br>ピンチの ときこそ、ひっさつわざを つかおう。', []);
    await say('ひっさつわざは 3しゅるい。たからばこで かえられるよ。<br>てに いれた ものは、したの もちものに ならぶよ。', ['items']);
    S.lv = 2; const p = openPick('lv');
    await say('レベルが あがると、つよく なる ほうほうを<br>3つから えらべるよ。', [], false); await new Promise(r => setTimeout(r, 2600));
    if (tutAbort) throw 'abort';
    await say('<b>20びょう</b> たつと、じどうで きまるよ。<br>こんかいは あたしが えらぶね。', [], false); await new Promise(r => setTimeout(r, 2400));
    if (tutAbort) throw 'abort';
    choosePick(0); await p;
    await say('いりょく・ばくふう・ひっさつ、どれを そだてても<br>クリアできるよ。さあ、やってみよう！', []);
  } catch (e) { if (e !== 'abort') console.error(e); }
  $('tutBox').classList.remove('show'); hl([]); $('pick').classList.remove('show'); $('cutin').classList.remove('show'); tutRes = null;
  store.set('km_tut', '1'); opt.course = saveCourse; S.tut = false; mode = 'menu';
  if (after === 'title') toTitle(); else toCourse();
}
function quitTutorial() { tutAbort = true; se('ok'); if (tutRes) { const r = tutRes; tutRes = null; r(); } if (mode === 'pick') { $('pick').classList.remove('show'); mode = 'play'; const d = pickDone; pickDone = null; if (d) d(); } }

// ---------- イベント ----------
// 画面に あわせる（スマホは アドレスバーの のびちぢみも あるので visualViewport で はかる。まなびバトル2と おなじ やり方）
function fit() {
  const v = window.visualViewport, W = v ? v.width : innerWidth, H = v ? v.height : innerHeight;
  const s = Math.min(W / 1366, H / 768), app = $('app'); app.style.transform = `scale(${s})`; app.style.left = `${(W - 1366 * s) / 2}px`; app.style.top = `${(H - 768 * s) / 2}px`;
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
document.addEventListener('fullscreenchange', fit); document.addEventListener('webkitfullscreenchange', fit);
fit(); setTimeout(fit, 100);
// Androidだけ：タップ（指を はなしたとき）の たびに、ぜんがめんで なければ ぜんがめんに もどす（ブラウザの きまりで タップの ときしか はじめられない）
const ANDROID = /Android/i.test(navigator.userAgent || '');
if (ANDROID) { document.documentElement.classList.add('mob'); document.addEventListener('pointerup', androidFull, true); }
addEventListener('keydown', ev => {
  const k = ev.key;
  if (mode === 'press') { pressStart(); ev.preventDefault(); return; }
  if (/^[0-9]$/.test(k)) press(k);
  else if (k === 'Backspace' || k === 'Delete') press('back');
  else if (k === 'Enter') press('enter');
  else if (k === ' ') trySpecial();
  else if (k === 'Escape') { if (mode === 'play' && S.tut) quitTutorial(); else if (mode === 'play' || mode === 'pick') pause(true); else if (mode === 'pause') pause(false); else if (mode === 'story') { se('ok'); storyEnd(); } else if (mode === 'bstory') bTalkNext(true); else if (mode === 'slist' || mode === 'setting') { se('ok'); toTitle(); } else if (mode === 'diff') { se('ok'); toCourse(); } else if (mode === 'records' || mode === 'course') { se('ok'); toTitle(); } }
  else return;
  ev.preventDefault();
});
document.querySelectorAll('#keys button').forEach(b => b.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!S.tut) press(b.dataset.k); }));
$('sp').addEventListener('pointerdown', ev => { ev.preventDefault(); trySpecial(); });
$('pauseBtn').onclick = () => { audio(); if (mode === 'play' || mode === 'pick') pause(true); else if (mode === 'pause') pause(false); };
$('resume').onclick = () => pause(false);
// ポーズの「コースをえらぶ」は 1かい けいこく してから
let quitArm = false;
function quitReset() { quitArm = false; $('quit').textContent = 'コースをえらぶ'; $('quit').classList.remove('warn'); $('pauseMsg').textContent = 'ゲームを とめているよ'; }
$('costOk').onclick = () => { se('ok'); costNext(); };
$('quit').onclick = () => {
  if (!quitArm) { se('miss'); quitArm = true; $('quit').textContent = 'ほんとうに やめる'; $('quit').classList.add('warn'); $('pauseMsg').textContent = 'やめると、この バトルの スコアは のこらないよ'; anim($('pauseMsg'), 'a-pop'); return; }
  se('ok'); quitReset(); toCourse();
};
$('again').onclick = () => { se('ok'); startGame(); }; $('toCourse').onclick = () => { se('ok'); toCourse(); };
$('tStart').onclick = titleStart;
$('tHow').onclick = () => { audio(); se('ok'); runTutorial('title'); };
$('tStory').onclick = () => { audio(); se('ok'); toStoryList(); };
$('slBack').onclick = () => { se('ok'); toTitle(); };
$('tSet').onclick = () => { audio(); se('ok'); toSetting(); };
$('stBack').onclick = () => { se('ok'); toTitle(); };
$('seBtn').addEventListener('pointerdown', tapSe);
document.querySelectorAll('[data-vol]').forEach(b => b.onclick = () => { audio(); setVol(b.dataset.vol, +b.dataset.d); });
$('courseBack').onclick = () => { se('ok'); toTitle(); };
$('diffBack').onclick = () => { se('ok'); toCourse(); };
$('tRec').onclick = () => toRecords('hs');
$('recBack').onclick = () => { se('ok'); toTitle(); };
document.querySelectorAll('#recTabs button').forEach(b => b.onclick = () => { se('ok'); recTab = b.dataset.tab; renderRec(); });
// 会話は ウインドウの どこを おしても つぎへ
$('msg').onclick = () => { if (mode === 'story') storyNext(); };
$('skip').onclick = () => { se('ok'); storyEnd(); };
$('askYes').onclick = () => { se('ok'); runTutorial('title'); };
$('askNo').onclick = () => { se('ok'); store.set('km_tut', '1'); toTitle(); };
$('tutBox').onclick = () => { if (btalk) bTalkNext(); else if (tutRes) tutNext(); }; $('tutQuit').onclick = () => btalk ? bTalkNext(true) : quitTutorial();
document.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { audio(); se('ok'); opt.low = b.dataset.fx === '1'; store.set('km_fx', opt.low ? '1' : '0'); sel(); });
document.querySelectorAll('[data-ki]').forEach(b => b.onclick = () => { se('ok'); opt.keepIn = b.dataset.ki === '1'; store.set('km_keepin', opt.keepIn ? '1' : '0'); sel(); });
function sel() { document.querySelectorAll('[data-fx]').forEach(b => b.classList.toggle('on', (b.dataset.fx === '1') === opt.low)); document.querySelectorAll('[data-ki]').forEach(b => b.classList.toggle('on', (b.dataset.ki === '1') === opt.keepIn)); }
sel();
$('titleBg').src = IMG.bg_house.src; $('slBg').src = IMG.bg_house_evening.src; $('stBg').src = IMG.bg_house_evening.src; $('courseBg').src = IMG.bg_evening.src; $('diffBg').src = IMG.bg_evening.src; $('recBg').src = IMG.bg_night.src; $('barImg').src = IMG.ui_shield.src; $('logoImg').src = IMG.logo.src; setTitleWitch();
$('faceImg').src = IMG.face_normal.src;
$('icHP').src = IMG.ui_heart.src; $('icSP').src = IMG.ui_stamina.src; $('icEX').src = IMG.ui_gem.src; $('icSP2').src = IMG.ui_stamina.src;
// はじめの画面：ブラウザは 画面に ふれるまで 音を 出せないので、1回 クリックしてもらう
// Androidだけ：さいしょの タップで ぜんがめん＋よこむき（ゲーム画面に ぜんがめんボタンは おかない）
function androidFull() {
  if (!/Android/i.test(navigator.userAgent) || document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq) return;
  try { const p = rq.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
}
function pressStart() { if (mode !== 'press') return; audio(); se('ok'); if (!sleeping() && !seenStory('easy_op')) showStory('easy_op', afterStory); else toTitle(); }
$('press').addEventListener('pointerdown', pressStart);

// ---------- ループ ----------
let prev = performance.now();
newGame(false);
mode = 'press'; showScreen('press'); $('pressBg').src = IMG.bg_house.src; $('pressLogo').src = IMG.logo.src;
function loop(t) {
  const dt = Math.min(.05, (t - prev) / 1000) * opt.speed; prev = t;
  if (mode === 'play') update(dt);
  else if (mode === 'pick') { updatePick(dt); updateFx(dt * .3); }
  if (S) { render(); ui(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__km = { IMG, get S() { return S; }, get mode() { return mode; }, opt, press, trySpecial, choosePick, startGame, toCourse, endGame, openPick, renderItems, toRecords, toDiff, bossIntro, toSetting, waveOutro, D }; // 確認用
})();
