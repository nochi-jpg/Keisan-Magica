// けいさんマギカ：内蔵音源のBGM（Web Audio で その場で鳴らす。音のファイルを使わないので軽い）
// スーファミくらいの音数（同時に6〜8音）・音質（こもった音＋エコー）。曲はオリジナル
// 使い方：KM_BGM.play(audioContext, 出力先ノード, 'battle')、KM_BGM.stop()
(() => {
'use strict';
const N = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = s => { const m = /^([A-G][#b]?)(-?\d)$/.exec(s); return N[m[1]] + (+m[2] + 1) * 12; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const CH = { Dm: ['D', 'F', 'A'], Bb: ['Bb', 'D', 'F'], C: ['C', 'E', 'G'], A: ['A', 'C#', 'E'], Gm: ['G', 'Bb', 'D'], F: ['F', 'A', 'C'], E: ['E', 'G#', 'B'] };

// ---------- 曲：たたかい（ニ短調・150） ----------
// メロディは [音, 長さ(16分音符いくつ)]。1小節＝16
const SONGS = {
  battle: {
    bpm: 150,
    intro: [ // 2小節：低音と弦が いっしょに きざむ → 上がっていく
      { ch: 'Dm', bass: [['D2', 3], ['D2', 3], ['D2', 2], ['D2', 2], ['E2', 2], ['F2', 2], ['G2', 2]], stab: [0, 3, 6, 8, 10, 12, 14], timp: true },
      { ch: 'A', bass: [['A2', 3], ['A2', 3], ['A2', 2], ['A2', 2], ['Bb2', 2], ['C3', 2], ['C#3', 2]], stab: [0, 3, 6, 8, 10, 12, 14], timp: true, roll: true },
    ],
    loop: [
      // A：金管のメロディ
      { ch: 'Dm', mel: [['D5', 8], ['F5', 4], ['A5', 4]] },
      { ch: 'Bb', mel: [['G5', 6], ['F5', 2], ['E5', 4], ['D5', 4]] },
      { ch: 'C', mel: [['E5', 8], ['C5', 4], ['E5', 4]] },
      { ch: 'A', mel: [['A4', 12], ['E5', 4]] },
      { ch: 'Dm', mel: [['D5', 8], ['F5', 4], ['A5', 4]] },
      { ch: 'Bb', mel: [['Bb5', 6], ['A5', 2], ['G5', 4], ['F5', 4]] },
      { ch: 'C', mel: [['G5', 6], ['A5', 2], ['G5', 4], ['E5', 4]] },
      { ch: 'A', mel: [['A5', 16]], fill: true },
      // B：もりあがり（16分のアルペジオが入る）
      { ch: 'Gm', mel: [['G5', 4], ['Bb5', 4], ['D6', 8]], arp: true },
      { ch: 'Dm', mel: [['A5', 4], ['F5', 4], ['D5', 8]], arp: true },
      { ch: 'Bb', mel: [['F5', 4], ['G5', 4], ['Bb5', 6], ['A5', 2]], arp: true },
      { ch: 'C', mel: [['G5', 12], ['E5', 4]], arp: true },
      { ch: 'Dm', mel: [['F5', 4], ['E5', 4], ['D5', 4], ['A5', 4]], arp: true },
      { ch: 'Bb', mel: [['Bb5', 8], ['A5', 4], ['G5', 4]], arp: true },
      { ch: 'Gm', mel: [['G5', 6], ['A5', 2], ['Bb5', 4], ['C6', 4]], arp: true },
      { ch: 'A', mel: [['C#6', 8], ['A5', 8]], arp: true, fill: true },
    ],
  },
};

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
  const chord = CH[b.ch].map(n => { const m = midi(n + '4'); return m > midi('A4') ? m - 12 : m; });   // 弦の和音（A3〜A4 のあいだ）
  const root = midi(CH[b.ch][0] + '2'), R = root < midi('D2') ? root + 12 : root;   // ベースの根音（D2〜C#3）
  if (b.bass) { // イントロ
    let k = 0; for (const [n, d] of b.bass) { bass(ctx, o, hz(midi(n)), t + k * s16, d * s16, .42); k += d; }
    for (const k2 of b.stab) strings(ctx, o, chord.map(hz), t + k2 * s16, s16 * 1.6, .055, true);
    if (b.timp) for (const k2 of [0, 3, 6]) timp(ctx, o, hz(root - 12), t + k2 * s16, .5);
    if (b.roll) for (let i = 8; i < 16; i++) snare(ctx, o, t + i * s16, .1 + i * .02);
    else for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16);
    return;
  }
  // ベース：8分で オクターブを行ったり来たり（16分の つなぎ入り）
  const bpat = [0, 12, 0, 12, 0, 12, 7, 12]; for (let i = 0; i < 8; i++) bass(ctx, o, hz(R + bpat[i] - 12), t + i * 2 * s16, s16 * 1.7, .4);
  if (b.fill) for (let i = 12; i < 16; i++) bass(ctx, o, hz(R + [0, 3, 5, 7][i - 12]), t + i * s16, s16 * .9, .34);
  strings(ctx, o, chord.map(hz), t, 16 * s16, .045, false);
  let k = 0; for (const [n, d] of b.mel) { brass(ctx, o, hz(midi(n)), t + k * s16, d * s16, .13); k += d; }
  if (b.arp) { const ns = [...chord, ...chord.map(m => m + 12)]; for (let i = 0; i < 16; i++) arp(ctx, o, hz(ns[[0, 1, 2, 3, 4, 5, 4, 3][i % 8] ] + 12), t + i * s16, .05); }
  // たいこ
  for (const i of [0, 6, 8, 10]) kick(ctx, o, t + i * s16);
  for (const i of [4, 12]) snare(ctx, o, t + i * s16);
  for (let i = 0; i < 16; i += 2) hat(ctx, o, t + i * s16, i % 4 ? .06 : .1);
  if (b.fill) for (const i of [13, 14, 15]) snare(ctx, o, t + i * s16, .22);
  if (first) crash(ctx, o, t);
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
function render(ctx, dest, name = 'battle', n = 18) {
  const song = SONGS[name], s16 = 60 / song.bpm / 4, c = chain(ctx, dest);
  const seq = [...song.intro.map(b => ({ b })), ...song.loop.map((b, i) => ({ b, first: i === 0 }))];
  let t = .05, i = 0; for (let k = 0; k < n; k++) { bar(ctx, c.mix, seq[i].b, t, s16, seq[i].first); t += s16 * 16; i++; if (i >= seq.length) i = song.intro.length; }
  return t;
}
window.KM_BGM = { play, stop, render, SONGS };
})();
