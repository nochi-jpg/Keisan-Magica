# けいさんマギカ

計算問題に答えて敵の大群をまとめて吹き飛ばす、スコアアタックの学習ゲーム。

あそぶ：https://nochi-jpg.github.io/Keisan-Magica/
仕様書（v0.3）：docs/spec.md（原本：https://claude.ai/artifact/8SQeAaEUn5ewHanZKVCYAU）

新しいチャットで続けるときは、まず HANDOFF.md を読む。

## 素材

| ファイル | 内容 |
| --- | --- |
| assets/sprites/witch/witch_idle.png | 魔女 待機 4コマ（1コマ 71×109、200ms） |
| assets/sprites/witch/witch_cast.png | 魔女 詠唱 4コマ（1コマ 71×109、200ms） |
| assets/source/ | 元の絵（1ドット約9pxの拡大版） |
| tools/make_idle.py | 4コマ作成スクリプト |
| assets/sprites/items/gem.png | 経験値ジェム（24×25） |
| assets/sprites/enemies/ | 敵の歩きアニメ（横一列のスプライトシート） |
| assets/source/received_1130/ | 11/30に受け取った元画像（1〜7 魔女の顔グラなど、8〜13 敵、14 魔女の立ち絵） |
| tools/seg.py, tools/build_enemy.py | 敵の元画像を切り分けて、白背景を消し、足元をそろえてシートにするスクリプト |
| preview/enemy_preview.html | 敵と魔女を動かして見る確認ページ |

### 敵スプライト（1コマのサイズ・コマ数・1コマの時間）

| 敵 | ファイル | 1コマ | コマ数 | 時間 |
| --- | --- | --- | --- | --- |
| スライム（ザコ） | slime.png | 32×40 | 10 | 90ms |
| 青い鳥（速い） | bird.png | 31×48 | 8 | 80ms |
| イノシシ（速い） | boar.png | 69×48 | 12 | 70ms |
| 宝箱オバケ | mimic.png | 44×52 | 10 | 100ms |
| ゾンビ騎士（硬い） | knight.png | 62×72 | 6 | 140ms |
| 魔王（ボス） | demon.png | 73×80 | 8 | 130ms |

### スプライトのルール

- 右向きで作り、左向きはゲーム側で反転する
- 1コマの大きさはそろえる。足の位置（下から3px目の行）をそろえる
- 一度縮めた絵は縮め直さない。大きさを合わせるときは透明な余白を足す
- 4コマ待機：1 元の絵 / 2 体+1px上・髪の先を1pxずらす / 3 元の絵 / 4 体-1px下・裾を1pxずらす。宝石は明暗を交互に

### 敵スプライトの作り方（tools/build_enemy.py）

- 白背景は画像のふちからつながっている白だけを消す（スライムのハイライトなど、内側の白は残す）
- 背景に接している白っぽいふちを3pxぶん削って、白縁をなくす
- 色むらをへらすため、敵ごとに全コマ共通の24色にしぼる
- 足元（鳥はくちばしの先）でコマの位置をそろえる

### 歩きのなめらかさ（tools/smooth_walk.py）

イノシシ・ゾンビ騎士・魔王は、元の絵のコマの順番がばらばらだったので、となりのコマとの差が小さくなる順に並べかえ、上半身の位置をそろえた。
新しい並び（元のコマ番号）：イノシシ 0,7,3,4,10,8,2,6,1,9,5,11 / 騎士 0,3,4,1,5,2 / 魔王 0,1,3,6,7,5,4,2

### 魔法陣（assets/sprites/effects/）

moon（月・ふつう攻撃）/ fire（炎・メテオ）/ water（水・タイムストップ）/ sun（太陽・イナズマ）。各200×200の透過PNG。
ゲームでは、魔女の足元で縦を0.38倍につぶして（ななめに見せて）回転させ、0.45秒で広がる→光りながら回る→0.6秒で少し広がりながら消える。光は同じ絵を加算合成＋ぼかしで重ねる。

### 顔グラフィック（assets/sprites/faces/、元は assets/source/faces/）

face_normal（通常）/ face_damage（ダメージ）/ face_levelup（レベルアップ）/ face_itemget（アイテムゲット）/ face_awaken（覚醒モード）/ cutin（必殺カットイン）。ゲーム用は幅128pxの仮サイズ。

### 背景（tools/make_bg.py）

GandalfHardcore FREE Platformer Assets（遠景）と Tiny Swords（草地・木・しげみ・岩）から、昼・夕方・夜の3枚を作るスクリプト。
どちらの素材も再配布が禁止なので、元のzipと作った背景画像はこの公開リポジトリには入れない。
使うときは、zipを assets_licensed/ に展開してからスクリプトを実行する（assets_licensed/ は .gitignore でリポジトリに入らない）。
