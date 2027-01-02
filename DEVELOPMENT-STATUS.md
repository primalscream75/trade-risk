# 株トレード防衛｜開発状況・再開チェックポイント

## RC73 観測点含み損益・悪化幅の限定架空検証（未公開、CI両成功・実接続HOLD）
- 現行portfolio.js/price-update-core.js/GuardedStorage/backupを確認。成功汎用eventのみ・元revision/操作種別なし、既存2キー原子的整合性と新観測DB分離/消去・復元安全未証明。自動・永続蓄積をHOLD、未公開純粋演算＋固定架空UIのみ。Risk.money exact費用前。明示価格更新成功を模す前後照合・口座明細/区分/ロット/数量建値不変、同時点同値冪等、欠損・非価格変更等で中断。同一ID新区間/各2点以上のみ最大・最小・縮小、連続MFE/MAE実全期間不明。実保有へ接続・予算・注文・4鍵変更・外部通信なし。
- Node合成とChromium320/390/400実UI通過（観測3点の3000/7000/1000円、縮小4000円、売り反転、同時点冪等、中断後1点、リロード初期化、4鍵/IndexedDB一覧不変・外部0）。[仕様/受入契約](OBSERVATION-HISTORY-RC73.md)、証跡 evidence/rc73/observation-demo-390.png。コード 5677852428afa692ac5bc2da14ddf2f68ff1031c／CI53241319226 verify164877031317、mobile164877031634 両success（Chromium/WebKit）。既存price-update・quote-provenance・backup-restore・静的integrity340・holding-plan 320/390/400ローカル回帰もPASS。独立Astra6.2コード/画像/合成証跡・保存安全契約査読支持（独立ブラウザ実行なし、重大残存なし）。P1実接続条件: 現select peer直接x.code一致のみ、名称[]由来コードや明示コード矛盾・集約/曖昧peerを見落としうるためRC67の共通identity gateとして保守拒否を導入するまで実データ接続不可。実SBI/実iPhone・Windows、実MFE/MAE、実収益、Muse同一file往復未確認。RC72 PC ZIP/公開版維持、追加合成機能は増やさず実資料・保存安全契約を優先。

## RC72 最新PC統合試用ZIP（未公開・実ZIP合成確認済）
- app bd2b76ffea14b057b7b8a0e0021dd3f45e198759／開発確定0f1956bb／CI53235462665両success。ZIP 787022 bytes、SHA256 59ac4326fe7eaa74731449d7601e9e2ed7b2234a7300d4be7fcc640948869d78、77app資産（旧RC69既照合70同一/更新7のGit blob一致）+4起動/manifest+固定架空履歴1=82entries。旧版保存保持、固定48772 loopback/既存Python3.8+のみ、Windows/iPhone未実証。
- CRC/全hash/再現bytes/改変・余計資産とfixture拒否、全HTTP77/Host/Origin/GET HEAD/CSP/競合override拒否、固定fixture HTTP/PWA不可。実展開390 Chromium PWA exact76+sw別HTTP・offline・同梱履歴→約定参照。別RC72実ZIPで同架空口座先行→700→通常300/急落100→明示300、10/17 control・6978px、4鍵/外部0・旧4origin各4合成鍵保持・旧ZIP SHA不変・全5ポート閉。再現/証拠 [LOCAL-TRIAL-RC72.md](LOCAL-TRIAL-RC72.md)。独立配布差分査読完了（実ZIP SHA/82entries/77app/独立fixture・固定48772/旧origin・資産照合・HTTP拒否・README/試験定義を確認）、限定架空試用支持、重大残存なし。実SBI/実Windows/iPhone/実収益/Muse双方未検証、公開main/Pages不変。

