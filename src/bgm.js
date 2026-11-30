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
const CHORD = { A: ['A', 'C#', 'E'], D: ['D', 'F#', 'A'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Em: ['E', 'G', 'B'], E: ['E', 'G#', 'B'], Dm: ['D', 'F', 'A'], C: ['C', 'E', 'G'] };
const SCALE = [9, 11, 0, 2, 4, 5, 7, 8];   // （D# F# は ハモリでは よけて 3度下を さがす）   // イ短調（G# も入れる）
const third = m => { for (const d of [3, 4, 5]) if (SCALE.includes((m - d + 120) % 12)) return m - d; return m - 3; };   // 3度下のハモリ

let AC = null, out = null, timer = null, st = null;
function chain(ctx, dest) { // こもった音＋エコー（スーファミの音っぽく）
  const mix = ctx.createGain(); mix.gain.value = .55;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
  const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), dlp = ctx.createBiquadFilter();
  dl.delayTime.value = .21; fb.gain.value = .34; wet.gain.value = .24; dlp.type = 'lowpass'; dlp.frequency.value = 2600;
  const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.attack.value = .005; cp.release.value = .15;   // 音が重なっても われないように
  mix.connect(lp); lp.connect(cp); lp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(cp); cp.connect(dest);
  return { mix, nodes: [mix, lp, dl, fb, wet, dlp, cp] };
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

function flute(ctx, o, f, t, dur, vol) { // 笛：三角波＋うすい矩形波、やわらかく ビブラート
  const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + Math.min(dur, .35)); lfo.connect(lg);
  const a = ctx.createOscillator(), b2 = ctx.createOscillator(), gb = ctx.createGain(); a.type = 'triangle'; b2.type = 'square'; gb.gain.value = .18;
  a.frequency.value = f; b2.frequency.value = f; lg.connect(a.frequency); lg.connect(b2.frequency); a.connect(lp); b2.connect(gb); gb.connect(lp);
  [a, b2, lfo].forEach(x => { x.start(t); x.stop(t + dur + .3); });
  env(g, t, .04, vol, .15, .8, t + dur * .9, .07); lp.connect(g); g.connect(o);
}
function choir(ctx, o, fs, t, dur, vol) { // コーラス：やわらかい 声のような和音（ゆっくり ふくらむ）
  const g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 1300;
  for (const f of fs) for (const dt of [-9, 0, 9]) { const s = ctx.createOscillator(); s.type = dt ? 'triangle' : 'sawtooth'; s.frequency.value = f; s.detune.value = dt; s.connect(bp); s.start(t); s.stop(t + dur + .8); }
  env(g, t, .35, vol, .5, .9, t + dur, .3); bp.connect(g); g.connect(o);
}

