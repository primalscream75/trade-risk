# RC32-R2 明細取込の合成実画・安全回帰

候補 1f27e921656d02d36cc2a494cc0d114dba5f7fa4。4合成口座A/B/C/D、同コード、数値はすべて仮定。実口座/実株価/発注/外部送信なし。Chromium 320/390×844、端末内文字貼付のみ、画像OCR停止維持。画像96色最適化。

| 状態 | 320 | 390 |
|---|---|---|
| parsed | [画像](rc32-320-parsed.png) | [画像](rc32-390-parsed.png) |
| stale | [画像](rc32-320-stale.png) | [画像](rc32-390-stale.png) |
| account-protected | [画像](rc32-320-account-protected.png) | [画像](rc32-390-account-protected.png) |
| changed-protected | [画像](rc32-320-changed-protected.png) | [画像](rc32-390-changed-protected.png) |
| saved | [画像](rc32-320-saved.png) | [画像](rc32-390-saved.png) |

旧実handlerは文字/口座/解析失敗後に旧候補を保存可能と独立VMで再現。新実Chromium両幅：明示口座選択で旧設定保存のみ発生、元口座復帰で設定raw復帰、portfolio2鍵不変、古い候補・解析失敗・口座変更・直接DOM/確認中変更の保存試行前後4鍵完全不変。正常A候補は200株/価格1200の合成入力を保存、他B/C/D不変、撤退900/テーマ保持、quoteObservedAt/Source=null、候補消費。ページエラー・画面横overflow・外部通信なし。固定操作機械parse36/40ms、保存62/58ms（ダイアログ自動承認含む）、実人入力時間・iPhone・実SBI形式/データは未確認。全専用CIは別で検証中。
