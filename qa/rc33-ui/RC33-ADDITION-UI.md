# RC33-R2 同銘柄追加の合成実画比較

初稿 43e1f629e4fc4c5b4ebc8aa2552f807cfb12fadc と短縮候補 7b72cd58f8ed60ffb98a3b8495b1f7806e681b8b。Chromium 320/390×844、4合成口座7明細。銘柄コードと価格・数量は仮定で、実口座/実保有/現在値未確認。発注/外部通信なし。

| 状態 | 320 | 390 |
|---|---|---|
| 初稿買い不利 | [画像](r1-rc33-320-long-adverse.png) | [画像](r1-rc33-390-long-adverse.png) |
| R2 long-adverse | [画像](r2-rc33-320-long-adverse.png) | [画像](r2-rc33-390-long-adverse.png) |
| R2 detail-expanded | [画像](r2-rc33-320-detail-expanded.png) | [画像](r2-rc33-390-detail-expanded.png) |
| R2 account-b | [画像](r2-rc33-320-account-b.png) | [画像](r2-rc33-390-account-b.png) |
| R2 short-adverse | [画像](r2-rc33-320-short-adverse.png) | [画像](r2-rc33-390-short-adverse.png) |
| R2 no-match | [画像](r2-rc33-320-no-match.png) | [画像](r2-rc33-390-no-match.png) |
| R2 unknown | [画像](r2-rc33-320-unknown.png) | [画像](r2-rc33-390-unknown.png) |

初稿→R2 警告欄高さ320:284→174px（−110px、−39%）、390:263→156px（−107px、−41%）。欄上端から建値入力まで605→495px／564→457px。全条件：A同区分2lot計400株加重1150・予定1100で不利追加、追加分撤退損失10000、別区分/逆方向非合算、既知予算超過表示保持。B同コード100株加重1000隔離、C売りの不利、D登録一致なし/実保有未確認、不正コード照合不能。詳細展開で非相殺・平均建値だけの判断不可を確認。既存ナンピン1操作（R2 46/36ms、機械のみ）、注文・ナンピン既存入力、4鍵完全不変。外部通信/pageerrorなし、横overflowなし。

独立画像レビュー：初稿は警告が長く入力を押し下げたため短縮。R2は主要注意を残して短縮・限定支持、320入力縦圧迫はまだ残る。今後空のナンピンdraftへの仮定値の明示選択転記を検討（現在自動転記なし）。実iPhone/実SBI/実人20秒は未評価。
