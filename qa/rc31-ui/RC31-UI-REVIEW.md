# RC31 保有中・引け前レビュー（合成データのみ）

実Chromium 320/390×844。合成4口座、3建玉、予定15:26プレクロージング。Aは低い登録比率/未照合＋撤退不利変更、B空、C古い多テーマ超過、D古い売建撤退突破。実価格、実口座、外部通信、注文なし。

| 画面 | 320 | 390 |
|---|---|---|
| holding-review | [画像](rc31-320-holding-review.png) | [画像](rc31-390-holding-review.png) |
| price-draft | [画像](rc31-320-price-draft.png) | [画像](rc31-390-price-draft.png) |
| price-protected | [画像](rc31-320-price-protected.png) | [画像](rc31-390-price-protected.png) |
| reduction-protected | [画像](rc31-320-reduction-protected.png) | [画像](rc31-390-reduction-protected.png) |
| history | [画像](rc31-320-history.png) | [画像](rc31-390-history.png) |

5操作/幅、各1タップ、37〜55msの機械操作。注文入力、Aの未保存価格候補、Aの縮小50株、永続値/revisionを保持、外部通信/pageerror/横overflowなし。Cへの別口座移動時にAの未保存内容を保護。人間の理解時間・実iPhoneの受入試験ではない。画像は96色に最適化。

独立画像評価：既知警告（低比率/撤退不利変更）、導線、未保存保護は改善。説明と長い比率文のため3操作ボタンが初画面外。最終候補 d85345caf392262d64ae39eecb28129db1cbeb28 で3操作を口座見出し直下へ移動しNode回帰全合格。この画像は移動前、最終位置は実画未確認。実iPhone、20/60/60秒、実SBI、現価格完全性、実画像OCRは未確認。候補であり公開未変更。

## R2最終配置の再実画
コード c354ff3ff290ebf536513a2f78eb300bd538f404。同一条件で3操作ボタンを口座見出し直下へ移動し再実行。[320](r2-rc31-320-holding-review.png)・[390](r2-rc31-390-holding-review.png)・[実操作ログ](r2-machine-capture-log.json)。1幅5操作、一操作27〜59ms（機械のみ）、全操作PASS、外部通信・pageerror・横overflowなし、注文/価格/縮小draft＋永続状態保持。実人時間/実機は未評価。
