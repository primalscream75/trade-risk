# 次実用工程：分析記録・計画候補の手動JSON保存／再読込 設計案
## 現行契約の確認
- `GuardedStorage` は `trade-risk-portfolio-v1` と `trade-risk-v01` のみを所有し、`StorageGuard.revisionKey` が対応するrevision 2鍵を持つ。排他ロック・更新前raw/revision一致・readback・失敗時rollbackを要求。別タブ更新時に判定/保存を停止する。独立キーを勝手に増設しない。
- `BackupCore` は `trade-risk-backup` version 1、portfolio/settings、数値原文の精度保持、口座/建玉ID・保証金・履歴/期間台帳を検証し、復元時は旧照合を無効化する。新しい分析記録をportfolio/settingsの未知フィールドに混ぜると、新スキーマの検証と復元安全性が担保できないので採用しない。PWA更新と既存4鍵を保全する。
- 最初の実用範囲は端末内の独立JSONファイル（ユーザー明示保存・ファイル選択による再読込preview）。追加のlocalStorage/IndexedDB鍵、実金融データの自動共有、バックアップ全体・認証情報の混入、実注文、ルール自動適用なし。実iPhoneのファイル保存/読込・離脱時確認は未検証。

## スキーマ候補（厳格に分離）
`format: "trade-risk-analysis-journal", version: 1`。既存backup/CSV/任意ChatGPT回答を同スキーマとみなさない。上限（例250記録/1MiB、文字列個別上限、イベント500件）を設け、未知列・不正型・重複ID・不明出所を保留。日付はISO時刻を厳格検証し、当時判断時点以後の情報を当時の根拠と混同しない。数値は現段階で取引判定に使わず、金額は将来既存の正確な数値契約を通す。公開リポジトリ/CIは合成例のみ。
- Record basis（本人確認後読み取り専用）: recordId, createdAt, analysisAt, purpose, anonymousScope, source {kind, generatedAt/observedAt, confirmationStatus, reference, optionalDigest}, hypothesis, conditions, decisionBasis, planCandidate {entry/size/exitProfit/exitStop, evidence, status:"not-applied"}, reviewStatus. 口座連番は当該記録の範囲のみに有効。実口座識別ID・明細IDや生バックアップの自動取り込み禁止。
- Source reference: 目的別の既存出力の取得時点／確認状態／欠落、本人確認した元データとその参照。必要なら本人が選択した出力のSHA-256（rawを丸ごと複製せず）を記録する。checksumは変更検知用で真正性・実口座網羅性は保証しない。分析時点で未取得の情報は不明のまま。
- Append-only review events: eventId, parentRecordId, priorEventRef, recordedAt, resultObservedAt, resultSource, actualResult, validationStatus, improvementProposal, nextVerification, userReviewed. 既存basisを書き換えず結果/根拠追加は追記する。訂正は supersedesRecordId／訂正理由を持つ新記録にして、過去のbasisを保持。重複recordId/eventIdは無条件自動マージせず、同一内容も差分previewで判断。読み込みファイルは未信頼で、ハッシュ/ID/既知の検証値があっても実績・結果の正しさは本人の照合が必要。
- future confirmation: 本人が確認した時刻、対象口座/手法（匿名の対応は端末内で別途確認）、変えるルールの差分・発効日、撤回方法・根拠。不明なら保存候補に留め、実注文・保証金・既存設定への適用なし。記録ファイル保存の確認をルール適用許可と混同しない。

## 初回縦切り
1) 合成例と最小入力でanalysis/plan candidateを構築し、本人確認前は未保存previewのみ。外部からの自由文字列はtextContent/read-only textarea、命令を実行しない。
2) 明示「記録ファイルを保存」操作で通常のBlob/ローカルダウンロード。JSONにポートフォリオ全体は入れない。ファイル名と生成時刻・版を表示。ブラウザ/OS保存を強制・保証できない場合はその旨を明示。
3) 本人が独立記録ファイルを選択 → size/format/型/ID重複/順序/内容を検証 → 未保存preview。既存portfolio/settings/backup復元関数には一切渡さない。候補上書きや不正データがあれば以前の表示/保存原本を保護し、操作を説明。
4) 既存分析basisは読み取り専用、結果改訂はappend-only候補を生成。承認して別の保存ファイルを作る（元ファイルを無断置換しない）。ルール適用は未実装。次工程では本人にbefore/after差分を提示し、既存のguard付き更新へ接続する設計を検討。
5) 保存中断、外部変更、PWA更新失敗、端末のファイル共有を想定。旧4鍵・公開mainは保全。実iPhoneの保存/再読込、個人記録の閲覧範囲、操作時間は人手で評価。

