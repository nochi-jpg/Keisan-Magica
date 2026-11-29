// けいさんマギカ：問題（答えを先に決めて、その答えになる式を作る）
// 答え（e.a）は文字列。分数は約分した "p/q"、整数は "n"、小数は "1.2" の形で持つ。
(() => {
'use strict';
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const fkey = (p, q) => { const g = gcd(p, q); p /= g; q /= g; return q === 1 ? String(p) : `${p}/${q}`; };
const dkey = x => String(Math.round(x * 100) / 100);

const tryAnswer = (rand, exprs, need = 2) => {
  let best = null;
  for (let i = 0; i < 40; i++) { const a = rand(); const ex = exprs(a); if (ex.length >= need) return { a: String(a), ex }; if (ex.length && (!best || ex.length > best.ex.length)) best = { a: String(a), ex }; }
  return best;
};
// 表：答え → 式のリスト（2つ以上あるものだけ使う）
function table(fill) { const m = {}; fill((k, ex) => { (m[k] = m[k] || []).push(ex); }); for (const k in m) if (m[k].length < 2) delete m[k]; return m; }
const fromTable = t => { const k = pick(Object.keys(t)); return { a: k, ex: shuffle(t[k].slice()).slice(0, 8) }; };

// 小数
const fd = x => dkey(x);
const DEC_A = table(add => { for (let k = 2; k <= 9; k++) for (const m of [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 18]) add(dkey(m * k / 10), `${fd(m / 10)}×${k}`); });
const DEC_B = table(add => { for (const a of [2, 3, 4, 5, 6, 7, 8, 9, 12, 15]) for (let b = 2; b <= 9; b++) add(dkey(a * b / 100), `${fd(a / 10)}×${fd(b / 10)}`); });
// 分数（分母2〜9）
const den = k => { const i = k.indexOf('/'); return i < 0 ? 1 : +k.slice(i + 1); };
const ok = (a, b) => gcd(a, b) === 1;   // 式の分数は約分ずみの形だけ（教科書と同じ）
const FR_I = table(add => { for (let b = 2; b <= 9; b++) for (let a = 1; a < b; a++) for (let k = 2; k <= 9; k++) if (ok(a, b)) add(fkey(a * k, b), `${a}/${b}×${k}`); });
const FR_M = table(add => { for (let b = 2; b <= 9; b++) for (let a = 1; a < b; a++) for (let d = 2; d <= 9; d++) for (let c = 1; c < d; c++) { const k = fkey(a * c, b * d); if (ok(a, b) && ok(c, d) && den(k) <= 12) add(k, `${a}/${b}×${c}/${d}`); } });
const FR_D = table(add => { for (let b = 2; b <= 9; b++) for (let a = 1; a < b; a++) for (let d = 2; d <= 9; d++) for (let c = 1; c < d; c++) { const p = a * d, q = b * c, k = fkey(p, q); if (ok(a, b) && ok(c, d) && p / q <= 4 && den(k) <= 12) add(k, `${a}/${b}÷${c}/${d}`); } });
const fracGen = d => fromTable(d < .35 ? FR_I : d < .7 ? (Math.random() < .5 ? FR_I : FR_M) : (Math.random() < .55 ? FR_D : FR_M));

// 入力 → 答えの形。合わない入力は null
const intKey = s => /^\d+$/.test(s) ? String(parseInt(s, 10)) : null;
const decKey = s => /^\d*\.?\d+$|^\d+\.$/.test(s) && s !== '.' ? dkey(parseFloat(s)) : null;
function fracAny(s) { // 約分なし：等しい分数ならどれでも正解
  if (/^\d+$/.test(s)) return String(parseInt(s, 10));
  const m = /^(\d+)\/(\d+)$/.exec(s); if (!m) return null; const p = +m[1], q = +m[2]; if (!q) return null; return fkey(p, q);
}
function fracReduced(s) { // 約分あり：いちばんかんたんな形だけ正解
  if (/^\d+$/.test(s)) return String(parseInt(s, 10));
  const m = /^(\d+)\/(\d+)$/.exec(s); if (!m) return null; const p = +m[1], q = +m[2];
  if (q < 2 || gcd(p, q) !== 1) return '__ng__'; return `${p}/${q}`;
}

const COURSES = [
  { id: 'add1', name: 'たし算1', grade: '1年', key: intKey, gen(d) {
      const lo = d < .35 ? 2 : d < .7 ? 6 : 11, hi = d < .35 ? 10 : d < .7 ? 14 : 18;
      return tryAnswer(() => ri(lo, hi), s => { const r = []; for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9) r.push(`${a}＋${b}`); } return r; });
  } },
  { id: 'add2', name: 'たし算2', grade: '2年', key: intKey, pace: 1.1, gen(d) {
      if (d < .7) return tryAnswer(() => ri(d < .35 ? 15 : 20, 99), s => {
        const r = []; for (let b = 1; b <= 9; b++) { const a = s - b; if (a < 10 || a > 99) continue; if (d < .35 && a % 10 + b >= 10) continue; r.push(`${a}＋${b}`); } return r; }, 3);
      return tryAnswer(() => ri(30, 99), s => { const r = []; for (let a = 10; a <= 89; a++) { const b = s - a; if (b >= 10 && b <= 89 && a >= b) r.push(`${a}＋${b}`); } return shuffle(r).slice(0, 8); }, 3);
  } },
  { id: 'kuku', name: '九九', grade: '2年', key: intKey, gen(d) {
      const dans = d < .3 ? [2, 5] : d < .6 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9];
      return tryAnswer(() => pick(dans) * ri(1, 9), s => { const r = []; for (const x of dans) if (s % x === 0 && s / x <= 9) r.push(`${x}×${s / x}`); return r; });
  } },
  { id: 'mul21', name: '2けた×1けた', grade: '3年', key: intKey, pace: 1.15, gen(d) {
      const ok = (m, k) => d >= .5 || (Math.floor(m / 10) * k < 10 && (m % 10) * k < 10);
      return tryAnswer(() => { const k = ri(2, 9); let m = ri(10, 49); if (d < .5) m = ri(1, Math.floor(9 / k)) * 10 + ri(0, Math.floor(9 / k)); return m * k; },
        s => { const r = []; for (let k = 2; k <= 9; k++) { if (s % k) continue; const m = s / k; if (m >= 10 && m <= 99 && ok(m, k)) r.push(`${m}×${k}`); } return r; });
  } },
  { id: 'div', name: 'わり算', grade: '3〜4年', key: intKey, gen(d) {
      if (d < .5) return tryAnswer(() => ri(1, 9), q => { const r = []; for (let b = 2; b <= 9; b++) r.push(`${b * q}÷${b}`); return r; });
      return tryAnswer(() => ri(3, 30), q => { const r = []; for (let b = 2; b <= 9; b++) { const n = b * q; if (n >= 10 && n <= 99) r.push(`${n}÷${b}`); } return r; });
  } },
  { id: 'dec', name: '小数のかけ算', grade: '5年', key: decKey, dot: true, pace: 1.2, gen(d) { return fromTable(d < .5 ? DEC_A : (Math.random() < .3 ? DEC_A : DEC_B)); } },
  { id: 'frac1', name: '分数（約分なし）', grade: '6年', key: fracAny, slash: true, frac: true, pace: 1.35, gen: fracGen },
  { id: 'frac2', name: '分数（約分あり）', grade: '6年', key: fracReduced, slash: true, frac: true, pace: 1.35, gen: fracGen },
];
window.KM_Q = { COURSES, shuffle, pick, ri, rnd };
})();
