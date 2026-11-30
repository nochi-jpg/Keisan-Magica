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

// L＝{ w: WAVE（0〜2）, diff: 'easy'|'normal'|'hard'|'extreme' }。コースごとに LV[なんいど][WAVE] で 問題の しゅるいを きめる
// DESC は なんいど画面に 出す「でる もんだい」（WAVE1〜3）
const swap = (x, y) => Math.random() < .5 ? `${x}＋${y}` : `${y}＋${x}`;
const mswap = (x, y) => Math.random() < .5 ? `${x}×${y}` : `${y}×${x}`;
const lvOf = (c, L) => (c.LV[L.diff] || c.LV.normal)[Math.max(0, Math.min(2, L.w))];
const cut = r => shuffle(r).slice(0, 8);

// ---- たしざん（1けた）
function add1Gen(lv) {
  if (lv === 'three' || lv === 'three27') {   // 3つの かず
    const hi = lv === 'three' ? 18 : 27;
    return tryAnswer(() => ri(lv === 'three' ? 8 : 15, hi), s => { const r = new Set(); for (let i = 0; i < 80; i++) { const a = ri(1, 9), b = ri(1, 9), c = s - a - b; if (c >= 1 && c <= 9) r.add(`${a}＋${b}＋${c}`); } return cut([...r]); }, 3);
  }
  const [lo, hi] = { s5: [2, 5], s10: [2, 10], s12: [3, 12], c14: [6, 14], c18: [11, 18] }[lv];
  return tryAnswer(() => ri(lo, hi), s => { const r = []; for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9) r.push(`${a}＋${b}`); } return r; });
}
// ---- たしざん（2けた）
const carry = (a, b) => a % 10 + b % 10 >= 10;
function add2Gen(lv) {
  if (lv === 'tens') return tryAnswer(() => ri(1, 9) * 10 + ri(1, 9), s => { const t = s - s % 10, o = s % 10; return [`${t}＋${o}`, `${o}＋${t}`]; });
  if (lv === 'p1' || lv === 'p1c') return tryAnswer(() => ri(lv === 'p1' ? 12 : 20, lv === 'p1' ? 99 : 99), s => {
    const r = []; for (let b = 1; b <= 9; b++) { const a = s - b; if (a < 10 || a > 99 || a % 10 === 0) continue; if (carry(a, b) !== (lv === 'p1c')) continue; r.push(swap(a, b)); } return r; }, 3);
  // 2けた＋2けた：pp＝くりあがり なし、ppc＝くりあがり あり（99まで）、pp100＝100を こえる
  const [lo, hi] = { pp: [24, 99], ppc: [31, 99], pp100: [100, 178] }[lv];
  return tryAnswer(() => ri(lo, hi), s => { const r = []; for (let a = 11; a <= 99; a++) { const b = s - a; if (b < 11 || b > a || b > 99 || a % 10 === 0 || b % 10 === 0) continue; if (lv === 'pp' && carry(a, b)) continue; if (lv === 'ppc' && !carry(a, b)) continue; r.push(swap(a, b)); } return cut(r); }, 3);
}
// ---- かけざん（九九）
function kukuGen(lv) {
  const D = { d25: [2, 5], d2_5: [2, 3, 4, 5], d1_5: [1, 2, 3, 4, 5], d6_9: [6, 7, 8, 9], d789: [6, 7, 7, 8, 8, 9, 9], all: [2, 3, 4, 5, 6, 7, 8, 9] };
  const box = lv === 'allbox' || lv === 'box' || lv === 'zero';
  if (lv === 'zero' && Math.random() < .3) {   // 0や 10の かけざん
    if (Math.random() < .4) return { a: '0', ex: cut([2, 3, 4, 5, 6, 7, 8, 9].flatMap(x => [`0×${x}`, `${x}×0`])) };
    const x = ri(2, 9); return { a: String(x * 10), ex: [`10×${x}`, `${x}×10`] };
  }
  if (box && Math.random() < .3) {   // □を もとめる（□×6＝42 → 7）
    return tryAnswer(() => ri(2, 9), q => { const r = []; for (const x of D.all) { r.push(`□×${x}＝${q * x}`, `${x}×□＝${q * x}`); } return cut(r); });
  }
  const dans = D[{ allbox: 'all', box: 'all', zero: 'all' }[lv] || lv];
  return tryAnswer(() => pick(dans) * ri(1, 9), s => { const r = new Set(); for (const x of new Set(dans)) if (s % x === 0 && s / x <= 9) { r.add(`${x}×${s / x}`); r.add(`${s / x}×${x}`); } return [...r]; });
}
// ---- かけざん（2けた×1けた）
function mul21Gen(lv) {
  if (lv === 'pp') return tryAnswer(() => ri(11, 19) * ri(11, 15), s => { const r = []; for (let b = 11; b <= 15; b++) { if (s % b) continue; const a = s / b; if (a >= 11 && a <= 19) r.push(mswap(a, b)); } return r; }, 1);
  const okm = (m, k) => {
    const t = Math.floor(m / 10), o = m % 10, p = m * k;
    if (lv === 'tens') return o === 0 && p < 100;
    if (o === 0) return false;
    if (lv === 'nc' || lv === 'nc4') return t * k < 10 && o * k < 10 && (lv === 'nc' || k <= 4);   // くりあがり なし（12×3）
    if (lv === 'c1') return o * k >= 10 && p < 100;                          // くりあがり あり、こたえ 100まで（24×3）
    if (lv === 'c150') return p <= 150 && m <= 39;                           // こたえ 150まで
    return true;                                                             // ぜんぶ
  };
  return tryAnswer(() => { for (let i = 0; i < 60; i++) { const k = ri(2, 9), m = ri(10, lv === 'all' ? 99 : 49); if (okm(m, k)) return m * k; } return 24; },
    s => { const r = []; for (let k = 2; k <= 9; k++) { if (s % k) continue; const m = s / k; if (m >= 10 && m <= 99 && okm(m, k)) r.push(mswap(m, k)); } return r; }, 1);
}
// ---- わりざん
function divGen(lv) {
  if (lv === 'small' || (lv === 'smallmix' && Math.random() < .8)) return tryAnswer(() => ri(1, lv === 'small' ? 3 : 4), q => { const r = []; for (let b = 2; b <= 9; b++) if (b * q <= 9) r.push(`${b * q}÷${b}`); if (q === 1) r.push('1÷1'); return r; });
  if (lv === 'tens' && Math.random() < .35) return tryAnswer(() => ri(1, 9) * 10, q => { const r = []; for (let b = 2; b <= 9; b++) if (b * q <= 99 && (b * q) % 10 === 0) r.push(`${b * q}÷${b}`); return r; }, 1);
  if (lv === 'two' && Math.random() < .35) return tryAnswer(() => ri(11, 33), q => { const t = Math.floor(q / 10), o = q % 10, r = []; for (let b = 2; b <= 9; b++) if (t * b <= 9 && o * b <= 9 && o) r.push(`${b * q}÷${b}`); return r; }, 1);
  const dans = { d25: [2, 5], d2_5: [2, 3, 4, 5], smallmix: [2, 3, 4, 5], d6_9: [6, 7, 8, 9], all: [2, 3, 4, 5, 6, 7, 8, 9], tens: [2, 3, 4, 5, 6, 7, 8, 9], two: [2, 3, 4, 5, 6, 7, 8, 9] }[lv];
  return tryAnswer(() => ri(2, 9), q => dans.filter(b => b * q >= 10 || dans.length <= 2).map(b => `${b * q}÷${b}`));
}
// ---- ミックス：こたえを さきに きめて、たしざん・かけざん・わりざんを まぜる（れんさ しやすい）
function mixGen(lv) {
  const [lo, hi, ops] = { a10: [3, 10, 'a'], am12: [4, 12, 'am'], all12: [4, 12, 'amd'], all18: [4, 18, 'amd'], all24: [8, 24, 'amd'], all36: [10, 36, 'amd'], all48: [12, 48, 'amd'] }[lv];
  const big = hi > 18;
  for (let i = 0; i < 40; i++) {
    const s = ri(lo, hi), add = [], mul = [], div = [];
    if (ops.includes('a')) { if (s <= 18) { for (let a = 1; a <= 9; a++) { const b = s - a; if (b >= 1 && b <= 9 && a <= b) add.push(swap(a, b)); } }
      else for (let b = 2; b <= 9; b++) { const a = s - b; if (a >= 10 && a % 10) add.push(swap(a, b)); } }   // 18より 大きいと 2けた＋1けた
    if (ops.includes('m')) for (let a = 2; a <= 9; a++) if (s % a === 0 && s / a >= 2 && s / a <= 9 && (ops !== 'am' || a === 2 || a === 5 || s / a === 2 || s / a === 5)) mul.push(`${a}×${s / a}`);
    if (ops.includes('d')) for (let b = 2; b <= 9; b++) if (b * s <= (big ? 99 : 9) || (!big && b * s <= 81 && s <= 9)) div.push(`${b * s}÷${b}`);
    const groups = [shuffle(add), shuffle(mul), shuffle(div)].filter(g => g.length), ex = [];
    for (let k = 0; ex.length < 8 && groups.some(g => g.length); k++) { const g = groups[k % groups.length]; if (g.length) ex.push(g.pop()); }
    if (ex.length >= 2 && (groups.length >= Math.min(2, ops.length) || i > 30)) return { a: String(s), ex };
  }
  return { a: '6', ex: ['2＋4', '2×3', '1＋5'] };
}

