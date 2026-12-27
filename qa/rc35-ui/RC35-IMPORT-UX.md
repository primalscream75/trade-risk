# RC35 安全UX候補（RC34A-R3との合成比較）

基準RC34A-R3 ab7bfde3e244d82ccd603849a68101ad18687e71、条件付き候補 2d4f9add4beb83660ce4ef2496d42fff3e3dd9d2。RC34A-R3専用CIの全合格前は正式凍結・公開不可。Chromium320/390×844、4合成口座、実口座/実価格/外部送信/実発注なし。

| 状態 | 320 | 390 |
|---|---|---|
| before mixed-held | [画像](before-rc34a-320-mixed-held.png) | [画像](before-rc34a-390-mixed-held.png) |
| before unknown-collapsed | [画像](before-rc34a-320-unknown-collapsed.png) | [画像](before-rc34a-390-unknown-collapsed.png) |
| after mixed-held | [画像](after-rc34a-320-mixed-held.png) | [画像](after-rc34a-390-mixed-held.png) |
| after unknown-collapsed | [画像](after-rc34a-320-unknown-collapsed.png) | [画像](after-rc34a-390-unknown-collapsed.png) |
| after unknown | [画像](after-rc34a-320-unknown.png) | [画像](after-rc34a-390-unknown.png) |
| after normal | [画像](after-rc34a-320-normal.png) | [画像](after-rc34a-390-normal.png) |
| 取得許可・旧Clipboard保護 | [画像](rc34r4-320-price-permission.png) | [画像](rc34r4-390-price-permission.png) |

同じ合成入力の候補領域（旧countの上端／新banner上端から保存ボタンの下端）320混在1664→802px（−52%）、390混在1557→743px（−52%）。未識別折畳320 852→675px（−21%）、390 762→636px（−17%）。全保留資料は赤系の保存不可・短い理由・原資料再解析/空から手動案内、独立候補も編集フィールドを生成しない。各保留元行/未知箇所は詳細で確認可能。除外による保留解除なし。全拒否の永続4鍵exact、正常新規解析Aだけ登録、旧stop/theme・他口座保全、価格時点null、外部通信/pageerror/横overflowなし。

実DOMのcopyボタン（clipboard stub）で利用許可された取得元のみ／TradingView流用禁止、最後行は合成コード5803だけ（口座名/数量なし）。in-flightはボタンdisabled、口座切替とBの新候補入力は可能、Aの遅延失敗fallbackはBに書かれず候補価格1300と4鍵不変、再操作案内。実OS clipboardや外部データ取得は未実施。人間の操作時間/iPhone/SBI形式・全保有照合未確認。旧新ログ添付。画像96色最適化。
