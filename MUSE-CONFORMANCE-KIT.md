# 株トレード防衛 RC63｜Muse 合成相互適合テストキット v0.1
## 状態（重要）
**防衛側の固定合成計画→登録→注文前試算→架空約定/決済→同ID結果JSONの一往復検証用。Muse実アプリで同一ファイルを往復した実績はまだありません。** 2027-01-01の別PJレビューではMuse側の24項目仕様・合成62項目検証が報告されましたが、原本フィールドや実際の入出力はこの作業範囲で未確認。名前・型・必須性を推測して「正式共通仕様」にはしません。Muse市場分析・銘柄選定や個人金融情報を本アプリ側で再開発/転送しません。

## 1. 固定の正常例と期待結果
予約IDは **interop-test-001 / 改訂1** のみ、架空銘柄0000・架空口座A/B・JPY。完全一致した固定合成例だけこのIDを結果に保持します。任意ID・自由文・元候補価格・分析元メタデータは結果に反射しません。一般合成例の結果は従来の `demo-plan` 匿名参照のままです。予約IDを別内容・改訂に使うと厳格受信validatorで拒否します。
- `tools/muse-conformance/fixtures/plan-fixed.json`：入力固定計画。実時刻とは異なる、明示テスト時点 2027-01-04T00:00:00.000Z 用。
- `result-expected-partial.json`：明示結果時点 2027-01-04T00:01:00.000Z。A 200株開始→100株決済→残100株 +4,900円、B 100株→全決済 −4,100円。費用後の全リンク+800円、完了取引のみ−4,100円、完了1/未完了1、未リンク決済1。勝率は完了1の0勝、実際の取引ではない。
- `result-expected-complete.json`：同時点、追加100株を−2,100円で決済、A/B完了、全リンク/完了損益−1,300円、1勝1敗。固定明細の費用のみ含める。
- `SHA256SUMS`：ファイルの照合用。元の固定ファイルを変更せず比較可能。実SBI明細ではなく、決済数量と時刻は架空約定提示値（CSV原本との数量照合未検証）。

## 2. 機械検証（Node.js 既存環境、外部送信/新規依存なし）
配布キット/リポジトリルートで実行する。日付を強制変更して実UIを使わない。固定例のテスト時刻はvalidatorにだけ明示する。

```text
node test-muse-conformance.js
node tools/muse-conformance/verify.js plan tools/muse-conformance/fixtures/plan-fixed.json --at 2027-01-04T00:00:00.000Z
node tools/muse-conformance/verify.js result tools/muse-conformance/fixtures/plan-fixed.json tools/muse-conformance/fixtures/result-expected-partial.json
node tools/muse-conformance/verify.js result tools/muse-conformance/fixtures/plan-fixed.json tools/muse-conformance/fixtures/result-expected-complete.json
```

結果検証器はファイルの厳格JSON（重複キー拒否）を解析し、予約合成ID/版/固定計画の完全一致を検査、宣言された架空生成時刻で原計画の有効期限を検証し、既存episode/reconciliation coreから期待結果を再計算して全オブジェクトを厳密比較します。ID、版、数量、残株、各決済ID、費用後損益、失効、未知項目を照合。ファイルhashも出力します。ただし過去架空時刻を再計算できても、実際に相手アプリが生成したことや真正性・実約定・実績は証明しません。出力の `bilateralVerified` は常に false です。

### 異常例（すべて架空）
`invalid-currency.json`、`invalid-direction.json`、`invalid-duplicate-key.json`、`invalid-reserved-text.json`、`invalid-revision.json`、`invalid-time-order.json` は固定テスト時点の plan 検証でFAIL（exit 1）。`invalid-result-id.json` は固定plan/result検証でFAIL。固定正常planを `--at 2027-01-04T01:00:00.000Z` で検証しても期限切れFAIL。一般合成planの任意IDは通常の合成例として使えても、この相互試験では不適合（結果は固定匿名demo-plan）。同版内容違いは受信時に衝突拒否。実UIで古い時点・将来の分析日時を通過させる迂回はありません。

