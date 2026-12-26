# 画像OCRのネットワーク境界と安全再開条件
2026-12-26、RC18保全基準1765b17bf37671d4aa72e68890a5098dd9780024からの候補開発。実画像・口座・個人情報・認証・注文を使用しない。公開mainおよびPagesを変更しない。

## 既存版の確認
- アプリ独自の処理は選択したFileをBlob URLで画像として読み込み、Canvasで必要なROIを切り出し、worker.recognizeへ渡す（sbi-image-ocr.js）。Tesseract.js v5.1.1の[画像読み込み実装](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker/browser/loadImage.js)はBlob/FileをFileReaderでArrayBufferにし、CanvasもBlobへ変換する。アプリ独自コードに画像をHTTPアップロードする処理は見つからなかった。ただし実際に無通信であることを検証したわけではない。
- 旧import.jsは同一文書に jsDelivr の Tesseract.js v5.1.1 を script として追加する。integrityハッシュや独立信頼境界は指定していない。そのスクリプトは他のページスクリプトと同様にDOMや端末内保存へアクセスし得る。実際の漏洩を確認したとの意味ではない。[v5.1.1ブラウザ既定値](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker/browser/defaultOptions.js)ではworkerもCDNから取得。[worker起動](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker/browser/spawnWorker.js)は既定Blob worker内でimportScriptsを使う経路がある。[core取得実装](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker-script/browser/getCore.js)も既定CDNのWebAssembly関連コードを選択・読み込む。[同版公式ローカル導入ガイド](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/docs/local-installation.md)はworkerPath、corePath、langPathの明示設定が可能で、既定の言語データもCDN取得と説明する。英日辞書、worker、core等は旧アプリPWA49資産に含まれず、sw.jsは同一origin GETだけを制御する。辞書キャッシュがあっても初回／再起動の完全オフライン動作は保証できず、実CDN配信物ハッシュ・依存・通信監査は未実施。
- 既存安全機構：画像と口座/現物信用の手動割り当て、BatchCoreの口座分離、SbiRoi/SbiParser/SbiCash/DraftCoreの不足・競合・重複検出、集約/明細混在保留、ImportCoreの値照合、候補の本人確認後だけ保存。既存Portfolio importerは未入力・価格時点未確認・信用照合失効を守る。OCR結果は全件照合ではない。これらは合成テストあり、実画像・実機の精度は未確認。

## 今回の最小候補：画像経路だけ停止
旧RC18コード・履歴はそのまま保全。RC19は画像のファイル選択と起動ボタンをHTML初期状態から無効化、import.jsの外部script取得とworker起動/ファイルアクセス経路を除去し、強制clickも理由表示のみ。画像変化イベントで手動候補を壊さない。端末内で本人が確認・用意したテキスト貼付、手動候補追加、口座選択、保有明細の候補確認・重複/不明/照合/保存ゲートは保持。停止理由・代替手順・取得時刻と実価格時点の差をUIに正直に明記する。公開版を変更せず、OCR機能の恒久削除は決定しない。現在の公開版の無送信保証はしない。

## 画像OCR再開に必要な条件
1. 無料・利用許諾の範囲で公式配布の確定バージョン、配布由来、全依存（本体/worker、全必要core選択枝、WASM、英日言語辞書）のライセンスとNOTICE、SHA-256を記録。同一バージョンの配布物を検証してローカルに固定同梱。ネットから任意のコードを動的取得しない。資産サイズとiPhone性能を検証してから候補化する。
2. 同一originの専用workerPath/corePath/langPath、可能ならworkerBlobURL:false、外部CDNフォールバックなし。画像を読み込む前にすべての必要資産と版/ハッシュを確認。CSPで外部script/worker/connectなどを抑え、WebAssemblyや必要なローカル資産以外に権限を広げない。実際の対象環境でCSPが守られるか確認。外部ネットワーク遮断、可能ならOCR実行コンテキストに口座保存への直接アクセスを与えない。完全チェックができるまで実画像を使わない。
3. 合成SBI風画像のみで Chromium/WebKit、初回ワーカー生成、英日認識、SIMD可否、オフライン初回とPWA更新後、キャッシュ破損、言語欠落、通信失敗時停止、画像入力不能時の手動代替を試験。全外部ネットワーク要求を捕捉し拒否、入力画素や文字・保有情報が外部に出ないことを実測。SBI公式/市場データ提供条件と本人使用範囲を確認し、実口座画像の取込可否は別承認。厳密な保証はできないため未知の経路は安全側で停止。
4. 口座A/Bの同一コード、信用買売/現物、画像欠落/重複/異なる建日/時点、価格遅延、不正文字・全件照合不足を合成回帰。価格観測の証拠をOCR時刻から推定しない。正常時も本人確認後のみ保存。実機・日常60秒目標・読み取り精度は画像利用の許可後に別途検証。
