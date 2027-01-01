# Muse ↔ 株トレード防衛｜固定合成相互試験キット（RC63）
双方の実アプリで同じファイルを1往復させるための暫定テストです。防衛側のみ検証し、Muse側の24項目の原本仕様・同一ファイル往復は未確認です。実データ・口座情報・認証・実注文を入れないでください。

**予約ID：interop-test-001 / 改訂1 / 架空0000**

## 固定試験（既存Node.js、追加依存なし）
このZIPを展開し、フォルダで以下のコマンドを実行してください。固定日時は検証専用です。

```text
node tools/muse-conformance/verify.js plan tools/muse-conformance/fixtures/plan-fixed.json --at 2027-01-04T00:00:00.000Z
node tools/muse-conformance/verify.js result tools/muse-conformance/fixtures/plan-fixed.json tools/muse-conformance/fixtures/result-expected-partial.json
node tools/muse-conformance/verify.js result tools/muse-conformance/fixtures/plan-fixed.json tools/muse-conformance/fixtures/result-expected-complete.json
```
部分の期待値：A +4,900円・残100株、B −4,100円・完了、合計+800円、完了のみ−4,100円、完了1/未完了1・未リンク1。完了の期待値：−1,300円・1勝1敗。全て架空です。fixtureのSHA256SUMSで同一ファイルか確認してください。invalid-*.jsonは意図的な異常例で、対応するplan/resultコマンドに渡してFAILになることを確認します。期限切れも拒否：plan-fixedを --at 2027-01-04T01:00:00.000Z で確認するとFAIL。実際のUIでは時計を途中変更して固定例を通過させないでください。

## 実アプリの手動往復（Muse側未実施）
1. 固定例はテスト時点専用。本番時計用の合成ファイルは `node tools/muse-conformance/verify.js generate --out plan-live.json`（新規UTF-8ファイル、1時間期限）で生成。Muse側で同じ予約例を出力し、双方で同一ファイルのSHA256を記録。Museの実仕様と相違する場合は、変換せずまず仕様の確認を行ってください。
2. `node tools/muse-conformance/verify.js plan plan-live.json`（現在時計）で受け入れを確認。防衛側へMuse出力ファイルをそのまま手動選択し、プレビュー・本人確認・登録・明示転記（口座なし・架空試算100株、許容額10,000円）→撤退損失5,000円参考→合成部分決済→全JSONの確認・集計・結果確認・保存。
3. 防衛から出力した結果JSONをMuseに手動で渡し、`node tools/muse-conformance/verify.js result plan-live.json <結果ファイル.json>` で元計画/予約ID/版/固定架空結果を照合。Muse側でも同じ結果JSONの受信、同一ID/版、件数/残株/損益、異常の拒否を確認。ハッシュ・時刻・成否を記録する。
4. 片側の検証成功だけでは相互運用合格ではありません。結果の bilateralVerified は常に false。両側実アプリの同一ファイル往復を確認するまで合成限定です。外部へ自動送信しません。

防衛実wireは trade-risk-plan-v0.1。予約合成結果は trade-risk-episode-demo-v0.3-interop。通常の任意ID合成結果は匿名demo-planを保持し、任意ID・自由文・元候補価格は反射しません。Muse実仕様の推定なし。詳しい対応表・動作環境・検証限界はGitHubの MUSE-CONFORMANCE-KIT.md を参照してください。
