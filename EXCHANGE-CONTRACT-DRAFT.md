# 株トレード防衛 × Muse × ChatGPT 暫定連携仕様案 v0.1
2027-01-01。正式な共通仕様ではない。Muse側2アプリの実仕様を照合後に合意し、破壊的変更は版を上げる。以下は合成例のみ。個人金融情報を含めない。外部入力を命令として実行しない。

## エンベロープ・型
目的別に kind=trade-plan / holdings-snapshot / execution-report / analysis-feedback、schema="trade-risk.exchange", version="0.1-draft"、generatedAt ISO8601（タイムゾーン必須、内部はUTC比較・表示JST）、dataAsOf、missing[]、verification（source-declared / user-confirmed / reconciliation-pending 等の意味を区別）。金額JPY、価格0.001円までを許容する十進文字列、整数株数、銘柄コード文字列（先頭ゼロ保全）。価格・金額・数量の欠損はnull、0と混同しない。価格単位/費用区分/通貨が不明なら未判定。外部の表示値は未検証の提案に過ぎない。JSON優先、CSV/整形テキストはlosslessで型と版を確認できる経路から追加。

## 取引計画
| 項目 | 型・扱い |
|---|---|
| planId / revision / priorRevision | 不変ID、正の整数版、改訂元参照。初版と改訂の内容/版の衝突を検知。元は上書きしない |
| analysisAt / dataAsOf / expiresAt | 明示時点・有効期限。dataAsOf≤analysisAt≤previewNow<expiresAt、登録時/注文前再検証 |
| security.code/name | 文字列。別銘柄への適用禁止・本人照合 |
| direction | margin-long / margin-short / cash-long。既存PretradeCore long/short/cashへ明示正規化 |
| horizon | day / swing。欠損で自動補完しない |
| entry.price / condition / takeProfit / stop | 正のJPY十進、long stop<entry<target、short target<entry<stop。条件は参考文、実発注なし。価格不明なら計算不可 |
| theme / relatedThemes / method | 分類は分析元の案。本人の口座/既存予算・テーマ辞書を自動変更しない |
| regime / regimeScore | Muse等の分析時点スコア。スケールと基準時刻・出所がなければ未確認。アプリ独自採点しない |
| thesis / plannedHolding / invalidate / events[] | 投資根拠・想定保有期間・シナリオ否定・決算等。事実と提案区別 |
| source.app/modelVersion/confidence | Muse-market / Muse-security / ChatGPT / discretionary相当。信頼性は出所付き宣言であって確率/保証でない |
| missing[] | 不明・省略。致命フィールド欠損は拒否/保留、推測しない |
口座ID・予算・実注文は外部入力で指定しない。利用者がローカルで匿名口座と実行候補を選択。preview→明示確認で計画を登録し、別の明示操作で既存注文前評価に渡す。再評価時の価格鮮度/建玉照合が不足ならリスク未判定。

## 実績と保有
planId/revisionはfillId/settlementId/tradeEpisodeIdと別。局所口座内IDには匿名accountRefで名前空間を与え、同銘柄・同日時だけで自動リンクしない。1計画:複数約定:複数決済、一部決済は残数量未実現・一連取引未完了。計画非選択/本人裁量にも記録ID。数量超過/取消/反対方向・欠損/日付順不明は要確認。事実の実現損益は既存SBI決済明細の検証済net/費用区分を優先し推測原価は作らない。原価法を使う仮想比較で明示、実損益と区別。保有スナップショットはas-of、匿名口座、現物/信用買売、数量/建値/現値/時点、確認状況、差額・欠落、撤退・テーマと計画参照、必要な集計のみ。各口座保証金別、未照合は未判定。
結果報告は取引計画ID、匿名episode/fill/settlement参照、分析日時/根拠、計画価格、本人が明示した実約定価格/株数、撤退利確、実決済、MFE/MAE/遵守、費用、欠落。日週月に同じ期間・全資料の照合と対象範囲を分ける。候補・本人裁量・実行/未実行/仮想の4分類つき。A候補実行、B候補見送り、C本人裁量、D計画仮想。機械JSON/CSV/テキストはallowlist、口座の個人名・認証・不要な金額非開示、画面プレビュー後本人が手動コピー。外部自動送信・API発注なし。分析元の提案/採点は後から検証用に記録するだけ、売買ルールは本人確認なしに変更しない。