## 検証
合成のみ。ファイル往復/順序/重複・未知schema/backup誤選択/型不正/過大ファイル/未来時刻/分析時刻後の根拠/不正な結果時刻、未確認コピー・未承認適用阻止、既存basis編集防止・結果追記・元ファイル非置換、口座間分離・ID匿名・不正文字実行なし。Chromium/WebKit 320/390で明示ダウンロード/再読込preview、保存4鍵不変・外部0・旧PWA回帰。実SBI匿名形式・実収益改善・実口座と時点照合は別に検証。

## RC48で実装した初回範囲
- `analysis-journal-core.js`：合成のみ、独立format/version、sourceId/sourceDigest、固定basisとbasisDigest、結果eventDigest/priorDigest、厳密時刻順、現在の別確認を要求。既存ファイルの承認claimは現在の承認ではなく、parse結果はcurrentApproval false／applied false／真正性未証明。verified/applied等の自称を拒否。初期仕様の手動ファイルは当アプリが生成した整形JSON原文（CRLF/LF,BOM可）のみ。異なる形式・重複JSONキー・改変は保留し元原本保全。digestは内容の変更検知で署名・真正性保証ではない。
- `analysis-journal-ui.js`：合成の仮説・条件・当時根拠・計画テキストをpreview、本人チェック後Blob/downloadを要求。ダウンロード成功は端末側で確認する。選択ファイルはFile.text→構造検証→未承認preview。別の本人チェックで結果を追記した新ファイルを要求、既存basis/元ファイルは変更しない。非同期選択競合はepochで古い読込結果を破棄。既存4鍵/口座・バックアップ・ルールの変更なし。実個人金融情報には触れない。
- 合成Node回帰：JSON往復、現在確認拒否、同一ID・重複キー・改変basis/event・時間順、当時根拠の保持、外部claim拒否、容量、CRLF。ブラウザCIでは合成ファイルdownload→再読込→別ファイル取得、改変拒否・競合、保存4鍵/外部0を確認する。実iPhone端末保存、実データ、収益性未確認。

## R2 独立査読対応（合成A/Bの結果取り違え禁止）
R1ではAの結果入力が別Bファイル選択後も残り、現在のcheckboxだけでは誤追記を防げなかった。R2でファイル/記録/新規/離脱変更時にresult/improvementと追記preview・確認を消去する。本人の明示「対象と追記内容のプレビューを作成」で対象ID、分析時刻、basis/直前event digest、今回の結果時点と具体的追記内容を表示し、現在の別チェック後のみ保存。編集/選択変化時は候補・確認を無効にし、非同期競合で古い読込・古い追記が適用されないことを合成A/Bで検証する。保存ファイル名にはイベント数を含め、元原本を置換しない。手動ファイルは真正性・最新性を保証せず、別ファイル間の同一ID競合を自動マージしない。実金融・認証情報の入力禁止、合成専用。

## RC48-R2 検証確定
app `c43930b346f0cc52792401dc5184b85704f91415`、[CI52907539092](https://github.com/primalscream75/trade-risk/actions/runs/52907539092) verify163796846471/mobile163796846856 success。Chromium/WebKit 320/390の実ファイルdownload/再読込、本人確認付き対象ID/具体的差分previewとA/B隔離、元basis保持、改変拒否、読み込み競合、保存4鍵不変/外部0、56資産PWA/旧全回帰を直接ログ確認。[合成画面画像](https://github.com/primalscream75/trade-risk/actions/runs/52907539092/artifacts/18305833966)。R1の取り違えは独立査読で発見、R2で修正。実iPhone、真のSBI記録、実収益性は未検証。初回実用範囲は合成専用の記録ファイル、新しい分析basisを複数ファイルから統合する処理は未実装、同一IDの別ファイル自動マージなし。
