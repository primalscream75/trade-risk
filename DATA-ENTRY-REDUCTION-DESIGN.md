# データ入力負担軽減：公式取得手段・利用範囲の調査と最小フロー
調査日：2026-12-26。RC12基準の独立調査・設計のみ。公開公式文書を確認した。ログイン、実口座、保有銘柄一覧、認証キー、実CSV、実画像、外部サービスへの資産データ送信、取引注文、追加契約やAPI申込みは実施していない。利用規約の正式解釈や取得権限を付与するものではない。公式仕様・実契約・個別データ提供権限に未確認があれば安全側で保留する。

## 1. 結論：今回の最小フロー
SBI本人の画面で対象口座の数値を目視確認し、必要なデータだけ既存の手入力・日別損失記録へ転記する。取込負担の軽減は「SBIの公式CSVを本人が保存する場合のローカル確認」及び「本人が撮影した画像をこのiPhone内で整理し、口座・画面種別を明示する」から始める。ただし実データを機械的に読み込むためのSBIおよび市場データ利用条件の許諾、実際のCSV形式、既存OCR依存コードのネットワーク隔離・整合性監査は追加確認が必要。確認が済むまで新しい自動取込を実装しない。
TradingView公式MCPを本アプリの市況フィード・データベース・自動購入判定に転用しない。TradingViewチャートやMCPのデータを本アプリへ持ち込まず、TradingViewは独立した個人の閲覧・その場の質問用途に留める。追加契約は提案しない。