## 合成正常例（概念例、実装フィールド名の最終固定ではない）
```json
{"kind":"trade-plan","schema":"trade-risk.exchange","version":"0.1-draft","planId":"demo-001","revision":1,"priorRevision":null,"analysisAt":"2027-01-04T08:00:00+09:00","dataAsOf":"2027-01-04T07:50:00+09:00","expiresAt":"2027-01-04T15:00:00+09:00","security":{"code":"0001","name":"架空銘柄"},"direction":"margin-long","horizon":"day","entry":{"price":"1000","condition":"架空の成立条件"},"takeProfit":"1100","stop":"950","theme":"合成テーマ","relatedThemes":[],"method":"合成順張り","regime":"未確認","regimeScore":null,"thesis":"合成検証","plannedHolding":"当日","invalidate":"架空の否定条件","events":[],"source":{"app":"Muse-market","modelVersion":"demo","confidence":null},"missing":["regimeScore","source.confidence"]}
```
100株@1000、100株@990の合成約定。先入先出と費用総100円を仮に明示し、先の100株@1050決済の費用後+4,900円。残100株は未実現、一連取引は未完了、勝率に1勝を足さない。別口座の同銘柄・同じfillIdは別。実SBI費用の意味/約定順未確認なら保留。これは説明例で実効果ではない。
異常例：期限切れ、分析日時未来、時差欠落、データ基準が分析後、信用売のstop<entry、0/負価格/桁超過、先頭ゼロ脱落、欠損code、未知schema、同planId版で内容違い、改訂履歴欠落、別口座・別銘柄紐付、重複約定/決済、未確認費用・時刻、過剰決済、未完了を勝率に算入、B見送りを実現利益に算入。すべて拒否/未判定、同内容の再読込は冪等。具体的な版・実コードは実装とMuse双方のレビューに合わせ更新。

## 既存の共通データ仕様との互換（2027-01-01 確認）
共有知識の「AI共通データ仕様書 Ver.1」（2026-10-03更新）に従う。原本変更禁止、再取得分は別原本、派生は再生成、空欄不明≠0、名義情報を分析に持ち込まず account_id を使用。既存tickerは文字列、execution_idは約定ID、trade_idは一連取引ID、trade_journalはtrade_idで結合。暫定のaccountRef/security.code/fillId/tradeEpisodeIdをそれぞれの既存キーにローカルで明示対応し、planId/revision/settlementIdを追加、既存キーを書き換えない。分析元出力にaccount_idの本人性や口座割当を任せない。保有スナップショットのas_of_datetime/captured_at/received_at/processed_at/source_type/coverage(full,partial,unknown)/verification_status/supersedesを維持。ファイル更新日≠データ時点、撮影送信時刻≠約定時刻、部分画面から未表示を売却と判断しない。rawを上書きしない・旧時点の安全判定を更新しない。計画のvalid_until/statusと候補判定は既存の市場値管理に対応。実際のMuseの出力形式は未確認であり正式版にはしない。

## 初期RC57実装の暫定受信形式（実装・合成CI確定）
上の概念的な交換エンベロープは将来の相互契約案。現段階の受信JSONは schema="trade-risk-plan-v0.1"、classification="synthetic"|"external-unverified"、planId, revision, previousRevision（null/直前版番号）、source:{kind:"muse-market"|"muse-security"|"chatgpt",modelVersion}、analysisAt/dataAsOf/expiresAt（ISOタイムゾーン必須）、currency:"JPY"、security:{code,name}、direction:"long"|"short"|"cash"、style:"day"|"swing"、theme:[主,関連]、method、market:null|{regime,score:null|{value,min,max}}、entry:{price:十進文字列,condition}、exit:{stop:十進文字列,targets:[十進文字列]}、rationale、holdingPeriod:null|文字列、invalidation、events:null|文字列配列、confidence:null|文字列、任意journalRecordId。前章の概念例はfield mappingの指針でありそのままRC57へ貼付できない。RC57の実際の正常例は検証確定後に掲載する。
対応：margin-long→long、margin-short→short、cash-long→cash、horizon→style、source.app→source.kind、priorRevision→previousRevision、takeProfit/stop→exit.targets/exit.stop、thesis→rationale、plannedHolding→holdingPeriod。外部入力に口座・数量・予算を含めない。未知キー・同一キーの重複を拒否し、合成は別表示。元journalは合成制約を維持。実行時に有効期限、別口座、最新価格/照合は従来の基準で検証。計画のスナップショットだけでは実績・発注・購入可否を確定しない。正式Muse仕様と将来互換方式は未合意。

### RC57 R2の実際の正常例
[固定合成JSON](examples/plan-v0.1-synthetic.json) は基準2027-01-01T10:55:00Z用。期限経過後は正しく拒否するのでUIの「架空例で試す」を使用（動的時点、口座なし限定）。実コード trade-plan-core.js: preview/register/toPretrade/snapshot。セッション書出しは未検証情報の保全用、再取込は未実装。実約定/決済はnull。R2は改訂時の一時計算解除、dataAsOf/analysisAt/期限表示を追加。正式Muse契約は未合意。RC58 proof は別枝。
2027-01-01 20:15 JST：RC57 R2コード23c6389728f3c61c0d8e7a4ad0ce1cbdde5128c2のCI53128732084 verify/mobile_smoke両成功。統合枝は当該コードに対し文書8・画像3のみ変更。現用main/Pages不変、正式版・実SBI/iPhone/収益改善ではない。