const COURSES = [
  { id: 'add1', name: 'ひとけたの たしざん', grade: '1ねん', key: intKey, gen(L) { return add1Gen(lvOf(this, L)); },
    LV: { easy: ['s5', 's10', 's12'], normal: ['s10', 'c14', 'c18'], hard: ['c14', 'c18', 'three'], extreme: ['c18', 'three', 'three27'] },
    DESC: { easy: ['こたえ 5まで', 'こたえ 10まで', 'こたえ 12まで'], normal: ['こたえ 10まで', 'くりあがり すこし', 'くりあがり'], hard: ['くりあがり すこし', 'くりあがり', '3つの かず（3＋5＋4）'], extreme: ['くりあがり', '3つの かず', '3つの かず（27まで）'] } },
  { id: 'add2', name: 'ふたけたの たしざん', grade: '1〜2ねん', key: intKey, pace: 1.1, gen(L) { return add2Gen(lvOf(this, L)); },
    LV: { easy: ['tens', 'p1', 'p1c'], normal: ['p1', 'p1c', 'pp'], hard: ['p1c', 'pp', 'ppc'], extreme: ['pp', 'ppc', 'pp100'] },
    DESC: { easy: ['30＋4 など', '2けた＋1けた', '2けた＋1けた くりあがり'], normal: ['2けた＋1けた', '2けた＋1けた くりあがり', '2けた＋2けた'], hard: ['2けた＋1けた くりあがり', '2けた＋2けた', '2けた＋2けた くりあがり'], extreme: ['2けた＋2けた', '2けた＋2けた くりあがり', 'こたえが 100を こえる'] } },
  { id: 'kuku', name: 'ひとけたの かけざん', grade: '2ねん', key: intKey, gen(L) { return kukuGen(lvOf(this, L)); },
    LV: { easy: ['d25', 'd2_5', 'd1_5'], normal: ['d2_5', 'd6_9', 'all'], hard: ['all', 'd789', 'allbox'], extreme: ['d6_9', 'box', 'zero'] },
    DESC: { easy: ['2・5のだん', '2〜5のだん', '1〜5のだん'], normal: ['2〜5のだん', '6〜9のだん', 'ぜんぶの だん'], hard: ['ぜんぶの だん', '7・8・9のだん おおめ', '□×6＝42 の □も'], extreme: ['6〜9のだん', '□×6＝42 の □も', '0と 10の かけざんも'] } },
  { id: 'mul21', name: 'ふたけたの かけざん', grade: '3ねん', key: intKey, pace: 1.15, gen(L) { return mul21Gen(lvOf(this, L)); },
    LV: { easy: ['tens', 'nc4', 'nc'], normal: ['tens', 'nc', 'c1'], hard: ['nc', 'c1', 'c150'], extreme: ['c1', 'all', 'pp'] },
    DESC: { easy: ['20×3 など', '12×3 など（×4まで）', '12×3 など（×9まで）'], normal: ['20×3 など', '12×3 など', '24×3 など（くりあがり）'], hard: ['12×3 など', '24×3 など（くりあがり）', 'こたえ 150まで'], extreme: ['24×3 など（くりあがり）', '2けた×1けた ぜんぶ', '2けた×2けた（12×13）'] } },
  { id: 'div', name: 'わりざん', grade: '3ねん', key: intKey, gen(L) { return divGen(lvOf(this, L)); },
    LV: { easy: ['small', 'd25', 'd2_5'], normal: ['smallmix', 'd2_5', 'all'], hard: ['d2_5', 'd6_9', 'all'], extreme: ['d6_9', 'tens', 'two'] },
    DESC: { easy: ['8÷2 など（こたえ 1〜3）', '2・5のだんの ぎゃく', '2〜5のだんの ぎゃく'], normal: ['8÷2 など', '2〜5のだんの ぎゃく', '九九 ぜんぶの ぎゃく'], hard: ['2〜5のだんの ぎゃく', '6〜9のだんの ぎゃく', '九九 ぜんぶの ぎゃく'], extreme: ['6〜9のだんの ぎゃく', '80÷4 など', '69÷3 など'] } },
  { id: 'mix', name: 'ミックス', grade: '1〜3ねん', key: intKey, pace: 1.05, gen(L) { return mixGen(lvOf(this, L)); },
    LV: { easy: ['a10', 'am12', 'all12'], normal: ['am12', 'all12', 'all18'], hard: ['all18', 'all24', 'all36'], extreme: ['all24', 'all36', 'all48'] },
    DESC: { easy: ['たしざん（10まで）', 'たしざん・かけざん', '3つ まぜる（12まで）'], normal: ['たしざん・かけざん', '3つ まぜる（12まで）', '3つ まぜる（18まで）'], hard: ['3つ まぜる（18まで）', '3つ まぜる（24まで）', '3つ まぜる（36まで）'], extreme: ['3つ まぜる（24まで）', '3つ まぜる（36まで）', '3つ まぜる（48まで）'] } },
];
window.KM_Q = { COURSES, shuffle, pick, ri, rnd };
})();