## 3. 実アプリ双方で同じファイルを手動往復する手順（未実施）
1. Muse担当へ本キットを本人が手動共有。Muse実仕様原本・実出力を確認し、24項目について次の対応表を照合する。実データは使わず、相互試験専用namespaceを作る。新規のAPI、自動送信、外部サービスは不要。
2. 実UIで試す際は、その時点で有効な**動的な固定例**を生成する。Node既存環境なら `node tools/muse-conformance/verify.js generate --out plan-live.json`（UTF-8、新規ファイル限定・既存ファイルは上書きしない）。もしくは防衛UI「注文前→Muse・ChatGPTの取引計画→Muse相互試験用の固定架空例」で生成し、表示値を UTF-8 JSONファイルへ手動コピーする。期限1時間。**固定日付の plan-fixed.json は本番UIの時計では試さない**。同じIDを別時点で登録するには新しいセッションで再実行する。 
3. Muse側が同じ成否条件の合成計画を実際に出力する（予約ID/改訂1、固定内容、同一時刻仕様）。生成元のplanファイルを保存してSHA256と送信時刻を記録。Muse独自仕様を無理にリネームせず、必要なら仕様原本と認められた変換に基づき調整。まずMuseの出力ファイルについて `node .../verify.js plan plan-live.json` を**現在時刻**で実行して受入可能か確認する。変換が必要な場合は、そのまま成功扱いにしない。
4. 防衛側UIで**Museが出力した同一UTF-8 JSONファイル**を選択→プレビュー→本人確認登録（架空コード0000、口座なし）→利確候補選択→明示転記→100株と許容額10,000円を本人入力し参考損失5,000円を確認→「合成計画から部分決済・結果確認」→部分を選び全出力JSONプレビュー→本人確認集計→別の本人確認→JSON保存。架空結果のみで、注文・保有・保存済み予算は変更しない。
5. 手動で防衛が出力した結果JSONをMuse側へ戻し、同一の planId / revision / 架空結果をMuseが読めるか実アプリで試す。受信ファイルのSHA256、ID・版、結果（A残100・B完了、全リンク+800/完了−4100、未リンク1、完了分のみ勝率）を記録する。結果検証器で `node .../verify.js result plan-live.json <防衛のJSON>`。結果のgeneratedAtを基準に台帳/明細再現するため現在期限を延長しない。ハッシュ・ログを両側で照合し、異なるID、期限切れ、未知項目、改変結果の拒否を確認する。
6. **双方の実アプリの同一ファイル受信/出力、同じ結果の照合と異常系の拒否を記録できた時だけ相互適合と判断する。** 防衛だけの機械検証成功、Museの説明やスクリーンショットだけ、独自に作った別ファイルの比較では相互運用に合格としない。実データ統合は別途、本人許可・実SBI照合・情報最小化の確認が必要。

## 4. 現行防衛wire schemaとVer.3の項目の対応（暫定）
下記は**防衛実装のキー**。Museの24項目の正式なフィールド名・型・必須性は原本未確認で、全行「Muse側未確認」。concept draft の概念名を実wireと混同しないこと。実wireは `trade-risk-plan-v0.1`。23必須top-level（nullable項目含む）、任意 `journalRecordId`、未知キー拒否。多くの項目をnested objectに含める。

| Ver.3で求める意味 | 防衛の実キー | 防衛側の制約 |
|---|---|---|
| 取引計画ID/版 | planId, revision, previousRevision | 英数字等ID、版1から連続 |
| 分析日時 | analysisAt | ISO時差付・秒、正規化UTC |
| データ基準日時 | dataAsOf | dataAsOf ≤ analysisAt ≤ 現在 |
| 有効期限 | expiresAt | 現在 < expiresAt |
| 銘柄コード・名 | security.code, security.name | 4文字、文字列、合成0000のみ |
| 売買区分 | direction | long / short / cash |
| デイ・スイング | style | day / swing |
| 主/関連テーマ | theme | 正規化済1〜8文字列、重複なし、先頭が主 |
| 手法 | method | 文字列 |
| 地合い判定 | market.regime | marketはnullも可 |
| 分析時地合いスコア | market.score.value/min/max | scoreはnull、尺度と値整合 |
| 候補価格 | entry.price | JPY十進文字列、正・精度 |
| 成立条件 | entry.condition | 文字列 |
| 利確候補 | exit.targets | 0〜5件、方向整合 |
| 撤退候補 | exit.stop | JPY十進文字列、方向整合 |
| 投資根拠 | rationale | 文字列・真正性未確認 |
| 保有期間 | holdingPeriod | 文字列またはnull |
| 否定条件 | invalidation | 文字列 |
| 決算・重要イベント | events | nullまたは文字列配列 |
| 判定信頼性 | confidence | nullまたは文字列、校正未検証 |
| 分析元・モデル版 | source.kind / source.modelVersion | muse-market/muse-security/chatgpt、申告値・真正性未確認 |
| データ分類・規格・通貨 | classification, schema, currency | synthetic/external-unverified, v0.1, JPY固定 |
| 任意の分析記録参照 | journalRecordId | 任意・IDまたはnull、実参照未検証 |

受信wireに外部口座ID・株数・予算・注文指示を入れない。結果wireは `trade-risk-episode-demo-v0.3-interop` の専用合成出力。原計画の任意ID/自由文/元価格/分析元メタデータを返さず、固定試験ID・版と架空明細だけを返す。実計画・実結果の共通仕様としては未確定。個人金融情報、実約定、MFE/MAE、実銘柄、費用/時点の真正性・完了取引単位の実データ照合と収益改善、実iPhoneは未確認。


## 検証確定（防衛側のみ）
RC63 code `b418478acc0173bfb8ec39efaba1a14cbcdfd6a1`、[CI 53151296290](https://github.com/primalscream75/trade-risk/actions/runs/53151296290) verify 164590852124 / mobile_smoke 164590851818 両成功、独立査読限定C側合成試用支持。本人手動共有用 `Muse-Handoff-Conformance-Kit-RC63.zip` (91,203 bytes、SHA256 `5e27d4612403c7f059d64b24dbb53989a1d3b8d61283196ffbac158ff529c918`) を展開してNode検証済。Muse実アプリ/24項目原本未閲覧、双方同一ファイルの受信/結果返却を実施していない。実SBI、実iPhone、実収益、正式仕様確定は未達。公開main/Pages変更なし。