// ---------- 1小節を鳴らす（b.A＝アレンジ） ----------
// A = { T: 移調, lead: 'flute'|'brass', oct: 1オクターブ下も金管, harm: 3度下ハモリ, bass: 'eighth'|'gallop', ost: 16分のきざみ, pad: 'strings'|'choir'|'both', drums: 'light'|'drive'|'epic' }
const MAJ_CH = { Am: 'A', F: 'D', G: 'E', Em: 'E', E: 'E', Dm: 'D', C: 'A' };
const majN = m => [0, 5, 7].includes(((m % 12) + 12) % 12) ? m + 1 : m;   // C F G → C# F# G#
function bar(ctx, o, b, t, s16, first) {
  const A = b.A || {}, T = A.T || 0, H = m => hz(m + T), MJ = A.maj ? majN : (m => m);
  const cn = CHORD[A.maj ? (MAJ_CH[b.ch] || b.ch) : b.ch], chord = cn.map(n => { const m = midi(n + '4'); return m > midi('A4') ? m - 12 : m; });   // 和音（A3〜A4）
  let R = midi(cn[0] + '2'); if (R < midi('E2')) R += 12;                                                      // ベースの根音（E2〜D#3）
  const ost = b.ost !== undefined ? b.ost : A.ost !== false;
  if (ost) { const os = [chord[0] + 12, chord[2] + 12, chord[1] + 12, chord[2] + 12]; for (let i = 0; i < 16; i++) strings(ctx, o, [H(os[i % 4])], t + i * s16, s16 * .7, i % 4 ? .026 : .04, true); }
  if (b.roll) { // イントロ：ティンパニが だんだん
    for (let i = 0; i < 16; i++) timp(ctx, o, H(R - 12), t + i * s16, .08 + i * .02);
    for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16, .05);
    if (A.pad === 'choir' || A.pad === 'both') choir(ctx, o, chord.map(H), t, 16 * s16, .05);
    return;
  }
  if (b.soft) { // しずかな イントロ：ベースと ハイハットだけ
    for (let i = 0; i < 8; i++) bass(ctx, o, H(R + (i % 2 ? 12 : 0)), t + i * 2 * s16, s16 * 1.6, .34);
    for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16, .05);
    strings(ctx, o, chord.map(H), t, 16 * s16, .03, false);
    return;
  }
  if (b.hits) { // 3＋3＋2 の ジャン・ジャン・ジャン → かけ上がり
    for (const k of b.hits) { strings(ctx, o, chord.map(m => H(m + 12)), t + k * s16, s16 * 2, .07, true); brass(ctx, o, H(midi('E5')), t + k * s16, s16 * 2, .12); brass(ctx, o, H(midi('B4')), t + k * s16, s16 * 2, .08); bass(ctx, o, H(R), t + k * s16, s16 * 2, .45); kick(ctx, o, t + k * s16); }
    b.run.forEach((n, i) => { bass(ctx, o, H(midi(n)), t + (8 + i) * s16, s16 * .9, .4); snare(ctx, o, t + (8 + i) * s16, .08 + i * .03); });
    return;
  }
  // ベース
  if (A.bass === 'bounce') for (let i = 0; i < 8; i++) bass(ctx, o, H(R + (i % 2 ? 7 : 0)), t + i * 2 * s16, s16 * .9, .34);
  else if (A.bass === 'whole') { bass(ctx, o, H(R), t, 8 * s16, .3); bass(ctx, o, H(R + 7), t + 8 * s16, 8 * s16, .24); }
  else if (A.bass === 'eighth') for (let i = 0; i < 8; i++) bass(ctx, o, H(R + (i % 2 ? 12 : 0)), t + i * 2 * s16, s16 * 1.6, .38);
  else for (let q = 0; q < 4; q++) { // 「タッ・タタ」の かけ足
    const tq = t + q * 4 * s16, up = q === 3 ? 7 : 12;
    bass(ctx, o, H(R), tq, s16 * 1.7, .42); bass(ctx, o, H(R), tq + 2 * s16, s16 * .8, .32); bass(ctx, o, H(R + up), tq + 3 * s16, s16 * .8, .34);
  }
  if (A.pad !== 'choir') strings(ctx, o, chord.map(H), t, 16 * s16, .03, false);
  if (A.pad === 'choir' || A.pad === 'both') choir(ctx, o, chord.map(m => H(m + 12)), t, 16 * s16, .045);
  let k = 0;
  for (const [n, d] of b.mel) {
    if (n !== 'r') {
      const m = MJ(midi(n)), len = Math.max(s16 * .8, d * s16 - s16 * .25);
      if (A.lead === 'pluck') { for (let r = 0; r < Math.max(1, Math.floor(d / 2)); r++) arp(ctx, o, H(m), t + (k + r * 2) * s16, .09); strings(ctx, o, [H(m)], t + k * s16, s16 * .6, .03, true); }
      else if (A.lead === 'bell') { arp(ctx, o, H(m + 12), t + k * s16, .08); flute(ctx, o, H(m), t + k * s16, len, .06); }
      else if (A.lead === 'flute') flute(ctx, o, H(m), t + k * s16, len, d <= 1 ? .1 : .13);
      else { brass(ctx, o, H(m), t + k * s16, len, d <= 1 ? .1 : .14); if (A.oct) brass(ctx, o, H(m - 12), t + k * s16, len, .07); }
      if (A.harm && d >= 2) (A.lead === 'brass' ? brass : flute)(ctx, o, H(MJ(third(midi(n)))), t + k * s16, len, .065);
    }
    k += d;
  }
  if (A.arp) { const ns = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 12, chord[2]]; for (let i = 0; i < 8; i++) arp(ctx, o, H(ns[i] + 12), t + i * 2 * s16, .07); }
  // たいこ
  const dr = A.drums || 'drive';
  if (dr === 'none') { if (b.crash || first) crash(ctx, o, t); return; }
  if (dr === 'light') { for (const i of [0, 8]) kick(ctx, o, t + i * s16); for (const i of [4, 12]) snare(ctx, o, t + i * s16, .22); for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16, .06); }
  else {
    for (const i of [0, 6, 8, 14]) kick(ctx, o, t + i * s16);
    for (const i of [4, 12]) snare(ctx, o, t + i * s16, .3);
    for (let i = 0; i < 16; i++) hat(ctx, o, t + i * s16, i % 2 ? .035 : .075);
    if (dr === 'epic') for (const i of [0, 8]) timp(ctx, o, H(R - 12), t + i * s16, .4);
  }
  if (b.fill) for (const i of [12, 13, 14, 15]) { snare(ctx, o, t + i * s16, .14 + (i - 12) * .05); timp(ctx, o, H(R - 12 + (i - 12) * 2), t + i * s16, .25); }
  if (b.crash || first || (dr === 'epic' && b.j % 2 === 0)) crash(ctx, o, t);
}