## RC72 注文前口座順・直接参照導線（未公開・CI両成功）
- RC71開発ログ7eeaf1c親、独立UXの問題を受けた統合変更。唯一のaccount selector/name/form所属を維持し計画取込より先。planのgeneric form入力/クリック分離とnative submit防止、既存口座変更/期限/改訂/本人確認消去維持。総合未判定・確認済範囲超過/通常急落参考先、既存個別/期間詳細維持。急落詳細と単一期間保有checkboxを結果直前に移動、明示ジャンプ/戻るで入力・承認をいじらず。遠方ジャンプ初案はスクロール増のため自己棄却。期間proof・署名・計算core無変更。
- 同一架空A/0001固定時点実Chromium390正順RC71/72で10転記/17全操作は同じ（誤順13は別の独立実測）。スクロール変位合計9304→6978px（25%減、明示scrollIntoView含む）、口座初期y781→682/取込675→749、急落詳細操作対象y3470→1969、急落入力後の期間チェック同viewport。人間の時間/誤操作率・実端末は未測定。320/390/400で予定700・個別3000、未判定参考通常300/急落0→既存急落1%/本人照合後300/100→明示300株。4鍵/通信0/横溢れなし、口座変更と本人未確認は旧ゲート維持、旧注文/期間/計画/履歴/候補意思回帰実Chromium成功。画像・座標ログ [PRETRADE-UX-RC72.md](PRETRADE-UX-RC72.md)。[CI53235462665](https://github.com/primalscream75/trade-risk/actions/runs/53235462665) verify164858291556/mobile164858292004両success、実CI Chromium/WebKit各320/390/400同17/10コントロールと全旧回帰。独立Astra6.2差分・画像・実装側同fixture証跡査読限定支持、重大なし（独自実操作なし）。判定カード縦長/人間誤操作率/実機時間は次実機評価、追加の小変更なし。実SBI/iPhone/Muse実往復/実利益未評価、公開main/Pages・RC69 ZIP保全。

## 2027-01-02 RC71 注文前の独立UX操作検証（次の改修候補）
- 新規架空計画を独立Astra6.2の画面操作でRC71 Chromium 390×844に入力。20コントロールの実操作座標を[証跡](evidence/rc71/INDEPENDENT-UX-0102.md)に保存。登録後、口座選択絶対Y2575px、転記ボタンY2007px。口座未選択のまま転記すると安全仕様どおり後から口座を選んだ際にentry/stop/code等が消え、再転記を要する（誤順13操作、正順10は未実測の予測）。数量700、個別3000円の後、急落1%入力/期間保有照合まで大幅な往復（急落対象viewport y3470、上限再試算y−1983）。通常300/急落100の参考上限を確認し明示再試算qty300、発注なし。個人データなし、外部通信0、一時サーバー閉鎖。今回スクショ・人間時間・実iPhone未測定。
- 次工程：一意の口座選択を計画取込より前へ（口座切替時の安全な消去は保持）、主要結果の未知/超過を先に見せ、既存急落仮定・期間照合への直接導線と判断後戻りを改善。本人確認/警告/計算・4保存鍵を維持し、誤順と正順の同じ架空条件の前後実測で採否。新しい計算や実約定/決済連結はHOLDのまま。コード・公開main・RC69試用版は更新なし。

## 2027-01-02 約定・決済連結受入レビュー（実装HOLD）
- 独立Astra6.2設計査読：RC68/69/71の中立約定台帳とRC49/56の決済明細には、公式ID対応、配分数量、原価・費用範囲、取引日と決済日の基準が不足。銘柄・日付・口座/方向や本人選択だけでは一意に連結できない。1対多・多対1・部分決済を含む受入条件を[SBI-REAL-ACCEPTANCE.md](SBI-REAL-ACCEPTANCE.md)に追記。資料なしでの多対多合成機能追加はRC58/63等の反復になるためHOLD。実SBI・iPhone・Muse同一往復・収益改善の実証が引き続き最優先。重複催促せず、確認可能になった資料の範囲だけ実装する。新しい計算・コード・公開版・旧ZIP・実データ・CI変更なし。RC71 app44e76274の既存成功を維持。

## RC71 約定CSVの同一列候補再利用（未公開・CI両成功）
- RC70 final5bda020親。既存RC54保有CSVの完全ヘッダ一致ロジック・RC68decode/inspect/全4値照合を再利用。架空file本人確認/全件一致→ヘッダ・順序・選択文字コード・10列番号のみセッションRAM profile、次同型のみ明示1操作。口座/原資料/期間/照合値/承認/照合・比較結果は都度消去、意味・全件性・真正性・実SBI未確認。異形式/手動列変更/encoding・読込/照合失敗・競合・他タブ変更/非表示/離脱/明示消去でprofile破棄。
- RC70 vs RC71同じ架空A→B: 10→1列操作（9減、他11操作は維持、実人間の所要時間は未測定）。A400株/405262.500円/40円、B300株/305193.750円/30円。別形式10操作。Nodeと実Chromium320/390/400で別口座・別値、同/異ヘッダ/encoding、手動列変更、重複、二重ファイル読込、模擬非表示/他タブ変更/タブ離脱、4鍵/通信0/横溢れなし。既存RC68/69/70回帰。画面証拠/仕様 [EXECUTION-FORMAT-REUSE.md](EXECUTION-FORMAT-REUSE.md)。[CI53215473016](https://github.com/primalscream75/trade-risk/actions/runs/53215473016) verify164793767538/mobile164793767214両成功、新規Chromium/WebKit320/390/400の10→1列候補操作、既存全回帰。独立査読限定合成試用支持、重大なし。P2: 同口座の次ファイルで既存『架空資料』選択許可checkboxがONのままでも、今回ファイルの最終本人照合確認は解除。次の必要工程で事前スイッチ文言明確化/同口座再選択テストを検討（今回は追加ビルドなし）。実SBI/iPhone/Muse往復・実収益未確認、公開main/Pages・RC69 PC ZIP保全。

## RC70 約定大量明細の検索・表示改善（未公開・CI両成功）
- RC69 app b61f649・統合PC docs0040ff親。架空5000行4999注文の同条件Chrome390模擬を交互3回。注文列挙core中央値229.7→17.1ms、照合クリック465.6→135.7ms、候補option5000→101、panel DOM10207→416、結果DOM5020→125。機械操作・負荷変動あり、実端末/human時短ではない。
- Mapで注文group化、表示のみID/コード検索・完全一致ID優先・先頭100件、明細全件は100件ページ化、元台帳/選択注文の全提供fill不変、検索変更で選択・計画・確認解除。末尾対象2fill300株/1000.8750円/明示費用30円同値。Node5000単一group/完全ID衝突、実ブラウザ検索・ページ送り・照合不一致・4鍵/通信0/横溢れなし、既存RC68/69 Chromium320/390/400回帰。[仕様/前後生計時・実画](EXECUTION-SCALE-RC70.md)。比較クリック時間差は未改善、実人間初見/実端末/実SBI/実収益/Muse実往復未確認。[CI53208729410](https://github.com/primalscream75/trade-risk/actions/runs/53208729410) verify164772370821/mobile164772370577両success。実CI新規5000行Chromium/WebKit模擬の候補101・panel416・結果125一致、WebKit照合click壁111.8ms（別CI環境の1回、前後比較不可・実iPhone未確認）。独立査読限定試用支持、重大なし。RC69既存PC ZIP・公開版保全。

## RC69 統合PC限定試用ZIP（未公開、実ZIP合成検証済）
- 正本 b61f649112f810485a326463f4b0bee490d2e15b。ZIP 776762 bytes、SHA256 3b12f3b0a1c443a00b5a8fb48fa3c0186ae604d8fab969bd51329b9bd361ec39、77 app資産+4起動/manifest+固定架空fixture1=82entries。71旧RC67正本資産・6最新Git blob確認、fixture原本Git blob be348fd82e9cba1c1b527838e6d24c8f20ff2a12/1518bytes・HTTP不可。独立フォルダ同梱、JSON編集不要。
- CRC/全blob/SHA/HTTP、再現bytes、改変・余計資産/fixture拒否、固定48769・競合/override拒否。RC61/65/67/Pagesからorigin隔離、旧3ZIP SHA不変。実Chromium390の展開済ZIPで正確76種類precache・オフライン再読込、同梱元履歴→RC68→RC69参照比較、既存4鍵・旧3origin各4合成鍵不変、外部0、全4ポート停止。アプリコード無変更、CI53194017619両成功のまま。独立配布査読完了、固定接続先・旧origin隔離・全実行資産・別架空fixture・限定試用支持、重大指摘なし。実SBI/Windows/iPhone/Muse双方/実収益・実大量明細性能は未評価、既存Python3.8+前提、実データ禁止。再現/証拠は [LOCAL-TRIAL-RC69.md](LOCAL-TRIAL-RC69.md)。

## RC69 元計画と架空新規約定の参照（未公開・CI両成功）
- RC68 R2 final b5ab523親。照合済架空台帳の口座・単一新規注文ID・提供全fill→元計画版を本人選択、コード/現物信用/方向・元登録時点≤全fill<期限、後続改訂が最後のfillまでなら保留、後の改訂/期限切れは歴史参照のみ。実取引・元注文数量・遵守・MFE/MAE・損益・全件性不明。RC65再演・RC68精密照合を再利用。登録値・注文・予算・保有・実績変更なし。
- 固定架空履歴（0001、元候補1000円、元登録9:00/期限10:00 JST）を実UI復元し、ord1 2fill/300株/代金300262.500円、加重平均1000.8750円、買の不利差+0.8750円、明示費用30円別表示。Nodeで方向買売/現物、裂けた時点・後続改訂境界、異口座・返済・不正照合・端数1000.6667円、日跨ぎ・改変保留。実Chromium320/390/400、明示確認・差要約クリック直後viewport内・費用不一致/タブ/模擬非表示失効、4鍵/外部0/JSエラー0。RC68 UI回帰。画面 evidence/rc69 と[参照仕様](EXECUTION-PLAN-REFERENCE.md)。[CI53194017619](https://github.com/primalscream75/trade-risk/actions/runs/53194017619) verify164725712155/mobile164725711581両成功（Chromium/WebKit・旧回帰）。独立コード・試験・390実画査読は限定合成試用支持、重大なし。5000注文の選択肢生成は現在全行反復、実大量明細・iPhone性能未評価で次工程に線形集計/絞込を検討。実SBI/iPhone/実収益/Muse双方往復未確認、公開main/Pages・RC67 ZIP不変。

## RC68 R2 約定CSVの独立台帳候補（未公開・CI両成功）
- RC67 R2 app eb058832 と統合受入文書 b489dcd 親。既存決済CSV/固定合成episodeと別の架空約定入力。既存decode/inspect、10列明示、匿名A–D、注文ID複数約定・約定ID一意、現物買/信用買売新規・返済限定、固定語彙、JST期間・UTC/JST・未来拒否、数量/代金/明示費用を整数ミリ円精密照合、全件保留。実SBI仕様未確認、実約定/決済/保有/計画・損益の紐付け無し。
- Node合成正常/異常、実Chromium320/390/400で画面操作（明示確認、同注文3約定、A/B同ID、費用不一致、Shift_JIS明示列、タブ失効）、4鍵不変、外部0、JSエラー0。画面 evidence/rc68。R2 銘柄コードを計画/保有参照と統一（4数字/数字3+末尾英字、先頭0保持、ABCD等拒否。日本の全形式未確認）。R2 Node・実Chromium320/390/400再成功。独立R1/R2査読限定合成試用支持、重大指摘なし。[CI53186951659](https://github.com/primalscream75/trade-risk/actions/runs/53186951659) verify164703289509/mobile164703289977両成功（既存回帰、Chromium/WebKit、新規約定試験）。RC67 ZIP保持、公開main/Pages不変。実SBI/iPhone/収益・Muse双方未確認。

## RC67 R2 統合受入・PC限定（未公開）
- アプリ正本 eb05883211559f064141f5d59d6cdd40e64b0bfc・既存CI53172948282 verify/mobile両成功のまま。別ドキュメント枝で配布・再現手順のみ、main/Pages・アプリ資産無変更。
- [統合受入](INTEGRATED-ACCEPTANCE-RC67.md) 14代表ケースの合成到達段階と未検証。実390px Chromium・実ZIP・同一架空A/0001計画受信→明示転記→700/300/100株再試算→候補意思→PWAオフライン履歴復元→登録保有の撤退差990→980参照。別予約0000部分決済checker、引け後の匿名出力も実UI。実約定/実績へ結合しない、実現損益null、4鍵/旧origin不変、外部通信0、予期外404/CSP/JSエラー0。
- [ローカル試用RC67](LOCAL-TRIAL-RC67.md) ZIP 746710 bytes・SHA256 16d7549be06cf3153ca8ef23efd1e23311228a9d870422c32c8181bd35e492a8、74正本PWA資産+4起動ファイル=78 entries。CRC/全Git blob/SHA256・HTTP・改変拒否・再現同一bytes検証済。PCのみ固定loopback 48767、旧48761/48765と別保存領域、既存Python3.8+が必要。旧ZIP無変更・外部公開なし。
- 実SBI・iPhone/Windows実機・Muse実双方往復・実収益・操作時間は未確認。全項目の確定採点なし。次工程は実CSVの匿名書式、実機、Muse固定ファイル往復という受入ゲート。実データ待ちでは実績を捏造せず他の独立課題を選ぶ。

## RC67 R2 保有中の元計画・登録値の出口参照（未公開・CI両成功）
- RC66確定71c1a6f親。登録口座→単一明細→同コード・同区分(cash/long/short)の未確認元計画版を本人選択する保有中の参照比較。コード明示値/一意の括弧コードのみ（名称・矛盾・0000不可）、別口座・重複/集約明細混在不可。複数候補でも自動リンクしない。100件以上はコードで絞り、同名口座を識別。元/登録建値と撤退、元利確候補/投資根拠/成立・否定条件/期限・予定保有期間を表示。取得日・実保有期間/実約定対応は未確認、元計画期限と保有期間の自由文を混同しない。元候補より不利/有利の数値差のみで履歴・実注文を断定しない。価格時点は既存PriceUpdate表示に従い鮮度・不明・未来を区別し、現在到達/安全/予測判定なし。元計画がなければ既存登録/履歴復元への入口。撤退履歴は既存画面への入口のみ。
- Nodeと実Chromium320/390/400合成UI、100超明細絞込、複数ロット/別口座・現物/信用買/売、元版/期限切れ、5分の時間変化、登録価格時点不明、手動変更で再比較要求、既存履歴入口、表示前後の4鍵不変（意図した建玉編集のみ登録変更）・外部通信0。旧ナビ・RC64・RC66実Chromium回帰成功。既存stop-historyを含む全CI成功。実画 evidence/rc67/。R1の390px/高さ844実測では比較クリック後に表y1021・不利差y1192で差は約348px追加スクロールが必要。R2は差要約（元候補→登録撤退、旧版/期限切れ参照、不利/有利/同値/未判定、数値のみ）を結果見出し直後へ移動、表下の重複警告は除去。R2実測y574〜670/844でクリック直後の追加スクロール0px、320/390/400でviewport内のassertを追加し合成実ブラウザ成功。表の上端は1133、詳細の確認にはスクロールが必要。保有中から比較まで最少5コントロール操作（口座/明細/版の選択含む、銘柄絞込は追加1）。物理tap数・人間初見10秒は未検証。R1 CI53172602526両成功。R2 [CI53172948282](https://github.com/primalscream75/trade-risk/actions/runs/53172948282) verify164659018015/mobile164659018273両成功（Chromium/WebKit、PWA・全既存回帰）。独立R1/R2差分査読は限定合成試用支持、重大指摘なし。人間がボタンを画面最下端に置いた場合の自動スクロール、実iPhone10秒導線は未検証。次工程で必要なら要約が画面外の場合だけ位置調整を検討。24h期限境界と未来時点もNodeで確認。
- 実SBI/実iPhone・実約定対応・実保有期間・現時点価格/実注文・収益改善・Muse双方往復未検証。外部送信/実データ投入/新課金なし。RC65 PC ZIPは旧試用版のまま、RC63 kit保全、公開main/Pages不変。

## RC66 候補採用・見送り・保留の意思ログ（未公開・CI両成功）
- RC65確定1028c80親。最新版有効計画を本人明示選択し、当初意思（採用候補A?・見送りB?・保留）/理由選択/匿名任意メモ、確認操作時刻固定。元計画版の完全チェーンを既存RC65構造検証で照合し、計画・判断元不変、後日訂正はpriorId付の別追記。元の意思件数を変更しない。実注文/実績A/B/C/D・損益・勝率・機会損失はnull/未確認。
- 独立UTF8履歴JSONの明示保存・再読込/全件プレビュー/本人確認後atomic復元。同一ID/計画版/元登録時刻/訂正履歴の完全一致だけ冪等、衝突/不正チェーン/前版欠落は全拒否。現登録計画との重複版内容も照合。署名なしの申告値なので妥当な改変/以前承認/実績は証明不可。元の計画登録・一時試算・口座・予算を復元しない。端末内専用（自由文・価格を含み得る）。匿名合成結果は全JSON本人確認後の件数限定で、任意ID/時刻/価格/原文/自由文/外部未確認候補を出力しない。実績集計に統合しない。
- Nodeと実Chromium320/390/400合成UI検証：当初A候補1-B候補1・外部架空保留1、後日訂正1の元記録不変、実保存→再読込→全件復元/同版衝突・競合/日跨ぎ・画面/非表示、匿名合成出力bytes、既存episode結果前後完全一致、4鍵・外部0。RC57/RC65/RC63/旧ナビの実Chromium回帰成功。[CI 53165774310](https://github.com/primalscream75/trade-risk/actions/runs/53165774310) verify 164636338976・mobile_smoke 164636339387両成功（Chromium/WebKit/PWA全回帰）。独立査読は限定合成試用支持・重大指摘なし。追加Nodeで100個の合成当初判断（232,744 bytes）復元、301追記拒否、予約固定IDも匿名件数に反射しないことを確認。実画 evidence/rc66/。
- 実SBI/実iPhone・実際の意思/発注/決済・機会損益/収益改善・Muse双方同一ファイル往復未検証。RC65 PC試用ZIPはその版のまま。公開main/Pages不変。

## RC65 R2 取引計画履歴を再開する端末内復元（未公開・CI両成功）
- RC64確定6a0ed700を親に、既存 v0.1 独立JSONを保存→ファイル復元。原登録時点再演で各版の構造/期間/連鎖・予約IDを厳格検査し、現時点の期限と最新版を再判定。元記録不変、同内容・同元登録日時の完全一致だけ冪等、衝突/欠落/不正は全件拒否。前の承認・本人口座・予算・発注条件・実績は復元しない。旧版一時試算が新復元版で置換された場合のみ旧一時欄を解除。署名無し履歴の真正性・意味を保った改変は証明できない。
- Nodeの最大100版/不完全・重複/予約ID/期限/日跨ぎ等、実Chromium320/390/400の実保存→ファイル再読込・2タブの独立/同ID新版復元・旧一時欄解除/最新版別確認/全JSON一致・入力競合・非表示/画面移動・時計変化/4鍵・外部通信0を確認。旧RC57受信・転記回帰も成功。初回CI53158008489 verify成功、mobileの旧five-nav表示完全一致テストで新案内文言の追加を検出（機能試験はそこまで成功）。R2で旧count文言を完全維持し、復元案内は新履歴欄のみに残す。既存テスト変更なし、ローカルfive-nav再成功。[再CI 53158676193](https://github.com/primalscream75/trade-risk/actions/runs/53158676193) verify164614005105・mobile_smoke164614005477ともに成功（Chromium/WebKit/PWA/全既存回帰）。独立査読は限定試用支持・重大残存なし。R2実390画も再取得。前後実画は evidence/rc65/ 参照。
- 実データ/実iPhone未検証、手動ファイル保存・復元の試作。旧RC61 PC ZIPはその版のまま。公開main/Pages変更なし。実SBI資料・Muse原本と同一ファイル双方往復は未達。

## RC64 注文前の個別許容額を含む意思決定（未公開・CI両成功）
- RC63確定4c69e3efを親に、個別注文許容額を既存standalone算術で独立制約として計算。口座/全選択テーマ/日週の確認済残余上限と最小値比較。全ゲート確認済みの数値参考のみに再試算入口、入力・口座・建玉・期間・時点を再評価し変化は拒否。0は見送り差額だけ（既存建玉リスク残存）。従来予算のみの比較はその旨を明示。縮小比較は既存画面へ移動し対象口座を本人確認。
- 合成同条件700株：前版に個別額入力なし、従来/期間通常500・急落200。個別3000円で通常300・急落100、個別20000円で期間500・200がボトルネック。個別99円では追加0株。既存明細控除を重複しない。未設定・不正・日週未確認・期限切れは総合未判定、0転記なし。Nodeと実Chromium320/390/400合成試験、旧RC62ブラウザ回帰成功、4鍵不変、外部通信0。[CI 53152668345](https://github.com/primalscream75/trade-risk/actions/runs/53152668345) verify 164595158991・mobile_smoke 164595158490 ともに成功（Chromium/WebKit、既存/PWA/新回帰）。独立査読は限定合成試用支持・重大残存なし。前後合成画 [旧](evidence/rc64/rc63-order-390.png)・[新](evidence/rc64/rc64-order-390.png)。人間操作時間・実iPhone・実SBI・収益寄与・実際の注文可否は未評価。
- 既存公開main/Pages保護、実SBI/実iPhone未検証、実収益・全体安全・信用余力・発注可否・実際の縮小結果は未確認。RC63合成kitのMuse双方同一ファイル往復未達。RC61ローカル試用ZIPは旧版のまま。次工程は実CSV匿名仕様/実iPhone検証とMuse原本受領後の適合確認。

## RC63 Muse相互適合用テストキット（未公開・CI両成功）
- code `b418478acc0173bfb8ec39efaba1a14cbcdfd6a1` [CI 53151296290](https://github.com/primalscream75/trade-risk/actions/runs/53151296290) verify 164590852124・mobile_smoke 164590851818 両 success。独立査読は防衛側限定合成キットを支持、重大残存指摘なし。Muse側実24項目原本未閲覧、双方実アプリ同一ファイル往復は未達。配布ZIPは本人手動共有だけ、実取引・実データ・外部自動送信・公開main/Pagesの変更なし。
- RC62最終文書 `b4b6e56186702998087d739186c34b06d143a3ce`（CI53145274430両成功、独立査読支持）を継承。別ChatGPT投資PJレビューでMuse側24項目仕様と合成62項目試験済との報告あり。原本実フィールドと双方で同じファイルを往復した実績は未確認。正式仕様を推測せず、防衛実wire v0.1に沿った相互適合用実物キットを優先。[詳細/手順](MUSE-CONFORMANCE-KIT.md)。
- 固定予約合成ID interop-test-001#1だけ、全固定計画完全一致を既存受信validatorで要求。既存登録/注文前/合成episodeで同固定ID/版を返す結果schema trade-risk-episode-demo-v0.3-interop。一般合成planは従来demo-plan匿名参照、任意ID・自由文・元価格・分析メタデータを出力しない。固定fixtureは検証指定UTC時点のみ、実UIは現在clockで期限拒否、動的合成例は固定ID・版/1時間期限で生成（新規UTF8出力は上書きなし）。
- [fixtureと機械checker](tools/muse-conformance/README.md)：固定plan SHA f6a6e72eb25d635ef8863e7576f70157023e319e845f6e48629eaa359ce67450、partial期待SHA 810496f9f931024a620c2e9b62d72d8045b58b7cd3c6862e59d78526bcdf211b、complete期待SHA 4ecc22bf15e11cb6d52dbaf06b80fdc75c18fa25aff51f22c9667e3328c3c1。異常plan/result、重複キー、破損/別ID/版、同版衝突、期限失効、一般匿名結果の区別。固定部分A残100/+4,900、B完了-4,100、全リンク+800、完了-4,100、未リンク1。完了両口座-1,300、1勝1敗。実データなし。checkerの bilateralVerified は常にfalse。
- 実Chromium320/390/400: 固定clockの同一planファイル取込→本人承認→明示転記100株/架空許容額→5,000円参考損失→部分/完了プレビュー→別本人確認→copy/JSON保存の**期待ファイルとbyte同一**、固定partial 810496...211b、動的例も検証、期限切れ拒否、4鍵不変・通信0。合成Node/既存plan/episode/期間cap/5nav回帰pass。[390実画](evidence/rc63/rc63-interop-390.png)。受け渡しZIP（fixture/checker・必要純JS core・短いREADMEのみ）Muse-Handoff-Conformance-Kit-RC63.zip 91,203bytes SHA256 5e27d4612403c7f059d64b24dbb53989a1d3b8d61283196ffbac158ff529c918、展開後Node固定/動的・期限・SHA検証済。本人が手動で同じファイルを送受し、Muse側実アプリで戻り結果の読込を確認すること。外部自動送信なし。
- Muse側実schemaのフィールド対応（24項目原本）・実同一ファイル往復/実取引・実SBI/実iPhone・実収益効果は未確認。防衛の実装キー23必須top-level/任意journalRecordIdの対応表を文書化、Muse名を推測しない。主公開版/RC61ローカルPC試用ZIP無変更。CI/WebKit両成功・独立査読支持（防衛側限定）。次はMuse双方の原本と合成1往復、実SBI匿名仕様受入。期間追加予算の残課題はRC62記載通り。

## RC62 注文前の期間予算別上限（未公開・CI両成功）
- code `97c3193fbb7816002c5bf7d42d7d16c7c239bd7b` [CI 53145274430](https://github.com/primalscream75/trade-risk/actions/runs/53145274430) verify 164571967156・mobile_smoke 164571966927 両 success。独立査読は限定合成試用を支持、重大残存指摘なし。実データ・実iPhone・実収益効果は未検証。
- RC61確定 `41b52dba9f0819dae497f3fbf009aaec856ed735` を継承。独立設計レビュー支持。期間 model（既存PeriodLossCore.assess）と既存PretradeCore.exactRisk / Risk.money.capRationalを再利用する表示/条件付き比較だけ。期間の純実現損益と確定損失のgross lossを区別（利益相殺なし）。同口座の決済反映後保有明細の本人確認・時点・登録値完全性を満たす場合のみ、各独立制約からその期の確定損失額と既存通常撤退リスクtickを各1回控除。futureExact/combinedExactを元の既存+今回、確定損失+それぞれと厳密照合するため今回の注文が既存に二重加算されない。テーマ別と口座別、日次と週次を加算せず最小値のみ。急落は今回の注文だけの追加逆行の既存仮定、費用/実価格/余力/信用維持率・発注可否は別。未設定/未確認は総合上限未判定・安全の上限とはしない、部分の既知超過/確認済超過/未設定を区別。従来capと比較表は従来予算のまま保持し、合成参考は現在入力株数の判断、追加上限は理論値と区別する。
- 既存一時承認の `periodHoldingsConfirm` を一般設定保存/復元が捕捉し設定鍵・revisionが書換わる問題を実ブラウザで発見、専用の除外を追加。本人確認は口座・JST日付・当該期間記録/上限・保有/口座更新時点へのproof拘束。口座/保有データ/画面/非表示/日跨ぎで失効、数量だけは同一proofで保持。承認・金額・保存済口座の自動変更なし。計画転記後は株数selectへfocus/scroll（確認・入力数は削らない）。
- 合成同口座建玉撤退想定2,000円、当日確定損失3,000円、日上限10,000円→確定損失のみ残額7,000円、保有撤退控除後の新規余地5,000円。従来通常1,800株・急落900株のまま、期間含む参考最小通常500株・急落200株（急落1%、整数単元100）。週候補残9,200円、別口座確認額混同なし。数量100→700まま上限不変、未照合/別口座/更新後/日付跨ぎ/部分超過/未設定を安全に処理。合成Node＋実Chromium320/390/400で旧新の従来上限同一、4鍵不変、外部通信0、計画転記の株数y1456画面外→y400画面内/フォーカス、明示確認手順不変（手動スクロール不要になったが人の時間は未測定）。[旧予算](evidence/rc62/rc61-budget-390.png) [新予算](evidence/rc62/rc62-budget-390.png) [旧転記直後](evidence/rc62/rc61-plan-390.png) [新転記直後](evidence/rc62/rc62-plan-390.png)。実SBI形式・実iPhone・実資金/利益改善は未確認。公開main/Pages無変更。独立実装レビュー支持・CI両成功。

- 残課題：個別注文の許容損失額は独立した注文単体試算だけ。口座選択時の個別許容額・口座予算・日週/テーマ予算を一つの参考minに含める機能は未実装。日週含む参考最小上限での再計算ボタンも未実装（従来予算だけの既存ボタン/比較は維持）。未確認を無制限とは扱わない。実SBI匿名形式/実端末/実計画の受入と計画・実績の照合が引き続き最重要。PCローカルZIPはRC61固定のまま（[別文書枝ガイド](https://github.com/primalscream75/trade-risk/blob/development/rc61-local-trial-docs/LOCAL-TRIAL.md)）、RC62の配布物またはiPhone実機試用版とは扱わない。追加課金・実取引・無断送信なし。

## RC61 今日の確認要約（未公開、CI両成功）
- code `4e23a5c0ab7e6f0925e8606d289dd6ee2961e575` [CI 53139940535](https://github.com/primalscream75/trade-risk/actions/runs/53139940535) verify 164555171136・mobile_smoke 164555171393両成功。独立Astra6.2コード・390px実画査読：欠損をゼロ・予算内にせず、確定損失期間残額と純実現損益を区別、最古時点と不明数の意味が保全されている。重大残存指摘なし、限定試用を支持。現行『本日1/4 今週1/4』は確認済の母数を短く明確にする余地、重要リスク数値は下方に移った。10秒達成は主張しない。口座実績・SBI実形式・実iPhone・収益改善は依然未評価。
- RC60の最終文書 `088bdf1d965bc43fb2abb71b52b4096a912d5b76` 継承、RC60 [CI 53138433860](https://github.com/primalscream75/trade-risk/actions/runs/53138433860) 両成功。独立設計レビュー支持、実データの欠損を実績0円と扱わない。
- RiskDashboard.overview の periodRows・marketEvidence・byAccount を表示投影し、純実現損益は未連携・未確定、日次/週次の口座別確定損失予算の残額/既知分超過/未設定/未判定を分ける。確認時点だけで保有リスクと合算しない。JST期間開始/基準日、未登録口座対象外、最古の価格観測・口座別建玉編集/保証金入力の最終記録の最古、記録件数と不明数を表示。実際の保有・価格・保証金・全件性は未確認。既存の口座別日週数値を上の詳細に移し二重表示しない。決済CSV・注文前口座選択・保有価格へcanonical data-tabを経由して1タップ。
- 固定JST 2027-01-06、架空4口座/3建玉：A 本日3,000円・今週40,000円（確認時点）、B既知分超過・残り未判定（部分記録）、C未設定、D未判定（0件）。価格2/3件、建玉2/4、保証金1/4の時刻記録。RC60/61同じfixtureで既存総計・警告文は完全一致。実Chromium320/390/400で初期要約・口座別表1タップ・各入口1タップ、4鍵不変、外部通信0、0口座の純損益と安全性を未判定。Nodeで時刻/期限更新後失効/不明/重複などを実overview使用で検証。
- 比較画像（完全合成）：[旧起動](evidence/rc61/rc60-start-390.png)、[新起動](evidence/rc61/rc61-start-390.png)、[口座別日週詳細](evidence/rc61/rc61-budget-390.png)。390pxの初期viewportに最高警告・損益未確定・日週件数/超過・更新時刻・直接入口。純実現損益の実値を出すにはSBI決済/実現損益の当日全対象口座、費用、現物/信用、時点、真正性の照合が必要。実SBI、実iPhone、初見10秒・判断時間、収益改善は未検証。既存公開main/Pages変更なし。

## RC60 5画面の導線再設計（未公開・CI両成功）
- RC59 [CI 53137469563](https://github.com/primalscream75/trade-risk/actions/runs/53137469563) verify 164547484790・mobile_smoke 164547484489とも成功。独立レビュー重大指摘なし、合成・匿名仕様採取の限定試用。RC60はdoc親 `dfa9b91ba1431404b9bf674f18ed8ae00fee64eb` のコードを継承。
- 起動『今日』=全口座dashboard、5主入口と関連操作5グループ（残8section）。最高順位の既存警告を数値の前に移す。保全非対応ブラウザの注文前単体参考fallback、従来の保存/ロック/不整合非表示維持。計画受付の未確定承認も画面切替/折畳み/非表示で失効。全計算・警告・13section・個々のdata-tab clickを維持。
- 合成Chromium 320/390/400で全13sectionへ実操作、active/aria-current一つ、主5入口の44px以上、キーボード、横溢れなし、全4保存鍵実値不変、通信0、保全非対応fallback。固定時刻・同4口座/3建玉（撤退到達・古い値・撤退欠落・0件口座）のRC59/60 dashboard直下全テキスト集合一致（警告と数値の変化なし、順序のみ）。旧起動compactでも警告0操作、詳細は1操作（ショートカット）/2操作（既存メニュー）→0。成績・連携は2→1、注文前は0→1。実iPhoneの10秒/60秒、実データ・収益性・人の理解度は未確認。
- 比較証跡（架空fixture）：[旧起動](evidence/rc60/rc59-start-390.png)、[旧詳細](evidence/rc60/rc59-dashboard-390.png)、[新起動](evidence/rc60/rc60-start-390.png)、[新注文前](evidence/rc60/rc60-order-390.png)。実Chromium既存mobile smoke coverage/320/390、RC57 plan、RC58 episode、RC59 CSV、期間損失/2タブ疎通成功。旧起動の前提のみ新設仕様と明示クリックへ変更し旧安全性assertionsは維持。RC60 code `774ff56b847019b8ad34d4de6b4e35f123352eb8`、[CI 53138433860](https://github.com/primalscream75/trade-risk/actions/runs/53138433860) verify（164550506045）・mobile_smoke（164550506301）両成功。独立Astra6.2査読、390pxの実画も確認して既存機能保全の限定改善を支持。今日の確定損益・残予算・最終更新の初画面集約は未達、日次損失の合計と純損益を混同しない。次は実端末確認、実SBIの匿名書式・受入の検証とユーザー入力負担の測定。

## RC59 CSV匿名書式の端末内採取（CI両成功、未公開）
- コード `27327c61567c54b8c1ddd6d023fce45a3339290f` [CI 53137469563](https://github.com/primalscream75/trade-risk/actions/runs/53137469563) verify 成功（164547484790）、mobile_smoke（164547484489）成功。独立Astra6.2査読で重大残存なし、匿名書式採取の限定試用を支持。 [390px合成実画](evidence/rc59/csv-format-390.png)。[SBI公式仕様差・実受入ゲート](SBI-REAL-ACCEPTANCE.md)。次の主要5画面の設計 [UI-VER3-NAVIGATION.md](UI-VER3-NAVIGATION.md)（RC60で主要導線実装）。
- RC58 R2 `54b26d9a7f14e963e2a5591546d4fa6b0e32db9d` [CI 53130981821](https://github.com/primalscream75/trade-risk/actions/runs/53130981821) verify/mobile_smoke両成功。main/Pages無変更。
- 既存の保有CSVと決済CSVの取込は元見出し/明細を端末内で保持、匿名の書式レビュー用出力はなかった。新しい明細取込の折り畳みUIは先頭32KiBの最初のCSVレコードのみ黒白の厳格解析。UTF8/Shift_JIS選択解釈（自動判別やSBI真正性を主張せず）、BOM・固定候補語彙の列順・列数・重複だけを返す。unknownは復元不可。原文、ファイル名/サイズ/ハッシュ、行数、値、例、口座ID/金額なし。全JSON明示確認→copy/download、再選択・文字コード変更・画面切替・非表示・競合で消去。既存CSV取込への自動適用なし、行内容妥当性・完全性未確認。
- Node正常異常、Chromium320/390実操作（架空機密風ヘッダ・ファイル名・値の不出力、exact preview=copy/保存、改変拒否、再選択、画面切替/競合、4既存鍵実値不変、外部通信0）合格。SBI実書式、実iPhone、収益・操作秒数未確認。次は本人が固定語彙JSONを確認して必要な範囲だけ手動共有し、曖昧な列は本人が意味を確認する。匿名結果だけで実CSV対応を確定しない。
- SBI公式ヘルプの範囲：[信用決済明細](https://search.sbisec.co.jp/v2/popwin/help/manage_11_01.html)は前日約定分から過去2年、CSV 1万件単位、信用返済/現引現渡の区別。当日確定ではない。[約定履歴](https://search.sbisec.co.jp/v2/popwin/help/manage_10_01.html)はCSV 1万件単位、現物/信用新規返済/現引現渡別。[信用建玉](https://search.sbisec.co.jp/v2/popwin/help/manage_04_01.html)は一括/個別、分割時建単価と建代金の差異、費用や気配引けで単純計算と評価損益が異なる場合。[株アプリ](https://search.sbisec.co.jp/v2/popwin/guide/tool/kabu_app/05_holdings/ck_position.html)は表示切替で項目差あり。公式案内による確認範囲で、実CSVヘッダの見本ではない。既存の取込はこれらの仕様を検証済みとはしない。

## RC58 R2 合成取引単位を注文前の登録計画から操作する統合試作（CI両成功）
- 独立査読P1対応：合成区分でも任意入力されたID・自由文・候補価格等を出力しない。固定匿名 demo-plan 囲い込み（版・方向のみ引継ぎ）、全出力JSONを事前表示し、copy/JSONと同一であることを照合。固定価格が計画と非対応、遵守未確認、完了勝率の分母を表示。機密文字列を意図的に入れた合成テストで不出力、改変プレビュー拒否、Chromium320/390で4鍵不変・外部通信0を再確認。
- RC57 R2 統合候補 `401c85f231ba6a8e9b84f0e34779e632e413ca39` を基点に、RC58 R2 proof の `episode-link-core.js` とテストを再利用。架空銘柄0000の登録済み合成計画→注文前一時試算→架空A/Bの約定・決済ID/CSVプレビュー→明示確認集計→結果の明示確認→ローカルJSON/コピー。外部未確認計画、実約定・実決済を連結しない。
- 部分：A残100株、費用後+4900円、B完了-4100円、全リンク+800円、完了損益-4100円、未リンク1。完了選択：A/B完了、-1300円、1勝1敗。固定合成fixture、JST決済日、費用残差照合、計画ID・版・約定ID・決済IDを分離。CSV数量・約定時刻真正性、計画遵守、MFE/MAE、手法成績、実際の収益改善は未証明。
- 登録・改訂、選択変更、タブ切替、非表示、折り畳みで承認破棄、集計/出力時点の期限再検証。同時に登録済み口座/設定4鍵と送信なしを実ブラウザ合成320/390で確認。iPhone実機・実データは未検証。公開main/Pagesは無変更。
- 次: 実SBI匿名サンプルを端末内で照合。利用者確認に基づく確定約定/決済IDと実数・時刻・費用の仕様をMuseと合わせるまで実計画への結果紐付けを禁止。入力負担削減と5画面再整理を優先。CI結果は確定後確認。

## RC57 R2 Ver.3 初期連携統合候補（CI結果確定・公開前）
- RC57 R2 code `23c6389728f3c61c0d8e7a4ad0ce1cbdde5128c2`、[CI 53128732084](https://github.com/primalscream75/trade-risk/actions/runs/53128732084) verify（164520167987）・mobile_smoke（164520168260）とも success。RC56 main/Pages保護。分析元暫定JSONの受信→厳格preview→明示登録→明示注文前転記（数量/口座は端末側で選択）、既存計算を流用、セッション記録を独立JSONとして書出し。JSONに口座/数量/予算/未知キー・重複キー拒否。外部未確認は真正性、価格鮮度、成立、実績未確認。実注文、自動送信、実保存4鍵変更なし。
- 独立Astra6.2設計・品質査読で rev1転記後rev2登録の旧値残留、価格の基準日時表示不足を検出→R2で同計画改訂時の一時欄解除、旧版再適用不可、新版は本人操作でのみ転記、データ基準/分析時点/期限・未検証を明示。実ブラウザChromium320/390で改訂/口座変更/期限失効/合成口座拒否、架空信用売の5,000円注文単体参考、登録済架空口座0件を保有なしと断定しない、4鍵不変、外部通信なしの実操作を確認。実iPhone未確認。既存一般保存の一時注文欄除外修正、現設定は保持。
- 実画（全て架空データ、実取引ではない）：[入口](evidence/rc57/plan-collapsed-390.png)、[暫定計画](evidence/rc57/plan-preview-390.png)、[参考計算](evidence/rc57/plan-pretrade-390.png)。UIは縦に長く、10秒/60秒実用目標・5画面再構成未達。
- [RC58 R2独立合成proof](https://github.com/primalscream75/trade-risk/blob/development/rc58-episode-link-proof/RC58-EPISODE-PROOF.md) commit ddf11539445def872a0d249bccecaba8977b67a5。実際RC57 demo registerとRC56照合済合成決済を明示リンク。部分決済+4,900（残100）を完了勝率に含めず、別口座同ID、完了−4,100、総リンク+800。追加決済−2,100後合計−1,300、1勝1敗。Astra6.2独立査読→旧版実行のsuperseded-mark・遵守未判定、short/JST日境界、同時刻順/過剰/二重決済・費用未照合等を拒否。Node合成合格、UI/PWA・実データ未統合。実SBI数量/時刻/ID/費用など確認が必要、実績含め自動結合なし。
- 次：合成一連計画→保有→逐次決済→分析元フィードバックの確認付き連携、アプリ5画面を簡素化。既存Driveに原本フォルダだけ確認、4口座の該当rawは見つからず、[匿名受入資料](VER3-INVENTORY.md)。Muse両アプリの実出力仕様との合意・実SBI・実iPhone、収益改善損失抑制は未検証。正式2.0・実運用合格とは扱わない。

## Ver.3 2027-01-01 19:47（最優先の新指示）
- RC56検証済候補・公開main/Pagesは変えない。従来の「実SBI資料が来るまで独立追加は行わない」は改訂。実SBI受入を最優先としながら、Muse/ChatGPTとの計画取込→注文前→保有→実績→出力の縦断スライスを合成で実装する。最新の[方針](PRODUCT-DIRECTION.md)、[棚卸・SBI受入](VER3-INVENTORY.md)、[暫定連携仕様案](EXCHANGE-CONTRACT-DRAFT.md)。仕様はMuseと照合するまで暫定。コード担当は独立RC57枝、実データや本番保存/外部送信なし。未実装と実機未検証を区別。

## 現行の独立統合試用候補：RC56（CI結果確定・公開前）
- ソース [RC56 `00c916235267c71354fea8737cd2089c475fb391`](https://github.com/primalscream75/trade-risk/commit/00c916235267c71354fea8737cd2089c475fb391)／[Actions 52961931945](https://github.com/primalscream75/trade-risk/actions/runs/52961931945): verify（job 163976620638）：success、mobile_smoke（job 163976621068）：success。静的・Nodeの既存全回帰、Chromium/WebKitの320・390幅で指定日−7,900円と全資料＋9,400円の分離、対象なしでコピー不可、週/月選択・5分期限・合成口座の保存不変と外部リクエストなしを含めて確認（実端末ではない）。RC55の口座別金額照合・PWAのオフライン更新保全も同じCIで回帰確認。
- 現用mainの確認時SHA `74e835d33129230a714ee59e4a78895e9c2036d9`。main/Pagesに変更なし。この記録枝はRC56と同じアプリファイルで、開発状況と試験目標の文書だけを更新。現在の改善は金額/期間の取り違え防止であり、実SBI様式・実iPhone・実操作時間・実際の損失防止／収益改善はすべて未検証。正式2.0ではない。
- **次の最優先は1件のみ**：SBI保有CSVの匿名・同意済みの列見本で、現物／信用買・売、数量・評価単価、時点、建単価・丸め、区分別時価総額の定義を照合し、実ファイルから差額の意味が判断できるか確かめる。原本や金額・識別子はGitHubへ送らず、匿名書式を得る前に実対応・登録や安全判定を有効化しない。追加の合成指標開発ではこの受入を代替できない。

## RC56 引継ぎ：分析期間を取り違えない決済レビュー（未公開）
- RC55 `a8a211e8bc6ac6282c8868011060b90c6233b3ee`：[Actions 52961316191](https://github.com/primalscream75/trade-risk/actions/runs/52961316191) verify・mobile_smoke成功。合成Chromium/WebKit 320／390pxで現物／信用別の評価額照合、口座選び直し・ファイル再読込で入力消去、外部送信なしなどを確認。実iPhoneではない。
- RC55までの決済レビューは表示用途を選んでも先頭の成績とコピーは常に全資料の損益。合成2日で＋17,300円、−7,900円の場合、2日目引け後が＋9,400円と見えていた。RC56は先に全資料を件数・費用・総額照合し、指定した取込終了日の当日／週の月曜から当日／月初から当日だけを集計・出力。全期間の＋9,400円はローカル上の照合用別欄。2日目の引け後は−7,900円、範囲外1件。範囲外明細の銘柄や金額はコピーしない。従来の長期傾向と省略件数は「取込全期間を比較」の明示選択で維持。
- 取込開始が週初・月初より遅ければ欠落区間を明示。選択当日の明細がなければ集計・コピーを保留し、「取引なし／損益0円」にしない。全資料の不正を先に拒否。指定日を今日と仮定せず、週・月は基準日まで。費用後の決済明細で、口座資産や手法自体の期待値ではない。
- 合成Nodeで月/週/日の分離、年またぎ、期間外不正、空期間、範囲外情報の不出力、全期間の従来集計・省略保持を確認。スマホ幅のブラウザ確認は当該枝CIに委譲。未確認：実SBI・実iPhone・実利益／損失回避・所要秒数。本人手動コピーのみで現用データ・公開main・配信スケジュールには変更なし。
- 次：匿名資料が利用可能なら損益・手数料の取扱い／対象期間の網羅性を正本と照合、実端末での選択→確認→コピーを測定。既存投資チャットに届ける内容の手動確認と、ユーザー承認を経た改善案の反映を維持。収益改善は未実証。

## RC55 開発確認（非公開・比較試用候補）
- 基準RC54 `65e6b281d8332a2ab53a2fd84dd32cf18b7cbdb8`。[CI 52938885986](https://github.com/primalscream75/trade-risk/actions/runs/52938885986) verify/mobile_smoke成功を確認。RC54までの手動取込・決済成績・用途別出力・分析記録は維持。
- 課題：合成CSVで取得単価と評価単価を逆にしても件数は全区分一致。RC55は区分別に「株数×評価単価」の原資料側合計（円・信用売は正の金額）を任意指定して差額を表示。同数のまま−5,000／＋10,000／＋6,000円となる列取り違いは金額不一致として保留し、書式を再利用しない。相殺される区分差・千分の1円の差・未入力（0ではない）・元行不正・照合不能も区別。口座の選び直し・新ファイルで元資料額、口座別件数、本人確認は持ち越さない。
- 現場での使い方：同時点で区分と定義が明記された原資料額があるときだけ入力。単位・評価の定義、取引費用／保証金・売建の符号・評価時点が合わない場合は空欄。金額一致も全件性・口座の真正性・適時性を証明しない。比べられない資料・同じ誤りを含む資料からは検出不可。現用データ登録・外部送信・ルール適用・発注は行わない。
- 合成Nodeで列反転・相殺・空欄と0・不正入力・書式への金額混入防止を確認。端末別比較はChromium/WebKitテストを独立枝CIで行う。実SBI項目・実iPhone・入力時間・損失回避／収益改善は未確認。実ユーザーの取引情報ではない。
- 次：同意済み匿名原資料がある場合だけ、口座別の集計定義・価格時刻・丸めを端末内で確認。注文前20秒／寄り前・引け前60秒は実機計測まで目標。公開main・Pagesに反映しない。既存の朝・場中・引け後・週月の配信を複製しない。

## RC54 引き継ぎ（2026-12-31 JST・候補、未公開）
- RC52 run 52938133895: verify、mobile_smoke成功。RC53 run 52938440081: verify成功、mobile_smoke検証中。
- RC54: 照合済み匿名CSVの同一見出し・順序に限り、列・区分ラベル・明細単位を明示再利用。口座、件数、確認、値は再利用しない。別ファイル、失敗、画面非表示・クリア時への対策。ブラウザ試験で匿名A/B、新しい口座の明示確認、ヘッダー違い保留を追加。ローカル全43 Nodeテストおよび静的266項目通過。CIブラウザ検証必要。
- FIELD-TRIAL-RC54.md に実用性・収益効果の採否基準を記録。同書式での列指定削減は仮説、iPhoneでのファイル切替や操作時間実測は未実証。次はSBI匿名ヘッダー・形式確認と既存保存の安全な差分導線、実データの同意済みローカル試用へ。実取引・収益効果未証明。main公開版は変更なし。

## RC53 引き継ぎ（2026-12-31 JST・候補、未公開）
- RC52親 219555963d13a902e62e69a51e2ef1bb19139b00 のローカル全43 Nodeテストと静的266項目を通過、GitHub run 52938133895 verify成功、mobile_smokeは執筆時検証中。
- 合成分析JSONの新規根拠追加 appendBasis: 既存記録・過去結果を保持、元ファイルを変更せず新しい1件を明示確認後に別保存。重複ID・上限・時間・ダイジェストを既存検証で拒否。件数表示、結果あり／なし、明確な対象選択、ファイル切替・入力変更時の候補再確認。複数根拠への別々の結果追記をテスト。ローカル全43 Nodeテスト、静的266項目通過。ブラウザCI待ち。
- 今後最優先: 本物を使用可能な匿名SBI CSVの書式／丸め／手数料／種別確認と既存4口座登録への差分プレビュー。RC51→実際の分析入力の真正性と期間の確認・匿名化・ユーザー許可・安全な履歴の接続。仮説と結果を別フィールドの事前記録と事後記録で保持し、先読みなしの検証を行う。合成試作の追加数を成果としない。公開mainは変更せず、実SBI・iPhone・収益効果は未検証。

## RC52 引き継ぎ（2026-12-31 JST・候補、未公開）
- RC51 commit 0a536d999c9d1bb9d188f2d60d3f0299d44612d4 の GitHub Actions run 52937498930: verify・mobile_smoke とも成功。実端末・SBI原本確認ではない。
- RC52: 匿名1口座の保有CSVを明示マップし現物／信用買／信用売の件数・評価額・取得建値・費用前損益を照合。価格時点不明。集約／明細IDの区別、重複全該当保留、入力変更時再確認。登録・送信・保存なし。32/39相当の320/390幅ブラウザ試験追加。ローカル全43 Nodeテスト成功、静的整合266項目成功。GitHub CIでブラウザ再確認が必要。
- 次工程: 実SBIの匿名CSV見出し・件数・金額書式の契約確認→取り込み候補の既存UIへの安全な引き渡し（再確認・重複・差分・保存ガード）、RC51の決済成績と分析ジャーナルの複数期間追記連携。分析の正本は既存ChatGPT投資プロジェクト、Drive共有ナレッジ。main変更なし、収益効果は未実証。不用意な公開・注文・API課金・個人情報送信は禁止。

更新: 2026-12-31（RC50独立ローカルファイル統合候補）
GitHubを技術記録の正本とし、無料の開発環境・合成データのみで検証する。実金融情報/認証情報は公開リポジトリに置かない。本アプリは損失予算・撤退条件等の意思決定補助であり、証券会社の発注許可・余力・維持率/追証の公式判定や銘柄推奨を行わない。自動売買なし。

## 引継ぎ開発 RC51（ChatGPT・2026-12-31）
- RC50合格済み親 3d78b59f358bfc422fda283a95500675837614a5 を保全。別枝で照合済み決済CSVから直接、成績・引け後/週/月のChatGPT向け出力を作成。明細件数と費用後合計、費用内訳の残差が一致した同一匿名口座のみ。費用後のみでは内訳null、二重控除なし。決済明細と往復取引・期待値を区別し、日次確定損益累積の低下額（口座DDではない）を明示。期間/銘柄の省略件数を表示。変更・画面離脱・5分期限でコピーを無効化、外部自動送信・既存4鍵の変更なし。
- Node新コア・静的整合258・旧CSV回帰：ローカル合格。ローカルChromium起動は実行ファイル不在で不可。GitHub統合CIは別途確認。実SBI形式・全件性・実iPhone・実収益改善は未検証。公開main/Pages変更なし。
- 次：保有明細CSVプレビュー（決済CSVから独立）、実SBI匿名列確認に向けた受入導線、分析journal追記。利用可能な範囲で継続。

## 最新の基準版と候補（最初に参照）
- **次の高価値工程候補**：①保有明細CSVの合成・匿名列と件数/現物信用区分の照合プレビュー（決済CSVと区別、実SBI形式は未確認）、②既存合成journalへの新しい分析basis追記（既存根拠/結果不変、同一IDの別ファイル自動merge禁止）、③元資料の費用/件数/残差照合が成立した取引明細を明示選択で定量・週月ChatGPT出力に接続（実績真正性・全件性が未確認なら実収益未証明）。利用枠・戦国覇道最優先方針を維持。
- **RC50独立統合候補** `development/rc50-integrated-local-workflows`。共通親RC47-R2確定から分離した、合格済RC49-R2 docs確定 `208af4e0fce62a3291d0756534a3e43cbb1ab9b6`をベースにRC48-R2 docs確定 `028663dce4943c3992107337c3cf7451c4d69f94`の手動合成journal UI/2 scripts/2 tests/既存feedback選択テスト/設計を融合。RC49決済合成CSV列選択・残差preview核心は変更しない。HTML各details挿入・版、58資産PWA、両機能CI、README/STATUSを統合確認。app `21d16905805c212083bc8071c2a08bd8ae1f237d`、[統合CI52908335400](https://github.com/primalscream75/trade-risk/actions/runs/52908335400) verify163799461241/mobile163799461053双方success。254静的整合/Node/旧全回帰、58資産PWA整合更新/失敗保全/offline、Chromium/WebKit 320/390の合成決済CSV・合成記録の実download/再読込/差分preview/本人確認/A-B分離/改変拒否/読込競合、ChatGPT用途別出力/期限・4鍵不変・外部通信0を実ログ直接確認。[合成UI画像](https://github.com/primalscream75/trade-risk/actions/runs/52908335400/artifacts/18306881381)（16,630,340B、2027-03-31期限）。docs確定枝 `development/rc50-integrated-local-workflows-verified`。限定統合試用候補、正式Ver2.0ではない。実iPhoneの端末保存/読込・実SBI形式・実口座・操作時間・実収益性は未検証。旧公開main HEAD `74e835d33129230a714ee59e4a78895e9c2036d9`不変。実SBI形式未確認、合成/匿名、journal合成専用、手動ローカルのみ、実取引や無断適用なし。既存4鍵・公開main/Pagesは維持。
- **RC48独立候補** `development/rc48-manual-analysis-journal`（RC47-R2確定親）：GuardedStorage/BackupCore契約を調査し、既存4鍵を変更せず独立JSON合成記録の明示確認→端末ダウンロード・ファイル選択→未承認preview・別の現在確認→結果追記の別ファイル保存を実装。source入力ID/hash・時点、当時basis digest、結果event chain/時系列/ID重複/変更・外部のverified/applied/承認自称を拒否。合成口座は実登録と無関係、事後再構成の合成で実収益性未実証。Node往復・重複ID/キー・basis/event改変・時系列・元判断保持・合成未適用PASS。独立査読：R1のA結果欄がBファイルへ残る重大な取り違え反例をR2で修正。ファイル/記録/新規/離脱変更で結果・改善欄と追記案・確認を消去、追記対象ID/分析時刻・具体的差分の事前preview→現在別チェック→保存、入力編集・選択変更で再確認。合成A/B競合テスト追加。ファイル同士の最新性/真正性・分岐防止は未保証、自動マージなし。app `c43930b346f0cc52792401dc5184b85704f91415` [CI52907539092](https://github.com/primalscream75/trade-risk/actions/runs/52907539092) verify163796846471/mobile163796846856双方success。ログ直接：56資産PWA整合／旧全回帰、Chromium/WebKit 320/390で実download/再読込・本人確認付き具体的追記preview/別ファイル保存・A/B入力持越し拒否・当時basis不変・改変拒否・遅読込競合／4鍵不変・外部0。合成PNG [artifact](https://github.com/primalscream75/trade-risk/actions/runs/52907539092/artifacts/18305833966)（2027-03-31期限）。docs確定枝 `development/rc48-manual-analysis-journal-verified`。R1 CI両成功だが査読の取り違え反例によりHOLD。実iPhoneの端末保存/読込、実データ、実収益未確認。記録ファイルの最新性/真正性を保証しない。公開main/Pages不変。[ANALYSIS-JOURNAL-DESIGN.md](ANALYSIS-JOURNAL-DESIGN.md)。
- **RC49-R2独立候補（RC47-R2親・RC48とは別）** `development/rc49-local-settlement-import-r2`：決済CSVの端末内読取・列明示指定、匿名固定口座、費用後と費用内訳別の分離・明細/元資料件数/費用後合計残差をプレビュー。SBI形式未確認、合成/匿名のみ、全件性未確認、保存・外部送信・発注なし。Node合成合格（費用後二重控除回避、各行残差/重複/欠落/期間/文字コード）。独立査読R2：初期口座未選択、本人明示選択後ファイル可・チェックの口座明示、口座/画面/詳細/ページ離脱で消去、合成/匿名別ラベル、端末JST現在日より未来を保留（固定clock Node合格）。R1 app 9bd483e1f40b8b4d8b10fecef78aeb3360f3336f を別枝で保全。app `6c00f8bbb605cd0633086ad292928150f0f71216`、[CI52907819413](https://github.com/primalscream75/trade-risk/actions/runs/52907819413) verify163797773357/mobile163797773035双方success。246静的整合＋Node/従来回帰、56資産PWA整合更新/失敗保全/offline。Chromium/WebKit 320/390：選択口座チェック、合成例9,400円、未来日保留、別口座・タブ離脱で候補破棄、ローカルCSV読取・明示列マッピング未選択、UTF8 BOM不一致保留、4鍵不変・外部通信0。 [合成画面artifact](https://github.com/primalscream75/trade-risk/actions/runs/52907819413/artifacts/18305693094)（14,970,416B、SHA256 b3b0aeea394e359041015bdb90fcb0831141cd7051b0dadaf927ed9210e3f550、2027-03-31期限、local-settlement-import-{chromium,webkit}-{320,390}.png）。実iPhone・実SBI形式・実収益性は未検証。公開main/Pages維持。docs確定枝 `development/rc49-local-settlement-import-verified`。 設計 [LOCAL-SETTLEMENT-IMPORT.md](LOCAL-SETTLEMENT-IMPORT.md)。入力自動化35%に対応。RC48分析journalとは独立、公開main/Pagesは変更しない。
- **RC47独立候補** `development/rc47-analysis-feedback-draft`：RC46-R2検証済みを親に、14:05の朝7:30/8:30・場中12:00・引け後16:00の既存配信を維持し、旧14:30独立配信停止中は本人手動生成。個別・週/月も既存投資プロジェクトへの用途別固定依頼文を既存JSON/文章/CSVへ追加。分析日時・元データ・仮説/条件/当時根拠/結果/妥当性/改善案/次検証の合成記録を、現用データを参照せず保存・適用なしのpreviewに限定。新規配信なし。Nodeで全用途・合成未適用PASS。独立査読重大漏洩/捏造なし、次の実保存では外部のreviewedByUser/verified/applied等自己申告を現在の承認にしない。元データ時点/判断根拠固定・結果追記、合成口座と登録口座の区別を必須とする。app `e6fcb5a354f4ab3e19933f122516bee0031c7937`、[CI52906465490](https://github.com/primalscream75/trade-risk/actions/runs/52906465490) verify163793362981/mobile163793362706 success、54資産PWA/旧全回帰、Chromium/WebKit 320/390で用途別依頼/合成フィードバック表示のテスト追加、CSV/期限/ローカル名非copy/外部0・4鍵不変を実ログ確認。[合成PNG](https://github.com/primalscream75/trade-risk/actions/runs/52906465490/artifacts/18306017948)。docs確定枝 `development/rc47-analysis-feedback-draft-verified`。合成FB未保存、実iPhone・実口座・実収益性未検証。[ANALYSIS-FEEDBACK-PLAN.md](ANALYSIS-FEEDBACK-PLAN.md)。実SBI履歴、実注文計画の保存・照合、本人確認付き取込/ルール適用、収益実証は未実装。公開main/Pages維持。
- **RC46限定試作** `development/rc46-local-csv-export` は合格済RC45-verifiedを親に、端末内の口座名表示による選択識別、出力は匿名のまま、用途別型付きCSV（数式風文字列の保護、注入防止は非保証）、口座別鮮度/未収録内訳を追加。独立査読を反映し、R2で生成時刻＋5分での再生成要求、時計逆行拒否、CSV原文保持/Excel再保存での先頭ゼロ・時刻型変換の注意、明示copyはコア原文。Node全6用途の復元/保護・別口座非漏洩・危険切捨て・期限境界の反例PASS。app `19d2f14b1040b025323ac67f2c63466682d88667`、[CI52905866239](https://github.com/primalscream75/trade-risk/actions/runs/52905866239) verify163791404877/mobile163791404495双方success。ログ直接確認：54資産PWA整合更新/失敗保全/offline/旧全回帰、Chromium/WebKit 320/390でローカル名非コピー、CSV原文copy、期限切れ拒否、口座切替/変更消去、4鍵不変・外部0。合成PNG [artifact](https://github.com/primalscream75/trade-risk/actions/runs/52905866239/artifacts/18305831829)（2027-03-31期限）。docs確定枝 `development/rc46-local-csv-export-verified`。実iPhone・実SBI・実収益性未確認。公開main/Pagesは維持。設計 [CHATGPT-EXPORT.md](CHATGPT-EXPORT.md)。
- **次工程の安全な取込仕様**：[SBI-CSV-IMPORT-PLAN.md](SBI-CSV-IMPORT-PLAN.md)（実SBIフォーマット未照合、合成投入・未保存プレビュー・4口座隔離の設計のみ）。必要な匿名ヘッダ、実価格時点/全件性/費用の確認を得てから実取込を実装。
- **RC45統合候補** `development/rc45-integrated-export`。RC43-verified docs `061ddcc76dc9dd17aaafde2e961c129896ef03b6`を親に、RC44-R2合格済みの用途別連携4ファイル＋HTMLナビ/section/script、PWA資産、CI、文書を融合。合成定量比較を維持し、AI定性分析は既存投資projectで実施。app `4dabbeda1faf9ede5eee26da771fa4120b9dbd7d`、[統合CI52904641595](https://github.com/primalscream75/trade-risk/actions/runs/52904641595) verify163787406797/mobile163787407223双方success。実ログで旧公開1.33.0→54資産PWAの整合更新、失敗時保全、保存4鍵、旧全回帰、Chromium/WebKit 320/390の合成決済/収益比較/ChatGPT連携、明示copy/切替無効化・外部通信0を直接確認。[合成UI画像](https://github.com/primalscream75/trade-risk/actions/runs/52904641595/artifacts/18305696171)（2027-03-31期限）。docs-only確定枝 `development/rc45-integrated-export-verified`。限定試用候補（実iPhone・実SBI・操作時間・収益性未検証）、正式Ver2.0ではない。公開main/Pages不変（main 74e835d33129230a714ee59e4a78895e9c2036d9）。
- **RC44-R2連携の元候補** `development/rc44-chatgpt-export` app `2ef8cddae6896f682d33715c83314ed8e25f7392`。[CI52904165053](https://github.com/primalscream75/trade-risk/actions/runs/52904165053) verify163785842451/mobile163785842041 success。6用途（朝戦略/場中/個別/引け後/週/月）、匿名口座の明示選択、生成・確認後のみコピー、JSON/文章、未確認/鮮度/欠落を明示。独立査読の51件末尾損切到達反例は危険優先・未収録内訳、口座ID検証は既存Portfolioと一致、自由名称は未信頼/注入防御非保証。実ブラウザChromium/WebKit 320/390、copy拒否、合成登録口座切替・変更無効化、明示copyのみ、外部通信0、保存4鍵不変、52資産PWA更新/旧回帰PASS。合成PNG [artifact](https://github.com/primalscream75/trade-risk/actions/runs/52904165053/artifacts/18304563806)。実iPhone、実口座、収益改善・操作時間は未検証。週/月の成績は不明のまま。CSV/実SBI匿名列の照合、本人確認付き計画取り込み、入力自動化が残課題。次工程は端末内でのみ口座名を選択欄に表示し誤選択を減らす、出力は匿名のまま。ユーザーの現用実データでの確認・送信は未実施。[CHATGPT-EXPORT.md](CHATGPT-EXPORT.md)。
- **最優先改訂 13:43**：アプリは記録・リスク計算・定量検証。既存ChatGPT投資projectが市場/ニュース/銘柄/戦略・原因分析/ルール改善を担当し、重複AI機能禁止。目的別の最小データ抽出→本人操作でコピー（朝戦略・場中・個別銘柄・引け後・週/月成績）、時刻・確認状況・欠落を含むJSON/テキスト/CSV、将来の本人確認後のみ計画取込を最優先。個人金融情報の外部自動送信なし。データ取得/入力自動化35%、定量25%、連携20%、UI15%、保守5%。
- **RC43限定開発試作**：development/rc43-opportunity-replay、RC42-R2資料確定版から分離。合成18候補を固定6ルールで訓練/検証期間別、同一資金・同時保有なし、観測後の次約定可能価格、明示手数料・信用費用・滑り、観測資金曲線DD、見送りの事後仮定損益/回避損失を比較。Node新コアの固定期待値・異常入力・前後観測・純益/資金制約等PASS。[CI52903696825](https://github.com/primalscream75/trade-risk/actions/runs/52903696825) verify163784294568/mobile163784294300双方success、Node230静的・旧全回帰・52資産PWA更新・Chromium/WebKit 320/390の新画面／後続約定／見送り／期間分離／外部通信0・4鍵不変を直接ログ確認。合成PNG4枚[artifact](https://github.com/primalscream75/trade-risk/actions/runs/52903696825/artifacts/18303648879)（2027-03-31期限）。app SHA `d263b9d8878a7fd6dc2e7634263f4fd9be409ec6`、docs-only最新 `development/rc43-opportunity-replay-verified`。独立Astra6.2査読で固定例の重大バグなし。100株売り1000→3000の別合成試験は初期11万円でも費用0の損失20万円・終資産-9万円・観測DD181.08%（ピーク111000円から）。建代金の資本制約は損失上限ではなく、追証・強制決済は未再現。見送りは時点資金に依存する事後反実仮想、因果的損益ではない。実市場/実取引・効果・人の操作性は未評価、正式2.0にしない。設計 [OPPORTUNITY-REPLAY.md](OPPORTUNITY-REPLAY.md)。
- **次工程**：新たなAI判定や市場分析を実装せず、既存保存データ形式と確認時刻・欠落/網羅性を調査。匿名合成で用途毎の最小出力試作を、ローカルJSON/テキストと明示コピー確認のみに限定する。RC43は区切りのため保全、これ以上の拡張は連携より後回し。実SBIの匿名列定義・費用残差照合ゲートを維持。
- 独立査読：空引用符1行の欠落保持修正を妥当と確認。実SBIの損益が費用控除済みならgrossへの転記で二重控除する危険がある。元明細の項目定義・粗損益／費用／決済損益の照合・残差比較が不能なら実取込保留。今回の合成専用範囲に実SBI対応を認めず、追加実取引・外部転送なし。自己評価：計算と隔離の検証は合格、実収益性・日常操作性・全件性は未評価。
- **新規開発試作**：`development/rc42-settlement-review`。RC41-R2を親とする。匿名・合成の決済明細分析を追加、既存main/Pages・現用保存口座に変更なし。R2で空の引用符1行を明示的な不正明細として数えるよう厳格化（単なる空行は無視）。純粋コアNode検証PASS（8件・口座別重複、欠落費用、厳密円整数、引用符、範囲境界等）、[CI 52902706292](https://github.com/primalscream75/trade-risk/actions/runs/52902706292) verify163781058785／mobile163781059255双方success。旧発注・保存・4口座・期間・縮小・履歴回帰、旧公開版からの50資産PWA更新・オフライン保護、実Chromium/WebKit 320/390の新画面と保存4鍵不変／無外部通信を直接ログ確認。新規UI合成PNGは[CI artifact](https://github.com/primalscream75/trade-risk/actions/runs/52902706292/artifacts/18304132033)に保存（2027-03-31まで、実iPhoneではない）。アプリSHA `689cccfdf8886b61bfcbfbe9a2fb21e5a40a88b3`、docs-only最新 `development/rc42-settlement-review-r2`。正式採用・実機・実口座・収益改善の証明は未達。詳細 [SETTLEMENT-REVIEW.md](SETTLEMENT-REVIEW.md)。
- **次の工程**：匿名SBI決済明細列の定義／目視照合、時系列のプラン/決済対応と複数条件の費用・時点を分離した比較シミュレーション設計。以前のRC41-R2既存基盤を壊さない。
- **公開版**: 1.33.0 RC1、main `74e835d33129230a714ee59e4a78895e9c2036d9`（不変）。Pages・現用端末データに変更なし。
- **開発の最新安定候補**: 1.33.1 RC41-R2、app `ca9824d5720b708d33614d8be38bedb355798556`、test-only `8b5d30cdfc9a0ec15deb01ac1690dc8abf61a077`、[development/rc41-backup-candidate-identity-r2](https://github.com/primalscream75/trade-risk/tree/development/rc41-backup-candidate-identity-r2)。復元ファイル取り違えを防止する局所候補採用、未公開・正式2.0未認定。独立コード審査で重大欠陥なし、[CI 52246917632](https://github.com/primalscream75/trade-risk/actions/runs/52246917632) verify/mobile双方success。Chromium/WebKit320/390、PWA48資産、実2タブで実ロック待機・復元候補/4鍵保持、期間/縮小/撤退履歴両engine通過。旧CI失敗はrawのみ待つprecommit競合を特定、確定までの厳密テスト・旧assert維持。本体/公開main/Pages変更なし。実SBI CSV、iPhone操作実測・受入は未達。下記RC41 HOLDは当時CI待ちであった記録。
- **直前の保全基準**: 1.33.1 RC40、app/test `f87c36bd832a9b68b2b76a8dd46f06acd4b442fb`、凍結記録 `a09ffedb3c0b26ba6bddcc384d89b15c1770bbdd`、[development/rc40-compact-risk-coverage](https://github.com/primalscream75/trade-risk/tree/development/rc40-compact-risk-coverage)。未公開・正式2.0未認定。下記履歴のRC25等は当時の記録で現行候補ではない。
- 独立審査合格（Astra 6.3利用不可、利用可能なモデルによる別担当審査）。[最終専用CI 52100587025](https://github.com/primalscream75/trade-risk/actions/runs/52100587025) verify/mobile両成功：Node/静的214、Chromium・WebKitの320/390実ブラウザ、旧版→RC40の48資産PWA更新・通信断/offline・復元/複数タブ競合/rollback/期間/縮小/撤退履歴。旧assert弱体化なし。
- [合成大量QA](https://github.com/primalscream75/trade-risk/tree/qa/rc39-bulk-ledger) 833d44ae…：4口座、40/200/500件、独立算術、買売・複数テーマ・10/20%逆行・撤退/期間・欠落重複/口座孤児・既知警告維持。[RC39→RC40実画比較・合成PNG](https://github.com/primalscream75/trade-risk/tree/qa/rc40-bulk-mobile) 197ba5bb…：200/500明細、54/114警告の全件一致、最優先38/98件・4口座・残36/96件。390×844で異口座重大警告2行、注文口座欄が初期viewport内。500件のNode集計中央値19.26〜21.69ms、実Chrome起動271.8ms/詳細202.7msはクラウド機械測定のみ（速度改善・人間操作秒数・本物の資産性能を意味しない）。
- [実機受入資料・計17項目](https://github.com/primalscream75/trade-risk/tree/acceptance/rc28-device-kit) 69ab2258…：RC40追随。合成人工4口座＋別HTTPS originの本人専用試用を検討するが開設/公開未承認。全17実機項目未実施。

## 12/28 RC41復元対象候補の固定試作（HOLD、RC40安定候補は保全）
- 独立監査でRC40の実handler `backup.js` を合成File/DOM/GuardedStorageと同一BackupCore依存モジュールで実行。1口座1建玉の旧ファイル100株を非同期読込中に同件数の新ファイル300株へ選び直すと旧100株を書き出し、復元成功/再読込を報告することを再現（A→B→Aも旧結果）。実端末または実ブラウザで旧欠陥を再現したとはしない。
- RC41 `development/rc41-backup-candidate-identity` はRC40 docs `45985e3e615bebc4a2132b9e2beb0457aa8bec24` から分離。実装/試験SHA `ca9824d5720b708d33614d8be38bedb355798556`。ファイル選択generationと同一File、復元owner/busyを読込前から保持、選択変更/確認後/実排他ロック内のprepare前後で照合。ファイル名・UTC作成日時（未確認なら不明）を確認文に出す。古い候補は復元せず、キャンセル/読込失敗/通常rollback後は再選択可。PWA cache版とUI・README合わせ、既存資産数不変。
- 合成in-memory検証：実RC40 handlerで旧誤復元、実RC41 handlerと実BackupCore依存10modules（DOM/GuardedStorage/lockはmock）で読込中A→B/A→B→A、silent File identity変化、confirm再入、重複click、取消、mock rollback、lock待機中変更、正常B再試行/読込例外後復帰、4 raw/revisionキー不変を合格。新規 `test-backup-candidate.js` を既存検証リストへ追加。既存 `test-two-tab-storage.cjs` の全旧assertを維持したうえで、実ブラウザのFile.text保留・選択変更（A→B→A）・実Web Locks待機・取消・重複clickの4キーとメモリ保全試験を追記。こちらの実ブラウザ結果・独立再審査はまだ未確認。
- CI専用枝 `ci/verify-rc41-backup-candidate` のtrigger `ae5a39d68a9b31e2e96bb7443b801e03a62724d7` はapp/test同一、workflowのpush対象のみ追加。[CI 52139188995](https://github.com/primalscream75/trade-risk/actions/runs/52139188995) verify job161223868049 success、直接ログで新規backup candidateテストPASS・静的214件PASS。mobile job161223868246はfailure。直接ログではChromium/WebKit 320/390、48資産PWA、両engineの2タブ（新規復元候補固定/実lock/4鍵保全含む）、期間・縮小、Chromium撤退履歴が成功。最後のWebKit撤退履歴のみ `test-stop-history-browser.cjs:18` で `/緩和/` 表示期待に対し空文字。実環境のSBI/iPhone、正式2.0、公開/採用は未認定。main/Pages/本番データには一切操作なし。

### RC41-R2 試験同期修正（HOLD）
- 原因: `GuardedStorage.write` はraw/revision更新→非同期IndexedDB fence advance→確定結果返却。portfolioの確定メモリ・履歴notice更新は結果待機後。旧試験はrawの履歴数だけ待って即noticeを読むため、WebKitで正当なprecommit窓を拾った。失敗1回の根拠はCI52139188995の直接ログ、同じ表示が後から出ることはR2実試験で確認待ち。本体を先走って変更しない。
- R2 `development/rc41-backup-candidate-identity-r2` は旧RC41 docs `1bf93f3146e33d22a3a23c82a607a822fe60075c` 基準、本体・候補固定テスト完全同一、修正試験SHA `8b5d30cdfc9a0ec15deb01ac1690dc8abf61a077`。初回実保存のStorageFence.advanceを試験側だけ明示保留し、raw履歴1、確定snapshot履歴0、notice空、busyを断言。その後実fenceを解放し、busy解除とraw/確定snapshot両数一致を待って旧 `/緩和/` と元の口座/撤退履歴/rollback/4鍵/復元拒否/削除/異常raw遮断全assertを維持。削除後も確定snapshot待ち。構文確認済み、後記CIで両engine実行合格。
- CI専用枝 `ci/verify-rc41-backup-candidate-r2` trigger `af60399aa898894031f396fa68591323de32d299` はpush対象のみ追加。一度だけ起動した [CI 52246917632](https://github.com/primalscream75/trade-risk/actions/runs/52246917632) verify job161568999217/mobile job161568999696両success。直接ログで新規候補固定テスト・静的214、Chromium/WebKit寄前+320/390、旧→RC41 48資産PWA、二タブの候補固定/実lock/4鍵、期間、縮小320/390、撤退履歴（両engine）すべてPASS。旧失敗個所は確定fenceを実処理で保留/解放した試験で元assert維持のまま合格。RC40安定候補と旧RC41失敗証拠は保全。正式公開・main/Pages変更なし。

## 12/27 集中開発指示の消化状況（暫定）
「合格」は候補コードと合成/実ブラウザ試験に限る。「部分」は機能/調査は存在するが日常運用の成立未確認、「未確認」は証拠不足で加点しない。

|指示|現状|証拠・残課題|
|---|---|---|
|1. 集中開発・独立管理|実施|戦国覇道最優先の並行開発として株トレード防衛の候補枝、仕様、QA、成果/進捗を独立管理。RC29以降は誤安心排除→優先ダッシュボード→保有中/取込→仮定比較→数値精度/時点→大量実UIまで複数工程を連続実施、利用枠を目的化せず日常実用性を優先。|
|2. 誤安心排除・鮮度/欠落|候補合格・実市場未確認|RC29〜31で未登録・不正/重複・別口座混同・信用照合・鮮度を共通化、既知超過/突破を保持。RC30はJST予定区分/休業/15:25以降、同一区分5分を目安にするが現在値・遅延なしは認定しない。RC37の数値精度/旧復元、RC38価格確認時点の拘束・復帰失効も合格。公式SBI同時値は未確認。|
|3. 起動時4口座リスク一覧|候補合格|RC29/30/31/40：登録総額/信用時価/テーマ/撤退接近・突破/逆行/日週予算/確認不足。最優先件数・口座数・未表示数と同順位別口座代表、全警告は展開可。大量114件で日常1分の理解/一覧長は実人評価待ち。|
|4. トレード憲法の実用化|部分|過大・撤退条件/不利変更・ナンピン追加損失・テーマ/日週予算・持越しイベントを手動確認・警告、既存仮定比較を統合（RC33/36/39等）。注文を制御せず、全体の人間によるルール遵守/実運用効果は未評価。|
|5. データ入力・連携|部分／最大の未達|RC32/34A/35で資料口座固定・古い候補・重複明細/未知ブロック/不正値の保存阻止、RC38の一括手動価格は時点明示必須。SBI公式PC信用建玉一覧CSVの存在確認のみ、実形式/全件scope/許諾不明。TradingView自動feed/データ流用は規約上許可未確認、J-Quants無料は遅延上不適。画像OCRは外部依存の安全審査未完了で停止、ローカル文字貼付/端末Live Textは候補（実iPhone未評価）。自動株価/CSV完全対応を完成と主張しない。|
|6. 保有・引け前|候補合格・実利用未確認|RC31/39：確認優先順位、口座価格/縮小/撤退履歴への導線、本人イベント一時確認。売買別逆行・撤退・既存持越し/仮定計算、登録銘柄scope日/復帰/変更で失効、実保有全件/公式イベント・持越し安全を認定しない。|
|7. iPhone操作の簡素化|部分|320/390実ブラウザ、選択式・重大表示/画面遷移・4鍵保全、RC35の全件保留画面短縮、RC40優先表示改善。人間の注文前20秒、寄り前/引け前60秒、iOS native/SBI同時利用は未測定。|
|8. 合成・異常系検証|候補合格|前記CIと大量QA：4口座/信用買売・半導体重複テーマ・ストレス・損失/撤退・古価格/誤認/欠落/重複、通信断/PWA/複数タブ/復元。同じテストを意味なく繰り返さない。実SBI原資料・端末OCR認識率未確認。|
|9. 自律開発・独立評価|実施|候補枝で設計→実装→独立反例レビュー→再修正→実ブラウザ/CI→凍結、重大機能の品質審査を分離。戦国覇道優先・案件独立。新根拠なしの機能/CI反復を停止し、再開地点保全。|
|10. GitHub成果・報告／Ver2.0個人用正式版|記録実施・正式版未達|ソース/変更履歴、QA比較画像・測定、受入手順を独立枝に蓄積。全候補にわたりmain/Pages変更なし、実口座・認証・資産・注文・外部送信なし。公開/正式採用未承認。12/27時点の利用者/司令室の暫定55/100を起点とし、今回の候補実装・機械試験だけで確定点数を付け直さない。実用性・操作性・信頼性は実人の受入で確認する。|

## 次の最小有用工程・再開条件
1. SBI信用建玉CSVの列名と完全架空の1〜2行、個別/一括・フィルタ・価格観測時点の意味を本人から取得できれば、許諾範囲でローカルreaderを合成試験する。実口座・実銘柄・実資産・認証は不要。現形式不明のまま実SBI対応を称さない。
2. 現用PWAと別HTTPS originの合成専用・本人限定プレビュー方法を承認後に、一度だけ初見1分レビューから段階実機試験へ（既存17項目、3回の同条件測定、入力準備時間と確認時間を分離）。外部hosting/有料契約・本番更新は未承認。現用端末データを消さない。
3. RC40を安定開発候補として保全し、新実機/資料/重大欠陥の根拠がない限り重複実装しない。重要な進展のみ報告し、現行本番を無断更新しない。

以下は過去の開発履歴（当時の版・未確認記述を含む）。現行判断は上記最新要約および末尾の候補凍結記録を優先する。ソース/README、PRODUCT-BRIEF、PRODUCT-DIRECTION、PRODUCT-REVIEW、RELEASE-CHECKLIST、FIELD-TESTの確認履歴も継続的に参照する。

## 最優先CI：既修正・確認済み
- 旧CI [47541706238](https://github.com/primalscream75/trade-risk/actions/runs/47541706238): verify成功、mobile_smoke失敗。Chromium 390、WebKit 390、Chromium 320通過、WebKit320のテスト204行目で page.evaluate: Execution context was destroyed, most likely because of a navigation。バックアップ復元または全消去の reload 前後に旧documentのコンテキストを読む競合により発生。
- 最新commit 74e835d はクリック前に main frame の framenavigated イベント待機を登録、clickと並行待ち、新documentのloadを待った後に保存内容を検証する。同じ復元・削除のデータ断言を維持しテスト弱体化なし。
- [CI 47614487338](https://github.com/primalscream75/trade-risk/actions/runs/47614487338): verify/ mobile_smoke成功、ジョブログのChromium 390・WebKit390・Chromium320・WebKit320の4通過を確認。[Pages 47614486466](https://github.com/primalscream75/trade-risk/actions/runs/47614486466): 成功。
- 旧失敗は最新mainで解消済みのため同じ修正を繰り返さない。

## 今回の安全性修正候補
合成例で再現：保証金画面の信用建代金50万円が記録されているにもかかわらず、その口座の信用建玉が欠損し現物建玉だけ残った場合、現物注文の結果が「入力上は損失予算内」になり、株数上限提案が許可されていた。credit.length===0 で照合分岐に入らず欠損を見落としていた。
- 正の登録信用建代金、または信用建玉の過去の照合件数/建代金がある口座で登録信用建玉が0件なら、口座・テーマ予算は未確認。「信用建玉が未登録です。SBIと照合してください」を表示。
- 不完全口座の株数調整・上限提案を停止。既知予算超過の警告は維持。信用建代金0、証拠なしの現物口座の既存機能は維持。他口座データの混入なし。単体計算は口座不要のまま利用できる。
- 既存Browser smokeの全4幅へ欠落例を追加（既存アサーション削除なし）。Service Worker cache名とREADME/画面版表記も候補版へ更新。
- 現時点の確認: 旧版合成例の誤った予算内判定を再現。候補の core risk regression 59 assertions、static integrity 160 assertions 合格。Chromium 390/320の新ケースも通過（下記）。候補WebKit両幅は未確認。
- 既存ローカル合成回帰26ファイルは基準版全通過。候補についても全ファイル再検証済み（下記）。

## 実装済み（現行RCの機能、実機品質は別）
- 口座なしの単体注文、買い/売り/現物、7%・8%撤退幅、任意の許容損失と通常/急落上限。
- 4口座別の損失予算、テーマ重複防止と複数テーマ各全額計上、同一テーマ集中、登録建玉との口座合算。
- 保有データ欠損・古い価格・欠落/突破した撤退価格・未分類・ロット重複は確定判定しない。信用明細の件数/建代金の手動照合、仮定維持率。
- SBI画像の限定OCR、候補の照合と未認識警告、価格一覧の手動更新、銘柄コードのみの依頼文コピー。リアルタイムの自動取得ではない。
- 仮定ギャップ損失、複数株数縮小シナリオ、端末ローカルデータ、バックアップ/復元・全消去二重確認、PWA一貫キャッシュ。

## 未解決・リリース保留
- 1.33.1候補のWebKit 320/390、実配信CDN/Safari/iPhone。Chromium 390/320のRC1通常操作、合成復元、消去、オフライン計算は通過。RC2も全26 Node試験、構文、Chromium 390/320を再実施して合格。CI相当のWebKit環境を利用して検証。
- iPhone実機の60秒注文前、20秒単体、60秒口座更新は目標のみ、未測定・未達判定。実際のSBI画像の誤読/欠落/重複/補完率、同時点定義での維持率・保証金照合、バックアップ実機復元も未実施。2.0正式版は日常品質・独立レビュー確認後。
- 現物のみ登録された口座の保有全件性、信用建玉なしの明示的ゼロ確認は今回の既知矛盾検出と別問題。全件性を自動保証しない。
- 無料かつ規約・認証・鮮度に適合したデータ取得経路を検証前に接続しない。実口座、APIキー、資産、注文情報は公開GitHubに保存しない。

## 次の作業（重要な機能2件の実装ごと/重大問題時に独立レビュー）
1. 候補の回帰・タッチ端末模擬・PWA更新/復元、4口座分離、買売、OCRの欠落・重複、SBI率照合を実施。結果と差分をレビュー。端末検証は別枠。
2. S優先: 合法・無料の価格取得/口座更新（鮮度明示）、注文前ダッシュボード再整理。日別・週別・口座別・テーマ別の損失予算（実現損失と想定損失の区分）、撤退価格の警告/履歴、保有・追加縮小試算。既存同等機能の検証→不足だけを実装。
3. A優先: リスクリワード、ナンピン/イベント/ギャップ/トレード憲法、TradingView連携、ストレス試算。B優先: 履歴、週月レポート、長期資金の防衛。追加機能を目的化せず個人情報・外部通信を最小限。
4. ユーザー確認が必要: 実機SBI画面に依存する本物の照合、実端末計測、公開/商用化、有料契約。合成データで進められる作業は自律継続。

再開方法: 最新main SHAを確認し、同一SHAなら候補差分を適用。SHA更新時は差分の競合と仕様レビュー。全回帰では `for f in test-*.js; do node "$f" || exit 1; done`。CI相当は .github/workflows/verify.yml の Playwright 1.56.1・Chromium/WebKitを使用。実装候補の全CI合格までは正式版/公開済みと呼ばない。

- 候補版：全26 Node回帰ファイル、構文、追加59 pretrade/160静的テストの合格をローカルで再確認。

- 候補版：既設 Chrome Headless Shell / Playwrightで Chromium 390px・320px、既存操作＋今回の欠落ケース＋復元・消去・オフライン計算を通過。ローカル専用ランナーはエンジンのパス、WebKit呼び出し省略、スクリーンショット停止のみを変更し、Chromiumの断言は維持した。CIソースの4組試験は変更せず。候補WebKit・実iPhone・SBI実画面・旧キャッシュからの更新は未確認。

## 2026-12-26 RC2: 更新時の旧新キャッシュ混在対策

- HTTP Cache-Control:max-age=600 を付けたローカル同一オリジンで、公開基準1.33.0を実際にService Worker登録→候補1.33.1 RC1にサーバ側切替→更新。既存の cache.addAll(FILES) はHTTPキャッシュ上の旧HTML/JSを使用し、新しいキャッシュ名の中身も旧版となることを実ブラウザで再現した。
- RC2のinstallでは各Requestに cache:'reload' を指定してブラウザHTTPキャッシュを再取得する。従来の通常Service Workerの待機・有効化、旧タブと新タブの整合性、オフラインキャッシュ優先を維持。自動的に全タブを閉じる処理やskipWaitingは導入しない。
- 新規 test-pwa-upgrade.cjs を合成テストとして実行。旧版でwarm cache、候補版で更新を行う。待機中の旧タブから旧HTML/JSを取得できること、更新待機キャッシュ内38ファイルのSHA-256を候補ソースと照合、全タブ終了後に候補版起動、旧キャッシュ消去、設定と建玉の保存バイト一致、オフラインでも信用建玉欠落警告と未判定が有効であることを確認。Chromium local全合格。
- CIに同一の更新テストと基準SHAを取得する履歴付きcheckoutを追加。既存の4組のブラウザ試験/アサーションは削除していない。CIの候補版実行は未実施。公開版は変更なし。
- 独立レビュー時の注意: HTTPブラウザキャッシュ対策であり、CDNが異なる版の配信ファイルを返すケースやSafari実機のService Worker挙動、複数タブのユーザー操作は未検証。正式版判定はまだ保留。

### 次の再開
候補RC2の全回帰とWebKit320/390の新ケース、PWAの実配信/Lifecycleを検証。503失敗テストは合格済み。実際の通信断時に旧版が引き続き使える追加確認を行い、注文前の安全性と更新安全性の2改善を独立レビュー。次の実用化作業は日別/週別損失予算（確定・想定の区分）または価格データ鮮度・漏れに関する採用基準を優先。実データを使わず検証可能な部分を設計後に実装する。

追加検証: 新版のpretrade-core.js配信を意図的にHTTP 503にして更新を失敗させると、新版は有効化されず、旧版HTML取得と保存バイト一致を確認。配信復旧後の再試行で全38ファイル一致、正常有効化・オフライン判定まで成功。候補RC2の26 Node回帰、静的161件、注文前59件、Chromium 320/390の既存＋欠落テストをローカル再検証し全合格。

## 2026-12-26 RC3: 実価格時点と建玉編集を分離

### 根本原因と再現
公開1.33.0およびRC2のportfolio.jsはテーマ・撤退価格の変更時にもupdatedAtを現在時刻に更新し、注文前/信用維持率側が価格確認日時と見なしていた。Nodeの旧コードと旧フォームの実際の代入処理を使った合成例（48時間前の現物価格、100株）で、変更前unverified → テーマだけ変更・updatedAt=現在 → within-budget を再現。価格を確認していないのに確定判定へ移る重大な誤り。

### RC3対策と互換性
- updatedAtは建玉の編集記録、quoteObservedAt＋quoteSource（manual-confirmation）は自己申告による実際の価格時点。既存データには価格時点の根拠の区別がないため、updatedAtしかないレガシーデータは一律未確認。元データ・キー・価格・数量・撤退価格は保持する。
- 建玉編集画面の任意の実価格時点入力を追加。指定しないテーマ/撤退価格編集は旧価格時点を変更しない。価格/銘柄/口座/種類/明細変更では未確認に戻す。他銘柄名への変更時、古い銘柄コードは継承しない。手入力価格時点は過去24h以内・未来不可・同じ銘柄の価格時点を逆行させない。同様に一括価格更新で実時点を登録。明示的な時点入力なしに確認時刻を生成しない。
- OCR実行時刻は建玉/取込記録のみ。新旧建玉とも価格時点・出所は未確認に戻す。バックアップ復元時も価格時点・照合・保証金時点を失効。全口座、注文前、信用維持率、注文株数調整、確認事項、ダッシュボード、CSV、建玉一覧に統一。ダッシュボードには登録値からの参考値・時点未確認を明示、登録値での超過も隠さない。
- 価格時点が判明していても自己申告。実時点の自動取得、保有全件性、現在値、SBI公式判定の代替ではない。
- RC3で従来の価格確認時刻用の合成fixtureを新しい明示的出所の形式へ変更。旧テストの失敗条件・企業の実口座不使用・4口座分離は維持し、新規test-quote-provenance.jsで不明/古い/未来/境界/異銘柄/違う出所/編集だけ/明示更新/一括/再照合/監査を追加。CI対象に登録。

### 検証
- 旧コードの誤った確定判定を再現。RC3の全27 Node回帰ファイル、静的整合性、注文前チェック、専用価格出所回帰に合格。
- Chromium 390/320実ブラウザ：48時間前の価格→実UIでテーマ・撤退価格編集→価格時点維持、編集時刻だけ更新、未判定、価格変更で出所失効、レガシー時刻だけでは未判定、明示価格時点で再確認、実UI一括価格更新、合成OCRイベントで時点失効・撤退価格保持、別口座の生データ同一。既存の入力・欠落/重複・復元・消去・オフライン試験も通過。
- 旧1.33.0からのPWA更新を再検証。温まったHTTPキャッシュ、失敗503→復旧、38ファイルの同一SHA確認、全タブ終了後の切替、設定/建玉生データ保持、オフラインで旧データ価格時点が未確認、信用建玉欠落も未確認。実WebKit、実Safari/iPhone、実SBIデータ、GitHub候補CIは未実施。

### 次の優先
RC1の欠落建玉、RC2の更新、RC3の価格時点という重大修正が揃ったため、実装者と異なる独立レビューを先に行う。候補のWebKit/Chromium CI、実端末、価格データの鮮度・SBI照合が終わるまでは正式版/安全性保証と呼ばない。安定が確認できたらS優先の「日/週損失予算（確定と想定を分離）」を進める。main/Pagesには未反映。

## RC3のGitHub候補CI：成功
独立検証専用のci/verify-rc3-0a6ab9を作成。RC3 SHA0a6ab9162c81a1c702d7c1863a994535e1bf262aとの差分はverify.ymlのpush対象追加1行のみ。テスト本体・アプリ・データ同一。標準Ubuntu runnerで [CI 51914313489](https://github.com/primalscream75/trade-risk/actions/runs/51914313489) 実行、verify/mobile_smoke成功、Chromium390/WebKit390/Chromium320/WebKit320とPWA更新38アセット照合・503復旧が全合格。main/Pagesは変更なし。実端末/SBI画面の確認ではない。

## 2026-12-26 RC4：独立レビュー指摘を共通判定に統合
RC3第三者レビューで、（1）SBI資料には信用建代金・照合記録が残っているのに信用建玉0、現物のみ登録時、注文前だけが未判定で、他画面が予算内/警告なしとなる、（2）未来の照合日時等でReadiness/Qualityの確定判定を通過する、不整合を再現。公開ブロッカーのため修正。
- 共通Portfolio.creditCoverageとcreditReconciliationを使用し、信用建玉の存在、旧証拠・保証金、照合時刻（未来不可、24h未満、新しい登録/価格/保証金の更新より後）、照合件数、登録建代金との一致、実価格時点を確認。注文前・信用維持率・Readiness・Quality/Home・口座要約・統合ダッシュボードで同じ判定を用いる。
- 矛盾口座・テーマ集計の「超過なし」を未判定にする。登録値による既知予算超過は維持。全口座テーマ集計は欠落信用建玉のテーマ不明につき保留。選択別口座の試算は混在させない。信用建玉なし・正の信用記録なしの現物口座の従来挙動は維持（実口座全件性を保証しない）。
- 合成4口座fixtureで信用建玉0と正の証拠、未来/24h経過の照合/保証金時刻、件数/建代金不一致、別口座分離、存在する信用建玉と正しい証拠、信用ゼロケース、既知超過保持を追加回帰。
- 既存CIテストは維持し、test-credit-coverage.jsをCIに追加。Browser smokeにもダッシュボード、監査、Readiness、Home、口座別試算への警告伝播を追加。

### RC5の公開ブロッカー（未修正）
別タブ間の旧メモリ全状態保存：同一originでA/Bを起動。Aが合成OCRでコード2000を追加後、B古いメモリ状態のコード1000撤退価格を編集して保存すると、Aの合成2000が警告なしで消えると別担当が実ブラウザで再現。復元・全消去後の古いタブの再保存で以前のデータが復活する恐れ。RC4はこの問題を未解決のまま正式公開しない。
次枠の最優先：ポートフォリオ永続raw値を読み込み時点に保持し、保存直前に最新値と比較。異なれば書き込みを拒否し、未保存/未判定と再読込の明確な案内。storageイベントでも別タブの変更を検知し、旧状態での保存・計算を止める。書込拒否時にメモリだけの未保存編集で確定結果を見せない。復元/全消去の操作も同じ保存保護対象。完全同時の書き込みではlocalStorage単独の比較→setは不可分でないため、利用可能なWeb Locksによる直列化/未対応時の安全な制限も設計・検証する。2タブ追加/編集/復元/全消去/失敗保存の合成テスト、既存端末データの保持を確認し、独立レビュー後に判断する。S日週予算はこの安全性対応後。

RC4ローカル確認：28 Node回帰ファイル（共通信用照合の追加試験を含む）、静的163件、注文前59件、Chromium 390px操作既存一連・ダッシュボード/監査/Home/口座別試算への信用矛盾警告伝播が合格。RC4候補の専用CIでWebKitと320/390の検証を再確認する。別タブ競合はRC5未修正の公開ブロッカー。

## RC4 完了チェックポイント（独立再レビュー・CI）
基準コードcommit 448556e1e7e65b2da2521f621e70fccfc6c78c3f を保全。別担当の独立再レビューでは12合成ケース・6判定面とChromium390実操作の4口座保持／端末保存不変を確認し、RC4指摘の共通判定は合格。公開mainについては同ロジックの読取確認のみ、公開mainの実ブラウザは未検証。
RC4 [CI 51914795444](https://github.com/primalscream75/trade-risk/actions/runs/51914795444) verify/mobile_smoke両成功。検証専用ブランチci/verify-rc4-448556との差分はverify.ymlのpush対象1行のみ。Chromium390/WebKit390/Chromium320/WebKit320と旧1.33.0→RC4 PWAの38ファイルSHA、503失敗保持、復旧、保存保持、オフライン判定がログ上全合格。RC3同一条件の比較用CIは51914313489。
RC5の複数タブ旧メモリ保存による消失・復元/全消去後の復活リスクは独立した公開ブロッカー。安全対策proofは別ブランチ development/rc5-storage-prototype (1574acd35d1827337982b4c16137203287be6e5d)、未統合。正式版/公開main/Pagesは変更しない。WebKit模擬CIは実iPhone・実SBIデータでの受入ではない。

## RC5統合試作（別枝のみ、採用保留）
RC4基準は448556e1e7e65b2da2521f621e70fccfc6c78c3f、独立結果とCI記録のdocs-only後も保持。RC4で実ブラウザ同一origin 2タブ、A合成追加→B古い撤退値編集→Aの建玉消失を再現し、test-two-tab-storage.cjsのEXPECT_BUG=1入口を保存。
実装試作: 共通StorageGuard/GuardedStorageで初期raw/revisionスナップショットとWeb Locks、設定・ポートフォリオ別の競合検知、保存直前判定、読戻し/rollback、ABA対策。保存レイヤは非対応ブラウザの書込を拒否。portfolio.js全8保存（照合、口座削除、建玉削除、口座フォーム、建玉フォーム、保証金フォーム、OCR、一括価格）はawait→成功後だけ反映。失敗時はコミット済み状態に戻す。OCR実保存APIの結果はimport.jsがawait。設定入力保存と基本設定消去をguard経由（起動renderの自動setItemを停止）。BackupCore.prepareの同じ復元失効処理で設定と建玉を共通ロック下に保存し、成功のみreload。別タブのポートフォリオ変更時は警告・古い結果画面を非表示・明示再読み込み。保存中の操作は抑止。
- 合成Node: 全29ファイルと構文・既存回帰、共通storage guard proof合格。
- RC4の実2タブ欠陥を再現（EXPECT_BUG=1）。RC5統合draftは実Chrome同一origin 2タブの逐次競合、警告/旧画面非表示、再読込編集、全消去後旧タブ拒否、バックアップ復元後旧タブ拒否を合格。
- 既存回帰の非同期保存結果待ちを追加。Chromium390実操作の既存全経路も合格。実2タブ同時保存の追加assert、WebKit・320・PWA更新40ファイル・実iPhone・独立審査は未確認。CIには2タブChromium/WebKit試験を追加予定の試作。既存テストは弱めない。
- 注意: 基本設定の競合時は保存を停止し、別タブのポートフォリオ競合は古い計算を隠す。Web Locksを使わない旧版タブの書込は保証しない。RC5は公開しない。
- 再開: test-two-tab-storage.cjs（環境変数ENGINE=webkit可、旧版再現はAPP_ROOT=RC4ディレクトリ EXPECT_BUG=1）→test-mobile-browser.cjs全4組→test-pwa-upgrade.cjs新規40資産→ロック非対応時の保存拒否・バックアップexport整合・同時書込・復元/全消去の競合を独立審査。旧版を変更しない。S日週損失予算はこの安全性ゲート後。

## 2026-12-26 RC6：RC5保存保護の硬化・CI再判定
RC5統合draft基準024b8514aa84e9a3ab8c59f26fe06681a462c365は保全。専用Ci [51915582258](https://github.com/primalscream75/trade-risk/actions/runs/51915582258) はverify成功、mobile Chromium390/WebKit390/Chromium320/WebKit320全4組成功、PWA40資産同一・503失敗保全と復旧・旧タブ・保存不変・offline合格、追加Chromium実2タブ同時書込み合格。ただし追加WebKit試験がlaunch失敗。ログのWebKit実行ファイルとして/usr/bin/google-chrome指定はCI環境CHROME_BINをWebKitにも適用した試験ランチャー設定の誤り。候補の追加WebKit試験は未検証。既存の4組合格を無かったことにせず、アプリ正常と追加WebKit合格を混同しない。
- WebKit選択時はCHROME_BINのChrome executablePathを渡さない。成功する復元/全消去/再読み込みでは実フレーム遷移をクリック前に待ち、新document loadを確認してからデータ検査。試験断言を削除せず、RC5の旧タブ保存競合回帰を維持。
- 2タブ真同時書込みは第3の実ロックを握った状態で2つのページの保存を並行開始、Web Locks.queryで同じorigin lockの待機2件を確認してリリース。1件成功・1件拒否、成功データを保持することをChromium実ブラウザ合格。
- 1書込のrevision保存時に故意の例外を注入。口座/設定のrawとrevision4値・コミット済みメモリを完全復旧し、失敗時のOCR成功表示なし、通常リトライ成功を確認。復元の2番目キー書込・全消去の2番目キー削除で故意の失敗を注入、両キー/両revisionとメモリを完全復旧。
- Web Locks無効の実ブラウザcontextではロック非対応警告、OCR保存拒否、単体損失計算は利用でき、口座/設定raw/revision4値に書込なし。バックアップ読取もロックなしで一括整合性を保証しない。
- バックアップ出力は共通ロック下で2キー・revisionを一括読取して保存済みの一致スナップショットを取得。実Chromiumで合成ダウンロードのJSONと保存済み口座/設定を照合し、バックアップ出力が書換えをしないことを確認。ロック非対応時は直前/直後取得の同一確認だけで、完全な整合性は保証せず利用者に明示して確認。アプリ全体の書込み保護は依然として同じガードを使用するクライアント同士に限定し、旧版タブとは混ぜないこと。
- RC6はRC5の安全性と試験硬化候補。PWA cache名/版表記を更新し、同名cacheの旧RC5資産混在を回避。公開main、Pages、RC4、RC5基準SHAは変更しない。全Node合成回帰、Chromium実拡張試験を通過。追加WebKit/4幅/PWAのRC6 CIは新しい専用検証枝で確認する。実iPhone・SBI実データ・独立審査未実施、販売/正式版不可。

RC6最終ローカル追加：実同一origin 2タブで共通ロックを握り、復元処理を先・export処理を後に待機2件の順でキューへ投入。解放後の合成export JSONは復元後の口座／設定2鍵と完全一致。反対にexport先・全消去後を強制キューに入れた場合、合成export JSONは消去前の2鍵と完全一致し、その後の全消去も成功。ロック下の読み取りで混成ペアを作らないことを確認。復元・削除・単体部分書込失敗時の保存raw/revision・コミット済みメモリ復旧、真同時2書込の1勝1拒否、no-lock参照試算/保存拒否を同じChromium通し試験で全合格。アプリ実端末・SBIデータ・第三者のRC6審査は未確認。

RC6コード基準：63c6c463038abc805551f39be10c9f3cdecc235a（development/rc6-storage-hardening）。[専用CI 51926977824](https://github.com/primalscream75/trade-risk/actions/runs/51926977824) はコード基準との差分がverify.yml push対象1行のみ。18:17 JST時点でverify成功、mobile_smokeブラウザ依存関係インストール中。追加WebKitを含む最終CIは未確認、公開不可。次の担当は同runの全ステップ/実ログを読み、WebKit起動・4幅・PWA40資産・同時保存/rollback/バックアップ競合/非lockの全テストを確認する。公開main74e835d、RC4docs961fc22、RC5コード024b8514はいずれも変更していない。

## RC6限定安全性ゲート：CIと独立審査合格（正式版・公開承認ではない）
コード基準 63c6c463038abc805551f39be10c9f3cdecc235a。独立レビュアーは指定主要12blobの一致を確認。実Chromiumで競合、復旧、強制順序バックアップ出力、ロックなし保存拒否を再確認し限定安全性合格。実iPhone／実SBIの照合や正式版の受入条件は未確認。
[CI 51926977824](https://github.com/primalscream75/trade-risk/actions/runs/51926977824) verify(job160547085114)、mobile_smoke(job160547084761) 共にsuccessを直接確認。ログでChromium390/WebKit390/Chromium320/WebKit320、旧1.33.0→1.33.1-rc6 PWA40 exact cached assets・503失敗保持／全タブ閉じ移行／保存保持／offline、ChromiumとWebKit双方の実2タブ試験（真同時保存、rollback、強制順序export/restore/delete、no-lock書込拒否）全合格。CI枝との差分はpush対象1行のみ。実装コード基準を保全し、この記録追加は文書のみ。main/Pages変更なし。複数タブ旧版混在を避け、実口座照合は利用者自身が確認。

## S次工程：日週確定損失予算
[PERIOD-LOSS-BUDGET-DESIGN.md](PERIOD-LOSS-BUDGET-DESIGN.md) に一案を具体化。既に実装済の単体許容損失・口座/テーマ開放建玉予算・既存/予定リスク・急落/株数縮小を重複実装しない。日別・口座別の確定損失集計スナップショットを上書き更新し、同じ日の二重加算を防止。確定・想定・合成参考を分け、日週上限、任意テーマ上限、JST日週境界、明示0と未確認、複数テーマの重複、保存・復元・削除・別タブ保護を設計。次にpureモデルと合成fixtureで独立レビューし、その後UI/保存統合。未実装・未公開。

## S期間損失予算：純粋モデル試作（独立枝、UI/保存未統合）
RC6安全性のコード63c6c463038abc805551f39be10c9f3cdecc235a／独立審査・設計記録86914648c4f03c78ea36699c8b82096b24cfd6d0を保全。PERIOD-LOSS-BUDGET-DESIGN.mdの一案に沿いperiod-loss-core.jsとtest-period-loss-core.jsのみ追加、既存アプリ・PWA・保存guard・main/Pagesは変更しない。
- accountIdとJST暦日の1レコード、キーは曖昧な区切り衝突を避けるJSON tuple。既存データを変更せず純粋upsertで置換、以前より古い確認時刻の修正を拒否。同じ確認時点の訂正は可能。snapshotsの別名重複、不正日付、未来/不明確認時刻、非整数負数/巨大値、未知損失基準、100テーマ/100口座/10,000記録範囲を検査。
- 期間はJST月曜から今日まで。取引なし確認の明示0と、欠落・不完全・不明基準は区別。今日の実際の確認時刻を残し、呼出側が後日の照合/建玉変更時点（requiredObservedAt）を指定してそれより古い場合は未確認へ。実口座の最新性は自動保証しない。過去日途中のみでは週確定を出さない。
- 確定損失（gross-loss自己申告）のknownLoss/realizedLossと今後の通常撤退想定futureRiskを区別し、完全時のみcombinedLoss。未確認ならcombinedLowerBoundを参考にし、確定超過と仮定超過を別状態。既知超過は欠落や合計オーバーフローで隠さない。未設定・不正上限は判定対象外。テーマ多重タグは各テーマに全額、口座合計は一回。
- RC6実ソースのPretradeCore.assessの合成結果を利用してexistingRisk/newRisk/themeBreakdownのshape確認。口座ID一致、complete真、決済後の建玉確認（positionsAfterRealizedConfirmed真）がなければ期間の合成を出さない。テーマ別riskが全口座riskを超える異常、テーマ選択不明・重複明細は未確認。急落損失・既存株数上限・既存リスク判定を作り替えない。
- 合成Node試験合格。JST0時、月曜/年跨ぎ、日週上限独立、訂正置換、0/欠落/古い、未来、不明基準、過去途中、選択口座分離、テーマ重複/口座一回、合成例21,000円vs20,000円、既知確定超過＋未確認、オーバーフロー、異常テーマ/実PretradeCore interfaceの回帰を実施。
- 次工程：別担当のpure model独立レビュー。UI/保存schema/バックアップで実現したことにはしない。合格後に設定・日別入力・注文前表示・保存guard/復元/全消去の統合、ブラウザ実機検査を段階実施。実データ、SBI接続、注文、有料、公開main/Pages変更はなし。

## S期間モデル：独立審査の重大2件修正候補（再審査待ち）
独立審査の指摘のとおり、元の純粋モデル8eb4b93afaaa5c69b158d32f919914198647b752には2箇所の危険な予算内誤判定があった。公開版やRC6安全性基準には未適用の試作コードである。
1. 合成の口座確定20,000円／半導体1,000円のみ／全テーマ確認済みフラグという矛盾を受け入れ、未記載AIを0円扱い。テーマ全件確認はタグ合計が口座額を下回る場合、または未分類の明示金額が正の場合に否定。upsertは既知の口座・テーマ金額を捨てず全件確認フラグだけ解除。読み取りでも保存済み矛盾を再判定し未分類の明示と判定保留を行う。既知の半導体上限超過は残す。重複タグにより合計が口座額を上回ることは引き続き許容。合計条件は必要条件にすぎず、完全分類の本人確認が依然必要。重複しても桁あふれしない残額式を用いる。
2. RC6のthemeBreakdownは新規予定注文の正規化された全タグをキーとする既存リスク内訳である。冗長なcaller orderThemesが食い違うと、AIの予定10,000円が消える危険があった。RC6の実出力を唯一のタグ集合とし、その各rowの既存riskに新規risk全額を足す。古い/空/欠落/重複したorderThemesは一切判定に利用しない。実出力タグは設定済み上限の有無によらず表示対象。重複row、不正名称、未分類row、口座既存リスク超過等の異常はテーマ将来リスクを未確認にし、口座の判定と既知確定超過を消さない。
両再現テストを追加し、修正前に1のテストが失敗することを確認。修正後は全合成Node suite合格、RC6実ソースで既存各1,000円／予定10,000円のAIが11,000円で上限10,000円の仮定超過、callerタグリスト変更でも保持。矛盾保存データ／明示未分類／重複による合計上限超過／実際の未設定タグ表示／不正rowの追加回帰も合格。独立再審査までは採用不可。UI、実保存、CI、PWA、実端末/SBIデータ、注文、main/Pagesには変更なし。次はこの候補の両再現と安全側の共通判定の独立再審査のみ。

## RC7期間損失予算の最小UI・安全保存統合（独立候補、正式版ではない）
純粋修正版5212f2a373b07337813c0f930e388fe9f8096115を別担当Astra6.2が4blob一致、旧重大2件・RC6インターフェース・欠落/重複/別口座/確認時点/既知超過の合成回帰で再審査合格。RC6コード基準63c6c4は保全。今回の統合は新たな独立審査が必要。
- 注文前チェックに選択口座のみの日・週の確定損失と上限を表示。既知超過警告は設定折りたたみを閉じても表示。未来・合成参考、テーマ内訳、設定、日別入力は既存注文前機能を複製せず補足。本人が実際の確認日時（JST）・確認範囲・金額（空欄は未確認/0は明示）を記録。過去日も明示操作。既存の当日記録に遡るより古い確認時刻の訂正拒否。テーマ内訳任意。確認時点を表示し、合成参考は決済反映後の全建玉を本人が明示確認した時だけ（既存のRC6 complete条件も満たすこと、後の口座/建玉編集・照合時刻があれば未確認、削除時も持続する口座別確認下限時刻を保存、口座変更/保存時に確認チェックを解除）。
- periodLossBudgetは既存portfolio state内の任意要素。旧状態に書込を発生させない。portfolioの既存非同期saveとGuardedStorageを経由するだけで追加鍵なし。建玉や信用照合・保証金の変更で該当口座だけ当日の確定範囲を不完全にし、確定金額・既知超過は保全。既存履歴を保持。口座削除時は関連の期間記録と予算も同一トランザクションで削除。復元は当日の範囲を不完全に変更し履歴保持、全消去の既存鍵削除、基本設定だけの消去は期間記録に触れない。Backup.checkは不正な期間形式/口座/日付/重複を拒否。旧バックアップにデータ移行や捏造はなし。
- RC7版表示・PWAキャッシュ名と新規3資産を整合。実端末／SBI・ネット価格取得・注文なし。Node全unit suite（既存回帰含む）合格。実Chromium390でUI操作による日週上限・確認日時・確定損失の保存、既知超過表示、口座切替の隔離、旧タブ書込拒否、revision書込例外時raw及びcommitted復旧を合成試験で確認。JST・旧データ移行・当日失効・復元・口座削除のNode試験も合格。後の照合時点を参照する安全側回帰を追加。
- 次：RC7統合独立審査、WebKit 320/390実CI、PWAの新資産43、旧RC6の全競合・復元・削除・backup整合を再確認。iPhone実機/実SBI/日常操作時間は未確認、UI操作時間測定未達。確定損失更新と合成参考の最小操作UXは独立審査前のため未採用。公開main/Pages変更なし。

## RC8独立レビュー指摘への修正候補（公開保留）
RC7統合独立レビューで、日週テーマ超過の警告が内訳に閉じ込められ、旧建玉予算が予算内と出るケース、および当日09:00取引なしの記録が翌日に自動で全日確認になる重大2件を指摘。両者を合成再現テストで修正前失敗を確認（ブラウザでは折りたたんだ状態の期間警告非表示、純粋モデルでは月曜朝0円→火曜の週確定0円）。修正：
- 日週・口座・全設定テーマの既知確定超過/仮定超過/未確認を集約。非折りたたみ最上部と注文前focusの両方に警告。従来の建玉予算の見出しを期間予算と区別し、上限株数・比較案は期間予算を一切考慮しないことを明示。従来の信用・建玉の危険警告や数式は消さない。確認チェック変更で再計算。明示した期間上限のない従来フローは維持。
- JST当日のnone/closedは確認時点までの参考。過去日に全日確認とするのは、明示のnone/closedかつ実際の確認日時が対象日の翌日以降の場合だけ。同日09:00登録を維持して翌日経過を全日確認にしない。旧データの同日closedも既知金額・警告を残して未確認。日付跨ぎ時には画面の再表示/60秒確認で再計算。UIでは当日closed選択と同日の時刻はエラーにし当日途中を促す。旧日付データを削除せず、訂正時刻の逆行禁止も維持。
- 合成全Node回帰合格、実Chromium390でAI確定12,000/日上限10,000、口座上限100,000、既存1,000/予定3,000、期間/テーマ折りたたみを閉じた状態でもトップ・focusにAI超過警告。株数上限は旧予算のみ明記。上限変更で超過が消えた後の期間未確認警告、別口座、旧タブ拒否、revisionエラー復旧も合格。両エンジンCI用ブラウザにJST跨ぎ回帰を追加。新しい候補はCI・独立再審査待ち。実iPhone、SBI、操作時間、商用/公開は未確認。main/Pages未変更。

RC8コード基準：2fe56e867195cdcac66cc11e30e56a8b27c19eab。9変更blobのローカル/remote一致、公開main74e835d33129230a714ee59e4a78895e9c2036d9保全を直接確認。[専用CI 51929609276](https://github.com/primalscream75/trade-risk/actions/runs/51929609276)（ci/verify-rc8-2fe56e、ce3d31597b9e912e95b9b0d3fb4c8bae2d4ec8dc）はverify.ymlのpush対象のみ追加し、他のコード・回帰テストは同一。起動確認時in_progress。最終CI結果は未確認、公開不可。次回verify/mobile_smokeの実ログと両エンジンの合成期間回帰、旧PWA・2タブ復元/削除/出力競合を確認して記録する。

## RC8 CI結果・RC9保存整合性修正候補（公開不可）
独立Astra6.2再審査はRC8の2重大指摘を解消し追加重大なし。ただし専用CI51929609276 verify成功、mobile_smoke160555396870のChromium390/320・WebKit390/320とPWA43 exact更新は成功、旧2タブChromiumのrestore→export強制順序で失敗した。実ログは復元後portfolioとexportが一致する一方、export.settings=null、復元後settings={assets:'112233'}。後続WebKit競合と期間UI試験はskipped。ローカル無改変3回はPASSであり間欠性を否定しない。設定キーだけ8回古い値を返すrenderer伝播遅延を実2タブに強制注入すると、同一RC6/RC8旧guardで同じ失敗を再現。固定sleepや合格条件緩和は不可。
RC9はWeb Locksの順序に加え、IndexedDB内の確証記録で最新のlocalStorage2 raw＋2revisionの全体SHA-256 digestを確認する。実口座rawは複製せず、確証は端末内digestのみ、外部送信なし。既存ロックを取得した中で旧確証を読み、2鍵をcaptureしてdigest一致まで有界待機（40回、25ms間隔）。不一致が持続すれば出力も書込も拒否。保存時は対象鍵の現在raw/revisionと旧expectedを確認し、localStorage既存commitLocked→verify→IDB確証commit完了を待ってから成功。IDB中断時は両鍵・revisionを復旧、失敗時はcritical。新規revisionにはfence-v1接頭辞を持たせ、いずれかが残る状態でIDB確証だけが消失した場合は旧移行と誤認せずfail-closed。初回旧移行はロック下で既存2鍵のdigestのみを登録しrawデータを変更しない。IDBまたはロック未利用のブラウザは保存不可、単体参考計算のみ、出力は一致を保証しない。旧版タブは閉じて更新すること。クラッシュで確証とrawが不整合、IDBだけ削除などは自動修復せず保全を促す。
実Chromium390で旧2タブの全既存判定・真同時保存１勝１拒否・復元/消去・revision例外復旧に加え、一過性遅延8読取で新pairのexact出力、永久遅延の出力拒否、IDB tx abortで全raw/revision/committed復旧と再試行、確証消失後の保存/出力停止とraw維持を確認。既存モバイルfixture直接書込だけは確証を迂回してしまうため試験データ注入を既存guard経由に変更、元の判定/assertは全て保全。初回legacy fixtureはアプリ開始前に注入。全Node suites、実Chromium390期間UIのRC8両修正回帰もPASS。PWA44資産と両engine CI、独立保存安全レビューは未完。RC8基準2fe56e・docs37507e・RC6基準は不変。main/Pages、実口座/注文/有料契約には変更なし。

RC9コード基準9da2fbbd5e1a58b4b035db3aa9f7c5fbcb19e4c7（development/rc9-storage-fence）、10変更blobがローカルと一致、main74e835d保全。[専用CI 51930664240](https://github.com/primalscream75/trade-risk/actions/runs/51930664240)（ci/verify-rc9-9da2fb、7a73dd9551d43b6d60fc935c3efad91d1f0ca90e、workflowのpush対象追加1行のみ）を起動しqueuedを直接確認。最終CI/独立審査は未確認。再開時に両jobログで4幅・PWA44exact資産・両engineの旧保存競合及び遅延/IDB中断/確証消失・期間UIの結果を確認。基準コードを保全し公開しない。

## RC9 CI合格・RC10隔離修正候補
RC9専用CI51930664240 verify160558692758／mobile_smoke160558692935ともsuccess。直接実ログでChromium/WebKit320/390、PWA44 exact旧版更新/503失敗保存/全タブ閉じ/保存保持/offline、両engine実2タブ（既存競合・強制遅延・永久不一致拒否・IDB abort巻戻し・確証消失）、期間UI両engineを全合格確認。しかし独立レビューのVM合成で、Web LocksまたはIDB未利用時に初期照合をスキップしてfence済rawが口座判定UIへ入る懸念を再現。正式採用不可。
RC10別候補は能力不足時に未照合rawを口座・基本設定のUIへ読み込まない。口座/建玉/期間情報を伴うnav・関連判定と保存を停止し、単体参考計算のみ残す。TradeRiskPortfolioの公開スナップショットも能力不足や口座データblockなら空の参照を返す。通常backupはcoherent=falseのrawをファイル化せず、失敗を明示。別形式「trade-risk-unverified-recovery」の隔離救済ボタンを異常バナーに置く。本人の明示操作と注意確認で、2raw+2revisionそれぞれの読み取り時刻・成否を個別に記録し、未照合pairであることを明記した復旧専用JSONを端末内へ出力。通常BackupCore.checkは異なるformatとして拒否し、復元・自動判定・自動修復に使わない。LS更新後IDB前クラッシュ/確証喪失でも通常backupに混ぜず、rawを変更せず救済保全可能。実際の復旧手順の独立設計・審査は今後必要。
Node VMのfence済合成口座でロックなし／IDBなしの両ケース、UI raw隔離、対象nav停止、単体main残存、書込拒否、通常backup拒否、別形式救済raw一致と通常復元拒否、原データ不変を確認。全軽量Node suite合格。CI両engineの実データ隔離・通常出力拒否・救済ダウンロード回帰を追加。一連の旧テストを保全。RC10は実ブラウザ/独立再審査まで未採用、実iPhone/SBI未確認、main/Pages変更なし。

RC10コード基準97b3b80330ecd273fe973cf159dccb13f5d336ea（development/rc10-storage-isolation）。9ローカル変更blob一致、main74e835d保全。[専用CI 51931113710](https://github.com/primalscream75/trade-risk/actions/runs/51931113710)（ci/verify-rc10-97b3b8、523bda021a990b200a49bfb11ca311e26119ed48、workflowのpush対象追加1行）開始in_progress。最終結果と独立再審査は未確認。復旧専用ファイルは端末に現存する各rawのみ保全する。IDBはdigestだけのため既に上書きされた以前のrawを再構築できず、旧状態の完全復元を保証しない。安全な比較・復旧手順は別途審査を要する。

## RC10 CI結果・RC11初期照合表示の小修正候補
RC10専用CI51931113710 verify160560122910／mobile_smoke160560123404 success。直接実ログでChromium/WebKit320/390、PWA44 exact旧版更新/失敗保全/全タブ閉じ/storage raw保持/offline、両engineの実2タブ（旧・RC9確証・RC10 backend不可隔離/通常backup拒否/救済出力）、期間UI両engineのPASS確認。独立軽量VMも重大欠陥の解消を確認したが、能力ありの初期digest照合中だけmain.inert=trueかつhidden=falseでraw由来の判定が一瞬見える残存問題を発見。RC10コード97b3b8/docs044ce6を保全して候補分離。
RC11はスクリプト実行前のHTMLからmain hidden、照合中の明示案内を表示、リロード・救済ボタンも照合中に隠す。初期digest一致後のみmainを解除し、失敗/競合は非表示継続。内部の元rawを保持した安全なhydrationは維持し、公開portfolio snapshotの口座データ利用フラグを照合完了まではfalseに変更。成功時だけ既存trade-risk-portfolio-change通知で注文前・確認事項・ダッシュボード・品質と画像取込口座リストを再描画。能力なしは従来RC10通り単体参考のみ、別形式のraw救済と通常backup禁止も維持。
Node VMで初期markup隠蔽、遅延中main非表示/inert、公開口座利用false、内部raw保全、成功した場合のみ公開データ有効・再描画1回・main表示、失敗時main非表示・再描画なし・raw保全を明示検査。既存不対応backend隔離/救済回帰も含む全軽量Node suites PASS。夜間のためローカルブラウザ/大量コピーなし。RC11専用CIおよび独立再審査は未完。公開main/Pages変更なし。

RC11コード基準dafd79ee3fcd2b87118ccd7daa6fa43b6e7c87f2（development/rc11-initial-verification）。7変更blobのローカル/remote一致、main74e835d保全を直接確認。[専用CI 51931475618](https://github.com/primalscream75/trade-risk/actions/runs/51931475618)（ci/verify-rc11-dafd79、af77faf35a4c8ab1feddb0e77b91c55675616b7b、workflowのpush対象追加1行のみ）起動queued。全CI結果と独立再審査は未確認、公開不可。

## RC11 CIの日時入力テスト修正候補（アプリコード同一）
RC11独立軽量審査合格。専用CI51931475618 verify160561282138成功、mobile160561282365はChromium/WebKit320/390、PWA44 exact更新、旧・新2タブ両engineまで成功。その次の期間UI Chromiumで locator.fill("2026-12-26T19:00:47.230") → Malformed value。後続WebKit期間UIは未実行。これはPlaywrightの日時fill実装が input.value=value の後に文字列完全一致を要求し、ブラウザ標準のdatetime-localの小数末尾ゼロ正規化で文字列が変化するためのテスト入力形式と整合する。アプリの保存処理や初期照合ではなくfill段階の失敗。
テスト専用候補で、意図的に末尾ゼロを含む実JST日時を作成し、実ブラウザの同型detached inputで標準の正規形を取得。元日時・正規形のUNIX時刻完全一致をassertしてから実UIにfillし、実controlの値・checkValidity・保存後のUTC確認時刻・日付JST・scope・額を新たに完全一致検査。元の超過表示、旧タブ・rollback等の全assertを保全。時点の精度を落とさず、以前の値を無理にUIへ代入する回避もしない。合成建玉の価格確認時刻は5分前として、期間確認時刻より後にならないよう明示。RC11アプリコード/PWA/保存ロジックは一切変更なし。全軽量Node/VM再実行成功。ブラウザCIで正規化と保存結果の実証待ち、成功まで公開不可。

テスト専用基準e2bc399d088e459d8826145984cb021a64ce36e2（development/rc11-datetime-test）。基準RC11との差分はtest-period-loss-browser.cjsと本記録のみ、アプリ全blob不変、main74e835d保全。[専用再CI 51932009770](https://github.com/primalscream75/trade-risk/actions/runs/51932009770)（ci/verify-rc11-e2bc39、17b443c1e484dfa3e3c6dc6cdd2ce0a4882788fe、workflowのpush対象1行）起動queued。全検証結果は未確認、両engineの日時入力正規化と保存時刻完全一致を確認後に判断。

## RC11基準凍結：独立軽量審査・再CI合格（正式版／公開承認ではない）
RC11アプリ基準dafd79ee3fcd2b87118ccd7daa6fa43b6e7c87f2／日時テスト専用基準e2bc399d088e459d8826145984cb021a64ce36e2。初期照合中の判定画面露出を独立軽量VM再審査で解消確認。旧RC11 CIの唯一の失敗はPlaywright datetime-local fillの代入後完全文字一致とブラウザの末尾ゼロ正規化の不一致。アプリ全blob不変のテスト専用候補で元日時と正規形のミリ秒一致、実UI input値と妥当性、保存UTC・日・scope・金額完全一致を追加。再CI51932009770 verify job160562927722／mobile_smoke job160562927479両successを直接確認。実ログでChromium/WebKit390/320全4幅、PWA44 exact cached assets・503失敗保全・全タブ閉じ・保存raw保持・offline、両engine実2タブ（保存競合・旧タブ拒否・rollback・出力/復元/全消去・IDB確証遅延/中断/消失・能力なしの口座隔離/救済）、期間UI Chromium/WebKit双方がPASS。日時正規化と正確なUTC保存assertも含む。RC11を以後の別候補基準とし、main74e835d/Pagesは非変更。実iPhone/SBI4口座の実照合、日常操作時間60/20/60秒、実ユーザー受入・正式公開は未確認。IDB確証とraw不整合時の復旧専用データは保全のみで以前の情報の完全復元保証はない。

## S次工程：既存建玉の縮小比較SIM（純粋モデル候補）
RC11凍結基準0682f13dを保全。PRODUCT-BRIEF/DIRECTION/REVIEW、dashboard/portfolio、pretrade-adjustを棚卸し。新規予定注文の許容株数/案比較は実装済、既存建玉の静的撤退・逆行リスクと撤退未設定/既突破警告も実装済。未実装の「保有中の選択口座・明細を何株減らしたら登録上の撤退リスク・逆行想定・テーマ集中がどう変化するか」を優先。HOLDING-REDUCTION-DESIGN.mdの一案に絞り、holding-reduction-core.js/test-holding-reduction-core.jsのみ追加。
- 明細IDごとに本人が減らす株数を指定（銘柄自動選択や推奨数量を出さない）。同じ株数を設定した仮定で既存Portfolio.summarizeを前後に再利用。純資産固定の仮定。通常撤退リスク、同時逆行、信用建代金・逆行額、テーマ別額や旧口座/テーマ損失予算を比較。多重テーマは各全額、口座一回。現物/信用買い/信用売り分離、他口座の額を混ぜない。
- 0〜保有株数整数の明細ID選択、存在・重複・他口座・負数/文字列/非整数/数量超過・金額桁あふれを拒否。全件本人確認、選択口座の価格鮮度・撤退価格・重複・未分類・信用照合共通判定を縮小前に検証。欠落/未確認行をすべて仮に減らしても完全判定には昇格させない。登録値超過が存在すれば未確認と併記。除外明細や閉鎖による実損益・日週確定額・信用維持率/余力/SBI追証は算出しない。元データや実注文に一切触れない。
- 合成Node試験合格。既存Portfolio.summarizeを使った現物2銘柄の選択口座時価70万→40万円、撤退リスク6万→3万円と複合テーマ/口座一回、全て縮小の仮定0円、信用売りの数量と建代金、他口座分離、数量異常/重複、価格未確認/未来/撤退未設定/突破/未分類を閉じる仮定でも未判定、信用建玉欠落・照合未確認、元データ不変、過大金額拒否。独立レビューまで採用不可。UI、保存、CI本体、指値/自動売買、実口座・市場アクセス無し。次は純粋モデル独立レビュー、合格後に口座別試算の補助UI設計。

## RC12既存建玉縮小SIMの最小UI統合候補
純粋モデル158e7edae4c0e787cfdf0acc267680a43008fc2bは別担当の独立レビュー合格（実Portfolio形状、信用買/売、テーマ重複/他口座分離、古い/未知価格・撤退突破・信用照合矛盾、全縮小仮定でも未確認保持）。RC11基準0682f13dを維持し別候補を実装。
- 既存の口座別試算（その他メニュー）で選択口座に連動する折りたたみ補助画面。既存の同時逆行率をそのまま利用。明細ごとの減らす数量（未入力=変更なし）、全建玉本人確認、比較、入力クリアだけ。注文前の通常導線を変えない。数量や全件確認を他口座へ持ち越さず、口座/建玉データ更新時に入力をリセット。比較直前に現在のコミット済みスナップショットと一致を検証。全て端末内の一時表示のみ、追加ローカル保存なし。
- Before/afterを幅320/390想定の表で時価・撤退リスク（登録値）・旧口座予算・同時逆行・信用建代金/信用逆行・テーマ別旧予算を示す。区分は現物/信用買/信用売、明細IDで数量選択。既知の超過・未確認理由を明示し、全件を仮に減らした結果から安全を推定しない。実際に手仕舞いした損益・日週確定予算・余力/維持率/追証・約定・費用・発注は不明と明記。操作ボタンは比較のみ、数量の自動推奨なし。
- 新規純粋core/UIの2資産をPWAに追加しRC12識別子整合。全軽量Node（純粋モデル、既存VM/保存等含む）PASS。専用の実ブラウザ試験を両engine 320/390に追加：選択口座の2件、時価70→40万/損失6→3万、実UIの比較、4保存raw/revision全不変、口座切替で前入力を消去、撤退価格未知の明細を全縮小しても未確認、画面幅横溢れなし。夜間ローカル重いブラウザなし、CI・独立UI審査待ち。実iPhone／操作秒数／SBI実データは未確認。main/Pages変更なし。

RC12コード基準126bec875372351da904b1b33fd94525f47cb18b（development/rc12-holding-reduction-ui）。純粋モデル2blob含むローカル8blob一致、main74e835d保全。[専用CI 51933242534](https://github.com/primalscream75/trade-risk/actions/runs/51933242534)（ci/verify-rc12-126bec、836d0498254cf3f34b5efaa37365772488110a23、workflowのpush対象1行のみ）起動queued。既存全回帰＋PWA46＋縮小UI両engine/両幅の結果と独立UI審査を確認するまで未採用。

## RC12基準凍結：縮小SIM独立VM・専用CI合格（正式公開ではない）
RC12コード126bec875372351da904b1b33fd94525f47cb18b／前記docs3ccdf754。独立VMは選択口座と明細、比較のみ・未確認保持、口座切替、保存情報を操作しないことを合格判定。[CI 51933242534](https://github.com/primalscream75/trade-risk/actions/runs/51933242534) verify160566857852、mobile_smoke160566857566ともsuccess。直接実ログでChromium/WebKit320/390、PWA46 exact旧版更新・503失敗保全・全タブ閉じ・raw保持・offline、既存保存2タブ両engine、既存期間UI両engine、新縮小UI両engine×320/390で選択口座、read-only前後比較、未知保持、横溢れなしを全確認。RC12を次工程基準として凍結しmain74e835dを変更しない。実iPhone/実SBI・日常操作秒数/受入・正式公開は未確認。取引は行わない。

## S次工程：撤退価格変更履歴（純粋モデル候補）
RC12凍結基準50188c452を保全。既存quality-core/dashboard/home/pretrade/portfolioを確認し、撤退未設定/既突破/方向不整合の警告は既存、接近・変更履歴が未達。リアルタイム株価が未接続の接近監視より、損切り先送り防止に直接結び付く「登録撤退価格の緩和/解除」履歴を優先。STOP-HISTORY-DESIGN.mdの1案、stop-history-core.jsと合成testのみの純粋モデルを作成。
- 同一登録明細ID、口座、正規化銘柄識別子、売買区分、lotKeyでbefore/afterを比較。現物/信用買の撤退価格引下げ、信用売の引上げは緩和、逆方向は強化、解除・異常は注意。未設定0/null/欠落と異常値を区別し、訂正不明は数値比較しない。時刻は記録時刻で、実価格観測や証券会社で逆指値変更の証明ではない。
- 価格・株数・同一コード名称・テーマ編集だけは履歴増加なし。新規撤退価格あり登録/明細削除は登録開始/終了として区別。口座/銘柄/区分/lotKeyの変更は旧登録終了・新登録開始で比較せず、口座を跨いで履歴を混ぜない。口座自体削除時の当該履歴除去・連番非再利用を純粋モデルに明示し、統合時には口座削除確認文も追加する。旧版に履歴がなければ過去を推測せず開始。
- 同じ口座の履歴リストだけ返す。重複ID/不正口座/異常時刻/時計逆行/履歴の重複・不正分類/金額異常/上限10,000イベントを安全側に処理し、上限で黙って削除しない。既存stateと履歴の無変異・戻り値の別コピーを検査。履歴は改ざん防止を保証する監査ログではない。
- 合成Node全試験PASS（買い・売り緩和/強化、解除、未設定/異常、metadata no-op、ID/口座/区分/銘柄/lotKey変更、登録/削除、口座除去と連番、時計逆行、履歴矛盾・上限、原state保全）。全既存軽量Nodeも再確認合格。独立レビュー後に同一portfolio guardトランザクションに組み込む設計、現時点でUI/保存/CI本体への統合はなし。実口座情報なし、取引/公開main/Pages変更なし。接近警告は後続。

## S撤退履歴：独立審査の重大連続性修正候補（再審査待ち）
旧純粋モデル239fc69では、同一identity900→850の後、矛盾するprevious1200→next1100を追加でき、履歴validateも断絶を許した。独立指摘を合成テストで修正前に再現（valid=trueで失敗）。このモデルは未統合で公開コードの変更なし。
- 各identityの前イベントafterと次beforeの一致を検証（初回のみ旧無履歴の登録値から開始可能）。終了後は明示再登録/開始を必要とし、同じ明細IDに異なるidentityが同時有効となる履歴を拒否。既に履歴があるIDでは未設定状態でも削除・identity終了/開始・再登録を記録し、連続性を保つ。
- validateAgainst(history,state) で構造・連続性・口座所属だけでなく、最後の非absentのidentity/stopが現在登録と一致すること、終了済identityが未記録で現存しないことを必須化。通常planの変更前と結果、将来のバックアップ復元、一覧（listは現在登録stateを必須に変更）で同一共通判定を使用。矛盾時の無変更保存も拒否、元raw/履歴を改変しない。口座の明示削除で該当履歴のみ除去する旧方針、連番維持、旧無履歴開始を保持。
- 10,000上限fixtureは不可能な同一緩和event反復から900↔850連続の合法履歴に変更して上限判定を実証。矛盾before/断絶ledger/復元状態不一致/有効tail不在/終了済ID未記録再開/未設定状態再登録・終了/別口座identity同時有効/明示口座purge/旧基準の全合成試験を追加。全Node/旧suite合格。元239fc69は保全、独立再審査までUI/保存/PWA/CI本体へ統合しない。実口座・注文・公開なし。

## RC13撤退価格変更履歴のUI/保存統合候補
純粋連続性修正版6c2795561e6bf8cd59ef744c458e8001be2c0e6eを独立再読取確認し、破断拒否・合法10,000上限・identity/口座移動の回帰が合格との審査結果。RC12凍結50188c452からの別候補で統合、純粋コードは変更しない。
- 既存portfolio.saveでPeriodLossIntegrationの後、StopHistoryIntegrationがコミット済みbefore→保存案nextの純粋履歴を作成し同じportfolio鍵へ含める。GuardedStorageへの単一既存write、確証が成功した後にだけcommittedを更新・注意表示・描画。保存失敗/競合で履歴だけが確定しない。旧履歴なしは過去を推定せず、初回関連イベントまでnamespaceを作らない。通常の履歴単独編集は拒否、口座削除で関連履歴も同時除去（確認文追記）。日週損失記録や設定保存と混同しない。
- 口座・建玉の折りたたみ履歴で本人が選んだ口座のみ最新50件から表示、50件ずつ追加。登録明細の銘柄・区分・lotKey・記録JST時刻・前後値・緩和/強化/解除・不明・登録開始/終了を区別。不利方向の緩和・解除/異常は注意、保存成功時にも簡潔に通知。実逆指値注文・約定/決済・戦略の適否は判断しない。口座選択値は保存しない。履歴なしは過去の無変更を意味しない。
- 通常BackupCore.check/prepareはstopHistoryが存在する場合validateAgainstで口座/現在登録/連続性を検証。復元は対象バックアップの履歴へ置換することを明示、旧バックアップ未記録は捏造しない。価格/照合の復元失効は既存仕様維持。初期起動で確証済みrawでも履歴tail不一致があれば判定UI・通常保存を停止、バナーから元raw保全。通常のバックアップは異常履歴を拒否。設定にも明示の未照合復旧用出力ボタンを追加（通常復元不可、外部送信なし）。旧データの明細ID/口座等が不正で履歴差分を検証できない場合、通常保存を保留してraw保全を促す、勝手な修復/省略はしない。
- 全軽量Node（純粋history/連続性・旧版移行・一体commit案・履歴独立変更拒否・rollback時原状態不変・履歴あり正常復元/矛盾拒否/旧復元・口座削除・既存全suite）PASS。両engine390実ブラウザCI用の新規回帰でUI緩和→解除、他口座分離、保存例外でraw/rev/committed履歴不変、矛盾バックアップ復元拒否、口座除去、確証済rawでも履歴不一致ならUI非表示/救済を検査。既存モバイルの意図的合成fixture変更はStopHistoryIntegrationを経由して履歴と登録値の不整合を作らず、旧判定/assertを保全。PWA49資産、RC13版識別子へ整合。夜間ローカル重いブラウザなし、専用CIと独立統合レビュー待ち。実iPhone/SBI/取引/公開なし。

RC13コード基準f0426d7049e5e7fe8708ea664de459dbd29e3e96（development/rc13-stop-history-ui）。既存純粋モデル含む15ローカル/remote blob一致、main74e835d保全。[専用CI 51936190842](https://github.com/primalscream75/trade-risk/actions/runs/51936190842)（ci/verify-rc13-f0426d、63a55965c18dabbd96d4161c74940193df2024a3、workflow push対象追加1行のみ）起動queued。既存全回帰とPWA49、両engine実履歴UI/保存例外/復元拒否/隔離の実結果確認・独立統合レビューまでは未採用。

## RC13テスト修正・専用CI再検証
初回CI 51936190842 はverify160576155357成功、mobile160576155787の既存全回帰とPWA49/2タブ/期間/縮小成功、新履歴ブラウザのみ失敗。直接ログのtest-stop-history-browser.cjs:22 savedCount待機の原因は、撤退価格解除のテストがmin=.01の任意number入力欄に0を指定しHTML制約違反で送信できなかったため。実際の任意欄の解除は空欄。テスト操作の1行のみstopEdit('')へ修正し、解除後の保存件数・警告・他の全assertを維持。実装変更なし。コードf0426d7049e5e7fe8708ea664de459dbd29e3e96、テスト修正版80807beb8a742c26a818eb29f1590b0831c294ae（development/rc13-empty-stop-test）、CI専用push対象1行のみd94b29fa29645a597bfa61162283797d4109751e。
[再CI 51936787275](https://github.com/primalscream75/trade-risk/actions/runs/51936787275) verify160578059875/mobile_smoke160578059568両success。直接実ログでChromium/WebKit320/390のモバイル、PWA49 exact旧版更新＋失敗保全/all-tabs-close/raw/offline、両engine実2タブ競合/rollback/restore/export/no-lock、既存期間と縮小UI合格。新履歴UI両engine390も、緩和/解除警告、同一commit、口座分離、revision書込例外時rollback、矛盾復元拒否、口座purge、確証済み矛盾raw時UI非表示/救済をすべてPASS。独立レビューによるテスト原因指摘は反映済み。候補コードは次工程の保全基準とし、正式公開・実iPhone/SBI/操作時間/取引判断は未確認。main74e835dを保全しPages変更なし。

## RC14候補：S残項目の棚卸しと一括価格更新の安全UX
RC13保全基準f0039e1cbb64cc714938933c6dfaff545633eedd。S項目は、注文前/口座ダッシュボード・取引損失予算・日週口座テーマ別の確定損失と想定の分離・保有縮小・撤退未設定/突破警告・変更履歴が既存候補に存在するため再実装しない。撤退接近の時点つき警告と入力負担削減は残課題。価格取得は実際の観測時刻を手動入力する単件/一括価格入力、一括一覧貼り付け（同一時点、対象口座の一致コードのみ）、画像OCRと手動照合あり。日次取得時刻と価格時点の区別、24h/未来/旧版不明は既存ゲート、OCRで価格を更新したら価格 provenanceは未確認となる。DATA-ENTRY-REDUCTION-DESIGN.md研究別枝のTV規約・SBI公式CSV候補を踏まえ、無断データAPI/外部送信/OCR自動化は追加しない。実iPhone/SBI/60秒目標は未測定。
- 最小改善一件：貼り付け後、以前入力された観測時刻を再利用できることと、入力対象から欠けた明細が見えない問題に対処。新一覧の入力を試みるたび既入力時点をクリア。成功時は対象口座の全明細、入力済、未入力を表示（同一コード複数明細は各明細を計数、対象外コードも別表示）。失敗時は従前価格入力が変わらないことと時刻を再確認することを明記。保存前・成功後に同じ範囲（全件/更新/未更新）を表示し未更新明細の登録価格や価格時点を保持することを示す。価格時点は本人が判断するもので、リアルタイム・安全・全件照合を保証しない。既存時点/口座/保存ゲートを維持。
- 純粋Nodeの追加合成試験で対象4明細・うち同コード2件/欠落2件、別口座同コード・対象外列、手動単件更新範囲、入力原データ非変異を確認。既存軽量Node全件及びmobile CJS構文PASS。モバイル回帰に新一覧貼り付け後の時点クリア、未入力件数表示、時点なし保存不可・raw不変の実操作を追加（既存チェック維持）。PWA版識別をRC14更新。ローカル重いブラウザなし、独立検証・次のまとまったCIで回帰確認までは未採用。main/Pages変更なし、実口座/注文/外部送信なし。
RC14候補コードedb18f11f9d258e3eccb06cc7a8446f7686f7921 development/rc14-bulk-price-coverage。RC13は別枝で保全済み。

## RC15候補：独立RC14レビュー指摘、不正な価格一覧の古い候補残留を解消
RC14では旧未保存入力1000,125→旧時点→新重複一覧1000,130/1000,140の入力失敗→新時点を手入力するだけで旧125が保存可能な重大経路が判明。現在の登録価格や観測時刻は正しくても、別一覧の時点が旧未保存候補に適用される問題。RC14は採用せず別枝で修正。
- textareaのinput（貼替・追記）時、一覧入力ボタンでparseする前（成功・失敗共通）、クリップボードの取得依頼fallbackで未保存候補価格を全消去し時点もクリア。失敗時も以前の候補は残さず、登録済データ・時点に変更なしと表示。手入力は本人が新価格を入力することで可能だが、手入力変更時も時点再入力を要求。既存の対象口座、入力範囲、明示確認・保存ゲートを維持。
- 合成軽量VMで実portfolio.js一括更新ハンドラを実行：旧125→textarea差替だけで候補/時点空、新時点手入力で旧価格を保存できず、重複parse失敗後でも新時点だけではconfirm/save呼出なし・登録価格120と時点不変、本人の新手入力131で時点再入力後だけ保存成功を確認。モバイル実操作回帰にも同じ経路を追加し既存チェック維持。軽量Node全suite・構文・静的整合合格。版とPWA cacheをRC15へ更新。独立再審査、専用CIの実ブラウザ回帰確認まで候補、main/Pages/実口座/外部送信/注文変更なし。実iPhone/SBI・UI秒数は未確認。
RC15修正候補f23febe30c007b231488c4385d5c50b206106761 development/rc15-bulk-draft-invalidation。

## RC15基準凍結：独立再審査・専用CI合格（正式公開ではない）
RC15コードf23febe30c007b231488c4385d5c50b206106761、前記docs9c315e5f57a069e23add473cd820b15c9fb95cd9。独立再審査は主要5blob一致、実ハンドラVMで旧値再認証・重複入力・clipboard fallback経路の遮断、正常3ロットと未入力/別口座保持、明示新手入力の時刻再入力を合格判定。
[専用CI 51937696373](https://github.com/primalscream75/trade-risk/actions/runs/51937696373)（ci/verify-rc15-f23feb、88fce3e69fe6a875f74c55a9a2c9bc8e07305afa、workflow push対象1行のみ）verify160580921848/mobile_smoke160580922246両success。直接ログで純粋価格coverageと実ハンドラVM、Chromium/WebKit320/390のモバイル（新一覧/重複エラーで旧候補と時点消去、時点なし/新時点だけで保存不可、手入力の新候補再登録）、PWA49 exact旧版更新・失敗保全・all-tabs-close/raw保持/offline、両Engineの実2タブ・restore/export/rollback、期間予算、縮小UI、撤退履歴UI全回帰合格。RC15を次工程基準として凍結。main74e835d/Pagesは不変。実iPhone、実SBI、実操作60/20/60秒、ユーザー受入、正式公開は未確認・未承認。実注文や外部送信は行わない。

## RC16候補：S撤退価格への接近・到達を登録値で明細確認
RC15凍結8bf55ca866c55b6db286327037cdfa0937046066。既存のDashboard/到達突破件数、Quality/Home未設定・突破警告、撤退価格変更履歴は保持。未実装だった「本人が指定する撤退までの近さ」を、既存の全口座リスク・ダッシュボードの集計範囲に連動して表示する一件のみ追加。リアルタイムや自動注文・外部通知ではない。
- 同じ建玉の登録価格と現在登録されている撤退価格を比較し、現物/信用買は(価格−撤退)/価格、信用売は(撤退−価格)/価格で不利方向の距離を百分率表示。0以下なら到達・突破相当、正で本人指定幅以内なら接近、幅外は登録値の参考件数だけ。初期幅は空欄（自動設定・保存なし）、未指定/不正なら接近判定なし、到達相当と未確認の表示は維持。明細/口座/区分/lotを混同しない。
- 登録価格の観測時点は既存PriceUpdateの明示provenance、24時間以内、未来でないことが条件。未設定・異常値・方向不明・古い/未来/旧版不明は未判定、未確認の登録価格でも到達相当の場合は注意情報として残す。JST実価格時点を表示し、過去の実際の到達・約定を示さない（撤退条件はその後変更され得る）。登録済み明細のみで網羅性・現時点の安全は判定しない。銘柄価格・遅延や注文はSBIで確認。時点の更新は最も早い24時間期限に端末内で再描画、画面選択/復帰でも再評価。市場監視・ネット接続やバックグラウンド通知なし。
- 純粋合成Nodeで買い/売り/現物、等号・突破、幅境界、幅外、古い24hちょうど・未来・時点欠落・撤退欠落・不正入力、別口座、全体無変異・幅未指定/不正を追加検証。既存軽量Node全PASS、JS/CJS構文確認。モバイル回帰に320/390の選択口座、幅未設定→6%接近→1%幅外、他口座非表示、raw/revision全不変を追加。PWA RC16識別、資産数49同一。重いローカルブラウザなし、独立レビューと専用CIまでは未採用。実iPhone/SBI/操作時間・公開・注文は未確認/未実施。
RC16候補コード05f3157e989cd626cbd17b13b2cd996ce7414ca5 development/rc16-stop-proximity。

## RC17候補：独立RC16レビューの接近境界・入力範囲を修正
RC16の浮動小数点distance<=thresholdで、現物/信用買100→93・7%、信用売100→107・7%、110→107.8・2%等が数値誤差により幅外になった。本人が指定した「以内」の境界を見落とすため修正。もう一件、画面の最小0.01%に反しcoreが0.001%等を受理した問題も整合。RC16を保全し採用しない。
- 有限正数として扱う価格/閾値をNumberの正規10進表記（指数表記含む）から桁揃えした整数へ変換し、BigIntで(価格−撤退)×方向×100 <= 価格×指定幅を厳密比較。小数％計算の丸めで境界を取りこぼさず、任意の許容幅で真の幅外を含めない。実数表示は従来通り、注文や価格の無限精度保証ではない。0.01〜100%以外は接近未設定/不正扱いとし、到達・未確認の既存表示を維持。
- 合成Nodeで現物/信用買/信用売の整数7%、小数2%、各直外、等号と突破方向、0.01%ちょうど、.009/.001未判定、指数表記、24h期限/未来時点の未判定を回帰。全軽量Node合格、mobile CJS構文、静的207合格。モバイル回帰に画面最小値未満の未設定表示も追加。PWA RC17版識別。独立再審査と専用CIまでは候補、実iPhone/SBI/公開/注文なし。
RC17コードe176618f11642340ac4655d0e575cf03c0702b34 development/rc17-stop-proximity-boundary。

## RC18候補：専用CIで発見した一時入力の設定保存を修正
RC17独立再審査は主要5blob一致、現物/信用買/売の7/2/0.01%境界と直外、指数表記、時点ゲート、不正幅拒否合格。専用CI51939385018（ci/verify-rc17-e17661、9d26daafef43b3272513c8118d3dbb7ed2ccecd6）verify160586200921 success、mobile160586201288は初回mobile smokeの「distance input is read-only」失敗、後続PWA/2タブ/期間/縮小/履歴は未実施。直接ログで設定rawにdashboardStopDistance:""→"1"が保存されていた。既存app.jsがinput[id],select[id]を一括で設定保存・復元するため新規一時入力も自動対象だった。登録口座/建玉は変わっていないが一時入力仕様を破る実装の問題。テストを弱めず修正。
- app.jsの一括保存・hydration対象からdashboardStopDistanceのみ明示除外、その他の設定入力・保存経路不変。版/PWA cache RC18。既存軽量Node全PASS、静的208（除外確認追加）。従来の4鍵raw/revision不変assert維持。他設定保存後もキーなし、幅を非空のままreloadで初期空欄を確認するブラウザ回帰を追加。
- RC18 appコード65495b6e55fd9c770cc9990a289f6a7ad87003a0、ブラウザテスト追加35df17939f720fcf0df108c093db729ebea5ef25、development/rc18-transient-proximity。独立確認・専用CI全合格前は未採用。main/Pages不変、実iPhone/SBI/操作時間/注文未確認・未実施。

## RC18基準凍結：独立審査・専用CI全合格（正式公開ではない）
RC18独立審査は合格：旧設定の該当キーをhydrationせず次の通常保存で除去、一時入力でraw/revision変化なし、他設定は正常、PWA版とテスト妥当。コード65495b6e55fd9c770cc9990a289f6a7ad87003a0。追加テスト35df17939f720fcf0df108c093db729ebea5ef25、別設定dashboardShock 11→10のraw・revision確定を待つ強化テスト17eaad182b58276dd952964b1cb8168302f9965f。
初回RC18 CI51939828542（06a7db741fa472e61dd53c13aff4491789e83f04）verify160587606823 success、mobile160587606537 failure。直接raw差分は新フィールドが存在せず、直前のscope選択の通常設定保存 dashboardScope:"all"→"wife" とrevisionだけ。before snapshotを非同期commitの確定前に採取したテスト競合。アプリは変更せず、直前scope保存がwifeとして永続確定、GuardedStorage非busyを待ってから採取する待機を追加（4鍵不変、別設定commit、reload後空のassertを全維持）。テスト専用77a6ef7f0e025ef44db46e600fed9fae477e23a7、development/rc18-scope-commit-test。
[再CI 51940050175](https://github.com/primalscream75/trade-risk/actions/runs/51940050175)（ci/verify-rc18-77a6ef、1ab98fe67414d517be0ec835f622c129de88c593、workflow push対象1行のみ）verify160588320057/mobile_smoke160588319590両success。直接ログ：10進境界/不正幅/時点ゲート・静的208、Chromium/WebKit320/390の画面操作、新接近入力の4鍵不変、他設定11→10でrevision確定かつ一時キーなし、reload後初期空欄、選択口座分離。PWA49 exact旧公開版→RC18 coherent更新・失敗保全・all-tabs-close/raw保持/offline、両engineの実2タブ競合/restore/export/rollback、期間予算、縮小、撤退履歴全回帰PASS。RC18を次工程の保全基準に凍結。main74e835d/Pages未変更、正式公開・実iPhone/SBI/操作秒数・本番口座での試験は未確認/未承認。

## RC19候補：Sデータ入力の外部OCR依存を監査し、画像経路を安全側停止
RC18凍結1765b17bf37671d4aa72e68890a5098dd9780024。OCR-SAFETY-REVIEW.mdにTesseract.js v5.1.1の公式タグ資料、既存実コードと不明点、再開の条件を記録。旧版の自前コードはFile→BlobURL/Canvas→workerで画像HTTP送信箇所は確認されなかったが、same-document外部CDN scriptと既定worker/WASM/英日辞書、PWA管理外の配信物は未監査。外部画像送信ゼロとは断定できず、実漏洩も確認していない。実画像・口座情報・認証・市場データを使わない。
- 別候補のみ、画像のHTML選択・OCR起動ボタンを初期無効、旧CDNロード・worker生成・画像読み込み経路をimport.jsから除去。プログラム経由のclickでも停止理由だけ。画像変更イベントでも手動候補を失わない。以前のOCR parser/ROIコードとRC18基準を保全（恒久削除を決めない）。UIは「明細取込」、停止理由、本人目視による手動追加と端末内で用意した文字貼付を明示。口座別候補・重複防止・不明価格の保存ゲート・価格観測時点とは別の取り込み時刻を維持。旧版の「画像外部送信していません」との未検証保証文を候補から除去。公開版は変更せず画像利用の再開を推奨しない。
- 軽量Node全PASS、静的212（初期無効/動的外部/画像処理経路なし/強制click停止/手動テキスト/検証維持）、JS/CJS構文確認。実mobile回帰に合成file強制clickでloader未起動・手動候補保持、端末内合成テキストから候補生成、外部requestゼロを追加。実実行は独立確認・次回まとまったCI前で未確認。PWA版RC19、資産49。実機/実SBI/操作時間未確認。
- 再開条件：Tesseract本体・worker・WASM/core・英日辞書等を許諾/ライセンス/hash固定、外部fallback禁止、CSPと隔離ローカルworker、ネットワーク遮断で初回から合成認識と欠落/重複/口座分離/更新回帰を検証。依存ファイル取得・外部通信・追加契約は今回なし。従来のOCRソースは旧branch保全。実画像使用は別確認。
RC19候補コード61eb0b2e1cee863ffe135d72851a201254883f95 development/rc19-ocr-safety-gate。

## RC20安全ゲート候補：独立確認・専用CI合格
RC19独立審査合格：強制画像イベントでもFile read/network/saveが0で、手動候補維持、端末内の合成文字貼付正常。RC19コード61eb0b2e1cee863ffe135d72851a201254883f95を保全。追加の実行面縮小としてRC20ではsbi-image-ocr.jsをHTML scriptとPWA precacheから除外し、ソースファイル自体は残して既存の純粋OCR価格解析テストを保持。既存SbiCash/text importerのロード順は保持。追加の静的テストで実行/キャッシュ除外・ソース保持、ブラウザでグローバルSbiImageOcr未実行を確認する。PWA48資産・RC20識別。軽量Node全PASS、静的210（除外資産に伴うチェック数差）。
[専用CI 51940962550](https://github.com/primalscream75/trade-risk/actions/runs/51940962550)（ci/verify-rc20-e1473c、0f39fe4be93e9aadb3234564c25a4aa9532445de、workflow push対象1行のみ）verify160591177944/mobile_smoke160591177664両success。直接実ログで既存純粋OCR/cash/draft/時点検証・静的210。Chromium/WebKit320/390で画像選択と起動無効、合成File強制イベントでもTesseract/SbiImageOcr未実行、手動候補保全・端末内合成文字から候補、外部requestゼロ、既存保存ゲートなどを確認。PWA48 exact旧公開版→RC20・失敗保全・旧タブ閉じ・raw保持/offline、両engine実2タブ競合/restore/export/rollback、期間予算、縮小、撤退履歴もPASS。
RC20候補コードe1473c36110f53da826fe3f42b6f51d3a8f84de8 development/rc20-ocr-module-isolationを保全基準とする。画像OCRを正式版から恒久削除する判断は行わない。現在公開main74e835d/Pagesは旧版のままで未監査外部OCRの無送信を保証しない。画像OCR再開はOCR-SAFETY-REVIEW.mdの許諾/hash/同梱/無通信合成認識の条件を満たして独立審査後。実画像・SBI・iPhone・操作時間・公開は未確認、実注文・外部送信・追加契約なし。

## OCR安全再開の実現性調査（別研究枝・実装なし）
RC20保全 e2a8d17c08819759371edce62ea0afca66381b78。OCR-OFFLINE-REOPEN-DESIGN.md に公式Tesseract.js 5.1.1/同core、英日言語NPM1.0.0 / 4.0.0_best_int、package SRIとライセンス、必要資産の公開metadata（個別core未取得）・同梱/版管理・CSP/sandbox/Pages配信制約・無料代替を記録。npm registryとjsDelivr公開metadataだけ取得し、実ファイル・巨大依存DLや実画像・口座・注文・外部送信はなし。
- 候補必要資産は本体/worker約190KB、英日圧縮辞書約4.98MB、core個別未確認（全package上限30.5MB）、既存資産約0.33MBを含む概算上限36MB、旧新OCRキャッシュ併存72MB程度＋動作メモリ。展開package全体64.0MB。実サイズ/RAM/iPhone quota未測定。依存を取得してLICENSE/NOTICE/manifest実SHA-256を検証するまでは再開不可。
- 技術的には同一origin版固定・ローカルworker/core/langPath・版別staging cache/失敗時保全・外部fallbackなしでオフライン候補を作成できる見込みだが、別workerのCSP/隔離、GitHub Pagesのworker response CSP、実ブラウザの初回オフラインと破損時、実機容量・精度は未確認。半日以上の作業見積り、実機/安全ゲートで終了未確定。正式版の再開を決めない。
- 無料代替はApple公式テキスト認識表示。本人が合成画像でオフライン（Wi-Fiも切断）コピーの確認、実用途・データ許諾とiCloud等の条件を確認できる場合に限り端末内の文字貼付/候補確認を検討。オンライン送信・共有せず、うまくいかなければ手入力。OCR起動は保留、現公開版の安全性を保証しない。今回CI/実装/公開変更なし、戦国優先。

## 2.0受入の棚卸し・RC21共通信用ゲート修正候補
RC20保全 e2a8d17c08819759371edce62ea0afca66381b78。RELEASE-2.0-ACCEPTANCE.mdにPRODUCT-BRIEF/DIRECTION/REVIEW/RELEASE-CHECKLIST/FIELD-TESTと最新実装に基づく全S/A棚卸し、合成4口座・信用買売・複数テーマ/ロット・予算・接近/履歴・縮小・バックアップ/競合/PWA・価格時点不明・OCR停止の実機受入17項目、予想数値、60/20/60秒目標を整理。実機/実SBIは未実施。正式2.0/公開は別承認。Aイベント/全憲法点検未実装、TradingView等の自動取得は規約により保留、関連現物の全件性/明示信用0の実証は別残課題。
- RC20合成再現：現物1件・信用建玉0件、明示されている保証金建代金-1または「不明」でcreditCoverage=正値なし→creditReconciliation valid→pretrade within-budget。資料無し/明示0とは異なる。共通creditReconciliationの0件分岐で存在するmargin/evidenceの建代金・件数が欠落・非数・負・boolean・不正構造なら照合未判定。正値の既存信用建玉欠落判定・明示0かつ整合・資料なし現物口座と、信用ありの既存件数/建代金/時点ゲートを維持。
- BackupCoreでは信用0件で正値/不正証跡を伴う通常バックアップ作成・復元を拒否。旧prepareが証跡をnullへ失効することで信用情報欠落が隠れることを防ぐ。既存不正margin拒否にも元rawの別形式救済を案内。正当信用あり、資料なし/明示整合0、旧バックアップの時点失効・ロット/撤退/履歴保全を維持。通常復元不可の元raw救済は既存導線を利用。合成テストで通常作成/復元拒否と2鍵raw不変を確認。
- 共通合成回帰で15不正例、買/売、口座隔離、Dashboard/Readiness/Quality/Home/Portfolio/pretradeの未判定、株数縮小提案抑止、既知超過保持、明示0/資料無しを確認。全旧軽量Node/構文合格。実モバイル回帰に合成負建代金の未判定と不正証跡backup拒否/raw不変を追加。PWA RC21識別、画像OCR停止維持。独立再審査と実CI未実施、公開main/Pages不変、実口座・注文・外部送信なし。
RC21候補コード591d942a12585e82c3d9697288f8676a022c3fa6 development/rc21-malformed-credit-evidence。

## RC22候補：通常編集での旧信用証跡消失を修正、明示ゼロ照合を限定追加
RC21独立レビューで、信用登録0・価格確認済み現物1件・margin:null・旧reconciliationEvidenceの正値で未判定になる状態から、通常建玉編集/価格更新/取り込み/削除のinvalidateReconciliationが証跡をnullにし、同じ口座がwithin-budget/dashboard riskCompleteになる重大経路を実helperで再現。既存PeriodLoss・StopHistoryの保存前検査が通過し、その後通常バックアップも可能になることを確認。RC21は保全し未採用。
- 共通invalidateReconciliationをreconciledAtのみnullとし、旧正値/不正な件数・建代金を歴史的証跡として保持。通常編集は確認し直した証拠ではない。信用ありの新規照合が成功すれば従来どおり照合証跡を置換。旧正値資料の不整合は普通の編集や保存では解除しない。
- 既存照合画面で本人明示の「0件・0円」を入力可能に変更。対象口座に登録信用0件・保証金資料principal厳密0・登録時刻24h以内かつ未来不可・本人確認を要求し、空欄/null/boolean等の0化、片方0、正の既存信用、旧い/未来/資料欠落を拒否。成功時にだけ旧証跡を0/0へ置換。新しい時刻付き0確認は編集・期限・時点不一致で未判定になる。旧数値のみ整合0・資料なしの既存現物口座仕様は保存互換上維持。実SBI画面の自動的真正性・全件性は保証しない。
- 新時刻付き明示ゼロは通常backup/復元時に過去証跡0のみを残し、確認時刻/margin時点を失効する。時点失効の0記録を不正金額と混同せずbackup可能、復元後の再確認が必要。信用ありの既存照合失効・通常復元の拒否とraw救済・不正/正値証跡のゼロ行バックアップ拒否を維持。
- 合成VMで実portfolio無効化helper、正値/不正証跡保持後の未判定・通常backup拒否、時刻付きゼロ確認失効・復元後も不確実、SBIゼロ照合の空/片方0/他口座/期限/未来/登録信用あり拒否・明示0成功確認。全既存軽量NodeとCJS構文PASS。実モバイル回帰に通常現物編集→過去証跡保全、margin0編集だけでは旧正値証跡解除せず→0件・0円明示照合で解除の操作確認を追加。PWA RC22版識別。独立再審査・専用CI前、main/Pages/実口座/注文変更なし。
- 残検討：過去の証跡が元々なく保証金資料正値のみを0へ上書き、または既存信用明細だけを削除する場合の履歴保存。現RC22の証跡保持とは別の網羅性課題として親レビューと相談、必要なら過去資料または登録数値を未照合の歴史記録に保存する設計に移行。
RC22コード8714bc1fd0bfea934c3c0e5dcfa2f30f9fb6173f development/rc22-retained-credit-evidence。

## RC23候補：信用確認要求の歴史マーカーと復元時の文字型zero証跡
RC22独立で3経路を発見。A: 旧margin正値・照合証跡なしで保証金フォームの建代金を0へ変えるだけで未判定→予算内。B: margin/証跡なし、最後の信用登録行だけ削除して現物が残ると未判定→予算内（実決済確認なし）。C: 時刻付き文字列0/0の失効証跡を復元すると厳格型比較で消去され、zeroConfirmationStale→valid。RC22は未採用保全。
- 共通Portfolio.invalidateReconciliationは、変更前の対象口座の信用登録行の存在、信用行0でも旧margin/証跡の正値・不正を検出し、creditHistoryRequired:trueを永続保持。実取引をした証拠ではなく再照合を要求する歴史マーカー。保証金フォームは置換前に呼ぶ。既存建玉の編集/削除/口座移動、取り込み、価格更新も対象口座の同じ無効化を通る。マーカー/証跡を残しreckonedAtではなくreconciledAtのみ失効。共通creditReconciliationはマーカー存在時未判定（既知の欠落信用は元警告を保持）。成功したSBI件数・建代金の明示比較の本人確認時だけ古い証跡を置換しマーカー解除。既存信用あり正常照合は復帰、資料なし/旧明示整合0は互換。別口座に伝播しない。
- 信用登録0かつマーカー/不正/正値資料の矛盾は通常バックアップ作成・復元拒否とraw救済を維持。信用行ありバックアップはマーカー含めて保全・復元して照合時点は失効。時刻付き文字列型0/0を共通数字判定で認識し、復元時にはcount/principalを数値0へ正規化して過去証跡を残し、時点失効のままにする。旧ファイル全置換で元々マーカーのない過去を推測することはしない（既存全置換の同一ID歴史保全は別検討）。
- 実helper VM・合成テストでA/B/Cと不正margin置換、他口座分離、既知超過保持、過去の見かけ上freshな証跡とマーカーの不整合、信用あり復元でマーカー保持を確認。staticでmargin置換/信用削除前capture、成功比較箇所だけ削除を確認。既存RC22モバイルの証跡保全・0明示比較の回帰にマーカー保持/解除のassert追加。全軽量Node/構文/静的212合格。RC23 PWA版識別、独立再審査後に実CI。main/Pages・実口座・注文変更なし。
RC23コード95e2ec611b859f3eab428b84faff054abc3e11bd development/rc23-credit-history-marker。

## RC23独立再審査・専用CI開始と別課題
独立確認：主要6blob一致、A/B/Cの実mf置換/last-credit削除/文字列ゼロ復元の再現経路すべて未判定維持、明示比較0/0の本人確認だけ解除、他口座隔離、標準Node合格。専用CI51944631710 (ci/verify-rc23-95e2ec, 7cccd785e6b0857dd6c84b141e3ae9cddaf13229、workflow push対象のみ) verify160602723501成功、mobile160602723141は依存インストール中、最終判定保留。
独立別課題：過去markerのない同一ID旧バックアップ全置換では、元の現在信用確認要事実が消える（現在元データの情報をprepareが知らない既存仕様）。CREDIT-RESTORE-CARRY-DESIGN.mdに限定案を記録。本人確認後に現行確証済rawをreadConsistentで取得し、同一口座IDのmarker/信用登録/不正資料/時刻付き0確認だけ安全側持ち越し、旧ファイルの数量/価格/履歴/設定置換・別ID分離・明示全消去は維持。書込みは既存CASで競合拒否。旧版ファイルは読み込み可能のまま未確認、実SBI照合は別。今回は設計のみ、正式公開/main/Pages変更なし。

## RC23 CI結果確定（アプリ失敗と区別）
専用CI51944631710 verify160602723501 success、mobile160602723141 cancelled。直接ログ：2026-12-26 12:00:43 UTC npm install playwright@1.56.1 / npx playwright install --with-deps chromium webkit開始。12:15:51 operation was canceled、12:15:52 npm exec playwright install --with-deps orphan process終了。モバイル実ブラウザ試験に入りさえせず後続のPWA/2タブ/期間/縮小/履歴はすべてskipped。依存導入中止でありアプリ不具合・合格とは判定しない。RC23独立修正合格とverify結果は保全、正式採用/凍結保留。重複CIを行わず次限定RC24への進展を優先。

## RC24候補：現行同IDの信用確認要求を旧バックアップ全置換で保全
RC23別経路の独立再現（markerが存在する現行口座a→同IDの旧cash-only file復元→価格確認だけでwithin-budget）を修正。CREDIT-RESTORE-CARRY-DESIGN.mdの限定案どおり、通常復元の本人確認後にbusyを設定し、GuardedStorage.readConsistentで現行2鍵の確証済みrawを取得して現在portfolio JSONを読み、同IDだけの過去信用確認要求をbackup準備時にcarry。現行creditHistoryRequired/信用行または不明kind/不正や欠落信用資料/時刻付き0確認がある口座のみmarkerを持ち越す。別ID・過去額/証跡値/現在建玉はコピーせず、復元先データを勝手に合算しない。旧ファイルの形式・数量/撤退/履歴/期間/基本設定の置換と価格・信用時点失効を保持。元々資料なし/旧数値だけ明示整合0の現物口座仕様を維持。明示全消去に口座復活なし。現行raw読取り・解析・最小ID整合の不明は書込み拒否と元raw保全。read後の競合は既存GuardedStorage.writeのlock/CASで拒否。確認文に同IDの確認必要記録を引き継ぐ旨を追加。
- 純粋BackupCore.prepareと同期restore合成回帰：同IDのmarker・旧信用行・不正資料・時刻付き0・不明kind、別ID/同名別ID/非対象口座、旧数値明示0/資料なし、原データ無変異、復元後価格再確認しても対象だけ未判定、明示全削除で復活しない、現行不正raw/重複/孤立明細拒否・元2鍵不変。既存全軽量Node、静的212、JS/CJS構文PASS。実mobile回帰追加：現在markerあり→同ID旧cash-onlyファイルを通常UIから復元→reload、現在金額を混ぜずmarker保持、価格時点再入力でも未判定、保証金0更新だけで解除せず、明示0照合のみ解除。RC24版/PWA識別、画像OCR停止維持。独立再レビュー・まとまった実CI前、現行公開main/Pages不変、実口座/注文/外部送信なし。
RC24コード6ce82cfffa2b5a86d4b48c998d009ae19e20b084 development/rc24-restore-credit-carry。

## RC24独立再審査・専用CI結果（ロック順序回帰で正式採用保留）
RC24主要8blob一致、独立審査は実backup.js+GuardedStorage+StorageGuard+BackupCoreの合成で同ID marker/旧信用/正値証跡/不正marginのcarryと未判定、別ID・資料なし、取消・全消去・破損・CAS競合保全を合格確認。
[専用CI51953179335](https://github.com/primalscream75/trade-risk/actions/runs/51953179335)（ci/verify-rc24-6ce82c、94363686ad5ca00e3bf2c81b7a1bc502f7bb8c83、workflow push対象のみ）verify160629427777 success。mobile160629428134は依存導入成功、Chromium/WebKit320/390すべて成功（同IDcarry実復元・価格再確認・明示0照合含む）、PWA48 exact旧公開版→RC24更新/失敗保全/旧タブ閉じ/raw保持/offline成功。続く2タブ実ブラウザtest-two-tab-storage.cjs:121で「export ordered after restore reads exact new portfolio」失敗。後続期間/縮小/撤退履歴ブラウザはskipped。
- 原因：旧版が書込1ロックで実行していた復元をRC24でreadConsistent→writeの2ロックに分離したため、先行復元のreadとcommitの間に後続通常backup exportが割り込み、従来の復元/エクスポート順序を維持できなかった。直接ログの旧portfolioとの差分、テストの実ロック待機順と現行backup.jsを確認。旧新バイト混在を今回証明したわけではないが、既存の期待順序を壊した実回帰。2タブ試験を弱めない。
- 次の限定修正案：GuardedStorage内の同一排他ロック/確証済みbefore snapshot/CASでBackupCore.prepare(backup,currentPortfolio)を同期生成し、そのまま通常2鍵commit・fence advance・失敗rollbackを行う専用API（または既存write生成引数）へ統合。backup.jsの別readConsistentを除去し、現行データの破損/復元拒否はcommit前に停止・raw保全、通常read/write/削除の既存順序を維持。別候補で独立チェック・全回帰が必要。今回はCI1回だけの制約通り再実行/実装しない。RC24凍結保留、公開main/Pages不変。

## RC25候補：復元準備・同ID信用carry・CAS確定を同一ロックへ統合
RC24の実ブラウザCIで先行restore→後続exportの順序回帰を確認し、別枝で根本修正。GuardedStorageの既存write共通処理writeOperationに同期prepared builderを追加（writePrepared(target,prepare)）。対象鍵の明示/重複/未知・戻り値の鍵/文字列またはnullを検査。既存排他ロック内でStorageFence.coherent→期待rawとrevision照合→確証済みbefore snapshotの凍結コピーから同期prepare→既存StorageGuard.commitLocked→fingerprint advanceを通す。同じロックを解放せず、prepare拒否/不正な現行rawならcommit前に停止、従来の競合・失敗rollback・no-lock/IDBの未判定を保持。通常write・全消去・export readConsistentは従来共通経路のまま、復元の外側readConsistentは除去。backup.jsから同一ロック内のbefore rawでBackupCore.prepare(backup,currentPortfolio)し、同ID信用markerの引継ぎ/別ID分離/旧形式/取消/全消去・時点の失効を維持。独立したread/writeの割込を解消し、先にロック待ちした復元の後には確定した新状態のexport、逆順では旧状態のexportを保証する設計。
- 軽量合成は実GuardedStorage/backup.js/StorageGuard/BackupCoreを2つの独立VMコンテキストで共通FIFOロック・合成fence・storageと接続して実施。先行restore→後続exportと逆順の両方で値が一致、各操作lock1回のみ、同IDmarker carry、準備例外/不正対象/破損raw拒否、取消、期待revision競合、fence失敗両鍵rollback、明示全消去を確認。合成fenceは実IndexedDB/ブラウザの証拠ではない。既存本物test-two-tab-storage.cjsの強制順序・renderer遅延・原assertは一切変更せず、RC24実同ID復元mobile回帰も保持。全旧軽量Node・JS/CJS構文・静的212合格。CIは独立再レビューまで起動しない。
RC25コード8602e7f0e7f41b582c0ebb5ae4313c77a2cb3046 development/rc25-atomic-prepared-restore。RC24は保全、最終公開未承認・実iPhone/SBI未確認、main/Pages不変、実口座や注文外部送信なし。

## RC25基準凍結：独立再審査・専用CI全合格（正式公開ではない）
RC25コード8602e7f0e7f41b582c0ebb5ae4313c77a2cb3046／前記docs644550b6cde6187161d0a14fcb5d2bff4de5b6ef。独立審査は主要8blob一致、既存2タブ実assert同一、実backup handlerで両順序1lockずつ、4口座同IDcarry/別ID分離、CAS競合、fence失敗rollback、非同期builder拒否・raw不変を合格判定。重大新規欠陥なし。
[専用CI51954109023](https://github.com/primalscream75/trade-risk/actions/runs/51954109023)（ci/verify-rc25-8602e7、2dbbb120a8ba8ee0985a0d56d3f5b2fa9b9f9ebe、workflow push対象1行のみ）verify160632417451/mobile_smoke160632417717両success。直接実ログで同IDcarry・歴史marker・実prepared restore FIFO/例外/取消/競合/rollback/削除のNode、静的212、Chromium/WebKit320/390のモバイル（不正資料/明示0/旧復元価格再確認でも未判定の実操作含む）、PWA48 exact旧公開版→RC25更新/失敗保全/全タブ閉じ/raw保持/offline、RC24で失敗した両engine実2タブrestore/export両順序・強制renderer遅延・永久不整合時保留・競合/復元/全消去/rollback/no-lockが同assertで合格、期間予算/保有縮小/撤退履歴全回帰成功。CIは1回のみ。
RC25を次の保全基準として凍結する。旧公開版の画像OCR無通信は未監査、RC25は画像OCR停止中。実iPhone・SBI同時点の実値照合・操作60/20/60秒・実利用受入・正式2.0/公開は未確認/未承認。現行main74e835d/Pagesは変更せず、実口座・取引・外部送信なし。次はRELEASE-2.0-ACCEPTANCE.mdの合成実機受入と安全・操作性の未達を優先し、不要な機能数・反復テストを成果にしない。

## RC26候補：A優先・注文前の手動イベント確認（一時表示）
RC25保全5f5fff7807dd5edd521a29c7914fc11bcbc54e09、CI51954109023全合格。最新RELEASE-2.0-ACCEPTANCE.md/コードを再棚卸し：Sの期間予算、撤退履歴/近接、保有/追加縮小、注文前/4口座・時点・保存ガードは既実装。残Sの合法自動価格/実OCRは許諾/隔離/データ品質未証明、実機SBI同時値/関連保有全件性/実操作時間は本人受入が必要で、この枠で外部取得や実口座に手を出さない。AのRR・ナンピン・通常撤退/急落仮定・ストレスは既実装で重複しない。日々の持越し判断で決算・重要イベントの見落としを防ぐ補助は未実装のため、最小の本人手動確認を選定。
- 注文前の折りたたみ欄に「未確認／保有期間未定」「予定あり」「確認した範囲で予定なし」の選択のみ追加。非折り畳みsummaryに選択状態を常時表示、予定ありは撤退価格を飛び越えるギャップ損失と既存の急落試算を確認する注意、予定なしは本人の予定保有期間における確認範囲のみ・未知イベント/価格変動/発注安全を保証しない。実イベント自動取得・暦・推奨・発注なし。元の数値予算・既知超過・信用/期間の未判定を変更しない、選択不要で現行注文操作は進められる。PWA既存資産数維持。
- 純粋PretradeView.eventReviewは本人選択を現在の口座・正規化銘柄コード・確認操作時刻/JST日付と結び付け、無効/未来/古い/異なる口座や銘柄を未確認とする。照会範囲で予定なしは正当コード必須、コード無しでも本人申告「予定あり」の注意を消さない。新注文/口座/銘柄/売買区分変更・JST日付変更・reloadで失効。入力は画面内一時状態のみ、id付き汎用設定保存には含めない。実価格時点・外部イベント情報の証拠ではない。
- 合成Nodeで未知/予定あり/予定なし、別口座/銘柄、JST日付境界・未来・不正時刻/入力・コード無し、既存数値判定の独立ゲートを回帰。全軽量Node/JS/CJS構文合格。mobile既存回帰にsummary/注意、選択前後の4鍵raw/revision不変、数値判定/既知テーマ超過不変、銘柄変更/新注文/口座変更で解除を追加（実ブラウザは未実施）。RC26版識別、画像OCR停止維持。独立レビュー→必要なまとまった無料CIまで候補。実iPhone/SBI/操作秒数・正式公開は未確認/未承認、main/Pages不変、実口座/注文/外部データ取得/有料契約なし。
RC26コード82c0f4015b0691e5188cc8af3a528de737056bc0 development/rc26-manual-event-review。

## RC26フォーム表示整合・専用CI（実機/公開未確認）
独立Astra代替の品質審査は主要7blob一致、実ハンドラ・JST日跨ぎ・外部送信なし・既知超過保持を合格確認。小課題：ブラウザの履歴復元で一時記録がないのにselectの旧選択値だけ残りうる。再描画時に未確認なら記録とselectを未確認へ同期、有効な一時記録がある場合は記録値へ同期する最小修正。予算判定・保存・保有データ変更なし。ブラウザ回帰はselectのみ偽復元→未確認と、現在有効な本人記録→その選択維持を別々に追加、既存assert維持。全軽量Node/構文合格。
修正版コード970c435fb7dd0e4f52ce2d437cebcdf31defc53d、[専用CI51967318587](https://github.com/primalscream75/trade-risk/actions/runs/51967318587)（ci/verify-rc26-970c43、c9f0ce98f1db04017ccc7608f134cbb04d081e69、workflow push対象1行のみ）。verify160673955511成功、mobile160673955058依存導入待ち。CI1回のみ起動、再実行なし。現時点では凍結保留、main74e835d・公開Pages不変、実iPhone/SBI/操作秒数・正式公開未確認。

## RC26基準凍結：専用CI全合格（正式公開ではない）
前記CI51967318587 verify160673955511/mobile160673955058両success。直接ログ：Chromium/WebKit 320/390実モバイル全4ケース合格（フォーム値のみの偽復元と有効な本人記録の同期、折畳み表示、予算既知超過保全、4保存鍵不変、口座/銘柄/次注文で解除を含む）、48資産exact PWA旧公開版→RC26更新/失敗保全/全タブ閉じ/raw保持/offline、両engine実2タブ復元/全消去/保全/競合/rollback/export順序/no-lock、期間予算・保有縮小・撤退履歴も全合格。一時イベント確認は本人の申告であり実事件予定の検証や取引安全を示さない。
RC26コード970c435fb7dd0e4f52ce2d437cebcdf31defc53dを次開発基準として凍結。未確認は実iPhone・SBI同時値/全件性・60/20/60秒操作・実利用受入、オフラインOCR安全再開（候補は画像停止中）、正式2.0/公開。main/Pages不変、実口座・注文・外部送信なし。

## RC27候補：追加建玉の数量リスクと撤退条件の緩和を分ける
RC26凍結8372b41949db6b730bd5237271155a0b940253a5（CI51967318587全合格）を保全。RELEASE-2.0-ACCEPTANCE.md/現行コードのA棚卸しではRR/追加平均建値・数量・損益・急落・イベント本人確認が既実装。ただし追加建玉の「追加前の撤退時損益」は既存の撤退価格ではなく新撤退価格を使う仮定計算だった。既存撤退価格を不利に移動して平均単価が下がることによる誤った安心感を防ぐ規律支援を優先し、持越し試算・一般チェックリスト重複を避けた。
- 既存追加建玉画面で従来比較を「追加前（同じ新撤退価格の仮定）」と明示。追加前に決めていた撤退価格を任意で1入力し、以前の撤退条件での損益、撤退価格変更により既存株に加わる損失、追加株だけの損失、以前の条件からの合計損失増減を分離。買いの引き下げ/売りの引き上げは損益にかかわらず不利変更を警告。未知の以前価格は未確認として変更損失を出さない。既存平均・同条件比較・1R試算を保ち、単独試算と明記、口座別予算・価格鮮度・実逆指値・発注可否を判断しない。
- 新以前価格は画面内一時入力のみ（汎用保存対象外のname属性）。売買方向・既存平均・既存数量変更で消去、reload/履歴値のみでは受理しない。追加候補価格や追加数量・新撤退価格の変更では本人入力の以前価格を保持。既存口座保存/復元/判定、公開版、外部取得・発注なし。
- Risk.addComparison純粋モデル、合成買/売・緩和/縮小/同条件、旧価格未確認/不正値の非推測、非有限・無効方向を既存CI対象Nodeに回帰追加。既存全Node/構文/静的チェック合格。実モバイル320/390の方向変更、値のみの復元拒否、既存4保存鍵不変、警告と数値を確認する試験を追加したが実ブラウザCIは独立レビュー後。実iPhone/SBI/操作秒数未確認。正式公開未承認、main/Pages不変。
RC27コード9847b8344775d9a93b79f6f2152a1f8f92509040 development/rc27-add-prior-stop。

## RC27基準凍結：独立レビュー・専用CI全合格（正式公開ではない）
コード9847b8344775d9a93b79f6f2152a1f8f92509040／前記docs97035b2e2c658d497ecdef251d5eb78cfd1b9d38。独立Astra6.2審査は主要6blob一致、既存Node test-v13成功、買/売各4ケースにて従来の計算結果保持、実app handlersの軽量VMで旧保存キー混入/空欄は未判定、旧95→追加条件で合計+2500警告、raw/revision書込0、不正0/方向・既存平均・既存株数/reload/pageshowで解除、通常汎用保存に新priorキーなし、既存1R維持を確認。重大な新規欠陥なし。
[専用CI51981592312](https://github.com/primalscream75/trade-risk/actions/runs/51981592312)（ci/verify-rc27-9847b8、0c8aa0816f1911f51d3ae3ed7e451fce756498eb、workflow push対象1行のみ）verify160719104145/mobile160719103831両success。一度のみ起動。直接ログでChromium/WebKit320/390全4合格（新比較表示、方向変更、値のみ偽復元拒否、4鍵不変）、48資産exact旧公開版→RC27 PWA更新/失敗保全/全タブ閉じ/raw保持/offline、両engine実2タブ/復元/全消去/保全/競合/rollback/export順序/no-lock、期間・縮小・撤退履歴全回帰成功。既存の口座保存・判定とは独立した単独仮定。実iPhone/SBI同時値・全件性・60/20/60秒・人間による実画面の誤読/操作負担・WebKit実機のBFCache挙動、画像OCR安全再開、正式2.0/公開は未確認/未承認。次開発RC27基準凍結、main74e835d・Pages不変、実口座/実注文/外部送信なし。

## RC28候補：A優先・注文前の任意利確/リスクリワード
RC27凍結67494ac54d55ba3b27f883918831da333b81ef54、CI51981592312合格を保全。RELEASE-2.0-ACCEPTANCE/現コード棚卸し。Aの単独RR、新旧撤退条件、イベント本人確認、ギャップ/通常撤退/ストレスは実装済み。既存RRは別の単独計算画面にあり、普段の注文前画面で価格/株数を再入力する必要があったため、同じ注文条件による任意の利確シナリオを選定。新規データ連携/評価基準/チェック強制は不要。
- 主要予算のfocusの下にデフォルト閉の任意欄を追加し、本人の目標利確価格1入力で今回注文の撤退損失・利確時仮定利益・損失:利益（費用前）を出す。同じ建値・撤退・数量・売買区分を使う。未入力、方向不正、数量/撤退/注文不正・非有限は未判定。高比率でも安全ラベル、自動目標値、勝率/期待値、約定や費用推定は出さない。予算・信用・期間・ギャップ警告と判定に全く反映せず、既知超過を保持する。
- 保存対象外nameの一時値。口座/銘柄/売買方向/建値/新注文/JST日付が変更されれば破棄、同一建値・方向の数量や撤退条件変更は本人の利確価格を保持して再計算。入力イベントによる本人の仮定だけを一時recordとして保持。値だけ復元されてもrecordがなければ表示を消去。新セッションや日付跨ぎのrecord不一致で失効。取引や追加確認、実口座、外部送信/APIなし。
- 純粋モデルの買/売/現物、0.5・2倍、既知超過/未判定への非干渉、未知/不正方向・株数・注文status・数値/非有限を既存CI対象test-pretrade-view.jsで検証（PASS）。修改JS/CJS構文合格。実ブラウザ回帰には任意欄の損益/比、予算headline/既知超過不変、数量の再計算、4鍵不変、銘柄/次注文/偽履歴復元による解除を追加、CI未実施。今回は環境更新によりローカル旧一括ソースが消えたためGitHub正本から必要10ファイルだけ取得、旧全Nodeの無意味な再回帰はせず対象Nodeのみを実施。全旧回帰/PWAは独立レビュー後の無料専用CIで確認。実iPhone/SBI・実操作秒数・日常受入・正式公開未確認。main/Pages不変。
RC28コード7bfab0f451d711402d408d0119d99f0216ba5714 development/rc28-pretrade-target。

## RC28基準凍結：独立レビュー・専用CI全合格（正式公開ではない）
コード7bfab0f451d711402d408d0119d99f0216ba5714／前記docs9a10404fd2391131ad48d1b4448c3b3824adbdec。独立Astra6.2審査は主要10blob一致、実VM target/entry/account/direction/new/input/pageshow、買100→90 target120/100株損1000益2000比1:2、数量200・撤退80で1:1、超過status不変、建値/方向/口座/銘柄/新注文/JST跨ぎ失効、値だけ復元不可、売り逆側拒否を検証。重大新規欠陥なし。
[専用CI51995735811](https://github.com/primalscream75/trade-risk/actions/runs/51995735811)（ci/verify-rc28-7bfab0、6fc10211a28be627a48a6033d08abc8d16532824、workflow push対象1行のみ）verify160764039180/mobile160764038784両success。一度のみ起動。直接ログにてChromium/WebKit320/390実モバイル全4合格（利確仮定損益/比率・数量再試算・4保存鍵不変・既知予算超過保存・一時値解除・偽復元拒否）、48資産exact旧公開版→RC28 PWA更新/失敗保全/全タブ閉じ/raw保持/offline、両engine実2タブ/復元/全消去/保全/競合/rollback/export順序/no-lock、期間予算・保有縮小・撤退履歴も全回帰合格。利確仮定は勝率・期待値・口座・発注安全の判断ではない。実iPhone/SBI同時値/全件性・操作60/20/60秒・人間による誤読/使い勝手・実機BFCache・画像OCR安全再開、正式2.0/公開は未確認/未承認。RC28を次開発基準として凍結。main74e835d直接確認・Pages未変更、実口座・注文・外部送信なし。

## RC29集中開発：誤安心排除・起動直後の全口座優先確認（独立レビュー待ち）
RC28基準9de5ffaf9f81d817e36ec83e4eebe42ba633ac0e/CI51995735811保全。12/27集中開発指示の第1・2工程。実在口座、外部価格、認証、注文、公開main/Pages変更なし。
- 改修前の再現：登録空口座が別にあるとDashboard全口座riskCompleteをtrue・空口座「超過なし」にする、既存建玉のentry不正/株数/重複/未分類等で注文前とDashboardが不一致、信用/価格24h期限が接近欄のみ再評価で他の警告が旧表示のまま残る。既知の超過まで消さない共通ゲートへ改修。
- Portfolio.holdingEvidenceで登録明細の空、ID/ロット/集約重複、数値/株数、撤退価格未設定・突破、時点24時間、未分類テーマ、信用照合、純資産/口座・テーマ予算を読み取り共通化。Pretrade/Dashboard/Readinessが使用、Qualityは既存詳細に不足警告のみ追加。価格/数量/方向が確かならentry不正でも参考撤退損失を保持し超過を隠さず、未確認のまま。空口座は信用0証拠だけでは現物全件性無し、保有0と断定しない。真正な明示0信用証跡・他口座隔離を従来通り維持。Dashboardの口座/テーマ判定は登録値で超過・参考範囲内（実口座未確認）・未判定の区別、残額は確認不足なら未判定。単なる「超過なし」表示を除去。全口座・選択口座・普通口座/テーマ予算を独立させる。重複明細は登録値に重複の可能性ありと併記。保存/復元の既存ガードは変更無し。
- Portfolio.evidenceExpiryで実価格時点/保証金/照合証跡の期限前後にDashboard全欄および注文前の表示を再計算。表示復帰でも再計算、注文の建値/株数/撤退条件や保存データは保持。全体と選択口座が混同しないよう詳細フィルタは維持。
- 起動時の注文前画面上部に開閉可能な全口座優先確認（登録数・建玉数、撤退/同時逆行の参考合計、接近/到達・未確認数、上位3警告＋全件数、詳細1タップ）。詳細Dashboardは全口座固定優先集計＋既存選択口座詳細、口座別撤退/信用時価、通常予算残り、本人確認範囲の当日/週確定損失予算残り、最大信用口座/最大時価テーマ。登録値撤退突破（古時点もそう明示）・信用基準以下、既知予算超過を上位に置き、不明入力を警告。日週は既存期間Coreの確定損失だけを集計し、保有の想定合算は全件確認無しで出さない。注文前主計算/既存細部の配置やナビは維持。入力中の逆行率が不正でも既知非ストレス警告を隠さず、10%/10%の別仮定である旨を明示。
- 東証立会時間・2026/27休業日を公式一次資料（https://www.jpx.co.jp/equities/trading/domestic/01.html 、https://www.jpx.co.jp/corporate/about-jpx/calendar/index.html ）で確認し、予定区分をJSTで助言表示、区分より前の観測は更新を確認。2026/27のみ、未知年度は未確認、静的予定は実市場状況を認定せず、時点24hゲートを延長しない。次RC30で前場→後場や翌日場中、遅延/観測元、15:25プレクロージング、場中同セッション・5分目安を厳格設計（実価格/本人の遅延なし確認がない限り登録時点参考）。JPX時間情報を自動価格に転用しない。TV規約/SBI CSV許諾・形式、ローカルOCR再開は別調査未確定。
- 軽量全既存Node（静的integrityはローカルのバイナリアイコン未取得のためCIで確認）合格。既存Quality/HOME「正常」合成fixtureにテーマを明示追加し、旧assertは維持、未分類・不正の回帰を追加。新test-v13合成で空口座/重複/混在/不正/未分類、他口座、既知テーマ超過＋時点不明、entry不正の既知超過、明示信用0でも現物0未証明、復元証跡失効・24h境界、2026/27の前後場/休業/未知年、日週既知超過保持、古い撤退突破優先、4口座1000明細/重複テーマの数値、無変更を確認。変更JS/CJS構文合格。新実ブラウザ回帰は起動カード・global/選択口座分離、合成4口座の空/既知超過/時点切替、Playwright clockで期限前→後に再判定・建値/撤退入力と4鍵保持を両engineで実行予定。既存モバイル4ケースとPWA・複数タブ/復元/期間/縮小/撤退履歴assert保持。実ブラウザ・画像比較・実iPhone/操作時間/SBIは未確認。独立レビュー後に専用CI1回。
- 残工程：優先カードの全警告展開（現在上位3/8と全数）、同名口座のUI識別、赤の登録値警告＋黄色の現在未確認を併記、場中の観測情報、取引憲法/保有中・引け前（既存機能を遷移・警告・縮小等で統合、追加発注不要）、入力負担低減（合法・ローカル、既存コード再利用）、独立実機受入、画面比較。既存ストレス/縮小のPortfolio.summarize等は次の保有工程で共通ゲートの整合を点検。Ver2.0実用性評価は暫定55点のユーザー基準から、実測未確認なので加点確定しない。
RC29コード75ea3027298e8e35d8fde4a53bd5fd95dfaa1b38 development/rc29-priority-dashboard。独立レビュー待ち、正式採用/公開なし。

## RC29-R2 独立重大指摘の修正（再審査待ち・CI未起動）
75ea3027の独立レビューで、(1) 未照合の保証金記録が建代金100,000/実質10,000/基準20%の入力値なのに10%の低比率警告がopeningから消失、(2) 全口座詳細のriskCompleteが想定4口座未登録時も真になり全口座金額・比率が確定のように見える、(3) 口座ID欠落・明細account欠落が一致扱いでriskComplete=true、および同名口座の警告識別困難を確認。元コードの候補採用HOLD。
- Portfolio.recordedMarginRatioで正規数値の正の建代金、有限実質保証金、0超100以下の設定基準からのみ過去登録比率を算出。10%/20%等の既知低比率はrank0に保持し、照合不足・時点不明は現維持率未判定・SBI要確認を同時表示。実維持率・追証判定には昇格させず、不正/boolean/欠落の数値から比率を生成しない。Qualityの登録値警告も同計算へ。
- Dashboard全口座詳細は登録4口座未満/超過や不完全時に総額を登録値参考・全体比率未判定とし、選択口座の独立計算は維持。テーマも「登録建玉時価」の比率として範囲未確認時は未判定。既知通常/テーマ/日週超過を残す。
- 口座IDの非空正規文字列・一意性を検証。欠落/不正/重複は明細帰属を確定せず不明明細数へ、重複口座を合計に二重計上しない。注文前は無効/重複IDを利用不可とし、UIの選択肢へも出さない。選択詳細でも全登録中の建玉ID重複を検出。正当な一意IDで別口座は独立。同名口座の警告/全口座・注文前選択は登録順番号を添え、内部ID表示なし。
- 追加Node：未照合10%既知警告と実維持率未判定、malformed margin（boolean/0/不正/欠落）比率生成拒否、同名の独立テーマ警告、undefined/null/空/不正/重複口座IDと所属不明明細、選択詳細の全体ID競合。全対象・既存Node合格（静的integrityは前記同じ）、変更JS/CJS構文合格。実ブラウザ回帰にも低比率・未判定・同名選択・全体4口座未満比率保留を追加、旧回帰維持。未実行。
- RC30設計は別工程：現manual-confirmationとquoteObservedAtは登録時点の証跡のみ、5分未満/同場でも遅延なしや最新を認定しない。場中は同一セッションと観測時刻の関係を共通分類、区分予定（15:25プレクロージング、休業・未知年含む）だけ参考。旧価格での過去既知超過は保持し、現在の予算内や安全を保留。追加入力・保存schemaは第一段階で増やさない。将来一時本人再確認を導入するなら口座+全明細+価格+時点snapshot、変更/再開/時計異常/5分/同セッション境界で失効。実機の操作負担を評価後に検討。
RC29-R2コードcf02cb74b3f694c500d95a5811c89a4970105159 development/rc29-priority-dashboard。独立レビュー再判定後に無料CI1回。main/Pages不変、実口座/注文/外部送信なし、実iPhone/SBI/図比較未確認。

## RC29-R2基準凍結：独立再審査・無料専用CI全合格
コードcf02cb74b3f694c500d95a5811c89a4970105159／docs191d194a2e16bec49e3dab00ec9f7123a284cadb。独立合成再審査：低登録比率の警告保持/実維持率未判定、期待4口座の範囲・不正/重複ID/同名表示・既知警告、期限境界を合格。重大新規なし、優先理由の口座ID重複を先頭に出す小課題は次RC30。
[専用CI52080446782](https://github.com/primalscream75/trade-risk/actions/runs/52080446782)（ci/verify-rc29-cf02cb、2a787aa0e5eef84b0f0dd329dfc10a805b5bf1b4、workflow push枝1行のみ）verify161035669450/mobile161035669535両success、一度のみ。直接ログ：静的/全Node、Chromium/WebKitの新起動全口座priority、混在古値/突破・空口座・既知超過・同名識別・選択詳細隔離、Playwright時計24h期限前後の表示自動更新と入力/4鍵保持、既存320/390実4ケース、48資産PWA旧版更新/失敗保持/offline、両engine実2タブ/復元/原値保全/競合/rollback/export順序/no-lock、期間/縮小/撤退履歴すべて合格。合成モバイルscreenshots artifact 17964198272が存在（既存画面撮影、起動前後比較は別作業）。RC29を新しい開発基準に凍結し、正式公開はしない。
現在のスマホ実測60/20/60秒、SBI実口座/公式値/完全性、実機BFCache、実人間の誤読・UI比較レビュー、画像OCR安全再開、現在価格の最新性、正式2.0は未確認。main74e835d33129230a714ee59e4a78895e9c2036d9直接確認不変、Pages未変更。次RC30は市場時点共通分類・現在未確認の明確化・警告全件展開を優先、既存の登録値算術/既知違反を保持。保有中・引け前/取引憲法は後続独立工程。

## RC29実画比較・独立評価（コード凍結維持）
[別QA枝の同一合成比較](https://github.com/primalscream75/trade-risk/blob/9ea41f5b24f81f32d18bf323ad33ec23e164d322/qa/rc29-ui/RC29-UI-COMPARISON.md) 9ea41f5b24f81f32d18bf323ad33ec23e164d322 qa/rc29-ui-comparison。Chromium320/390、RC28/29起動・詳細の計8枚と機械操作ログ、外部通信/pageerror/横overflow0。同一合成4登録口座・A信用記録比10%/20未照合、B空、C古価格多テーマ予算超過、D古価格信用売撤退突破。旧は起動警告なし、詳細まで分析内2操作、RC29は起動で8件警告を認知でき、詳細1操作（機械操作320旧106ms/新82ms、390旧100ms/新71ms、各1回、人間の計測ではない）。
独立実画評価：安全性改善は明確だが320の二重枠・大余白/1警告5行で第2警告・注文が画面外、390でも注文欄が初期画面外。RC30にて簡潔な全件数＋最重要2行、共通の現在実口座未確認注記、金額2列、全警告展開/詳細1操作、ヘッダ/ナビ余白を削減して320/390起動時に警告と取引口座選択を同時に見せる。機能削減や警告を隠すのではなく、縮めて全件へ到達可能にする。人間理解・20/60/60秒・実iPhoneは未評価。RC29 app code/CI不変、main/Pages未変更。

## RC30候補：市場時点の誤安心と起動画面圧迫を独立修正
基準RC29-R2 codecf02cb74b3f694c500d95a5811c89a4970105159、凍結docs e341bc8719118b522291fe4d072efc91b0bde730、CI52080446782。2重要改善をまとめ独立レビュー・無料専用CIへ。正式公開/実口座/実データなし。
1. 市場時点：MARKET-OBSERVATION-EVIDENCE-DESIGN.md に公式JPX時間/2026-27休日・15:25プレクロージング・暦未知、5分は注意目安の設計とテスト表を整理。PriceUpdate.marketEvidence/summarizeMarketEvidenceで旧24h登録時点証跡、JPX予定市場区分、現在未確認を分離。同予定ザラ場5分未満でも遅延なしや現在価格・現在予算内に昇格しない。口座保有/注文前/ダッシュボードで共用、既存登録値の算術判定・既知超過・古い撤退突破・歴史低比率・期間確定損失・復元/保存ガードは維持。注文前所定損失・残額・上限/縮小/株数別比較・予算内見出し/ボタンラベルは登録値固定仮定と明記、現在の価格・予算・発注可否は未確認。目安5分/予定区分境界・価格24h期限/日跨ぎ・復帰に再計算し、同一入力・警告展開状態維持。市場実データ・自動取得・追加入力や保存schemaなし。未来観測/時計巻戻し/順進でも現在確認を自動生成しない。
2. 起動優先カード小型化：RC29実画では初期カード圧迫で注文入力が両幅見えなかった。全件数・登録口座/明細、参考撤退と逆行金額を2列、最優先2件を意味の明確な短文、共通の現在未確認を併記。詳細1タップ・カード内全件展開、詳細側も残警告展開、再描画時は展開を保つ。口座ID不正/重複を空口座より優先。ヘッダ・ナビ余白削減、320/390で主要4タブ1列。危険警告を消さず、古値や登録のみの低比率/テーマ超過/未確認を区別。
- 全既存Node＋静的212・変更JS/CJS構文合格。新合成：5分未満/以上、前場/後場/昼休み/15:25〜15:30/引け、翌日・休日・未知年・未来/時計前後、現在未確認のまま登録算術と既知超過を保持、共通集計・次回再判定時刻。実ブラウザ回帰追加：最初の口座入力が画面内、全警告展開で全文、現在未確認、登録値固定上限の新UI、既存assert維持（表示ラベルは新安全仕様へ厳格更新）。
- [合成実画/操作ログ](https://github.com/primalscream75/trade-risk/blob/8a1ac9a0ff6d60ef7b6df86297f2515afcdd0c2f/qa/rc30-ui/RC30-UI-COMPARISON.md) QA枝qa/rc30-ui-comparison 8a1ac9a0ff6d60ef7b6df86297f2515afcdd0c2f。ローカルChromium320/390×844、RC29と同じ合成4口座3明細、低登録比率10/20未照合、古値撤退突破、2テーマ超過、空口座。RC30初期画面両幅で2優先警告/全8件、4口座/3件、金額2列、口座select 320 y693.55〜737.55/390 y680〜724で画面内、銘柄入力も見える。全件展開の全文assertと詳細への1操作、pageerror/外部通信/横overflow0。機械操作84/106ms各1回（実人時間の証拠ではない）。独立画像評価は両幅で明確改善・限定採用支持。320×568等の高さ、実iPhone文字可読性、20/60/60秒、実SBI/全件性、実機BFCache/画像OCR再開は未確認。根本市場core/警告保持の独立合成再審査後に専用CI1回、公開なし。
RC30コード338bb78c5d5dfdae769dd699fbf6bd7420ed553c development/rc30-market-compact。RC29保全、main/Pages未変更。

## RC30基準凍結：独立再審査・無料専用CI全合格
コード338bb78c5d5dfdae769dd699fbf6bd7420ed553c／docs5420035a98555947940f4c0b9b4f0640d2d2ca98、QA8a1ac9a0ff6d60ef7b6df86297f2515afcdd0c2f。独立合成：全市場時刻/休日/未来/現在未確認、空/不正口座ID、既知超過・低登録比率・撤退突破、単体売・snapshot不変を合格。重大新規なし。Readinessの市場区分を保有共通ゲートに合わせる次RC31課題。独立画像評価は前記限定合格。
[専用CI52081830735](https://github.com/primalscream75/trade-risk/actions/runs/52081830735)（ci/verify-rc30-338bb7、3139740b9542496f354236f593c81856dbcfe780、workflow push枝1行のみ）verify161040200200/mobile161040200695両success、一度のみ。直接ログ：市場時刻分類・現在未確認/既知超過、静的212、実Chromium/WebKit両engineの起動優先/4口座混在/自動期限、320/390既存4ケース（取引口座画面内・全警告展開・登録値固定の数量試算ラベル・現在未確認を含む）、PWA48資産旧→RC30 exact更新/失敗保持/全タブclose/raw保持/offline、両engine実2タブ/競合/restore/export/rollback/no-lock、期間・縮小・撤退履歴全合格。旧RC29/QA画像も保全。実iPhone/人間の20/60/60秒・SBI/全件性/最新価格・画像OCR再開・正式公開未確認、main74e835d直接確認不変、Pages未変更。次RC31は口座別ストレスと保有縮小共通化、保有中/引け前の既存機能統合・撤退/イベント本人確認導線。局所的な数値調整/同テスト反復は避ける。


## RC31候補：保有見直しと共通証跡
- コード d85345caf392262d64ae39eecb28129db1cbeb28。RC30凍結 d77949c3c6f363d75fd6992cf8eb9b2327d53187 から独立。
- 口座ストレス・縮小・Readinessで共通の登録証跡を使用。口座ID不正/重複、明細ID不正/重複、銘柄識別不能、未紐付け、期限、集約明細混同を安全とは扱わない。既知金額・既知超過・登録低比率は残し、現価格/実信用・発注可否は未確認。選択不能口座では件数/金額も未判定。同名は登録順で区別、実ID all は全口座選択と分離。
- 保有中・引け前に撤退突破/接近/未設定時点、撤退不利変更履歴（最新）、記録損失予算、手動イベント/持越し確認を集約。既存価格更新・縮小・履歴へ1操作、別口座に未保存入力があればその入力を保持し明示。注文入力も保全。外部取得/売買/永続新機能なし。
- 全既存Node（静的212）＋追加異常ID/孤児/銘柄/縮小/履歴/期限回帰PASS、CJS構文PASS。既存実ブラウザに4口座・期限・実ID all・未保存保護・4鍵不変回帰追加。独立再審査/専用CI待ち。実端末・SBI未確認。
- [合成実画と評価](https://github.com/primalscream75/trade-risk/blob/6d31a0b82c1682585dbc03a4fe6516108b3741cb/qa/rc31-ui/RC31-UI-REVIEW.md) 320/390×844、1操作37〜55ms（各機械1回）、注文・価格・縮小draft、永続状態不変。独立画像では安全導線を限定支持、初画面ボタン位置への指摘で口座見出し直下へ移動。移動前画像、最終位置実画未確認。20/60/60秒は人間未計測。main/Pages変更なし。
- 次RC32：OCR/文字貼付の入力変更・口座変更・解析失敗で旧候補を保存できる重大経路を合成VM確認済、元資料と口座を固定し保存前/確認後の再検証、候補重複・欠落を明示、元保存を破壊しない。RC31に混ぜない。画像OCRは引き続き停止、外部APIなし。


### RC31-R2/R3 再審査・失敗を記録
- R2 c354ff3ff290ebf536513a2f78eb300bd538f404：Readinessでも全口座のpositionID重複を参照するよう共通化、選択口座のみで誤って登録条件を満たさない。独立再審査合格（同名/孤児/不正/重複・古値既知超過維持）。
- [最終配置の再実画](https://github.com/primalscream75/trade-risk/blob/d2745bb95f502e94fd24de45c0c6ea49c5df1b9c/qa/rc31-ui/RC31-UI-REVIEW.md) 320/390×844、全5操作各1タップ27〜59ms機械、全draft/永続値保持。独立画像：3導線初画面内に改善、限定支持。縦3ボタンで次警告が見えにくい/説明長めは次期UI実機確認。実人時間未評価。
- CI52083543482 trigger9c0ce9dde6a19a08e29201e74e5c5a5498e8f3a1：verify161045632954成功、mobile161045633273ではChromium/WebKit320/390実操作全合格、PWA offline assertion『legacy quote provenance is unknown offline』FAIL、後続2タブ/期間/縮小/履歴はskip。新銘柄識別未確認が先頭警告となり旧価格時点警告がprimaryから見えなくなった根因。テスト弱めず。
- R3 6dcb040b22e11ab6acd6b7b1aee26ad83c8f07e0：価格時点未確認件数をprimaryに独立短文表示し全理由詳細・識別警告保持。PWA旧assert保持＋識別未確認visible assert追加、全Node合格。独立再確認/専用CI待ち、R2/R3を正式凍結しない。公開main/Pages未変更。


### RC31-R3 基準凍結（候補、正式公開不可）
コード6dcb040b22e11ab6acd6b7b1aee26ad83c8f07e0、独立コード審査合格（旧assert維持＋両警告、数値gate不変）。[無料専用CI52084012317](https://github.com/primalscream75/trade-risk/actions/runs/52084012317) trigger d13fb2e61b43206f60d5cf716b35fdd8439c6505、verify161047150970／mobile161047150654両成功。直接ログ：静的212、登録保有証跡/価格時点/信用履歴/期間/縮小/混在ほか全Node、実Chromium/WebKit320/390＋全口座優先・自動期限、PWA48 exact資産旧→候補・失敗保持・旧全タブ閉・永続保存保持・offline（旧価格時点assert＋新識別未確認）、両engine実2タブ/復元/競合/rollback/backup無lock、期間、縮小2幅、撤退履歴/保存/拒否全合格。R2で検出したPWA警告欠落をテスト弱体化せず改善し再通過。実機、SBI、実保有全件性、現在価格、実人20/60/60秒、画像OCR未評価。公開main/Pages変更なし。次RC32元資料/口座/候補のstale誤登録を封じ、候補確認と重複/不正値安全性を改善、独立審査後専用CI。


## RC32候補：入力負担を増やさない候補整合と重複誤登録の防止
コード 95d4deddbc04deb76663e13523fb294b51b24660（development/rc32-import-guard、RC31-R3凍結9cf2277c35dd76c98bdee48a9244ff3f8f760e5f基準）。文字貼付旧候補が空欄・別テキスト・口座切替・解析例外後にも保存できる重大経路を、独立VM実handlerで確認して根本修正。
- 元資料文字・選択口座・解析/手動種別・候補生成を固定。文字/口座変更は永久失効（戻しても再解析）、解析失敗は旧候補保全/保存不可。解析前の未保存候補破棄は明示確認し、確認中の元資料差替も拒否。候補登録先は行内変更不可。候補数、要確認数、重複等、登録先、旧候補保存不可を表示し、候補数=実保有全件数ではない。原資料抽出名と補助カタログ名を区別。
- 保存は候補DOM全値（確認checkbox含む）と内部状態が一致すること、口座/資料/生成・候補revision・immutable digestが確認前後も同一であることを検証、確認済deep snapshotのみ送信。保存中は口座/文字/候補編集・二重clickをロックし対象口座/件数を表示、失敗時再確認・候補保持、成功時のみ消費。直前DOM値だけの変更・最終確認中の候補変更・旧候補破棄確認中の文字差替は無書込。
- 同口座・同コード・同区分・同明細IDを持つ候補重複は先着登録せず全候補保留、既存の集約/明細混在、明細/口座隔離を維持。既存登録済みの削除を候補除外と混同しない。UI/永続importの共通strict validatorで非数値、bool、配列、16進文字、safeInteger範囲外、非有限金額を拒否。保存側の口座ID検証と重複一意性にも適用。不正行混在は部分的先着登録を避けるため全保存拒否。既存のLotCoreの登録済み衝突保留、撤退/テーマ保持、価格時点未確認・照合失効、保存ガードを保つ。
- 全既存Node（静的212）PASS・CJS構文PASS。実handler VMの9種stale/変更/保存競合/再試行/消費、追加strict数値、重複全件保留・別口座/明細回帰、新実ブラウザ回帰を追加。旧テストで重複片側登録を許したassertは0登録/2保留へ安全強化。実browser/PWA/2tabまでの専用CIは独立再審査後一回、CI未実施。実SBI形式/画像OCR（停止維持）/実機/操作20/60/60秒・正式2.0未確認。公開main/Pages未変更。
- 次RC33は注文前の同一銘柄追加可能性を既存計算・ナンピン導線と結合、口座/区分/明細を分けて現在価格安全や発注推奨を断定しない。外部取得や新しい保存は不要。設計・純粋モデルは別ローカルdraft。


### RC32 独立再審査とCI失敗・R2修正
95d4deddbc04deb76663e13523fb294b51b24660 独立再審査：VM13ケース、追加3誤保存0、不正数値7拒否、同identity全保留、別口座/lot、既存stop/theme/価格時点null・信用照合失効・4鍵経路を合格。破損既存cross-account duplicate positionIdはStopHistory rollbackで永続なし、より早い拒否は次課題。
CI52084663598 trigger76f584eb41717d1494a13973165bc942029e1e01：verify161049273066成功、mobile161049272834の優先混在/期限Chromium/WebKit成功、続く操作シナリオで『stale batch attempts preserve all stored values』FAIL、PWA/2tab/後続skip。直接差分ログ：portfolio raw/revision・settings rawは完全同じで、設定revisionのみ2回の明示口座選択の既存設定保存により変化。app.js の既存input[id]/select[id]入力保存に importAccount が含まれる（旧設定挙動）。候補保存と設定選択を区別して検証する必要。
R2 1f27e921656d02d36cc2a494cc0d114dba5f7fa4 はテストだけを修正。テキスト変更・失敗解析の4鍵exact、明示B選択の設定commitを待ってportfolio2鍵・設定他フィールドを完全一致assert、B stale保存試行直前直後4鍵exact、A再選択の設定commit/旧設定raw復帰＆portfolio2鍵不変、A stale保存拒否4鍵exact、DOM直接/confirm中変異と重複directも4鍵exact。旧成功保存・他試験を維持。全Node/CJS PASS。独立差分確認・専用CI待ち。アプリコード変更なし、正式凍結不可、公開未変更。


### RC32-R2 基準凍結（候補・公開保留）
コード95d4deddbc04deb76663e13523fb294b51b24660（アプリ）、test-only R2 1f27e921656d02d36cc2a494cc0d114dba5f7fa4、独立R2差分審査合格（旧禁止経路維持、明示設定保存と保存拒否の4鍵不変を分離・強化）。[無料CI52085037321](https://github.com/primalscream75/trade-risk/actions/runs/52085037321) trigger2ca9ce047525512b9f8c2d7fb99c28f47858f5f3 verify161050442108/mobile161050441710両成功。直接ログ：全Node/static212、Chromium/WebKit320/390の旧/新全実操作、PWA48 exact旧→新失敗保持/全タブclose/raw/offline、実2タブ/保存競合/復元/rollback/無lock、期間/縮小/撤退履歴全合格。R1失敗を隠さず、正しい設定commit分離と四鍵exactを追加維持した。
[合成実画・正常/誤登録拒否](https://github.com/primalscream75/trade-risk/blob/064b1c98f4d5cb59af184b5c5d5bc29ba2941a20/qa/rc32-ui/RC32-IMPORT-UI.md) 320/390×844、4合成口座同コード、旧候補・失敗parse・切替・DOM/confirm変異無書込4鍵、明示設定値のみ変更、正常A200株/1200の仮定価格のみ保存、他3口座/旧stop/theme保全、quote時点null、候補消費、外部通信/pageerrorなし。機械操作parse36/40ms・save62/58ms（実人時間ではない）。独立画像評価：旧候補不可・登録先固定・抽出名/補助名・全件性未判定は明瞭、限定支持。次期UX：『要確認0件』は『必須欄等不足0件・原資料/銘柄/口座確認必須』へ、disabled視覚dim、320長大な候補を一覧→必要欄展開に。既存破損明細の保存早期拒否は次課題（現状rollback保持）。実SBI/iPhone、20/60/60秒、画像OCR安全再開、価格最新性・正式2.0未評価。main/Pages公開変更なし。次RC33同銘柄追加見落としと既存ナンピン導線を統合、別draftのみ。


## RC33-R2候補：注文前の同一銘柄追加の見落としを減らす
基準RC32凍結a0cce26ee245d3d1145fea612bb2a0903e96afd9、初43e1f629e4fc4c5b4ebc8aa2552f807cfb12fadc、R2 7b72cd58f8ed60ffb98a3b8495b1f7806e681b8b development/rc33-addition-review。
- ADDITION-REVIEW-DESIGN.md：既存の銘柄コード・口座・方向・予定値のみ。明示/括弧コード整合と正規口座、同一区分の複数lot登録加重建値を参考比較。買い低/売り高の場合に不利な追加可能性、別区分/逆方向/他口座を合算・相殺しない。曖昧ID・銘柄不明・口座紐付け不明/非有限値/集約混在は未確認、登録一致なしは実保有なしを意味しない。追加分撤退損失は既存PretradeCore.newRiskとの算術一致時だけ併記。既知損失予算超過/現在未確認・SBI条件・イベント/期間・既存上限試算は変えない。
- 既存ナンピン計算へ1操作の導線。注文入力・既存ナンピンdraftは保持し自動転記/設定変更/保存なし。入力しても追加理由/現在株価/実保有は不明、平均単価が下がれば成功という表示ではない。R2主要注意を短縮、非合算・補足は折畳詳細、既存同一context内の展開を維持。RC32小UI：『必須欄・不一致等の要修正』と原資料照合必須、無効保存ボタンdim（入力guard同一）。
- 全既存Node/static212/CJS構文PASS。新合成：4口座/別方向/別区分/加重lot/誤コード/孤児/重複・数量/価格不明・追加損失食違い・既知超過・無保存。既存mobile回帰に同銘柄警告・詳細展開と一操作、入力/4鍵exactを追加。独立R2合成13合格（重大HOLDなし）。専用CI待ち。
- [同条件の前後実画・機械ログ](https://github.com/primalscream75/trade-risk/blob/885191964e755074a9d470b31a7965df86331050/qa/rc33-ui/RC33-ADDITION-UI.md) 4口座7明細のChromium320/390×844。警告欄284→174px（−39%）/263→156px（−41%）、建値入力まで605→495/564→457px。A400株加重1150・不利追加・追加損失10000と既知超過、B同コード分離、C売不利、D登録なしと実保有未確認、未入力時照合不能、詳細・非相殺。1操作46/36ms機械のみ、注文/add入力/4鍵不変、外部通信/pageerror/横overflowなし。独立実画短縮限定支持。320の縦圧迫はなお残り、20秒等実人・実iPhone/SBI未確認。
- 次RC34は追加比較での再入力削減を検討。既存Risk.addComparison読取専用仮定・旧撤退条件は全lot一致時のみ、vs 空のナンピン欄への明示選択転記（既存設定永続化/1R混同のリスク）。別設計で検証。RC32複数候補compactもUX課題。公開main/Pages不変、画像OCR停止/自動外部取得なし。


### RC33-R2 CI失敗とR3テスト状態の復元
run52085978583 trigger4aef3240ad46e3b203d79243baf83869a7cb2633：verify161053409060成功、mobile161053409293のChromium/WebKit優先警告混在・期限成功後、旧scenario test-mobile-browser.cjs:228 のpositionボタンclickがhiddenで30秒timeout、PWA/2tab等skip。新ナンピン導線は既存app.js仕様通りsecondary menuを開く。新scenario終了後にpretradeへ戻ったもののsecondary openを復元せず、後段旧scenarioの既定閉状態から開くクリックが逆に閉じた。アプリ本体・算術の失敗ではなく、追加テストのfixture状態未復元。
R3 18b8e64792176bc094a7796f30944188467a0744 はtest-mobile-browser.cjsのみ変更：新導線でsecondary openを明示assert、pretrade復帰後summary操作で閉状態へ復元・assert、既存注文/add draft・永続4鍵exactは維持。旧後段の開く操作/position表示/secondary stays openは完全保持。全Node・CJS PASS。独立差分→専用CI待ち。候補凍結不可、main/Pages不変。


### RC33-R3基準凍結（候補、公開保留）
アプリR2 7b72cd58f8ed60ffb98a3b8495b1f7806e681b8b、test-only R3 18b8e64792176bc094a7796f30944188467a0744。独立R3差分合格（新導線開状態assert・旧fixture復元、既存assert/4鍵維持）。[CI52086456568](https://github.com/primalscream75/trade-risk/actions/runs/52086456568) trigger6a91924ac6f3fb81371c336b576783c9de4ef829、verify161054932567/mobile161054932992全成功。直接ログ：静的212/既存Nodeと追加純粋、両engine320/390全実操作、PWA48 exact旧→RC33/失敗保全/全タブclose/raw/offline、実2タブ/競合/restore/export/rollback/無lock、期間、縮小両幅、撤退履歴全成功。R2 fixture失敗後も旧操作・検証を弱めず再通過。main/Pages変更なし、実iPhone/SBI/20秒未確認。
- 次優先：独立合成で単一貼付の現物・信用数量/価格の同コード区分2行が1候補に縮む（同数値でも、別建日のラベルもlot未抽出）重大過小計上経路を確認。予定RC34読取専用仮定比較は保全し、安全候補RC34Aを先に実装する。同資料反復の未知lotは全グループ保留、認識行番号/元件数を保持（行番号はlotIDでない）、原資料の集約数量/明細ID確認、候補除外と部分登録を明示。旧複数画像補完は別仕様、画像OCR停止維持。実口座/実画像なし。


## RC34A安全候補：同一貼付資料の複数認識行を誤って一建玉に縮めない
コード 8682c9ba10c31f911d4b19f17fc68400c900d66d、development/rc34a-source-duplicate-guard（RC33-R3凍結2ea197dbf4b395b3486919ca3211780bffd83dd5基準、アプリ版1.33.1-rc34安全A候補）。予定RC34建値基準仮定比較は別draftで保全、こちらに混ぜない。
- 独立P1合成再現：現物・信用数量/価格の同じ貼付資料に同コード・区分・同値100株が2行→旧2認識行が1候補100株・警告なしに縮む。別建日ラベルでもlot未抽出。重複/別明細・集約を証明できず、100株も200株も推定不可。未知を安全と扱わないため優先。
- BatchCore.isolateSourceRowsは同一資料内の同コード・区分の複数行について、lot欠落/重複/集約混在なら全グループ保留。同値・欠値・明示lot同一も同じ。正規distinct lot（供給された場合）は分離、別コード/区分/口座は混同しない。単一文字貼付の信用行をparseRows直接＋従来数値照合、現物も各認識行のまま、同資料内でDraftCore.mergeしない。資料ID・認識順（lotKeyではない）・元件数をメモリ保持。跨資料price+qty既存補完テスト維持、同view重複/停止中画像SbiRoiの確認は将来OCR再開ゲート、画像読み込み・外部取得は停止中。
- 保留した元認識行の件数/値/順位を読取専用で表示、原資料の正当な集約数量または個別建日/実明細IDを本人確認して手動入力する明示選択。候補除外は確認＋除外数、既存建玉削除しない。独立候補がある場合は全件照合でない旨を確認し部分登録のみ許可、成功後も保留資料・除外数・認識数と再保存不可を表示。誤過小計上を避け、全件性・価格時点・信用照合は未確認、候補identity重複は欠値と別に集計する。RC32 DOM/元資料/口座/revision/immutable payload・WebLocks/IDB・保存/復元は保つ。
- 全既存Node/静的212/CJS構文PASS。新実handler VM：現物、信用数量、価格、別建日ラベル、欠値反復 各2認識/2保留/0候補・保存たどり着かず、独立3行目のみ部分登録、資料順位3/3、候補除外取消/承認、保存後保留2行/再保存不可。純粋distinct lot・aggregate混在・同lot/同値・別コード/区分回帰。実mobileに重複2行の保留詳細・4鍵exact、部分候補の独立/除外確認、単一正常再解析・旧stale/confirm/4鍵を追加。独立審査と専用CI前、実iPhone/SBI/実画像/OCR再開/20/60/60秒未確認。公開main/Pages不変。


### RC34A-R2 安全設計変更：部分登録は禁止、未知区画の値は一切割当しない
R2 ea8e80c9be4ed32158fa88b93d08bb35b21c4747。独立追試P1：現物正常コード直後・正常行後に未識別名称（コード欠落）＋保有数量/取得単価/現在値/評価額があると旧parserは後続値を先行5803へ割当（200株/3000円/2800円等）しwarnings0、信用側も同じ境界問題。認識漏れが起きた既知の証拠を再起動後失わせるため、R1の部分登録案は**撤回**し、未解決の同一貼付資料を全件no-writeとする。
- 単一貼付専用BatchCore.parseExplicitSourceは明示コード/区分+ラベル付き全行消費のみ。先頭allowlistヘッダ、名称は次の明示コード直前のみ、信用期限6カ月等の限定メタデータ・建日ラベルは値/lotIDにしない。未知行・コード欠落・裸数値・孤立label・重複label・不正数字/単位・区分矛盾・複数コード/不明な区画はその時点で値の帰属を止め、資料全体のrowsを返さない。先行/後続値を推定補完しない。認識アンカーのコード/区分/行番号と数値未割当の事実、未識別箇所（実建玉数でない）のみ表示。旧複数資料補完API/SbiRoiは別扱い、画像OCR停止。
- 重複保留・未知境界が1件でもあれば独立候補含む全保存不可、候補除外による解除なし。同じ保留原文の手動部分登録も拒否し、原資料確認し再解析するか、原文を空にして旧資料を引き継がない新規手動入力を明示選択。既知不完全資料を登録して後日安全に見せない。未保存のparseだけで永続markerを勝手に変更しない。後日部分登録の利便性を検討する場合は口座単位importCoverageIncomplete事実/件数（rawなし）・原子保存/復元carry/旧版移行/全保有の明示照合でのみ解除を独立実装、信用照合だけで現物不明を消さない。
- 陽性：現物/信用明示ヘッダ/6カ月/581A/同コード買売別。負例：コード直後の未識別名、正常後の未知名/ラベル、先頭孤立ラベル、同/異値繰返、裸数値、複数値/異常コンマ/小数株/負建値/末尾余剰/方向不明/同一行二コード/区分矛盾等。純粋拒否20件超＋実handlerの現物/信用未知値割当なし、資料内重複＋独立候補全no-write、除外しても保存不可、旧資料再活性/DOM/confirm変更/保存ロック・正常資料の新解析を回帰。既存全Node/static212/CJS PASS。実ブラウザ回帰追加、独立審査・専用CI前。実SBI貼付様式未確認（限定文法で拒否が生じる場合は目視新規手動、誤割当防止優先）、実iPhone/OCR/全件性/価格最新性未確認、公開変更なし。


### RC34A-R3：手動迂回と現物/信用の矛盾修正
R3 ab7bfde3e244d82ccd603849a68101ad18687e71。R2独立HOLD：未解析非空rawの手動開始、信用ヘッダ＋現物行、現物行＋建株数混入がまだ登録候補化。手動新規/保存とも貼付欄完全空のみ、非空時ボタンdisabled/直接handler拒否、既存manualのraw差替/復帰で旧候補再活性なし。先頭明示ヘッダとコード区分、資料内の現物/信用カテゴリ、純区分ラベル群（保有数量/取得単価 vs 建株数/平均建単価・建日）矛盾は資料全hold。信用買売は別方向で正常共存、現物/信用混在は保留。全Node/static212/CJS PASS。独立再審査：前回P1全遮断、正常買売/現物/NFKC、manual5経路no-write（保存stub）合格候補。
[合成実画/ログ](https://github.com/primalscream75/trade-risk/blob/e84d61ca057144e211f131a7e0bc2a31e53220c0/qa/rc34a-ui/RC34A-SOURCE-GUARD.md) Chromium320/390×844、4口座、非空raw手動拒否、資料2重複/独立3行混在はすべて4鍵exact no-write、未知境界後続値を割当せず0候補、信用header/現物区分・現物建株数・混在矛盾拒否、元文字復帰だけでは旧候補不可。正常新資料A200株/1200のみ登録、旧stop900/テーマ・他3口座保全・時点null。外部通信/pageerror/横overflowなし、機械parse27〜121ms、人間入力時間ではない。独立画像：安全性を支持、390でも集計6〜7行と全保留時の編集欄が邪魔。R4候補で冒頭短い赤系保存不可/具体理由/認識数≠全件数、独立候補もread-onlyまたは編集欄非表示、行詳細は折畳、再解析/空から手動の次動作を明示。R3専用CI一回、成功まで凍結不可。

### データ入力負担の次期調査（一次資料、実データなし）
- [SBI PC版公式ガイド（p3）](https://search.sbisec.co.jp/v2/popwin/guide/tool/pc/trade_guide_dstock_s_06.pdf#page=3) に口座管理→信用建玉一覧→CSVダウンロード、個別/一括表示切替を確認。保有証券CSVの実ヘッダ/文字コード/全件性・スマホ対応・取込利用条件は未確認、実ファイル/実口座/認証へアクセスなし。[信用決済履歴CSV](https://search.sbisec.co.jp/v2/popwin/help/manage_11_01.html) は過去決済で当前保有と混同不可。画像OCRより公式CSVの取込契約調査を優先、本人が確認できる匿名化ヘッダ/合成置換行が得られるまでは未知実形式を推定しない。合成schema・端末内読取・個別/一括整合・重複/欠落/不明全hold・RC32同一元資料/口座gate/価格時点別保全を設計のみ。
- [TradingView規約 §3/27.4](https://www.tradingview.com/policies/)・[公式MCP docs](https://www.tradingview.com/mcp/docs/) のデータ使用条件からリスクアプリ非表示/自動feed流用は許容されない。MCP個人向け個別照会仕様も観測時刻・遅延が根拠として不足。TVデータを本アプリへ流用せず、取込使用を明示許可された取得元のみ。既存外部向け価格コピー依頼文を次期R4で明確化、外部通信を追加しない。[J-Quants公式help](https://jpx-jquants.com/en/help/plan) 無料12週間遅延は場中判定に不適。
- 予定建値基準仮定比較は旧RC34別draft、次入力UX/安全修正と独立。実SBI形式・実iPhone/20/60/60秒・現在価格・画像OCR未確認、main/Pages公開変更なし。


## RC35（RC34A-R4）条件付きUX候補：全保留資料の見やすさ・価格コピーの許可と非同期整合
コード 2d4f9add4beb83660ce4ef2496d42fff3e3dd9d2、development/rc35-import-ux-permission。RC34A-R3 app ab7bfde3e244d82ccd603849a68101ad18687e71/docs a324c6d8949fe7b7c8b8a6d17fc5c12047cae29d の上に独立保全。RC34A-R3専用CI52088644215はverify成功・mobile依存インストール未確定のため、RC35も正式基準凍結/公開/CI起動なし（根拠のない成功扱いをしない）。R3の単一貼付文法・全資料no-write・手動空欄・保存gateと旧テストは保持。
- 保留時は赤系の短い『保存できません／資料全体を確認』＋理由/次動作、集計短縮/確認内訳折畳、原資料確認必須・認識数≠建玉数。全資料保留時の独立候補はread-only summary（編集コントロール生成なし）、明示除外後も全保留解除なし。正常資料の編集は従来通り。unsafe parseを新警告表示で隠さない。
- 価格コピーは本アプリへのデータ取込利用を明示許可された取得元のみ、TradingView由来データの流用不可、時点/遅延/許可/価格不明を除外。コードだけコピー（口座名/数量なし）。非同期clipboard中は同時copyのみ禁止、口座/新入力は変更可能。request serial/口座/銘柄集合/候補revision/署名の一致でのみ結果とfallback表示、旧context時は新draft保持・旧依頼を使用せず再操作。正常同contextの失敗fallbackは旧未保存候補・時点を消去、保存値は変更なし。
- 全旧Node/static212/CJS PASS。実handler VM：copy成功/失敗・A→B late failure、A→B→A late success、同口座入力変更、並行copy拒否、同context fallback消去、書込0。旧stale/重複/未知source/4鍵no-write回帰保持・read-only assertion追加。独立exact 6blob/実VM内部合格、重大新規なし。
- [前後実画・ログ](https://github.com/primalscream75/trade-risk/blob/2afce447fa8418b5aeb695f28f097ab98d5211d4/qa/rc35-ui/RC35-IMPORT-UX.md) 同合成Chromium320/390、混在保留領域1664→802/1557→743px（約−52%）、未知折畳852→675/762→636px。赤banner/独立候補編集欄なし・全拒否4鍵exact・正常Aのみ登録、他口座/旧stop/theme保持、quote時点null。実DOM clipboard stubで明示許可・TV禁止/合成コード5803のみ、late A failureでBの候補1300/4鍵不変、再操作案内、外部通信/ページエラーなし。独立画像支持。実OS clipboard/実人入力時間/iPhone/SBI形式・全保有/画像OCR未確認。
- SBI-CSV-LOCAL-IMPORT-PLAN.md：既存PC信用CSVの公式確認、株アプリ別ビュー/現物一括個別と単価表示差、Apple Live Text/Shortcuts共有シート/clipboard公式参照、実形式不明のため合成contractのみ。IMPORT-COVERAGE-MARKER-DESIGN.md：将来の安全部分取込には全保有不足markerの原子保存/復元carry/明示全件照合まで解除しない条件（設計のみ）。外部API/画像/実口座/実データ/実注文なし。
- 次RC36は保全した元RC34仮定比較を本候補に追従させ、読取専用Risk.addComparisonの建値基準損益と旧撤退条件差を分離、既存1R/注文/口座損失予算/確定損とは混同しない。まだ別draft。main/Pages不変。

## RC35基準後追い確認
コード2d4f9add4beb83660ce4ef2496d42fff3e3dd9d2、凍結docs459525f45e57c7055ad83f49b8d613153115d9a6。統合CI52090416429 verify161067644679/mobile161067644227両success（直ログ48資産PWA、4幅、2tab、期間/縮小/履歴）。RC36候補のbaseとアプリblob一致。正式公開なし。

## RC36条件付き候補：追加建玉の読取専用建値基準比較
app fea346b2ca3d367ff1a7e70e18219589e0e45478 development/rc36-readonly-addition-comparison。既存Risk.addComparisonを同一口座・銘柄・分類方向の明確な登録lot加重に適用し、追加前後の同一撤退価格での建値基準損益を既存/追加/合計として任意詳細内で分離する。旧撤退条件の差は全lotに同じ有効条件がある場合のみ。確定損・現価格・予算リスク・保証金・注文可能株数/推奨との混同禁止、仮定の利益で既知超過を消さない。別方向/別口座は独立、未確認や混在旧条件は未知。既存追加計算への遷移時入力を引継がず、既存draft/4鍵変更なし。静的212と全Node/CJS合格。
[実画・合成操作](https://github.com/primalscream75/trade-risk/blob/1f64e99d584a812b45063645050a3f1c3e44d97e/qa/rc36-ui/RC36-READONLY-COMPARISON.md)：Chrome320/390×844、4口座。A買の既存−60k/追加−10k/合計−70k、旧条件差−40k、C信用売−40k/−30k/−70k、旧条件差+10k、B既存+20k/追加−5k/合計+15kでも既知予算超過保持、D旧条件混在未判定。折畳高174/156px据置、入力位置495/457px。既存計算への1タップ機械45/60ms、注文/追加draftと4鍵不変、外部通信・page error・横overflowなし。独立22ケース条件付きPASS（売複数lot/逆方向分離/旧stop混在拒否、利益による相殺なし、入力不変）。実機・人間の60/20/60秒・SBI未確認。残：既存Risk数値契約の有限値でもMAX_SAFE_INTEGER超の円額では丸め精度保証できない。異常巨大値は安全評価に使わない上限/既知超過保全を純粋モデルで検討、通常有効範囲を変えない。専用CI未起動、正式候補凍結/公開保留。main/Pages不変。

### 実機受入の追補
RC36-PRECLOSE-ACCEPTANCE-ADDENDUM.md に引け前4口座の操作棚卸し、既存17項目に加える合成受入、レビュー-onlyとデータ収集込み時間の分離、公式CSV列/明細/出力範囲/実値なし匿名化の必要事項を記録。機械操作時間は人間60秒の証明ではない。新機能追加なし、実機全項目未実施・正式公開保留。

### RC36 CI公開前ゲートHOLD
[専用CI52090952311](https://github.com/primalscream75/trade-risk/actions/runs/52090952311) trigger6cae794f4fe782d33520384eee22622d82058a06、workflowはRC35全回帰・timeout30分を維持。verify161069382165成功、mobile161069381804は依存導入成功・Chromium/WebKit opening priority合格後、旧銘柄候補選択のassert line107で失敗（期待光通信、実picker空）。後続PWA/2タブ/期間/縮小/履歴skip、凍結不可。RC35最新凍結候補を維持。既存テーマ候補クリックはtoggle、複数テーマのpicker空は既存設計。RC35/36の実画面における初期テーマ保持と候補選択のhidden field/タグ/pickerを比較し、原因確定まで仕様／テストを変更しない。main74e835d33129230a714ee59e4a78895e9c2036d9確認・Pages未変更。

## RC36-R2候補凍結（正式公開なし）
app fea346b2ca3d367ff1a7e70e18219589e0e45478、test-only66d09a05693a23795694fc588084f78c9463eb4a development/rc36-r2-theme-assert。RC36テストで事前半導体選択1行を新規追加したのに、旧単独候補assertはテーマ空前提だった。RC35/36実Chrome320/390条件一致：追加画面往復後も半導体保持、光通信を押すとhidden半導体、光通信、単一picker空・2タグ同時pressed、明示半導体解除→旧単一光通信。R2はこの既存動作に対し、旧単一assert維持、2タグ・3回の値/pressed・4鍵完全一致を追加。Chrome320/390強化prefix合格、独立test-only合格、旧末尾779行完全一致/本体不変。
[専用CI52091494761](https://github.com/primalscream75/trade-risk/actions/runs/52091494761) trigger739b5b3fb4ab14108ad364eaafc96115a14a7fe5、verify161071133235/mobile161071132975両success。直接ログ：212静的/Node全、Chromium/WebKit opening priority、320/390全4 touch操作（RC36仮定・テーマ選択・旧assert）、1.33.0→RC36 48資産exact PWA保持/失敗保全/offline、真2タブ両engineの復元/全消去/競合/rollback/export/no-lock、期間/縮小/撤退履歴全合格。artifact17968244158。候補凍結（公開/main/Pages未変更、main74e835d33129230a714ee59e4a78895e9c2036d9直接確認）。実iPhone/SBI/実時点・人間60/20/60秒未評価。既存数値精度の範囲外合成値による登録値誤判定は別修正優先・販売/正式2.0ゲート未達。
### 次期精度研究（アプリ変更なし）
research/safe-money-range 83104a12c2d688aa187f1aa9e04376803ab9dab3、元の旧Core合成（厳密3.1円>予算2.5、Number丸めで2.1 within）の再現と、原文字列・数量・4小数ticks・有理予算の厳密比較モデルを別枝保全。通常小数・売買・既知超過と未知混在・範囲外合計を含む純粋テスト合格。4桁契約の許容入力・旧Risk/Portfolio/Dashboard/Pretradeの全表面共通ゲートは独立設計審査待ち、アプリ統合なし。RC36-R2へ混ぜない。

## RC37金額精度HOLD draft（独立先行審査待ち、CI未実施）
RC36-R2凍結6ffd33e…を基準。合成異常注文 9007199254740993−9007199254740990=3円→旧Numberで2円、既存約0.1/予算2.5を誤って登録値範囲内と判定した。Risk.moneyの4小数BigInt ticks、数量整数、原文段階拒否/既存値は未確認とする契約案。実市場の入力精度全般を保証しない。研究17e76d3fd1e6990f339d27e6d7808c6202c5a7e6。
- Portfolio.holdingEvidenceに共通loss方向/精度gate、価格・数量・建代金/予算範囲確認、旧5桁超は丸めず未判定、他行既知超過は保持。Dashboard/Pretrade/口座要約で通常口座・テーマ予算比較を有理交差積に変更、通常株数cap分数floor、精度不明ではcap抑止。全体合計範囲・個別口座を分離。既存日週・急落・担保等の派生近似をすべて厳密化してはいない。精度未確認と現価格未確認は別。既存R36加重比較は元金ticks直接損益、加重平均表示のみ近似、旧stop混在は差未判定。
- 単一貼付/価格一覧/raw手動フォームの変換前gate、旧値を丸め／切捨て・勝手に削除しない。BackupCore.parseRawはJSON数値キーの原tokenがround-to-validする場合の復元保留・元ファイル保全、丸め込まれない旧5dpは原来の復元契約を維持し評価未判定。過去の既にNumber化された原資料精度を復元できない。画像OCR停止、外部取得/実データなし。
- 変更ファイル：risk.js,portfolio-core.js,pretrade-core.js,pretrade-view-core.js,dashboard-core.js,portfolio.js,app.js,import-core.js,batch-core.js,price-update-core.js,backup-core.js,backup.js,index.html,sw.js,README.md,test-v13.js,test-integrity.js。PWA資産数/既存テストは維持。静的margin marker assertはcaptured rawへ移しただけ、順序に変化なし・raw gate前置assert追加。全既存Node/static213/JS CJS構文、追加RC37合成（厳密境界、4口座、既知超過/overflow突破、旧5dp/原文/backup、加重元金、量cap）PASS。独立レビュー中・現画未確認。CI/正式候補凍結/公開なし。RC36-R2維持、main/Pages未変更。実iPhone/SBI/操作者秒数未確認。

## RC37-R2独立反例修正 HOLD（独立再審査・CI未実施）
R1 b3edde46…の独立P1：上限近傍4dp双方validでも.0987→.0988にNumber化、縮小before/afterとRisk.position capのfloat境界で厳密超過をwithin。R2では金融原文を正規係数・十進指数で比較し、永続化前のNumber同値性を確認（旧値は強制変更なし、原JSONの変換損失を正常バックアップ復元前に拒否）。単一貼付/手動建玉/口座/保証金/価格一覧・候補/ImportCore全前段。SBI実形式不明・画像OCR停止。
- 既存Risk.money有理契約の通常/円予算/stop%派生（派生小数を4dpへ丸め直さない）、縮小前後共通loss/有理予算、売買差、通常・急落の株数capと仮定警告を exact per-share/qty/予算比較へ。表示は参考、現在性・実信用判定・約定とは別。既知危険があり別不明もある時は危険を維持。体裁（旧PWA48資産数）・保存schema・注文機能は変更なし。近接は金額用4dpと別の価格原文可変scaleで方向・距離の登録値を比較し、金額精度未確認明示。旧12dp境界assert不変。
- 独立反例3再現をtest-v13へ追加：.0987/.0988各validの不保存・raw backup非正規化、equity800000000000.0001/r90.0001/建値720000800001.0001 stop1の縮小前後超過/単体cap0、全縮小は仮定0、円・率派生・long/short・gap exact境界・旧12dp近接。同一合成旧4口座/lot/保有精度不明・他口座保持は維持。全Node/構文/静的213 PASS。旧multi-themeテストgap mockにexact証跡を追加して旧cap100assert維持、証跡なしnullを追加。旧静的margin marker検証はraw同値gate関数名へ追従、順序assert維持。実mobile追加: pasteと手動価格非同値拒否4鍵、単一資料全保留4鍵、raw backup拒否4鍵、旧一連assert保持。未実行。
- 残：期間確定損や保証金・ストレス等のすべての表示精度保証ではなく、実用上限/4dp未確認の扱いを実機で評価。独立レビューで他の誤安心経路があれば優先。main/Pages/正式公開なし、RC36-R2凍結保持。

## RC37-R3同根期間精度・復元安全HOLD（独立再審査・CI未実施）
R2 9e6a7824…独立前3P1解消確認、新P1はbackup rawの金融キー限定により損失loss100.000000000000001や動的themeLosses.Xを整数100へ丸め受理・within。R3はJSONの引用文字列以外の全数値tokenをcanonical Number同値検証、変換損失があれば通常復元を保留し旧ファイル/raw保持。キー列挙をなくし日週・テーマ・版・履歴・件数/配列を含む。通常JSON.stringifyの旧精度値・指数・文字列は変更しない。期間フォームの原整数文字列もNumber化前に等価とsafe整数確認。不正入力は未保存、旧台帳そのまま。
- 独立期間例：確定損9007199254740990円・上限同額、有効future既存0.1+追加0.1。旧combinedLossはNumber同額へ丸まりwithin。R3は確定円BigInt・将来撤退ticksの合成を厳密比較し口座/テーマの日週4枠すべて仮定超過。旧過大確定loss/未確認維持。表示値変換が損失を丸める時は数値表示を使わず厳密文字列（例9007199254740990.2）。実口座/約定/将来損失の実現は判断しない。Pretradeの既存/テーマ表示小計も同じexact subtotalから、テーマ名・新規per/share・数量を契約に渡し、矛盾証拠は未判定。期間の元台帳保存schema不変。
- 合成：正規B.makeの期間台帳rawを偽整数へ置換し拒否、動的タグ/配列/履歴/版/数値文字列・旧正規decimal、日週全4枠の厳密超過/未確認/既知確定超過/原ledger不変。全旧Node/static213と追加合成PASS。実ブラウザCI未実行、既存assert保持のまま期間テーマ上限・確定損丸め入力拒否と原4鍵、期間バックアップ丸め拒否4鍵を追加。変更はbackup-core.js,pretrade-core.js,period-loss-core.js,period-loss-ui.js,test-period-loss-core.js,test-backup.js,test-mobile-browser.cjs,test-period-loss-browser.cjs。R2保持、CI/正式公開なし。RC36-R2凍結維持、main/Pages未変更。

### RC37-R3実ローカルブラウザ事前検証（本体不変、正式候補未凍結）
独立R3 428669d7…合格候補（全numeric lexeme/真のraw丸め以外保全、実Pretradeから4枠厳密超過、矛盾証跡/他口座、10blob一致、backup/period/v13 PASS）。ローカルChromeのみ、最初の追加browser fixture 2点を原因確認：期間内テーマtextareaが折畳みで非表示のためlocator timeout、価格時刻inputが既存の設定autosaveを起こし設定revisionのみ変化するのに拒否との混在比較をしたためassert failure。前者はUIのsummaryを開閉（旧状態に復元）、後者は既存の明示時刻保存に限った設定raw/保有raw・revision不変確認と、候補拒否の前後4鍵exactへ分離。貼付拒否も4鍵exact維持。旧assert削除なし、本体全blob不変。実Chrome period390全成功、opening priority及びmobile320/390全シナリオ成功（原文価格/資料・backup拒否、4鍵保全、旧正常save/復元/他口座、期間テーマ限度/損失、不明/警告/競合/rollback）。WebKit/PWA/2タブ全専用CI未起動。実iPhone、SBI、実人操作未確認。公開不変。

## RC37-R3候補凍結（公開なし）
独立 app 428669d7acea7eeae4d415540f02a99118f1f2cb、テストfixture dc00587184bbad4fef03f9da66640b05120daca1、本体不変。独立精度再審査全3P1+期間raw/4枠合算合格、ローカル実Chrome3 mobile+period390合格。[専用CI52094955855](https://github.com/primalscream75/trade-risk/actions/runs/52094955855) trigger b00b091276c45da405eebdb2d649f58762ea6f62、verify161082284904/mobile161082285252両success。一度起動、旧30分設定/全assert維持。直接ログ：Node/静的213、RC37/R2/R3独立例・raw & exact4期・範囲外、Chromium/WebKit opening/320/390全4 mobile（原文貼付・手動価格・期間フォーム・backup拒否4鍵）、旧版→RC37 48資産exactキャッシュ・失敗保全・offline、真2タブ両engine/復元/全消去/rollback/export/no-lock、期間・縮小・履歴両engine合格、artifact17970870540。候補凍結。現在価格の安全認定なし、実iPhone/SBI・人60/20/60秒未評価、正式2.0/公開なし。main74e835d33129230a714ee59e4a78895e9c2036d9直接確認。
### 次期価格入力負荷・保存の独立改善案
RC38案：RC35取込元許可とコード限定、RC15候補無効化は維持。価格一括の旧confirm中にDOM対象口座のみ変更→実A価格保存・invalidateReconciliation(bulkAccount.value)でB失効する合成VM再現。確認前後の口座/価格/時点/全state/revisionと対象明細ID一意を照合、保存中ロック、失敗時同じdraft保全。日時入力は候補専用で汎用設定保存から除外し、旧キーは復帰させず次正常設定保存で除外。価格時点は取得操作時間と区別、現地時刻入力/JST確認表示、時点を自動で作らない。RC38別draft、独立審査・実機未確認、未許可TV/API/CSV実形式/OCR停止を維持。

## RC38価格更新確認・時刻入力負荷改善候補（HOLD独立審査待ち）
RC37-R3 app428669d7… / test dc005871… / docs677ef57e… / CI52094955855凍結を基準に独立。旧handlerの合成実VM確認中A→B切替→A価格130を保存、Bのみ信用照合失効。実UIの通常confirmは同期だが、旧context再確認欠落と同IDの他口座誤帰属を修正する。価格取得は外部API導入なし、既存RC35取得許可/TradingView流用禁止／コードのみコピー、RC15貼替旧時刻無効化、原数値precision gateを維持。
- 確認前に対象口座ID一意、候補行ID/価格・原時点・draft signature（入力行全体・paste・時点）・context revision・全state snapshot・対象口座の価格planを固定。確認後に全一致とreadyToSave、更新IDの同口座一意確認、異なる場合は新draftを無断で上書き/保存せず再操作。PriceUpdate.planも対象IDの全口座で重複を拒否。確定した口座だけ照合失効、その他口座の値は保存対象外。confirm再入/保存多重を拒否し、save中は入力一時ロック。rollback時は同じ口座の空/同一draftのみ復帰、新しい候補は上書きせず。clipboard遅延中の手動更新を不要に遮断しない、保存中の古いclipboard応答は入力変更なし。
- bulkPriceTimeを汎用設定の永続化・hydrationから除外、旧設定キーを読まず通常設定の次回正常保存で除外。候補時点はpage再開で未確認に戻す（価格候補保全）、自動現在時刻の付与なし。端末現地時刻入力、JSTの実際の価格時点を本人確認、保存ダイアログに対象口座名、実際の価格時点、入力/未更新件数。市場予定分類に関わらず現在価格の確認・安全を断定しない。
- 全旧Node/static213・JS/CJS構文PASS。実handler VM A→B、元へ戻る、DOM価格/時刻だけ変更、confirm再入、保存二重、復帰時刻未確認、rollback候補同一保全、pending clipboard中の手動保存、重複ID拒否、真保存Aのみ照合失効。mobile追加：legacy時刻非hydration、次正常設定保存から除外、時刻入力前後4鍵exact（RC37自動設定保存を区別していたassertはより厳格に無保存へ変更）、confirm中価格変異4鍵exactと新値保持、旧正常更新・全assert維持。独立審査/実Chrome/CI未完了。PWA48資産、main/Pages/実口座変更なし。
- 入力負荷の未達：実SBI個別/一括CSV形式・ヘッダ・encoding・全件scope未確認、汎用合成CSV研究のみ。OCR画像は無通信/版/license/端末品質未完了で停止継続、本人端末LiveTextからローカル文字を用意して貼付可（画像の外部送信なし、実iPhone未測定）。寄り前/場中/引け前は登録観測時間と予定市場contextのみ、現在価格は常に未確認。4口座まとめて無断更新せず同一quote/口座/実時点を確定。TVデータ/API自動feedは未許可、合法な取得元とCSV匿名化列資料を確認後。入力時間60/20/60秒は実人で未達評価。

## RC38-R2価格時点の再証明 HOLD（独立再審査待ち）
独立 R1 50de133… のP1：24h−1sで作った価格更新planをconfirm中+2s後も保存、pending write→pageshow→失敗rollbackで旧時点が復活。P2：時点入力後DOM価格をinput event無しで変更すると旧時点を流用。R2は明示時点入力時に口座・全行ID/raw・paste・時点・観測epochのproofを一時記録、save/confirm後まで一致必須。普通の価格候補選択→実時点入力という順序は増やさない。復帰・非表示化でepoch更新/時点proof破棄、候補価格保持。確認終了後 fresh Date.now のPriceUpdate.plan 再検証、期限切れ/未来時点は旧値/照合を変更せず時点再入力。plan更新内容・scope一致確認、confirmed account不変。guard rollbackで候補復元する場合、同一epoch・同一候補・現在でも有効な時点だけproof復元、復帰後は時点を空にし再入力。既存RC35 copy権限/RC37数値等価/実付与データなし。
VM実handler：旧P1 24h−1s→+2s拒否・保存なし、pending write→pageshow→rollback価格候補復帰/時点空・再入力のみ再試行、DOM価格と時点のsilent変更拒否、visibility epoch、旧全VM（相違context/口座Aのみ照合失効/多重/clipboard/正常保存）維持。旧テストの明示時点操作はvalue直接代入から現実同様input eventへ、旧assert全保持。全Node/静的213/JS CJS構文PASS。mobile追加：DOM-only価格/confirm中期限切れに4鍵exact、候補価格保持。実Chrome/CI未実行、独立再審査後。main/Pages変更なし、RC37凍結維持。

### RC38-R2実Chrome事前合格（本体同一）
独立R2 fcecae0fcb02afa08f933de8012d0c85215d95c8 PASS。初回実mobileで追加legacy設定fixtureが復元設定nullのreload直後に再注入され、fenceが別タブ不整合と判定して全消去待ちtimeout。旧アプリのfail-closedは正常。test-onlyでlegacy時刻設定seedを初回portfolio未作成時に限定し、復元後にfence外更新しない（本体変更なし、旧assert不変）。ローカルChrome opening/320/390全mobile成功、時点非hydration・明示入力4鍵不変、DOM-only/confirm期限跨ぎ/確認中変更の全拒否4鍵、候補保持/再入力/正常update/旧全復元・削除/他口座保持。実WebKit/PWA/専用CIは後段。main/Pages不変。

## RC38-R2候補凍結（公開なし）
独立 app fcecae0fcb02afa08f933de8012d0c85215d95c8 PASS / test-only 05fe91c029430f817734c7313f955f5e54397281 / ローカルChrome opening/320/390全実操作合格。[専用CI52096369585](https://github.com/primalscream75/trade-risk/actions/runs/52096369585) trigger41371cef5fc72a9617bc87346d707f7ae397169b、verify161086826774/mobile161086826489両success、1回起動。直接ログ213静的・Node、実Chromium/WebKit opening＋320/390全4mobile（時刻非保存/期限失効/DOM変更/確認中変更/正常更新/旧復元）。旧版→RC38 48資産exact PWA保持/失敗/offline、真2タブ/期間/縮小/履歴両engineすべて成功、artifact17970089151。実iPhone/SBI、本人60/20/60秒、原資料全件性/現在価格の認定は未評価。公開/main/Pages不変、main74e835d33129230a714ee59e4a78895e9c2036d9直接確認。
受入資料更新：acceptance/rc28-device-kit 51d513772409603019c0411e127415fe5b00341a、旧17項目に同一合成4口座/RC38差分、寄り前/引け前レビューとデータ準備時間を分け、実機/CSVの承認なし。残S合法取得・SBI全件同時照合/実iPhone受入のため実際の利用根拠が必要。次候補RC39は既存EventReview意図を再利用し、保有中/引け前の本人イベント確認を登録銘柄集合・口座ID・JST日・変更/復帰で失効する一時補助に限定。現保有安全・公式イベント・売買推奨を認定せず、外部取得なし、既存優先警告を押し下げない。別候補・独立審査へ。

## RC39保有中・引け前の任意イベント本人確認（HOLD独立審査待ち）
RC38-R2凍結35a7f5c…/CI52096369585から別候補。従来RC26イベントは注文前の単一銘柄、保有レビューは常に未確認の説明のみ、実際には注文draftを作らず確認状態を記録できなかった。対象口座の登録銘柄について一時的な本人確認を1選択で記録。外部イベントfeed・実価格・実口座全件・実際の持越し可否/注文安全を認定しない。
- 既存EventReviewの日JST/未来/経過24h validationを共有。対象scopeは口座ID一意/登録明細集合（ID/raw code/name/区分/lot/数量、順序非依存）、コード/括弧内識別矛盾、不明/重複ID、集約/lot混在、孤児・別口座を検証。全登録範囲確かな時だけ「確認範囲で予定なし（本人申告）」選択可能、不明scopeは未確認、本人「重要イベントあり」だけ注意表示し全件性は断定しない。空/口座不明は記録不可。現在価格・撤退・予算の未知/既知警告・既存order draftを変えない。数量や明細識別集合が変わったら失効、価格更新だけでは銘柄イベント範囲は同じ。4口座間の記録は独立。画面非表示/復帰で破棄、JST日付変化タイマーと全scope照合で失効、保存・設定・backupに含めない。期限/不明条件を無理に補完しない。
- 保有カードの既存価格/縮小/履歴ボタン・撤退/予算/警告の後ろに任意selectを置き、閉じたカードsummaryは本人記録がある場合だけ短い表示。既知の危険を押し下げず、未確認は初期状態。新しい操作を必須にしない。pretrade-view-coreのscript順をportfolio-core後/dashboard前に移動、静的assert追加。PWA48資産、version更新。
- 全旧Node/static214/構文PASS。合成4口座・同銘柄複数lot/現物信用/買売・口座ID別・不明/重複/集約混在/孤児・日越え/未来/数量変更・陽性予定あり不明scope注意・価格時点のみ変更時の登録対象維持・原データ不変。旧mobile保持＋本人選択/別口座/空口座/再開/4鍵exact/既存警告・order保持/320/390実画の回帰追加（未実行）。独立審査・実Chrome・専用CIの順、正式公開未承認、main/Pages変更なし。実iPhone/人の20/60/60秒・SBI未確認。


### RC39-R2独立合格、実Chrome合格とtest-only再試験
実app a3fe2e66c7b982c3938e9ca33630e49b96aec9c5。R1独立合格後に時計同日逆戻りの見逃しとpageshow復帰済みDOMを修正。既存60秒watchで無効recordを早期prune、BFCache復帰時は記録が既にclearでも再描画、復時刻に記録を復活させない。実handler VMおよび全35 Node/静的214合格。R2独立再審査合格。R3 test-only 93a75543eff120d4cd7b580731e104d2270d3341で明示dashboardScope C→A設定commit直後のbaseline取得へ修正（既存原値/portfolio/設定全値比較維持、時計だけの4鍵exact assertion追加）、Chrome実coverage/320/390全mobile合格。320幅横スクロールなし、口座見出しに本人予定を表示、390幅selectと未確認説明を実画確認。初期優先警告と既存ボタンはそのまま、任意確認は保有カード末尾であり初見60秒実測ではない。
前回専用CI52097723808: verify161091182855 success、mobile161091183127 failure（Chromium coverage成功、WebKit innerTextがnative select option文字列を含めないため既存意味と違うassertで停止。ログでは「予定あり（本人）」summaryおよび全件性/現在性/持越し未確認説明を確認、後続PWAなどskip）。同じ未検証CIを重複起動せず、R4 test-onlyで選択値・選択option文言の厳密textContent・別summary/注意文を各assert、none側未確認説明も追加、アプリと全旧保存回帰不変。独立差分審査PASS。

## RC39候補凍結（正式公開なし）
app a3fe2e66c7b982c3938e9ca33630e49b96aec9c5 / test-only abadee9a0a3644eef8a008f810a443f1ba6575ae。独立R2/R4審査合格。[専用CI52098270968](https://github.com/primalscream75/trade-risk/actions/runs/52098270968) trigger c95fd3e02e2ba00a6f2181f6ca8eebb3e2ebcf9e、verify161092959179/mobile161092958975両success、1回のみ起動。直接ログでChromium/WebKit coverage両、実mobile320/390全4、PWA48資産exact旧公開版→RC39失敗保全/全タブ閉じ/raw保持/offline、2tab/期間/縮小/履歴両engine全PASS、合成画像artifact17971816520。既知警告・他口座・入力・保存4鍵を維持し一時イベント確認を記録、復帰/時計異常/同一登録scope変更失効。本人申告の予定有無は公式会見・実口座全件・現在値・持越し安全を認定しない。実iPhone/SBI同時値/人の60/20/60秒/初見UX未評価、実際のCSV形式と許可・実機端末が残S。main/Pages未変更、実資産/注文/外部送信なし。正式公開の許可なし。


## RC40候補（独立レビュー・実画待ち）全口座の同順位優先警告
RC39凍結保全。独立QA bulk ledger 833d44ae35d2ff9fe420ecaf333a2074df2bf043 は既存RC29 1,000明細の一括集計に加え、異なる4口座/方向/テーマ/時点/期間/縮小/価格 plan のオラクルを新規検証。実390×844 UI qa/rc39-bulk-mobile 90508b2b3a8a50348dd5a91e55722361ea69ab7b で200/500明細54/114警告、全展開と口座隔離・外部0成功。ただし初画面の最優先2枠が同一A低保証金とA撤退突破、他口座の最優先登録突破が一覧展開まで見えなかった。対策として純粋compactPriorityを追加、最初の警告は不変、2番目が同じ口座かつ同じrank0/1で別一意有効口座の同rankがあれば代表を優先、rankの低い警告へ置換禁止。全警告/rank/既存順/数字は変更なし。口座ID不明・重複・全体警告は架空の口座数に加えず、最優先rank件数、口座数、全体/不明数、未表示件数を短文表示。unknown-only/空では最優先件数表示なし。保存・risk decision・既知警告/不明・注文入力を変更しない。全Node35/static214/構文合格、純粋同rank/異rank/不明・重複・最上位全体・低rank/空・入力不変を確認。既存実browserに選択文言・最優先件数と未表示件数・全警告件数のassert追加、旧assert不変。200/500同条件実画/独立レビュー後専用CI一回、実機/正式公開未承認、main/Pages変更なし。


## RC40候補凍結（正式公開なし）
app/test f87c36bd832a9b68b2b76a8dd46f06acd4b442fb、独立review合格。390×844同一200/500合成実Chrome・旧全mobile320/390合格。severityを下げずA/A→A/Bの代表2警告、200件54警告中最優先38件4口座/残36、500件114警告中98件4口座/残96。全警告の元順序・各件文言/口座を保持、初期2警告と注文口座/銘柄が画面内、4鍵/他口座保持。既存合成の元値・注意文等変更なし。比較証拠・合成PNG: qa/rc40-bulk-mobile 197ba5bb9c0cadad365d1b08f7a50f7442330487（候補本体や公開資産へ追加しない）。root画像確認も合格。500の実UI初期DOM10754、起動271.8ms/詳細202.7ms（単発クラウド測定、速度改善断定不可、人間/iPhone未評価）。
[専用CI52100587025](https://github.com/primalscream75/trade-risk/actions/runs/52100587025)、trigger18aa0b936d49ef81aa7d55b7609423a7a333f883、verify161100354479/mobile161100354305両success。一回のみ起動。直接ログ: Chromium/WebKit openingと実320/390全4、PWA旧公開版→RC40 48資産exact/失敗install保全/全tabs close/raw維持/offline、真2tabs/期間/縮小/履歴両engine全合格、artifact17972741501。全既存テスト弱化なし、main74e835d33129230a714ee59e4a78895e9c2036d9・Pages未変更。実iPhone/SBI・資料入力許諾/全件照合・60/20/60秒・実用の誤読/商用公開は未確認。安全/実用の残Sは実CSV形式・本人入力負担/実機受入の根拠が必要。大量警告（500件114件）全展開は長く、初見人の60秒検証と優先表示の理解を受入で評価する。現段階で重大新規欠陥なし、根拠なく機能やテストを増やさずRC40を保全。正式採用/デプロイなし。

2027-01-01 20:15 JST：RC57 R2コード23c6389728f3c61c0d8e7a4ad0ce1cbdde5128c2のCI53128732084 verify/mobile_smoke両成功。統合枝は当該コードに対し文書8・画像3のみ変更。現用main/Pages不変、正式版・実SBI/iPhone/収益改善ではない。