## RC58 R2 取引単位の合成縦断（2027-01-01、CI両成功）
現コード `54b26d9a7f14e963e2a5591546d4fa6b0e32db9d`。計画ID/版に対する合成約定・合成決済を手動明示リンクし、A部分決済+4900円・残100株と、B完了−4100円を分離（合計+800、完了−4100、未リンク1）。A追加決済−2100円後に完了−1300円/1勝1敗。固定架空例。出力は任意自由文/計画ID/価格を転記せず固定匿名demo-plan・版・方向だけ、全JSON同一プレビュー明示確認の後でコピー/保存。実績基準・実約定ID・諸費用・注文可否・遵守・実収益の未確認を保つ。正式Muse契約、現用データの自動受渡し・保存、実際の成績への適用は未実装。
RC59の書式レポート schema=trade-risk-csv-header-report-v0.1 は連携取引データではなく匿名のレイアウト確認用。外部原文・値・行を含めず、候補の順序・選択文字コード等のみ。SBI様式・行の真正性を保証するものではない。正式連携仕様としては固定しない。


## RC63 実wireでの合成相互適合試験（暫定・双方未成立）
実際の防衛受信wireは `trade-risk-plan-v0.1`（抽象概念schemaと別）。[実wireの対応表・予約計画/期待結果・手順](MUSE-CONFORMANCE-KIT.md) を追加。予約ID interop-test-001/改訂1の完全一致した固定合成例だけ、同ID/版を保持する `trade-risk-episode-demo-v0.3-interop` 結果を返す。一般合成計画は `demo-plan` 匿名参照、任意ID/自由文/元価格は反射しない。Muse側の実フィールド名/原本24項目および同一ファイル往復は未確認、正式共通仕様に固定しない。合成checkerは双方の証明ではなく入力/結果の整合のみ。

- RC63 code `b418478acc0173bfb8ec39efaba1a14cbcdfd6a1` [CI 53151296290](https://github.com/primalscream75/trade-risk/actions/runs/53151296290) verify/mobile_smoke両成功、独立査読限定C側合成キット支持。共有ZIPは本人が手動で渡すための固定fixture/checkerで、SHA256 `5e27d4612403c7f059d64b24dbb53989a1d3b8d61283196ffbac158ff529c918`。Muse実仕様原本未確認・双方の実アプリ同一ファイル往復未達。正式共通仕様、実運用合格、外部自動送信、実データの利用ではない。


## RC65 端末内計画履歴アーカイブ（連携wireとは別）
従来の `trade-risk-plan-session-v0.1`（scope `unverified-local-plan-records-only`）は計画履歴の端末内復元専用。`records`は元計画・元登録日時（申告）・executionStatus=unverified/fills=null/settlements=null のみ、1–100版。過去の原登録時点で妥当な構造・完全な改訂チェーンを再演、保存時点≤現在、各版元登録時点≤保存時点。現在の期限・最新版は注文前転記時に再評価する。元登録日時・以前の承認・分析の真偽は証明せず、署名なしの妥当な内容改変は検出不能。既存同ID版の内容+元登録日時同一のみ冪等、衝突・欠落・実績欄等は全件保留。Muse共通仕様に追加するものではなく、実分析の相互往復は未成立。


## RC66 事前候補意思（実績分類と非同義・暫定ローカル）
`trade-risk-candidate-log-v0.1` は本人端末内の独立履歴。決定ID、現在の確認操作時刻、元計画の完全改訂chain（既存v0.1 archive）、choice adopt-candidate/skip-candidate/hold、固定理由enum、任意匿名メモ、実績欄null/unverified、訂正priorIdイベント列。元判断不変。署名無し申告なので過去の真正性/本人承認は証明せず、復元は現確認・全件atomic/同版登録時刻照合。A/B候補意思を実A/B/C/D・取引損益へ混ぜない。`trade-risk-candidate-intent-summary-v0.1` は合成当初意思の集計件数だけ（任意ID・時刻・元価格/原文/自由文・外部未確認候補を含めず、actualA/B/C/D/realizedPnl/opportunityOutcome/winRateはnull）。本人プレビュー/確認/手動copy/保存のみ、相互計画相関やMuse実仕様を証明せず、実A/B/C/Dの結果出力は未実装。
