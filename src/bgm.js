// けいさんマギカ：内蔵音源のBGM（Web Audio で その場で鳴らす。音のファイルを使わないので軽い）
// スーファミくらいの音数（同時に6〜8音）・音質（こもった音＋エコー）。曲はオリジナル
// 使い方：KM_BGM.play(audioContext, 出力先ノード, 'battle')、KM_BGM.stop()
(() => {
'use strict';
const N = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = s => { const m = /^([A-G][#b]?)(-?\d)$/.exec(s); return N[m[1]] + (+m[2] + 1) * 12; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------- 曲：たたかい（イ短調・168） ----------
// 疾走感のために：テンポ168、ベースは「タッ・タタ」の かけ足（8分＋16分2つ）、弦は16分の きざみ（オスティナート）、
// メロディは 3＋3＋2 の リズム（トレシーヨ）と 前のめりの音（食い）、小節の終わりは16分の かけ上がり。和音は i–VI–VII
// メロディは [音, 長さ(16分音符いくつ)]。'r' は休み。1小節＝16
const SONGS = {
  battle: {
    bpm: 168,
    intro: [
      { ch: 'Am', ost: true, roll: true },                                                     // 弦の きざみだけ ＋ ティンパニが だんだん大きく
      { ch: 'E', hits: [0, 3, 6], run: ['E2', 'F2', 'G2', 'G#2', 'A2', 'B2', 'C3', 'D3'], ost: true },  // 3＋3＋2 で ジャン・ジャン・ジャン → ベースが かけ上がる
    ],
    loop: [
      // A
      { ch: 'Am', mel: [['A4', 2], ['C5', 2], ['E5', 2], ['A5', 6], ['G5', 2], ['A5', 2]], crash: true },
      { ch: 'F', mel: [['C6', 6], ['B5', 2], ['A5', 4], ['F5', 4]] },
      { ch: 'G', mel: [['G5', 3], ['A5', 3], ['B5', 2], ['D6', 6], ['B5', 2]] },
      { ch: 'Em', mel: [['E6', 10], ['D6', 2], ['B5', 2], ['G5', 2]] },
      { ch: 'Am', mel: [['A5', 2], ['A5', 1], ['A5', 1], ['E5', 2], ['A5', 2], ['C6', 4], ['B5', 2], ['A5', 2]] },
      { ch: 'F', mel: [['F5', 3], ['A5', 3], ['C6', 2], ['F6', 6], ['E6', 2]] },
      { ch: 'G', mel: [['D6', 3], ['C6', 3], ['B5', 2], ['G5', 2], ['A5', 2], ['B5', 2], ['D6', 2]] },
      { ch: 'E', mel: [['E6', 8], ['G#5', 1], ['A5', 1], ['B5', 1], ['C6', 1], ['D6', 1], ['E6', 1], ['F6', 1], ['G#6', 1]], fill: true },
      // B：ハモリが入って もりあがる
      { ch: 'F', mel: [['A5', 6], ['C6', 6], ['F6', 4]], harm: true, crash: true },
      { ch: 'G', mel: [['E6', 6], ['D6', 6], ['B5', 4]], harm: true },
      { ch: 'Em', mel: [['G5', 3], ['B5', 3], ['E6', 2], ['D6', 6], ['B5', 2]], harm: true },
      { ch: 'Am', mel: [['C6', 4], ['B5', 2], ['A5', 2], ['E5', 4], ['A5', 4]], harm: true },
      { ch: 'Dm', mel: [['F5', 3], ['A5', 3], ['D6', 2], ['F6', 6], ['E6', 2]], harm: true },
      { ch: 'F', mel: [['C6', 3], ['D6', 3], ['E6', 2], ['F6', 4], ['E6', 2], ['C6', 2]], harm: true },
      { ch: 'E', mel: [['B5', 4], ['G#5', 4], ['E5', 4], ['B5', 4]], harm: true },
      { ch: 'E', mel: [['E6', 2], ['E6', 1], ['E6', 1], ['r', 2], ['E6', 2], ['G#5', 1], ['A5', 1], ['B5', 1], ['C6', 1], ['D6', 1], ['C6', 1], ['B5', 1], ['G#5', 1]], fill: true },
    ],
  },
};

// ---------- サビの候補（6つ）。どれも 8小節。2回目は ハモリつき ----------
const CANDS = [
  { n: '1 英雄ファンファーレ', ch: ['Am', 'F', 'G', 'E', 'Am', 'F', 'G', 'E'], mel: [
    [['A4', 3], ['E5', 3], ['A5', 2], ['B5', 2], ['C6', 2], ['B5', 2], ['A5', 2]], [['C6', 6], ['A5', 2], ['F5', 4], ['A5', 4]],
    [['B5', 3], ['G5', 3], ['D6', 2], ['B5', 4], ['G5', 4]], [['G#5', 6], ['B5', 2], ['E6', 8]],
    [['A5', 3], ['C6', 3], ['E6', 2], ['D6', 2], ['C6', 2], ['B5', 2], ['A5', 2]], [['F6', 6], ['E6', 2], ['C6', 4], ['A5', 4]],
    [['D6', 3], ['B5', 3], ['G5', 2], ['A5', 2], ['B5', 2], ['C6', 2], ['D6', 2]], [['E6', 12], ['B5', 2], ['G#5', 2]]] },
  { n: '2 疾走リフ', ch: ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E'], mel: [
    [['E6', 1], ['D6', 1], ['C6', 1], ['B5', 1], ['A5', 2], ['E5', 2], ['A5', 2], ['C6', 2], ['B5', 2], ['A5', 2]],
    [['D6', 1], ['C6', 1], ['B5', 1], ['A5', 1], ['G5', 2], ['D5', 2], ['G5', 2], ['B5', 2], ['A5', 2], ['G5', 2]],
    [['C6', 1], ['B5', 1], ['A5', 1], ['G5', 1], ['F5', 2], ['C5', 2], ['F5', 2], ['A5', 2], ['G5', 2], ['F5', 2]],
    [['E5', 2], ['G#5', 2], ['B5', 2], ['E6', 6], ['D6', 2], ['B5', 2]],
    [['E6', 1], ['D6', 1], ['C6', 1], ['B5', 1], ['A5', 2], ['E5', 2], ['A5', 2], ['C6', 2], ['B5', 2], ['A5', 2]],
    [['D6', 1], ['C6', 1], ['B5', 1], ['A5', 1], ['G5', 2], ['D5', 2], ['G5', 2], ['B5', 2], ['A5', 2], ['G5', 2]],
    [['A5', 2], ['C6', 2], ['F6', 6], ['E6', 2], ['D6', 2], ['C6', 2]], [['B5', 4], ['G#5', 2], ['B5', 2], ['E6', 8]]] },
  { n: '3 シンコペーションの大サビ', ch: ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'], mel: [
    [['E5', 3], ['A5', 3], ['C6', 2], ['B5', 3], ['A5', 3], ['E5', 2]], [['F5', 3], ['A5', 3], ['C6', 2], ['E6', 8]],
    [['D6', 3], ['C6', 3], ['G5', 2], ['C6', 3], ['D6', 3], ['E6', 2]], [['D6', 12], ['B5', 2], ['D6', 2]],
    [['E6', 3], ['D6', 3], ['C6', 2], ['B5', 3], ['C6', 3], ['A5', 2]], [['F5', 3], ['A5', 3], ['C6', 2], ['F6', 8]],
    [['E6', 3], ['D6', 3], ['B5', 2], ['G#5', 3], ['B5', 3], ['D6', 2]], [['E6', 16]]] },
  { n: '4 哀愁（五度圏）', ch: ['Am', 'Dm', 'G', 'C', 'F', 'Dm', 'E', 'E'], mel: [
    [['A5', 4], ['B5', 2], ['C6', 2], ['E6', 6], ['C6', 2]], [['D6', 4], ['F6', 4], ['A5', 4], ['D6', 4]],
    [['B5', 4], ['D6', 2], ['G5', 2], ['B5', 6], ['D6', 2]], [['C6', 8], ['E5', 2], ['G5', 2], ['C6', 4]],
    [['A5', 4], ['C6', 2], ['F6', 2], ['E6', 4], ['C6', 4]], [['D6', 4], ['C6', 2], ['A5', 2], ['F5', 4], ['A5', 4]],
    [['G#5', 4], ['A5', 2], ['B5', 2], ['D6', 4], ['C6', 2], ['B5', 2]], [['B5', 2], ['C6', 2], ['D6', 2], ['E6', 10]]] },
  { n: '5 オクターブの かけあい', ch: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E'], mel: [
    [['A4', 2], ['A5', 2], ['r', 2], ['A4', 1], ['A4', 1], ['A5', 2], ['G5', 2], ['E5', 2], ['C5', 2]],
    [['D5', 2], ['E5', 2], ['r', 2], ['E5', 1], ['E5', 1], ['E6', 4], ['D6', 2], ['C6', 2]],
    [['C6', 2], ['A5', 2], ['F5', 2], ['A5', 2], ['C6', 2], ['F6', 4], ['E6', 2]], [['D6', 6], ['B5', 2], ['G5', 2], ['A5', 2], ['B5', 2], ['D6', 2]],
    [['A4', 2], ['A5', 2], ['r', 2], ['A4', 1], ['A4', 1], ['A5', 2], ['G5', 2], ['E5', 2], ['C5', 2]],
    [['D5', 2], ['E5', 2], ['r', 2], ['E5', 1], ['E5', 1], ['A5', 4], ['B5', 2], ['C6', 2]],
    [['F6', 4], ['E6', 2], ['C6', 2], ['D6', 4], ['C6', 2], ['A5', 2]], [['B5', 2], ['G#5', 2], ['E5', 2], ['G#5', 2], ['B5', 2], ['E6', 6]]] },
  { n: '6 半音の きんちょう', ch: ['Am', 'E', 'Am', 'E', 'F', 'G', 'E', 'E'], mel: [
    [['E5', 2], ['F5', 2], ['E5', 2], ['D#5', 2], ['E5', 4], ['A5', 4]], [['G#5', 2], ['A5', 2], ['G#5', 2], ['F#5', 2], ['E5', 4], ['B5', 4]],
    [['C6', 2], ['D6', 2], ['C6', 2], ['B5', 2], ['A5', 4], ['E6', 4]], [['D6', 2], ['C6', 2], ['B5', 2], ['A5', 2], ['G#5', 8]],
    [['A5', 3], ['C6', 3], ['F6', 2], ['E6', 3], ['C6', 3], ['A5', 2]], [['B5', 3], ['D6', 3], ['G6', 2], ['F6', 3], ['D6', 3], ['B5', 2]],
    [['E6', 4], ['D#6', 2], ['E6', 2], ['F6', 4], ['E6', 2], ['D6', 2]], [['E6', 16]]] },
];
CANDS.forEach((c, i) => {
  const pass = harm => c.mel.map((m, j) => ({ ch: c.ch[j], mel: m, harm, crash: j === 0, fill: j === 7 }));
  SONGS['m' + (i + 1)] = { bpm: 168, intro: SONGS.battle.intro, loop: [...pass(false), ...pass(true)] };
});
const CHORD = { Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Em: ['E', 'G', 'B'], E: ['E', 'G#', 'B'], Dm: ['D', 'F', 'A'], C: ['C', 'E', 'G'] };
const SCALE = [9, 11, 0, 2, 4, 5, 7, 8];   // （D# F# は ハモリでは よけて 3度下を さがす）   // イ短調（G# も入れる）
const third = m => { for (const d of [3, 4, 5]) if (SCALE.includes((m - d + 120) % 12)) return m - d; return m - 3; };   // 3度下のハモリ

let AC = null, out = null, timer = null, st = null;
function chain(ctx, dest) { // こもった音＋エコー（スーファミの音っぽく）
  const mix = ctx.createGain(); mix.gain.value = .55;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
  const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), dlp = ctx.createBiquadFilter();
  dl.delayTime.value = .21; fb.gain.value = .34; wet.gain.value = .24; dlp.type = 'lowpass'; dlp.frequency.value = 2600;
  mix.connect(lp); lp.connect(dest); lp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(dest);
  return { mix, nodes: [mix, lp, dl, fb, wet, dlp] };
}
function env(g, t, a, peak, d, sus, end, r) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(peak * sus, t + a, d); g.gain.setValueAtTime(peak * sus, end); g.gain.setTargetAtTime(0, end, r);
}
let pulse25 = null;
function pw(ctx) { // 25% パルス（矩形波より細い音）
  if (pulse25) return pulse25; const n = 32, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * .25); return (pulse25 = ctx.createPeriodicWave(re, im));
}
// ---------- 楽器 ----------
function brass(ctx, o, f, t, dur, vol) { // 金管：のこぎり波2つ＋ローパス、のばすと ビブラート
  const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
  lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(2800, t + .05); lp.frequency.setTargetAtTime(1900, t + .05, .15);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(dur, .45));
  lfo.connect(lg);
  for (const dt of [-5, 6]) { const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = dt; lg.connect(s.frequency); s.connect(lp); s.start(t); s.stop(t + dur + .4); }
  lfo.start(t); lfo.stop(t + dur + .4);
  env(g, t, .025, vol, .12, .75, t + dur * .92, .06); lp.connect(g); g.connect(o);
}
function strings(ctx, o, fs, t, dur, vol, stab) { // 弦：3つ ずらした のこぎり波。きざみ（stab）は短く
  const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = stab ? 2400 : 1500;
  for (const f of fs) for (const dt of [-8, 0, 7]) { const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = dt; s.connect(lp); s.start(t); s.stop(t + dur + .6); }
  if (stab) env(g, t, .008, vol, .05, .35, t + dur * .8, .05); else env(g, t, .09, vol, .3, .85, t + dur, .18);
  lp.connect(g); g.connect(o);
}
function bass(ctx, o, f, t, dur, vol) { // ベース：はじくような音
  const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
  lp.frequency.setValueAtTime(1400, t); lp.frequency.setTargetAtTime(420, t, .06);
  const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; const s2 = ctx.createOscillator(); s2.type = 'triangle'; s2.frequency.value = f / 2;
  s.connect(lp); s2.connect(lp); s.start(t); s2.start(t); s.stop(t + dur + .2); s2.stop(t + dur + .2);
  env(g, t, .004, vol, .09, .55, t + dur * .85, .03); lp.connect(g); g.connect(o);
}
function arp(ctx, o, f, t, vol) { // ハープのような 細い音
  const g = ctx.createGain(), s = ctx.createOscillator(); s.setPeriodicWave(pw(ctx)); s.frequency.value = f; s.connect(g); s.start(t); s.stop(t + .25);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); g.connect(o);
}
let nbuf = null;
function noise(ctx, o, t, dur, vol, type, freq) {
  if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + dur + .02);
}
function timp(ctx, o, f, t, vol) { // ティンパニ
  const s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'sine'; s.frequency.setValueAtTime(f * 1.5, t); s.frequency.exponentialRampToValueAtTime(f, t + .06);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .55); s.connect(g); g.connect(o); s.start(t); s.stop(t + .6);
  noise(ctx, o, t, .08, vol * .25, 'lowpass', 600);
}
const kick = (ctx, o, t) => timp(ctx, o, 55, t, .55);
const snare = (ctx, o, t, v = .32) => { noise(ctx, o, t, .14, v, 'bandpass', 1900); const s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(220, t); s.frequency.exponentialRampToValueAtTime(140, t + .05); g.gain.setValueAtTime(v * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); s.connect(g); g.connect(o); s.start(t); s.stop(t + .1); };
const hat = (ctx, o, t, v = .09) => noise(ctx, o, t, .035, v, 'highpass', 7500);
const crash = (ctx, o, t) => noise(ctx, o, t, 1.2, .16, 'highpass', 5000);

