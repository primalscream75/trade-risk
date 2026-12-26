# 画像OCR安全再開の実現性・保留判定
調査日2026-12-26。RC20安全候補 e2a8d17c08819759371edce62ea0afca66381b78 を保全。調査・公開メタデータ照会のみ。実口座・実資産データ・画像・注文・外部画像送信・API契約・大きな依存ファイル取得、実装、CIは行っていない。旧公開版やmainを変更せず、画像OCR一時停止の解除はしない。

## 結論
技術上、Tesseract.js 5.1.1 を同一originに固定同梱し、サービスワーカー経由でオフライン認識する候補は作れる見込み。ただし資産の実ハッシュ・配布ライセンス、ブラウザ実行のCSP/worker側の隔離、初回オフライン認識とiPhoneのメモリ/容量を実証できていない。GitHub Pagesで公開中の同一originに未査読の第三者コードを戻すのは不可。**当面は本人目視、またはiPhoneのテキスト認識表示で合成画像のオフライン動作を本人確認し、端末内で用意した文字のみ候補へ貼り付ける**。実画像の利用許諾、個別端末でのプライバシー条件、現公開版の無送信は保証しない。

## 1. 必要資産の確定候補と出所
[Tesseract.js 5.1.1公式package.json](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/package.json) はcoreに ^5.1.1 を指定。固定候補は同版5.1.1。公式[ローカル導入ガイド](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/docs/local-installation.md)、[core選択コード](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker-script/browser/getCore.js)、[言語取得コード](https://raw.githubusercontent.com/naptha/tesseract.js/v5.1.1/src/worker-script/index.js) によると、worker/core/言語パスを明示可能、LSTM専用の既定は4.0.0_best_int、eng+jpnを選択する。最新版の自動取得や ^ の自動更新は用いない。

公開npm registryの版固定メタデータを npm view で取得（実tarballは未DL）。下記は registry が示す**パッケージ全体**の展開サイズ・SRI SHA-512。実ファイルの検証結果ではない。

|package（固定候補）|展開サイズ bytes|registry license field|registry dist.integrity|
|---|---:|---|---|
|[tesseract.js 5.1.1](https://www.npmjs.com/package/tesseract.js/v/5.1.1)|1,463,025|Apache-2.0|sha512-lzVl/Ar3P3zhpUT31NjqeCo1f+D5+YfpZ5J62eo2S14QNVOmHBTtbchHm/YAbOOOzCegFnKf4B3Qih9LuldcYQ==|
|[tesseract.js-core 5.1.1](https://www.npmjs.com/package/tesseract.js-core/v/5.1.1)|30,494,457|Apache-2.0|sha512-KX3bYSU5iGcO1XJa+QGPbi+Zjo2qq6eBhNjSGR5E5q0JtzkoipJKOUQD7ph8kFyteCEfEQ0maWLu8MCXtvX5uQ==|
|[@tesseract.js-data/jpn 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/jpn/v/1.0.0)|18,194,966|MIT（包装）|sha512-nUq2xHUjiWE6FRqkvLIIbByLZ39B8qNaBSOnVP4XIKGPKtZ1e0hiRnK7WhPfl8A+Fe7aNE1u/QoXXUym3TbSCA==|
|[@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0)|13,876,967|MIT（包装）|sha512-mbTumm6KQPUHyzTPQaF3ObXYnx0SqqfV2nabqFVQBwD6Kl7PhGSLSzOlfFTWy0P3BjghaSKA2W9GB19Jk+ZcTg==|

[公式言語データ配布資料](https://github.com/naptha/tessdata/blob/gh-pages/README.md) はTessdata Bestの整数化版を言語別NPMとして公開、[原モデル](https://github.com/tesseract-ocr/tessdata_best/blob/main/README.md) はApache-2.0。言語ラッパーのMIT表示だけで原モデルの条件を置き換えない。配布ファイルのLICENSE/NOTICE・変換由来・第三者依存を実際に確認し保持してから利用。SBI/市場データ利用条件は別途必要。パッケージ全体の合計64,029,415 bytes。

### 同梱対象と空き容量（概算）
[jsDelivr公式公開メタデータAPI](https://github.com/jsdelivr/data.jsdelivr.com) の版付きflat一覧から実ファイル名・サイズ・hash欄のみ取得。実ファイルバイト未確認、hash欄は将来取得したファイルを独立確認する目安（SRI/実SHA-256検証の代替ではない）。

|候補ファイル|bytes|CDN公開metadataのhash欄|
|---|---:|---|
|[tesseract.js@5.1.1/dist/tesseract.min.js](https://data.jsdelivr.com/v1/package/npm/tesseract.js@5.1.1/flat)|66,695|qOKZGNCYsrBuEBK9rv+0rsBEXF1WVHCQI+C9H0QqgOg=|
|同 dist/worker.min.js|123,724|rKEiljn8mQfYb5boJZVaK3xXFtF/O8Os1x+cerZhgfw=|
|[jpn@1.0.0/4.0.0_best_int/jpn.traineddata.gz](https://data.jsdelivr.com/v1/package/npm/@tesseract.js-data/jpn@1.0.0/flat)|2,030,256|K2Pr+/FITeSgjOU7Ke+YocF2WKk8vTistmXX0xbQvog=|
|[eng@1.0.0/4.0.0_best_int/eng.traineddata.gz](https://data.jsdelivr.com/v1/package/npm/@tesseract.js-data/eng@1.0.0/flat)|2,952,873|RbTLNGckrBd08cNvQvGCuIe82yjr5j5v/5CsQfP8/5E=|
|core 5.1.1: 公式ガイド指定4種 wasm.js と必要な関連WASM等|個別未確認、全パッケージ30,494,457以内|個別metadata取得がタイムアウト、捏造しない|

公式4コア選択枝は通常/ SIMD × 一般 / LSTM。coreフォルダを指す構成で全選択可能ファイルと依存WASMを同梱するか、LSTMのみの縮小構成の正式対応範囲を根拠付きで決める。単一SIMD決め打ちは互換性低下のため採用しない。現在の48 PWA資産はローカル合計328,837 bytes。既知4ファイル+coreの全パッケージ上限+既存資産は35,996,842 bytes（約36MB、34.3MiB、必要ライセンス/管理ファイルや圧縮解除・ブラウザ内部容量等は別）。旧・新版OCRキャッシュが同時に存在すれば概算72MB程度＋作業メモリ/保有情報/ブラウザ追加領域。これは実ダウンロードサイズやRAM実測ではない。WebKit公式[ストレージ方針](https://webkit.org/blog/14403/updates-to-storage-policy/)のorigin quotaは最大値で保存を保証しない。未使用時・端末容量圧迫で削除され得る。容量不足ならOCR中止・旧版保全、口座保存の領域を犠牲にしない、バックアップが重要。

## 2. PWA・バージョン・データ保護の設計
- ビルド時だけ公式packageを固定版・固定dist integrityで取得、各実ファイルSHA-256・bytes・ライセンス/NOTICEをmanifest化して検証。依存は公開テストだけで使用し、本番起動時の依存取得は同一originの検証済み同梱資産限定。全実ファイル同梱までOCRを無効のまま維持。現時点ではダウンロードもハッシュ計算も未実施。
- corePath/langPath/workerPathの絶対同一origin URLを設定、workerBlobURL:false候補、jpn+eng/oem=1、cacheMethod:none候補で別IndexedDBの旧辞書を信用せず検証済みPWAキャッシュから取得。公式実装ではnoneがキャッシュ読込をバイパスすることを確認、書込挙動も実装時に再確認。外部フォールバックなし、起動前にmanifest/版/SHA-256を検証し、欠落/破損/未知ならOCRを開始しない。
- 現sw.jsのアプリ一式を版別cacheに完全登録してから切替える仕組みと旧版失敗保全を維持。新OCRパックはstaging cache separateにし、成功後だけ同じアプリ版から参照。異なる版の資産を混在させない。新旧cache/起動待ち/QuotaExceeded/ストレージ削除時に通常計算と口座保存を保全。OCR専用GETはこれまでのネットフォールバックから分離し、manifestに一致しないassetやキャッシュミスは明示エラーで停止。旧PWAの連続稼働、all-tabs-close、旧版データのraw保持と復元、fence snapshotは従来の合成回帰で検証。通常の計算画面のため巨大OCR資産を必須ダウンロードにはしない案。本人が資産準備を済ませた後の初回OCRから完全オフラインを目標とする。
- 画像をworkerへの入力として必要最小ROIだけ渡し、処理後URL.revokeObjectURL/Canvas解放/worker terminate。スクショ画像・認識内容を新たに永続化やログ出力しない。実際の価格時点は確認済みの別入力であり、画像/文字取得時刻を使わない。画像解析は既存の候補確認・同一/異口座重複防止を維持。

## 3. CSP・sandboxと本番の限界
[W3C CSP Level 3](https://www.w3.org/TR/CSP3/) に基づき、script-src/worker-src/connect-src/default-src等で外部ネットワークを拒否する。WASMのため必要な場合は wasm-unsafe-eval の範囲に留める。unsafe-eval、外部CDN、任意blob worker実行を広く許さない。CSPは同一originスクリプトの信頼性そのものを証明せず、documentのmeta CSPだけで別URLのworker内部処理に全ポリシーが適用されると仮定しない。worker応答自身のCSP、同一originへのPOST/画像URL・他の逸脱経路の遮断を別途試験する。GitHub Pagesは[静的ホスティング](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)であり、現在の公開環境でworker専用CSP HTTPヘッダを設定できる正式手段は確認できていない。meta CSPだけで本番の外部通信ゼロを保証しない。
- 同一origin workerはIndexedDB等へアクセスする可能性があり、口座データの隔離はCSPだけでは不十分。専用sandbox（allow-scriptsのみ・allow-same-originなし）のopaque originで局所画像解析する案または別origin worker環境は候補だが、worker生成/キャッシュ/CSP/メッセージ境界のブラウザ互換・秘密データを含むpostMessageの宛先制限が未検証。失敗時にsandboxを弱めない。同一originの実装だけでもハッシュ済み依存+端末ネットワーク遮断で合成実証するが、オンライン時の安全性まで付与しない。安全な本番配信が成立しない場合は旧OCR再開を保留。
- 実装前の合成CIサーバーでHTTP worker CSP付きの試験を行い、ChromiumとWebKit両方で全外部リクエストを拒否し、worker内部のfetch/importScripts/WebSocket等の逸脱試行が拒否されること、正当なオフライン認識が動くことを確認。コンテキストoffline + loopback資産の事前キャッシュ、初回未キャッシュ/キャッシュ破損、旧版cache/英日辞書欠落、iPhoneメモリ/容量低下、候補保存で外部通信なしを確認する。CIでHTTPヘッダが有効でも公開Pagesと条件が同じとみなさない。

## 4. 実装見積り（未着手）
A. 許諾確認/公式取得・hash/manifest/ライセンス（30〜60分程度の作業枠、取得速度と確認難易度で延長）
B. ローカル同梱/版別OCR cache/起動ゲート（60〜120分）
C. 独立CSP・worker/sandboxの合成検証、初回オフライン/更新/欠落/重複/口座分離（60〜120分以上）
D. 独立審査、iPhone実機の合成画像と容量/読取精度/実作業時間確認（実機が必要、所要未測定）
少なくとも半日規模の実装候補。これは作業分割の見積りで終了保証ではない。配信環境で安全条件が成立しなければ中止し、旧OCR停止を維持する。戦国覇道を優先し、今回は一切実装しない。

## 5. 当面の無料代替（iPhoneテキスト認識表示）
Apple公式[写真のテキストコピー](https://support.apple.com/ja-jp/120004)は対応端末で画像内テキストを選択・コピーする手順を案内。[Visionテキスト認識](https://developer.apple.com/documentation/vision/recognizing-text-in-images)ではVisionのデバイス内処理を説明しているが、Photos機能のすべての通信やiCloud同期をこれだけで保証しない。本人のiOS/機種/日本語対応は未確認。
1. SBI実画像ではなく、まず合成の数値表を端末内に用意。ネットワークを切った状態（機内モードでWi-Fiも切断されていることを本人確認、他端末へのクリップボード共有も避ける）で写真のテキスト認識表示→コピーができることを確認。端末設定を代行変更しない。
2. 実用途を本人が許可し条件を確認できた場合のみ、SBI画面を目視または端末内の最小範囲画像から必要な文字をコピー。iCloud/Drive/メール/他AI/オンライン翻訳/調べる/共有は使わない。写真のクラウド同期やUniversal Clipboardも本人確認し、不要データを含めない。オフラインでできなければ無理にオンライン認識せず手入力。
3. RC20以降の検証済候補で該当口座を本人が選び、明細取込→端末内の文字貼付に入力→抽出し、欠落（数量/建単価/現在値）・コード・売買区分・建日を原資料と照合。別口座/複数建日/集約と個別は混ぜず、候補は全件照合ではない。テキスト形式が対応しなければ手動追加。現在値の実観測時点は別途入力、受取・撮影時刻を転用しない。ユーザーの現公開版は未監査OCRを起動せず、手入力を優先する。
