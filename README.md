# けいさんマギカ（仮）

計算問題に答えて敵の大群をまとめて吹き飛ばす、5分間スコアアタックの学習ゲーム。
仕様書 v0.1：https://claude.ai/artifact/8SQeAaEUn5ewHanZKVCYAU

## 素材

| ファイル | 内容 |
| --- | --- |
| assets/sprites/witch/witch_idle.png | 魔女 待機 4コマ（1コマ 71×109、200ms） |
| assets/sprites/witch/witch_cast.png | 魔女 詠唱 4コマ（1コマ 71×109、200ms） |
| assets/source/ | 元の絵（1ドット約9pxの拡大版） |
| tools/make_idle.py | 4コマ作成スクリプト |

### スプライトのルール

- 右向きで作り、左向きはゲーム側で反転する
- 1コマの大きさはそろえる。足の位置（下から3px目の行）をそろえる
- 一度縮めた絵は縮め直さない。大きさを合わせるときは透明な余白を足す
- 4コマ待機：1 元の絵 / 2 体+1px上・髪の先を1pxずらす / 3 元の絵 / 4 体-1px下・裾を1pxずらす。宝石は明暗を交互に