// ---------- 1小節を鳴らす ----------
function bar(ctx, o, b, t, s16, first) {
  const cn = CHORD[b.ch], chord = cn.map(n => { const m = midi(n + '4'); return m > midi('A4') ? m - 12 : m; });   // 和音（A3〜A4）
  let R = midi(cn[0] + '2'); if (R < midi('E2')) R += 12;                                                      // ベースの根音（E2〜D#3）
  // 弦の16分きざみ（オスティナート）：根音と5度を こうごに、1拍目に アクセント
  if (b.ost !== false) { const os = [chord[0] + 12, chord[2] + 12, chord[1] + 12, chord[2] + 12]; for (let i = 0; i < 16; i++) strings(ctx, o, [hz(os[i % 4])], t + i * s16, s16 * .7, i % 4 ? .026 : .04, true); }
  if (b.roll) { // イントロ1：ティンパニが だんだん
    for (let i = 0; i < 16; i += 1) timp(ctx, o, hz(R - 12), t + i * s16, .08 + i * .02);
    for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16, .05);
    return;
  }
  if (b.hits) { // イントロ2：3＋3＋2 の ジャン・ジャン・ジャン → かけ上がり
    for (const k of b.hits) { strings(ctx, o, chord.map(m => hz(m + 12)), t + k * s16, s16 * 2, .07, true); brass(ctx, o, hz(midi('E5')), t + k * s16, s16 * 2, .12); brass(ctx, o, hz(midi('B4')), t + k * s16, s16 * 2, .08); bass(ctx, o, hz(R), t + k * s16, s16 * 2, .45); kick(ctx, o, t + k * s16); }
    b.run.forEach((n, i) => { bass(ctx, o, hz(midi(n)), t + (8 + i) * s16, s16 * .9, .4); snare(ctx, o, t + (8 + i) * s16, .08 + i * .03); });
    return;
  }
  // ベース：「タッ・タタ」（8分＋16分2つ）の かけ足。4拍目は 次の和音へ つなぐ
  for (let q = 0; q < 4; q++) {
    const tq = t + q * 4 * s16, up = q === 3 ? 7 : 12;
    bass(ctx, o, hz(R), tq, s16 * 1.7, .42); bass(ctx, o, hz(R), tq + 2 * s16, s16 * .8, .32); bass(ctx, o, hz(R + up), tq + 3 * s16, s16 * .8, .34);
  }
  strings(ctx, o, chord.map(hz), t, 16 * s16, .03, false);   // うしろで のばす和音
  let k = 0;
  for (const [n, d] of b.mel) {
    if (n !== 'r') { const m = midi(n); brass(ctx, o, hz(m), t + k * s16, Math.max(s16 * .8, d * s16 - s16 * .25), d <= 1 ? .1 : .14); if (b.harm && d >= 2) brass(ctx, o, hz(third(m)), t + k * s16, d * s16 - s16 * .25, .07); }
    k += d;
  }
  // たいこ：キックは 3＋3＋2、スネアは 2・4拍、ハイハットは16分
  for (const i of [0, 6, 8, 14]) kick(ctx, o, t + i * s16);
  for (const i of [4, 12]) snare(ctx, o, t + i * s16, .3);
  for (let i = 0; i < 16; i++) hat(ctx, o, t + i * s16, i % 2 ? .035 : .075);
  if (b.fill) for (const i of [12, 13, 14, 15]) { snare(ctx, o, t + i * s16, .14 + (i - 12) * .05); timp(ctx, o, hz(R - 12 + (i - 12) * 2), t + i * s16, .25); }
  if (b.crash || first) crash(ctx, o, t);
}