## 2. SBI証券：本人の公式画面とCSV
### iPhoneの保有中データ
公式 [株アプリ 保有証券](https://search.sbisec.co.jp/v2/popwin/guide/tool/kabu_app/05_holdings/ck_holdings.html) / [信用建玉](https://search.sbisec.co.jp/v2/popwin/guide/tool/kabu_app/05_holdings/ck_position.html) で、口座管理→保有証券/信用建玉タブ。右上の表示切替で現在値・取得単価/平均建単価・評価損益などを表示できる。銘柄名のタップは取引操作に進むことがあるので、データ確認手順では使用しない。
[HYPER SBI 2 保有証券ヘルプ](https://search.sbisec.co.jp/v2/popwin/guide/tool/hyper_sbi_2/03_stock/ck_holdings.html) は現物/信用切替、優先市場/PTS、個別/一括表示、合計を明記する。信用集約と個別明細は別表現で同時計上不可。現物にも預り区分ごとの合算がある。同コード現物/信用買/売、預り種別/市場/返済期限/建日が異なる明細を同一行扱いすると誤る。HYPER SBI 2保有画面ヘルプの範囲にはCSV出力の説明を確認できなかった。別途公式の時系列CSVは市場の過去値であり本人の現在建玉ではない。[時系列データダウンロード](https://search.sbisec.co.jp/v2/popwin/guide/tool/hyper_sbi_2/02_basic/download.html)。
PCサイトの[公式操作資料 PDF](https://search.sbisec.co.jp/v2/popwin/guide/tool/pc/trade_guide_dstock_s_06.pdf#page=3)の信用建玉一覧イラストではCSVダウンロードの表示が確認できる。ここから取引画面には進まない。本人が手でダウンロード可能な選択肢として有望だが、現在の実CSV項目、個別/合算の対応、現物一覧のCSV提供の詳細、スマホブラウザでの実際の挙動は未確認。資料の例を実際の形式として扱わない。[PC 保有証券一覧のヘルプ](https://search.sbisec.co.jp/v2/popwin/help/manage_03_01.html)は閲覧導線を裏付けるが参照した本文で実CSV列を確認できない。

### 自己申告の日週損失の負担
[My資産 実現損益を確認](https://search.sbisec.co.jp/v2/popwin/guide/tool/assets/02_assets/profits.html) は期間を約定日/受渡日で選択し、利益額・損失額とその差である実現損益を区別する。期間防衛の基準は損失の総額（利益で相殺しない）なので、純損益を損失額へ転用しない。国内株現物と信用の範囲/重複を確認する。口座番号・家族名・資産総額は転記不要。日付は約定日JSTで統一し、同じ口座/日付は置換、日週の二重加算を避ける。
[国内株式の実現損益明細](https://search.sbisec.co.jp/v2/popwin/guide/tool/assets/03_profits_loss/profits_loss_domestic.html) は現物/信用の別明細・公表上限5,000件のCSV・**前日約定分まで**を明示。画面の国内株実現損益更新は[公式更新時刻](https://search.sbisec.co.jp/v2/popwin/guide/tool/assets/06_update/update_assets.html)上は約定後リアルタイムである一方、受渡前は取得価額や諸費用が概算で、過誤訂正・一部約定などによって後で変動する。同日の画面は暫定の観察値であり「全日確定」と自動判定しない。本人が実損失総額を確認できない場合RC11以降の未確認を維持し、暫定画面値は既知確定損失へ自動登録しない。翌日以降の再確認・訂正が必要。週の未確認日を勝手に0円にしない。
[信用決済明細CSV](https://search.sbisec.co.jp/v2/popwin/help/manage_11_01.html)と[約定履歴CSV](https://search.sbisec.co.jp/v2/popwin/help/manage_10_01.html)は公式手動操作・過去2年間/1万件単位。信用決済明細は前日約定分から。取引履歴は現在残高そのものではなく、過去約定から現在建玉を自動再構成しない。特定預りの[譲渡益税明細FAQ](https://faq.sbisec.co.jp/answer/5ee8737d144d40001145db62/)は一般/NISAを含まないため口座全体の損失と混同しない。

### 権限・利用範囲
[SBI公式情報利用注意](https://search.sbisec.co.jp/v2/popwin/attention/trading/info_attention.html)は利用を本人自身のために限定し、提供・再配信・独自加工等を制限。[インターネット取引約款 2026/01版の公開PDF](https://search.sbisec.co.jp/v2/popwin/info/home/bm/bm_260124_2_yakkan.pdf#page=16)は承認されていない取引ツール等で意図外のシステム利用をする場合の制限がある。[指数等の情報利用条件](https://search.sbisec.co.jp/v2/popwin/attention/trading/stock_gai_26.html)はCMEなど提供元データに非表示処理/再配信などの個別制約がある。これは国内本人の取引明細と同一ではないが、SBI画面全体の取得・加工が無条件許容されると解釈しない。本人提供の確認済み金額によるローカル計算と、無断の市場データ取得や商用データ供給は切り分ける。CSVボタンの存在は自動取得権限・市場データの再利用権を意味しない。今後CSVを自動加工する前に対象データの許諾と実形式を確認し、合法な個人用途のみで運用する。実資産ファイルを公開リポジトリ、AI、第三者・共有Driveへ送らない。スクレイピング・内部API・ブラウザ自動ログイン・認証回避は対象外。
公式[先物・オプションAPI](https://www.sbisec.co.jp/ETGate/WPLETmgR001Control?OutSide=on&burl=search_op&cat1=op&cat2=service&dir=service&file=op_service_05.html&getFlg=on)は別商品で承認ツール・利用申込みが必要。個人国内株現物/信用の読取APIとして使えるとの公式資料を今回確認できなかった。不存在の断定はしない。口座認証/APIキー・有料契約・発注なし。

## 3. TradingViewの公式手段（外部アプリへ転用しない）
- [Chart data export help](https://www.tradingview.com/support/solutions/43000537255-how-to-export-chart-data/): 画面上のチャート時系列を手動CSV出力する機能。銘柄/指標の表示内容に対応する。本人のSBI建玉一覧/約定情報ではなく、ティック時点の現在値を自動取得する機能ではない。[公式プラン表](https://www.tradingview.com/pricing/)ではData exportはPlus以上に含まれ、旧名称プランの個別機能・本人の現契約は未確認。[Watchlist export](https://www.tradingview.com/support/solutions/43000487233-how-to-import-or-export-a-watchlist/)は銘柄リストTXT出力を案内し、価格CSV/保有明細の取得と同一でない。
- [東証データ条件](https://jp.tradingview.com/data-coverage/)の公開案内は無料遅延20分、リアルタイムは別の市場データ契約があることを示す。有料チャート契約だけでリアルタイム権利を保証しない。追加契約なし、本人実際の遅延状態未確認。
- [公式MCPドキュメント](https://jp.tradingview.com/mcp/docs/)の2026-12-26時点の公開仕様により公式MCPがあることを確認。個人AIクライアントを対象、get_ohlcv等は時系列・銘柄/市場・通貨・session・noticeを返す。legacy/Essentialの公表枠10回/日、Plus20、Premium50、Ultimate500（個別契約確認なし）。利用条件は個人的なその場の質問と表示の範囲に限定し、取得データの他者への配布、アプリ/製品への組込み、DBやデータフィード蓄積、AIモデル訓練、売買判断自動化を認めない。したがって「MCPで一括取得→本アプリ保存・自動計算」は**不採用**。MCPを実行して値を取得していない。[TradingView利用規約](https://jp.tradingview.com/policies/)の表示目的外使用と自動取得制限も参照。ユーザーの契約/権限確認なしに流用・追加課金・内部API・watchlist操作・webhook/注文を行わない。
- [公式FAQ](https://www.tradingview.com/support/solutions/43000474413-i-need-access-to-your-api-in-order-to-get-data-or-indicator-values/)は一般市場データ用APIが未提供、REST APIはブローカー接続向けと説明。新しいMCP公式経路があっても一般向け価格feedとは別。自動送信はしない。

## 4. iPhone内で既存機能を利用する手順案
[Apple スクリーンショット](https://support.apple.com/ja-jp/102616)、[ファイルアプリ](https://support.apple.com/ja-jp/102570)、[他アプリからショートカット実行](https://support.apple.com/en-gb/guide/shortcuts/apd163eb9f95/ios)、[入力種類](https://support.apple.com/guide/shortcuts/input-types-apd7644168e1/ios)で、本人の撮影画像を共有シートでショートカットの入力として扱える。実機未検証のため具体的なアクション表示・自動保存先の選択が同じとは断定しない。
1. 本人がSBI株アプリで対象口座・現物/信用/保証金を確認。必要な表だけ撮影、利用者識別子・認証・通知メッセージ等を含めない。現物/信用は別画面、明細は個別/一括を混ぜず全ページを確認。スクショ時刻は画面保存時刻であり価格の実時点を表さない。
2. 画像保存はAppleのこのiPhone内を明示。画像共有シート対応の手動ショートカットの候補：画像だけ受け取る→本人が口座の仮名と画面種類を選ぶ→分かる形のローカルファイル名を付ける→ローカルフォルダへ保存。取込時刻はファイル名用のみ。iCloud/Drive/メール/AI/HTTP/URLパラメータへの画像送信は利用しない。写真保存のiCloud同期状態も本人確認が必要。認証・画面を自動抽出するJavaScript、不明プラグイン、ショートカットでSBI自動操作は使わない。
3. 現在アプリには最大15枚一括選択、画像ごとの口座/画面種別指定、既存ROI OCRの候補確認、手入力と文字起こし貼付、保証金の参照候補、重複明細制御、確定前確認が既にある。新しいOCR/画像アップロードUIは重複になる。なお実コード import.js loadOCR は外部CDNのTesseract.js v5.1.1、worker/辞書を初回取得し、画像をブラウザのCanvas/workerに渡す。アプリ実装から画像送信する処理は確認しなかったが、第三者スクリプトの実行を伴うため無送信を完全に検証したとは言えない。**外部送信ゼロの要件を満たすまでは実口座画像のOCR実行を推奨しない**。当面は本人が見た必要最小項目を手入力/ローカルで用意したテキストを貼付。将来のOCR改善はバージョン固定の許諾済み資産・hash照合・CSP/worker設定・ネットワーク遮断下合成実証を先に行う（今回は資産DL/実装なし）。
4. 既存の一括価格入力は選択口座のコード,価格の貼付と確認時刻、既存の銘柄コードだけの取得依頼生成を持つ。コード一覧も保有情報の推測材料になるので今回は外部AIやMCPへ貼り付けない。取得元/市場/通貨/価格の実時点/遅延が不明な値を価格確認済みにしない。別の価格時点を同一バッチに混ぜない。

## 5. 実装する場合の最小候補と検証（今回は設計だけ）
優先案は本人手動のMy資産日付/商品選択後、画面上の損失金額の確認→既存期間損失フォームへの明示入力・訂正。未確定の概算は確定損失とは別の参考枠として将来検討し、未確認額を0や確定額に自動変換しない。必要な負担は口座ごと1日1回の集計確認と転記、別日訂正のみ（目標時間は未計測）。既存のテーマ全件確認がないときは不明扱い。
次に、個別の許諾と実CSV仕様が確認できた場合に限り、本人が公式画面で手動ダウンロードした自分の取引明細/現在建玉CSVを、選択口座だけに対しローカルでプレビューする候補を検討。既存の入力・口座照合・plain model・guardへの受け渡しを再利用し、データ取得処理を重複させない。外部通信なしのCSV解析、実ヘッダー/文字コード・BOM/CP932・引用符付き列/小数/負数/欠損・ファイル分割/合計件数・重複/訂正・同じ口座/明細/日付の置換を合成fixtureだけで確認。現在建玉CSVと約定/確定損益CSVは別種類、未取込行を削除しない。明細ID不明または集約・個別混在は保留。現物口座/信用建玉/預り区分を混ぜない。同じ銘柄コードでも市場/価格時点/通貨が違うことがある。本人の確認前に自動保存しない。
口座ID、表示種別、実価格観測/取得/取込の各JST時刻を分離、価格実時点不明や遅延の値は未確認のまま。現在PriceUpdate.freshの24hは入力証跡の検査であり場中リアルタイム性ではない。場中短期用は別の鮮度目安（要件確認後）と実時間・遅延証跡を表示し、日を越えたものを新しく見せない。
iPhone 60秒基本入力/20秒計算/60秒口座更新の目標は実測なし。実機で誤口座、欠落ページ、旧画像、遅延/異なる価格時点、同じ取引の再入力、過誤訂正、CSV未対応形式、通信遮断時を合成データで検証する。実機/実データ・合成以外の取込・追加の許諾/API契約は今回未確認。公式SBI株アプリの[手動アラート](https://search.sbisec.co.jp/v2/popwin/guide/tool/kabu_app/01_first/feature.html)は価格接近の本人管理に利用し得るが設定は行わない。本アプリの未確認価格をリアルタイム通知へ転用しない。

## 2026-12-27 17:05 集中開発指示に対する再確認（RC28基準）
現行候補のOCR-SAFETY-REVIEW.md はRC19でCDN動的JS/worker/辞書の非送信隔離未証明のため画像OCRを停止、RC28でも停止を維持。公開版とは区別し、画像OCRが使えると表示しない。本人端末上の[Appleテキスト認識表示](https://support.apple.com/ja-jp/120004)などで画像から文字をコピーし、原画面と見比べ既存の文字貼付候補を使う方向。対応端末/実使用は未確認。候補確認/口座/ロット区別/重複拒否/既存保存ガードを再利用。ショートカットからDrive/外部AIへ実情報を送らない。SBIの[PC信用建玉一覧ガイド](https://search.sbisec.co.jp/v2/popwin/guide/tool/pc/trade_guide_dstock_s_06.pdf#page=3)にCSVボタンの存在は確認。実CSV列名/文字コード/時点・[情報使用条件](https://search.sbisec.co.jp/v2/popwin/attention/trading/info_attention.html)の適用範囲確認前に実取込の完成を謳わない。CSV出力と外部データ利用許諾を混同しない。
TradingView MCPには一括quoteの取得道具があるが、[公式利用規約](https://www.tradingview.com/policies/)の市場データの非表示利用・機械判断制限により、既存ProやMCPの存在だけで本アプリへの自動計算転用が許可されたとは判断しない。実データの取得・転送なし。[J-Quants個人無料](https://jpx-jquants.com/ja/help/plan)は12週遅れのため当日価格管理には不適。新規契約・API・外部送信なし。
現状の最小実装候補は本人の手動確認済み値を既存の口座別一括貼付へ渡す、ローカル確認導線・チェックリスト（既存PriceUpdate.parseQuotes/plan, ImportCore/SbiParser、確認画面の再利用）である。選択口座/表示種別/ロット・実価格観測/取得/取込の時刻を別記、不明は未判定、全件性の確認まで未取込行を自動削除しない。24h内の証跡があっても場中リアルタイムとは限らない。実施・実機・許諾確定は未確認。RC29の判定一貫性修正、全口座の優先確認ダッシュボードが先。重複機能を作らない。


## 2026-12-27 17:19 JST：独立調査、画像OCRを停止したままの技術スパイク案
対象は架空の合成画像のみ。現行RC29/R2のアプリ画像OCR停止を維持する。旧5.1.1再導入ではなく、[Tesseract.js v6](https://github.com/naptha/tesseract.js/releases/tag/v6.0.0)のメモリ増加修正・不要出力削減、[v7](https://github.com/naptha/tesseract.js/releases/tag/v7.0.0)のv6比15〜35%の速度改善（端末依存、iPhone実測ではない）を比較する余地がある。実際の固定バージョンのworker/WASM/JS/JPN辞書、分岐ごとのasset hash・LICENSE・NOTICEを固定して容量を計測。旧約36MBは別バージョンの概算、v7に流用しない。[WebKitストレージ方針](https://webkit.org/blog/14403/updates-to-storage-policy/)も容量保証ではない。
スパイクは本アプリと別origin/ローカル、OCR専用ページで画像→文字候補のみ。口座情報・4保存鍵・価格時点を渡さない、永続化しない、画像は外部に送らない。ページmetaのCSPだけでworkerを拘束できると仮定せず、worker応答にも厳格なCSP。固定列挙資産のGETのみ、外向け・不要な同一originのPOST/fetch/XHR/WebSocket/beacon/importScriptsを拒否、CDN fallbackなし。ローカル独立HTTPログとネット出口denyの両方で監視、Playwright interceptionのみを証拠にしない。本番GitHub Pagesで同等の保証が成立しないなら統合しない。欠落/破損資産は明示停止。単一worker直列、終了/背景化/取消/エラーで候補破棄/terminate、辞書キャッシュ固定版識別・削除時の口座原本分離。新規ライブラリの本体導入・契約・実データ取得なし。
合成テスト：1/5/15行、320/390、明暗、上下欠け、小数、桁区切り、O/0・I/1、売建、同銘柄別建日、個別/集約混在、別口座、タイトル/時刻欠落、保証金比率/件数矛盾。独立正解JSONとの欄/行完全一致率、空欄の検出、確認前の保存件数=0。原画と行単位照合、認識不能・曖昧な数値は埋めない。実機ではApple純正Live Text→既存貼り付けと比較し確認・修正を含む総タップ/秒を測る。1/5/15行×3回、背景復帰/例外/連続10〜15枚、容量前後とオフライン再起動。iPhone/実画面は未確認、合成100%も実相場画面の保証ではない。実OCR再開は安全要件と操作短縮が両立した後の別候補。独立調査担当、17:19時点実装/実測なし。

### 17:29 初期隔離技術スパイク実測（合成データのみ）
公式npm固定版Tesseract.js 7.0.0・core 7.0.0・英日辞書packを4 tarballのSRI照合済みで取得。OEM1のLSTM3分岐と英日辞書を選択した資産量25,434,348 bytes。別originのLinux Headless Chromiumで、固定資産・worker初期準備790ms。ブラウザcontext offlineかつlocalhost server拒否に切替後に架空1行のOCR476ms、1000/架空電機/100株/450.0/500.5/買建/建日を認識。ネット試験観測：サーバーの要求数19→19、ブラウザ観測の要求も認識中増加なし。外部データなし。これは単一合成画像でのローカル技術実証であり、iPhone性能/日本語・数字の全行精度/オフライン再起動/悪条件/worker出口の独立完全監査/本体への連携/実金融画面を検証したものではない。ライセンス注意：辞書packにはMITメタ情報、同梱LICENSE不在、upstream Apache2 LICENSEは取得、依存全再配布監査未完。第三者資産は公開repoへ追加していない。本体画像OCR停止維持。次に5/15行・上下欠け・小数等の合成比較、誤認識は自動確定せず、iPhoneのApple Live Text→貼付との本人確認込み時間比較を別途実施。独立スパイクの検証証跡、固定asset manifest、合成生成コード、再現手順を保全。実口座/本体保存鍵/実画像/外部送信なし。