// ---------- けいさんマギカの曲：サビ候補6「半音のきんちょう」を アレンジ（WAVEが進むほど 壮大に・速く） ----------
// w0/w1/w2 ＝ WAVE1〜3 の ふつう、w0b/w1b/w2b ＝ その WAVEの ボス（w2b は まおう）
const MAIN = CANDS[5];
const ARR = {
  w0:  { bpm: 144, T: 0, intro: 'soft', p1: { lead: 'flute', bass: 'eighth', ost: false, drums: 'light' }, p2: { lead: 'flute', harm: true, bass: 'eighth', ost: true, drums: 'light' } },
  w0b: { bpm: 160, T: 0, intro: 'hits', p1: { lead: 'brass', bass: 'gallop', ost: true, drums: 'drive' }, p2: { lead: 'brass', harm: true, bass: 'gallop', ost: true, drums: 'drive' } },
  w1:  { bpm: 150, T: 2, intro: 'soft', p1: { lead: 'brass', bass: 'eighth', ost: true, drums: 'light' }, p2: { lead: 'brass', harm: true, bass: 'gallop', ost: true, drums: 'drive' } },
  w1b: { bpm: 168, T: 2, intro: 'hits', p1: { lead: 'brass', harm: true, bass: 'gallop', ost: true, drums: 'drive' }, p2: { lead: 'brass', harm: true, oct: true, bass: 'gallop', ost: true, drums: 'epic' } },
  w2:  { bpm: 158, T: 3, intro: 'roll', p1: { lead: 'brass', bass: 'gallop', ost: true, pad: 'both', drums: 'drive' }, p2: { lead: 'brass', oct: true, harm: true, bass: 'gallop', ost: true, pad: 'both', drums: 'drive' } },
  w2b: { bpm: 176, T: 5, intro: 'hits', p1: { lead: 'brass', oct: true, harm: true, bass: 'gallop', ost: true, pad: 'both', drums: 'epic' }, p2: { lead: 'brass', oct: true, harm: true, bass: 'gallop', ost: true, pad: 'both', drums: 'epic' } },
};
// タイトル：ゆったり（92）。笛と ハープ、太鼓なし
ARR.title = { bpm: 92, T: 0, intro: 'harp', p1: { lead: 'flute', bass: 'whole', ost: false, arp: true, drums: 'none' }, p2: { lead: 'flute', harm: true, bass: 'whole', ost: false, arp: true, drums: 'none', pad: 'strings' } };
// おうさまとの会話：ゆかいに（長調・120・ピチカートと はねるベース）
ARR.king = { bpm: 120, T: 0, intro: 'soft', p1: { maj: true, lead: 'pluck', bass: 'bounce', ost: false, drums: 'light' }, p2: { maj: true, lead: 'flute', harm: true, bass: 'bounce', ost: false, drums: 'light' } };
// アーネシ ひとり：のんびり（長調・80・オルゴールと ハープ）
ARR.alone = { bpm: 80, T: -2, intro: 'harp', p1: { maj: true, lead: 'bell', bass: 'whole', ost: false, arp: true, drums: 'none' }, p2: { maj: true, lead: 'flute', bass: 'whole', ost: false, arp: true, drums: 'none', pad: 'strings' } };
// エンディング：あたたかく（長調・96）。笛 → 金管と コーラス
ARR.ending = { bpm: 96, T: 0, intro: 'harp', p1: { maj: true, lead: 'flute', harm: true, bass: 'whole', ost: false, arp: true, drums: 'none', pad: 'strings' }, p2: { maj: true, lead: 'brass', oct: true, harm: true, bass: 'eighth', ost: false, arp: true, drums: 'light', pad: 'both' } };
for (const id in ARR) {
  const R0 = ARR[id], P = (o, k) => MAIN.mel.map((m, j) => ({ ch: MAIN.ch[j], mel: m, j, A: { T: R0.T, ...o }, crash: j === 0 && k > 0, fill: j === 7 }));
  const iA = { T: R0.T, ...R0.p1 };
  const intro = R0.intro === 'harp' ? [{ ch: 'Am', mel: [], A: iA }, { ch: 'E', mel: [], A: iA }]
    : R0.intro === 'soft' ? [{ ch: 'Am', soft: true, A: iA }, { ch: 'E', soft: true, A: iA }]
    : R0.intro === 'roll' ? [{ ch: 'Am', roll: true, A: iA }, { ch: 'E', roll: true, A: iA }]
    : [{ ch: 'Am', roll: true, A: iA }, { ch: 'E', hits: [0, 3, 6], run: ['E2', 'F2', 'G2', 'G#2', 'A2', 'B2', 'C3', 'D3'], A: iA }];
  SONGS[id] = { bpm: R0.bpm, intro, loop: [...P(R0.p1, 0), ...P(R0.p2, 1)] };
}