function play(ctx, dest, name = 'battle') {
  stop(); AC = ctx; const song = SONGS[name], s16 = 60 / song.bpm / 4, barLen = s16 * 16;
  const c = chain(ctx, dest); out = c;
  const seq = [...song.intro.map(b => ({ b, intro: true })), ...song.loop.map((b, i) => ({ b, first: i === 0 }))];
  st = { i: 0, t: ctx.currentTime + .08, seq, loopAt: song.intro.length };
  const tick = () => {
    while (st.t < ctx.currentTime + .5) {
      const it = st.seq[st.i]; bar(ctx, c.mix, it.b, st.t, s16, it.first);
      st.t += barLen; st.i++; if (st.i >= st.seq.length) st.i = st.loopAt;
    }
  };
  tick(); timer = setInterval(tick, 100);
}
function stop() {
  if (timer) clearInterval(timer); timer = null;
  if (out && AC) { const g = out.mix.gain; g.cancelScheduledValues(AC.currentTime); g.setTargetAtTime(0, AC.currentTime, .05); const o = out; setTimeout(() => o.nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }), 400); }
  out = null;
}
// 書き出し用：OfflineAudioContext に n小節ぶんを まとめて並べる
function render(ctx, dest, name = 'battle', n = 18, t0 = .05) {
  const song = SONGS[name], s16 = 60 / song.bpm / 4, c = chain(ctx, dest);
  const seq = [...song.intro.map(b => ({ b })), ...song.loop.map((b, i) => ({ b, first: i === 0 }))];
  let t = t0, i = 0; for (let k = 0; k < n; k++) { bar(ctx, c.mix, seq[i].b, t, s16, seq[i].first); t += s16 * 16; i++; if (i >= seq.length) i = song.intro.length; }
  return t;
}
window.KM_BGM = { play, stop, render, SONGS, CANDS };
})();
