// けいさんマギカ：おはなし（docs/story.md と同じ）。ぜんぶ ひらがな
// 1行 ＝ [だれ, かお, セリフ, {bg, cg}]。だれ：a＝アーネシ、k＝おうさま、m＝まおう、''＝ナレーション
// かお：a（いつもの normal・ふくれ pout・にこにこ happy・こまり worry）、k（normal・cry・laugh）、m（smug・scared・happy・sad）
(() => {
'use strict';
const S = {
  easy_op: { name: 'やさしい：はじまり', bg: 'bg_throne', music: 'king', lines: [
    ['k', 'cry', 'アーネシどの！ よく きてくれた！'],
    ['a', 'normal', 'ふぁ〜……。あさから なに？\nまだ ねむいんだけど'],
    ['k', 'cry', 'たいへんなのじゃ！ まおうの ぐんたいが、\nこの しろに むかって いるのじゃ！'],
    ['k', 'cry', 'あの まものたちには、\nふつうの ぶきでは かてんのじゃ……'],
    ['k', 'normal', 'たのみの つなは、\nけいさんまほうが つかえる おぬしだけなのじゃ！'],
    ['a', 'pout', 'それで わたし？ えー……めんどくさい'],
    ['a', 'normal', 'けいさんまほうって、つかれるんだよね……'],
    ['k', 'laugh', 'まもって くれたら、おかし 1ねんぶん あげるぞ！\nぜんぶ おわったら わたすのじゃ！'],
    ['a', 'happy', '1ねんぶん！？\n……しかたないなあ！'],
  ] },
  easy_boss: { name: 'やさしい：まおう あらわる', battle: true, lines: [
    ['m', 'smug', 'ふはははは！ わがはいこそ まおうである！'],
    ['m', 'smug', 'この しろの たべものを、\nぜんぶ いただきに きたぞ！'],
    ['a', 'pout', 'こら！ ひとの ものを とっちゃ だめ！'],
    ['m', 'sad', '……ぐぅ〜（おなかの おと）'],
    ['a', 'worry', '……いま、おなか なった？'],
    ['m', 'smug', 'な、なってない！ かかれー！'],
  ] },
  easy_down: { name: 'やさしい：まおうを たおした', battle: true, lines: [
    ['m', 'scared', 'ひえ〜！ この まじょ、つよすぎる！'],
    ['m', 'scared', 'おぼえてろ〜！ また くるからな〜！'],
    ['a', 'happy', 'もう こなくて いいよ〜'],
  ] },
  easy_clear: { name: 'やさしい：おわり', bg: 'bg_house_evening', music: 'alone', lines: [
    ['a', 'happy', 'ふぅ〜、おわった おわった'],
    ['a', 'happy', 'おかし 1ねんぶん、いつ とどくのかな〜。\nたのしみだな〜'],
    ['a', 'normal', '……そういえば まおう、おなか ならしてたな'],
    ['a', 'happy', '……ま、いっか。ねよっと'],
  ] },
  normal_op: { name: 'ふつう：はじまり', bg: 'bg_throne', music: 'king', lines: [
    ['k', 'cry', 'アーネシどの〜！\nまた まおうが やってきたのじゃ！！'],
    ['a', 'pout', 'えー、また……？ めんどくさーい'],
    ['a', 'pout', 'っていうか、まだ おかし もらってないんですけど'],
    ['k', 'cry', 'そ、それは……\nぜんぶ おわったら ちゃんと わたすのじゃ！'],
    ['k', 'laugh', 'こんどは おかし 3ねんぶんに ふやすぞ！！'],
    ['a', 'happy', '3ねんぶん！？ いってきまーす！'],
  ] },
  normal_boss: { name: 'ふつう：まおう あらわる', battle: true, lines: [
    ['m', 'smug', 'また あったな、まじょ！\nこんどこそ まけないぞ！'],
    ['a', 'pout', 'しつこいなあ。どうして なんども くるの？'],
    ['m', 'sad', '……うちの くにの はたけが ちょっと……'],
    ['a', 'worry', 'はたけ？'],
    ['m', 'smug', 'な、なんでもない！\nひとの ことより、じぶんの しんぱいを しろ！'],
    ['a', 'pout', 'それより、ひとの ものを とっちゃ だめって\nいったでしょ！'],
  ] },
  normal_down: { name: 'ふつう：まおうを たおした', battle: true, lines: [
    ['m', 'scared', 'ぐぬぬ……。きょうの ところは、\nこの へんで かんべんして やる！'],
    ['a', 'pout', 'まけてるのに えらそう'],
    ['m', 'sad', '……みんなに なんて いおう……'],
  ] },
  normal_clear: { name: 'ふつう：おわり', bg: 'bg_road_evening', music: 'alone', lines: [
    ['a', 'pout', 'あいつら、なんで なんども くるんだよ〜'],
    ['a', 'worry', 'はたけが どうとか……\n「みんなに なんて いおう」とか……'],
    ['a', 'worry', '……なんか、へんなの'],
    ['a', 'happy', 'ま、いっか！ おかし 3ねんぶん、たのしみ〜！'],
  ] },
  hard_op: { name: 'むずかしい：はじまり', bg: 'bg_throne_evening', music: 'king', lines: [
    ['k', 'cry', 'アーネシどの〜！\nまたまた まおうが やってきたのじゃ！！'],
    ['a', 'pout', 'しつこーい！！ もう 3かいめだよ！？'],
    ['a', 'pout', 'あと、おかし まだ 1こも もらってないんですけど！'],
    ['k', 'cry', 'こんどは まおうぐんの ぜんいんで くるらしい……。\nこの しろも あぶないのじゃ！'],
    ['k', 'laugh', 'まもって くれたら、\nこんどこそ おかし 10ねんぶんじゃ！！'],
    ['a', 'happy', '10ねんぶん！？ ……ぜったい だよ？\nいってきます！'],
  ] },
  hard_boss: { name: 'むずかしい：まおう あらわる', battle: true, lines: [
    ['m', 'smug', 'まじょよ！ きょうは わがはいも ぜんりょくだ！'],
    ['a', 'pout', 'なんかい きても おなじだよ。\nひとの ものを とっちゃ だめ！'],
    ['m', 'sad', '……わかってる。でも、こうするしか ないんだ'],
    ['m', 'sad', 'くにの みんなが まっているんだ！\nまけるわけには いかない！'],
    ['a', 'worry', '……くにの みんな？'],
  ] },
  hard_down: { name: 'むずかしい：まおうを たおした', battle: true, lines: [
    ['m', 'sad', 'もう……うごけない……'],
    ['a', 'worry', 'ねえ。どうして そんなに たべものが ほしいの？'],
    ['m', 'sad', '……うちの くにはな、あめが ふらなくて、\nはたけが ぜんぶ かれて しまったんだ'],
    ['m', 'sad', 'みんな ずっと おなかを すかせてる。\nだから、とりに くるしか なかったんだ……'],
    ['a', 'worry', '……そうだったんだ'],
    ['a', 'normal', 'ちょっと ここで まってて！'],
  ] },
  hard_clear: { name: 'むずかしい：おわり', bg: 'bg_throne_evening', music: 'ending', next: 'ending', lines: [
    ['a', 'normal', 'おうさま。まおうの くにはね、\nはたけが かれて、たべものが ないんだって'],
    ['a', 'normal', 'だから しかたなく、とりに きてたの'],
    ['k', 'normal', 'なんと……そうであったか。\nそれは さぞ つらかったじゃろう'],
    ['k', 'laugh', 'よし……まおうを しろへ\nしょうたい するのじゃ！！'],
  ] },
  ending: { name: 'エンディング', bg: 'bg_throne_evening', music: 'ending', lines: [
    ['k', 'laugh', 'まおうよ。しろの おかしを、\nぜーんぶ おぬしの くにに あげよう！'],
    ['m', 'happy', 'ほ、ほんとうか？'],
    ['k', 'laugh', 'ほんとうじゃとも！！'],
    ['m', 'happy', 'ぜーんぶ？？'],
    ['k', 'laugh', 'ぜーんぶじゃ！！'],
    ['a', 'worry', 'ん……？'],
    ['m', 'happy', 'もう にどと せめて こない！！\nやくそくする！'],
    ['k', 'laugh', 'これで なかなおりじゃ！ へいわじゃ！\nわっはっは！'],
    ['m', 'happy', 'これで くにの みんなが げんきに なる！\nありがとう〜〜！！', { cg: 'cg_sweets' }],
    ['', '', 'こうして、おしろに へいわが\nおとずれたのでした。', { black: true }],
    ['', '', 'めでたし めでたし……'],
    ['a', 'worry', 'えっ、えっ……ちょっと まって！！', { black: false, cg: null, clearR: true }],
    ['a', 'worry', 'いま なんて いった？？？\nぜーんぶ？？'],
    ['k', 'laugh', 'そうとも、ぜーんぶじゃ！！'],
    ['k', 'laugh', 'これで まおうの くにの たみも\nあんしんじゃな！！'],
    ['a', 'worry', 'わ、わたしの おかし……\n10ねんぶんは……？'],
    ['k', 'cry', '…………あ'],
    ['a', 'pout', 'わたしの おかしは どうなるのよーーー！！！', { shake: true }],
    ['k', 'cry', 'ゆ、ゆるしてくれ〜！\nらいねんの ぶんから あげるから〜！'],
    ['', '', 'おしまい　ちゃんちゃん'],
  ] },
};
const ORDER = ['easy_op', 'easy_boss', 'easy_down', 'easy_clear', 'normal_op', 'normal_boss', 'normal_down', 'normal_clear', 'hard_op', 'hard_boss', 'hard_down', 'hard_clear', 'ending'];
const WHO = { a: 'アーネシ', k: 'おうさま', m: 'まおう', '': '' };
const FACE = {
  a: { normal: 'witch_normal', pout: 'arnesi_pout', happy: 'arnesi_happy', worry: 'arnesi_worry' },
  k: { normal: 'king_normal', cry: 'king_cry', laugh: 'king_laugh' },
  m: { smug: 'demon_smug', scared: 'demon_scared', happy: 'demon_happy', sad: 'demon_sad' },
};
window.KM_STORY = { S, ORDER, WHO, FACE };
})();
