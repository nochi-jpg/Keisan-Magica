// けいさんマギカ：敵の色ちがい・ボス・難易度・称号・セリフ（仕様書v0.7）
// ダメージと体力はすべて100倍（はじめの光弾が100）。
(() => {
'use strict';
// 色ちがい：絵は使い回し。f は描くときの色の変え方（canvas の filter）
const F = {
  none: 'none',
  blue: 'hue-rotate(210deg) saturate(1.3)',
  gold: 'sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.15)',
  red: 'hue-rotate(150deg) saturate(1.6)',
  black: 'grayscale(1) brightness(.42) contrast(1.6)',
  steel: 'grayscale(.85) brightness(1.15) hue-rotate(180deg) saturate(1.6)',
  white: 'grayscale(1) brightness(1.7) contrast(.9)',
  silver: 'grayscale(1) brightness(1.35)',
  green: 'hue-rotate(90deg) saturate(1.4)',
  purple: 'hue-rotate(260deg) saturate(1.5)',
};
// ふつうの敵：各3色。hp は100倍の数字。sp=速さ、dmg=ふれたときのダメージ、gems=落とすジェム
const VARIANTS = {
  slime:  [{ n: 'ピンクスライム', f: 'none', hp: 100, t: 'ふつうの スライム。1ぱつで たおせる' },
           { n: 'ブルースライム', f: 'blue', hp: 200, t: 'かたい スライム' },
           { n: 'ゴールドスライム', f: 'gold', hp: 150, gems: 3, t: 'たおすと ジェムを 3こ おとす' }],
  bird:   [{ n: 'あおいとり', f: 'none', hp: 100, t: 'そらを とぶ。すこし はやい' },
           { n: 'あかいとり', f: 'red', hp: 100, sp: 1.45, t: 'とても はやい' },
           { n: 'くろいとり', f: 'black', hp: 250, sp: .85, t: 'かたい とり' }],
  boar:   [{ n: 'イノシシ', f: 'none', hp: 300, t: 'はやくて かたい' },
           { n: 'はがねイノシシ', f: 'steel', hp: 500, sp: .85, t: 'とても かたい' },
           { n: 'しろイノシシ', f: 'white', hp: 300, dash: true, t: 'ときどき とっしんして はやくなる' }],
  mimic:  [{ n: 'たからばこオバケ', f: 'none', hp: 300, t: 'たおすと たからばこ' },
           { n: 'ぎんの たからばこオバケ', f: 'silver', hp: 500, t: 'かたい。たおすと たからばこ' },
           { n: 'きんの たからばこオバケ', f: 'gold', hp: 300, gems: 8, t: 'たからばこと ジェムを たくさん' }],
  knight: [{ n: 'ゾンビきし', f: 'none', hp: 600, t: 'とても かたい' },
           { n: 'あかい ゾンビきし', f: 'red', hp: 600, dmg: 2, t: 'ふれると 2ばいの ダメージ' },
           { n: 'くろい ゾンビきし', f: 'black', hp: 1000, sp: .9, t: 'ものすごく かたい' }],
};
// WAVEごとの色の出かた（色1・色2・色3）
const VAR_RATE = [[90, 10, 0], [70, 20, 10], [45, 35, 20]];
// ボス：絵は使い回し。scale は大きさ（1.5 で画面の画素3つぶん＝くずれない）
const BOSSES = {
  ironSlime:  { base: 'slime', n: 'アイアンスライム', hp: 1200, sp: .7, scale: 1.5, t: 'とても かたい きょだいスライム' },
  splitSlime: { base: 'slime', n: 'ぶんれつスライム', hp: 800, sp: .8, scale: 1.5, split: 2, t: 'たおすと ちいさい スライムに わかれる' },
  dashSlime:  { base: 'slime', n: 'ダッシュスライム', hp: 700, sp: 1.8, scale: 1.5, t: 'とても はやい きょだいスライム' },
  armorBird:  { base: 'bird', n: 'よろいどり', hp: 2000, sp: .7, scale: 1.5, t: 'かたい よろいの とり' },
  boltBird:   { base: 'bird', n: 'いなずまどり', hp: 1400, sp: 1.9, scale: 1.5, t: 'まっすぐ はやく とんでくる' },
  diveBird:   { base: 'bird', n: 'ダイブどり', hp: 1000, sp: .9, scale: 1.5, dive: true, t: 'そらへ にげて、ちかくに まいおりる。かげを よく みて' },
  armorBoar:  { base: 'boar', n: 'アーマーボア', hp: 2200, sp: .6, scale: 1.5, t: 'とても かたい きょだいイノシシ' },
  zigBoar:    { base: 'boar', n: 'ジグザグボア', hp: 1600, sp: .8, scale: 1.5, zig: true, t: 'ジグザグに はしる' },
  leaderBoar: { base: 'boar', n: 'ボアリーダー', hp: 1600, sp: .7, scale: 1.5, leader: true, t: 'こイノシシを たくさん つれてくる' },
  demon:      { base: 'demon', n: 'まおう', hp: 5000, sp: 1, scale: 1.5, t: 'けいさんの まものの おう' },
};
const BOSS_POOL = [['ironSlime', 'splitSlime', 'dashSlime'], ['armorBird', 'boltBird', 'diveBird', 'armorBoar', 'zigBoar', 'leaderBoar'], ['demon']];
const BOSS_COLORS = ['none', 'red', 'blue', 'gold', 'purple', 'green'];
// ずかんの並び（ふつうの敵15＋ボス10）
const ZUKAN = [
  ...['slime', 'bird', 'boar', 'mimic', 'knight'].flatMap(k => [0, 1, 2].map(v => ({ id: `${k}${v}`, base: k, f: VARIANTS[k][v].f, n: VARIANTS[k][v].n, t: VARIANTS[k][v].t, hp: VARIANTS[k][v].hp }))),
  ...Object.keys(BOSSES).map(id => ({ id, base: BOSSES[id].base, f: 'none', n: BOSSES[id].n, t: BOSSES[id].t, hp: BOSSES[id].hp, boss: true })),
];
// 難易度
const DIFFS = [
  { id: 'easy', n: 'やさしい', spd: .8, cnt: .8, hp: .8, php: 15, rank: .8, t: ['てきが おそくて すくない', 'てきの たいりょく 0.8ばい', 'たいりょく 15'] },
  { id: 'normal', n: 'ふつう', spd: 1, cnt: 1, hp: 1, php: 10, rank: 1, t: ['ふつうの はやさと かず', 'てきの たいりょく ふつう', 'たいりょく 10'] },
  { id: 'hard', n: 'むずかしい', spd: 1.2, cnt: 1.2, hp: 1.3, php: 10, rank: 1.15, t: ['てきが はやくて おおい', 'てきの たいりょく 1.3ばい', 'たいりょく 10'] },
];
// ランク（ふつうの点数。難易度で rank 倍）
const RANKS = [['S', 42000], ['A', 30000], ['B', 18000], ['C', 0]];   // 3分35秒版（11/30）：ボットの さいこうで 4万ちょっと
// 称号
const TITLES = [
  { id: 'clear1', n: 'みならい まじょ', t: 'はじめて クリアする' },
  { id: 'chain10', n: 'れんさの たまご', t: '1かいで 10チェーン' },
  { id: 'chain25', n: 'チェーンマスター', t: '1かいで 20チェーン' },
  { id: 'combo30', n: 'れんぞく せいかい', t: '30コンボ' },
  { id: 'combo60', n: 'とまらない まほう', t: '60コンボ' },
  { id: 'nomiss', n: 'ノーミスの まじょ', t: 'ミスなしで WAVEを クリア' },
  { id: 'fullhp', n: 'むきずの まじょ', t: 'たいりょく まんたんで クリア' },
  { id: 'hard', n: 'つよき まじょ', t: 'むずかしいを クリア' },
  { id: 'dmg1000', n: 'ドゥン！', t: '1かいで 1000ダメージ' },
  { id: 'rankS', n: 'Sランクの まじょ', t: 'ランクSを とる' },
  { id: 'bosses', n: 'ボスハンター', t: 'ボスを 10しゅるい ぜんぶ たおす' },
  { id: 'zukan', n: 'まもの はかせ', t: 'まものずかんを コンプリート' },
  { id: 'total1m', n: 'ひゃくまん ダメージ', t: 'ぜんぶの そうダメージ 100まん' },
  { id: 'allcourse', n: 'けいさんマギカ', t: '6コース ぜんぶ クリア' },
];
// アーネシのひとこと（めんどくさがり）
const LINES = {
  start: ['さっさと おわらせよ', 'はぁ……やるか', 'おかしの ためだし……'],
  wave: ['つぎ いこ', 'まだ あるの？', 'ちょっと やすみたい', 'ふぅ、ひとやすみ'],
  wave2: ['ゆうがたか……まだ くるの？', 'ここからが ほんばん かな', 'てきが かたく なってきた'],
  wave3: ['よるに なっちゃった', 'さいごの ひとふんばり', 'これで おわりに してよね'],
  half: ['はんぶん おわった', 'あと すこし……', 'まだ ねむくないよ'],
  end10: ['あと すこし！', 'もう ちょっとで おわる！', 'ラストスパート！'],
  boss: ['うわ、でっか……', 'めんどくさいの きた', 'はいはい、ボスね', 'でかい だけでしょ？'],
  bossDown: ['ボス たおした！', 'でかい だけ だったね', 'ふふん、らくしょう'],
  hurt: ['いたっ！', 'ちょっと！', 'いったぁ……', 'こっち こないで！', 'もう！'],
  pinch: ['もう、しつこい！', 'ちょ、ちかい ちかい！', 'やばいって！', 'ひっさつわざ つかお……', 'たすけて～'],
  barrier: ['こないで！', 'はい、けっかい', 'あぶなっ'],
  level: ['ふふん、つよくなった', 'まあまあね', 'これで らくになる', 'レベル アップ！'],
  chest: ['なにが はいってるかな', 'もらっとこ', 'たからばこ！'],
  special: ['まとめて ふきとべ！', 'いっきに いくよ！', 'これで どうだ！'],
  combo: ['ちょうし いい！', 'さえてる！', 'とまらない！', 'てんさいかも'],
  chain: ['まとめて どかん！', 'れんさ れんさ！', 'いい かんじ！', 'きもちいい～'],
  chainBig: ['すっご！', 'ぜんぶ ふっとんだ！', 'これぞ まほう！'],
  miss: ['あれ？', 'まちがえた……', 'いまの なし！', 'おっと', 'え、ちがった？', 'もう いっかい'],
  big: ['ドゥン！', 'きもちいい～', 'いい ダメージ！'],
  clear: ['ふぅ、おわった。おかし ちょうだい', 'らくしょう～', 'つかれた……ねる'],
};
// いしょう（称号の ごほうび）。バトルの ドット絵の いしょうの 色だけ かえる
const COSTUMES = [
  { id: 'none', n: 'いつもの ローブ', title: null },
  { id: 'red', n: 'ほのおの ローブ', title: 'chain25', hue: 0, sat: 1.1, light: 1.25 },
  { id: 'blue', n: 'うみの ローブ', title: 'combo60', hue: 215, sat: 1.1, light: 1.3 },
  { id: 'green', n: 'もりの ローブ', title: 'fullhp', hue: 140, sat: 1, light: 1.25 },
  { id: 'gold', n: 'おうごんの ローブ', title: 'rankS', hue: 40, sat: 1.1, light: 1.6 },
  { id: 'white', n: 'ゆきの ローブ', title: 'hard', hue: 0, sat: 0, light: 2.8 },
  { id: 'pink', n: 'さくらの ローブ', title: 'zukan', hue: 330, sat: 1.1, light: 1.8 },
  { id: 'black', n: 'やみの ローブ', title: 'bosses', hue: 250, sat: .15, light: .6 },
];
window.KM_D = { COSTUMES, F, VARIANTS, VAR_RATE, BOSSES, BOSS_POOL, BOSS_COLORS, ZUKAN, DIFFS, RANKS, TITLES, LINES };
})();
