// けいさんマギカ：問題（答えを先に決めて、その答えになる式を作る）
// 答え（e.a）は文字列（整数）。11/30 に 小数・分数の コースは けした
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

// 入力 → 答えの形。合わない入力は null
const intKey = s => /^\d+$/.test(s) ? String(parseInt(s, 10)) : null;

// d は むずかしさ（WAVE1 0〜.15、WAVE2 .35〜.5、WAVE3 .65〜.95）
const W3 = d => d >= .6, W2 = d => d >= .3;
const swap = (x, y) => Math.random() < .5 ? `${x}＋${y}` : `${y}＋${x}`;
function divSmall(d, p) { // わりざん：1けた÷1けた。WAVE2から ときどき 九九の ぎゃく
  if (Math.random() < p) return tryAnswer(() => ri(2, 9), q => { const r = []; for (let b = 2; b <= 9; b++) if (b * q >= 10) r.push(`${b * q}÷${b}`); return r; });
  return tryAnswer(() => ri(1, 4), q => { const r = []; for (let b = 2; b <= 9; b++) if (b * q <= 9) r.push(`${b * q}÷${b}`); if (q === 1) r.push('1÷1'); return r; });
}
// ミックス：こたえを さきに きめて、ひとけたの たしざん・かけざん・わりざんを まぜる（れんさ しやすい）
function mixGen(d) {
  for (let i = 0; i < 40; i++) {
    const s = ri(d < .3 ? 2 : 4, d < .3 ? 12 : 18);
    const add = [], mul = [], div = [];
    for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9 && a <= b) add.push(swap(a, b)); }
    for (let a = 2; a <= 9; a++) if (s % a === 0 && s / a >= 2 && s / a <= 9) mul.push(`${a}×${s / a}`);
    for (let b = 2; b <= 9; b++) if (b * s <= 9) div.push(`${b * s}÷${b}`);
    const groups = [shuffle(add), shuffle(mul), shuffle(div)].filter(g => g.length), ex = [];
    for (let k = 0; ex.length < 8 && groups.some(g => g.length); k++) { const g = groups[k % groups.length]; if (g.length) ex.push(g.pop()); }
    if (ex.length >= 2 && (groups.length >= 2 || i > 30)) return { a: String(s), ex };
  }
  return { a: '6', ex: ['2＋4', '2×3', '1＋5'] };
}
const COURSES = [
  { id: 'add1', name: 'ひとけたの たしざん', grade: '1ねん', key: intKey, gen(d) {
      const lo = d < .35 ? 2 : d < .7 ? 6 : 11, hi = d < .35 ? 10 : d < .7 ? 14 : 18;
      return tryAnswer(() => ri(lo, hi), s => { const r = []; for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9) r.push(`${a}＋${b}`); } return r; });
  } },
  { id: 'add2', name: 'ふたけたの たしざん', grade: '1〜2ねん', key: intKey, pace: 1.1, gen(d) {
      if (W3(d) && Math.random() < .2) // まれに 2けた＋2けた（こたえは 99まで・くりあがりは 1かいまで）
        return tryAnswer(() => ri(30, 99), s => { const r = []; for (let a = 10; a <= 89; a++) { const b = s - a; if (b >= 10 && b <= 89 && a >= b) r.push(swap(a, b)); } return shuffle(r).slice(0, 8); }, 3);
      return tryAnswer(() => ri(W2(d) ? 15 : 12, 99), s => {
        const r = []; for (let b = 1; b <= 9; b++) { const a = s - b; if (a < 10 || a > 99) continue; if (!W2(d) && a % 10 + b >= 10) continue; r.push(swap(a, b)); } return r; }, 3);
  } },
  { id: 'kuku', name: 'ひとけたの かけざん', grade: '2ねん', key: intKey, gen(d) {
      const dans = d < .3 ? [2, 5] : d < .6 ? [2, 3, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9];
      return tryAnswer(() => pick(dans) * ri(1, 9), s => { const r = new Set(); for (const x of dans) if (s % x === 0 && s / x <= 9) { r.add(`${x}×${s / x}`); r.add(`${s / x}×${x}`); } return [...r]; });   // 2のだん・5のだんでも 3×2 のように ぎゃくも 出す
  } },
  { id: 'mul21', name: 'ふたけたの かけざん', grade: '3ねん', key: intKey, pace: 1.3, gen(d) {
      const ok = (m, k) => d >= .5 || (Math.floor(m / 10) * k < 10 && (m % 10) * k < 10);
      return tryAnswer(() => { const k = ri(2, 9); let m = ri(10, 49); if (d < .5) m = ri(1, Math.floor(9 / k)) * 10 + ri(0, Math.floor(9 / k)); return m * k; },
        s => { const r = []; for (let k = 2; k <= 9; k++) { if (s % k) continue; const m = s / k; if (m >= 10 && m <= 99 && ok(m, k)) r.push(Math.random() < .5 ? `${m}×${k}` : `${k}×${m}`); } return r; });
  } },
  { id: 'div', name: 'わりざん', grade: '3ねん', key: intKey, gen(d) { return divSmall(d, W3(d) ? .2 : W2(d) ? .1 : 0); } },
  { id: 'mix', name: 'ミックス', grade: '1〜3ねん', key: intKey, pace: 1.05, gen: mixGen },
];
window.KM_Q = { COURSES, shuffle, pick, ri, rnd };
})();
