# OCR v7 隔離技術スパイク（2026-12-27）
合成のみ。本体・GitHub・公開版未変更。実口座画像禁止。npm pack --ignore-scripts で固定版を取得、インストールなし。全4 tarball の SHA-512 SRI を npm registry metadata と独立照合、4/4一致。各パッケージのSHA256は logs/package-sha256.txt、metadataは logs/*.meta.json。v7.0.0 core選択は通常/SIMD/relaxedSIMD × LSTM/Legacy の6枝。OEM1 LSTM 3枝 (各 wasm.js, wasm) と英日 best_int 辞書のみ、JSとworker計10資産25,434,348 bytes、約25.4 MB。asset-manifest.json SHA256。Legacyを許さない。公式：https://github.com/naptha/tesseract.js/releases/tag/v7.0.0 。各packを抽出済みで、公式LICENSE（Tesseract、core）、両bundleの依存NOTICE相当LICENSE.txt、upstream tessdata_best Apache-2.0 LICENSEを ローカル dist/licenses に保存（公開研究枝へは収録しない）。言語wrapperのpackage metadataはMITだがpack内LICENSE/NOTICEなし、naptha/tessdata LICENSE取得timeout、変換配布のライセンス由来/全第三者依存の精査未完。再配布は保留。
 
## 実合成結果
Chrome Headless (Linux) 別origin127.0.0.1:18764、合成1行、資産検証+worker準備790ms、OCR476ms。正解1000 架空電機 100株 450.0円 500.5円 買建 2026/12/01 を識別。準備後はcontext offlineとlocal server deny-all markerを併用、server記録19→19、browser request増加なし。logs/smoke.json。Apple実機・実金融・全部品・継続負荷・外部出口総合監査・CSP canaryは未実施。CSPはserver応答に適用し、GH Pagesでは保証しない。
 
## 再開
Chrome使用前に担当に相談。shell同一呼出しでserver/harnessを起動（環境のプロセス間ネットnamespace分離のため）。`node server.mjs > logs/server-start.log 2>&1 & SERVER=$!; trap 'kill "$SERVER" 2>/dev/null || true' EXIT; sleep 1; node smoke.cjs`。既存のPlaywright環境でCHROME_BINにChrome Headlessの実パスを指定（不要ならPlaywright既定）。browserは閉じ、markerを除去。本体への組込なし。次は別originでprobe-worker CSP検査とログ、暗明/5/15行・縮小・欠け・誤読検出・停止、同一fixtureでApple Live Textの人的総入力時間比較。明示確認前の保存ゼロ。SBI利用条件と実機確認は別途。 

## 第2回合成実測（同日、同じ固定資産）
8fixture（1/5/15行明暗、5行960px=320 CSS px相当/DPR3、5行上下切欠）を同一Chromium contextにて順次実行。毎回準備→サーバーdeny-all + context offline→認識→terminate。全8件でserver log増分0/browser request増分0、全終了時worker数0。JPN辞書を隔離コピーで一時欠落させた試験では OCR起動前に「停止：asset missing dist/lang/jpn.traineddata.gz」、実行button disabled、worker 0。資産は復元済。
結果：52/52行・364/364欄（銘柄コード/名称/株数/現在値/建単価/売買/建日）が、NFKC・空白・桁区切り正規化のみで正解と完全一致。旧採点コードが YYYY/ 建日をコード扱いしたため保存rawから独立 rescore.py で修正（OCR出力に補正なし）。logs/batch-smoke.json は旧集計も含む原ログ、logs/batch-rescored.json は訂正採点。切欠1件は表ヘッダー誤認識（REEL EH）、金融行は全て残ったため、全件性/画面種別は明示的に未確認とする。真の数値行切断、銘柄/売買/金額の不明・誤読を含む追加fixtureは未検証。全画像完全一致を一般化しない。
準備628～1334ms、OCR290～2557ms、Linux Headlessのみ。Chromium process RSS合計（共有ページの重複含む・点観測、ピーク/端末実測ではない）は各資産準備後472→715MiB、worker終了後389→614MiBでバッチ連続中に増加。実機RAM・回収・iPhone WebKit負荷は保留。検証環境の network deny/監視は外部インターネット全体の監査ではない。実金融適用・GitHub配布・ライセンス精査・Apple Live Textとの実機総操作比較は未実施。
再開: Chrome担当に事前連絡。上記 server 同一shell手順の最後だけ `node batch-smoke.cjs` に変更。rawの独立採点は `python rescore.py`。既存本体統合なし。

公開研究枝は自作コード・manifest・固定依存SHA/SRI・合成結果のみ。vendor資産、npmキャッシュ、画像、ライセンス原文は含まない。再開時は `bash fetch-assets.sh` で公式固定配布物を取得・検証（npmインストールやスクリプト実行なし）。`python fixture.py` で架空画像/正解JSONを再生成。Noto Sans CJK JPフォントとPillowが必要。公開用ログは合成OCR本文/件数/時間/RSS合計等に限定した抽出で、実験ローカルの全リクエスト/console/PIDは含まない。
