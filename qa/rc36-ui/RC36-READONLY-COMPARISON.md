# RC36 読取専用追加仮定比較（合成実画）

候補 fea346b2ca3d367ff1a7e70e18219589e0e45478、前段RC35 2d4f9add4beb83660ce4ef2496d42fff3e3dd9d2 は統合CI未確定のため正式採用不可。Chromium320/390×844、4合成口座・同名コード/売買/複数lot/旧stop混在を使う仮定。実口座/実価格/実注文/外部通信なし。

| 状態 | 320 | 390 |
|---|---|---|
| long-adverse | [画像](rc36-320-long-adverse.png) | [画像](rc36-390-long-adverse.png) |
| detail-expanded | [画像](rc36-320-detail-expanded.png) | [画像](rc36-390-detail-expanded.png) |
| profit-not-budget | [画像](rc36-320-profit-not-budget.png) | [画像](rc36-390-profit-not-budget.png) |
| short-detail | [画像](rc36-320-short-detail.png) | [画像](rc36-390-short-detail.png) |
| mixed-prior | [画像](rc36-320-mixed-prior.png) | [画像](rc36-390-mixed-prior.png) |

既存Risk.addComparisonの計算を再利用し、同口座/コード/売買区分の登録加重建値/数量と予定発注条件だけで同じ予定撤退価格を適用した場合の建値基準損益。A既存−6万・追加−1万・合計−7万、旧登録900一致・差−4万。C売り既存−4万・追加−3万・計−7万・旧条件変更+1万の不利仮定。B既存+2万・追加−5千・計+1.5万でも既存予算超過表示を維持する。D旧撤退値が異なるため旧条件増減は未判定。旧条件が未知なら予定stopを旧stopに代用しない。費用・現在株価・実保有・約定/確定損は未確認、口座/テーマ/日週予算の算術とは分離。

閉状態の注意高さ174/156px、建値位置495/457pxでRC33R2と同じ。詳細を開いた場合だけ追加比較を表示。既存ナンピン導線1操作45/60ms（機械のみ）、注文/既存add入力/4鍵不変、外部通信/pageerror/横overflowなし。自動転記・保存・発注なし。テストと実画は合成であり実人20秒、実SBI形式・実iPhone・本番運用の証明ではない。画像96色最適化。