// ファンファーレ（1回だけ）
const J = (ch, mel, A, extra = {}) => ({ ch, mel, A, ...extra });
SONGS.win = { bpm: 126, once: true, intro: [], loop: [
  J('A', [['E5', 2], ['A5', 2], ['C#6', 2], ['E6', 10]], { lead: 'brass', oct: true, harm: true, bass: 'whole', ost: true, pad: 'strings', drums: 'none' }, { crash: true }),
  J('D', [['F#6', 3], ['E6', 3], ['D6', 2], ['C#6', 3], ['B5', 3], ['C#6', 2]], { lead: 'brass', harm: true, bass: 'whole', ost: true, drums: 'none' }),
  J('A', [['A5', 16]], { lead: 'brass', oct: true, harm: true, bass: 'whole', ost: false, pad: 'both', drums: 'none' }, { crash: true }),
] };
SONGS.lose = { bpm: 72, once: true, intro: [], loop: [
  J('Am', [['E5', 4], ['D5', 4], ['C5', 4], ['B4', 4]], { lead: 'flute', bass: 'whole', ost: false, drums: 'none' }),
  J('E', [['G#4', 8], ['B4', 8]], { lead: 'flute', bass: 'whole', ost: false, drums: 'none' }),
  J('Am', [['A4', 16]], { lead: 'flute', bass: 'whole', ost: false, pad: 'strings', drums: 'none' }),
] };
function play(ctx, dest, name = 'battle') {
  stop(); AC = ctx; const song = SONGS[name], s16 = 60 / song.bpm / 4, barLen = s16 * 16;
  const c = chain(ctx, dest); out = c;
  const seq = [...song.intro.map(b => ({ b, intro: true })), ...song.loop.map((b, i) => ({ b, first: i === 0 }))];
  st = { i: 0, t: ctx.currentTime + .08, seq, loopAt: song.intro.length, name };
  const tick = () => {
    while (st.t < ctx.currentTime + .5) {
      const it = st.seq[st.i]; bar(ctx, c.mix, it.b, st.t, s16, it.first);
      st.t += barLen; st.i++; if (st.i >= st.seq.length) { if (song.once) { clearInterval(timer); timer = null; return; } st.i = st.loopAt; }
    }
  };
  st.tick = tick; tick(); timer = setInterval(tick, 100);
}
let pausedAt = null;
function pause(on) { // 一時停止：きざむのを止めて 音を下げる。もどすと つづきから
  if (!AC || !out || !st) return;
  const g = out.mix.gain;
  if (on && timer) { clearInterval(timer); timer = null; g.cancelScheduledValues(AC.currentTime); g.setTargetAtTime(0, AC.currentTime, .03); pausedAt = st.i; }
  else if (!on && !timer && pausedAt != null) { g.cancelScheduledValues(AC.currentTime); g.setTargetAtTime(.55, AC.currentTime + .05, .05); st.t = AC.currentTime + .1; pausedAt = null; timer = setInterval(st.tick, 100); }
}
function stop() {
  if (timer) clearInterval(timer); timer = null;
  if (out && AC) { const g = out.mix.gain; g.cancelScheduledValues(AC.currentTime); g.setTargetAtTime(0, AC.currentTime, .05); const o = out; setTimeout(() => o.nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }), 400); }
  out = null; st = null; pausedAt = null;
}
// 書き出し用：OfflineAudioContext に n小節ぶんを まとめて並べる
function render(ctx, dest, name = 'battle', n = 18, t0 = .05) {
  const song = SONGS[name], s16 = 60 / song.bpm / 4, c = chain(ctx, dest);
  const seq = [...song.intro.map(b => ({ b })), ...song.loop.map((b, i) => ({ b, first: i === 0 }))];
  let t = t0, i = 0; for (let k = 0; k < n; k++) { bar(ctx, c.mix, seq[i].b, t, s16, seq[i].first); t += s16 * 16; i++; if (i >= seq.length) i = song.intro.length; }
  return t;
}
window.KM_BGM = { play, stop, pause, render, SONGS, CANDS, now: () => st && st.name };
})();
