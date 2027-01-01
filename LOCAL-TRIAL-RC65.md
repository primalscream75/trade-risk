# 株トレード防衛 RC65 R2 PC限定・ローカル試用パッケージ
- 元コード固定 commit `1028c80de8ca5630213e3a488543629757e6132d`（RC65 R2 CI53158676193両成功、独立査読済み、公開main/Pagesと別）
- ZIP `TradeRisk-RC65-local-trial.zip` / 693,660 bytes / SHA256 `1cd611ef121aeb4efc34424889a8ae658a9561e74e06fbacca8dff4f564c4b15`
- 全70実行資産は上記コミットのGit blob SHAと一致。74ファイル（PWA70資産、起動2ファイル、README、asset manifest）のみ。開発テスト、.git、鍵、アカウント認証、個人金融情報は同梱しない。
- 旧RC61 `TradeRisk-RC61-local-trial.zip`（SHA256 `0fcfa045423f24d58345775f87561cdd5146ce964574a8b5ddd1ccda2eb29f53`）は無変更。旧版保存領域と分けるため **固定127.0.0.1:48765** を使用。旧48761や公開Pagesとは別origin。同じ48765・ブラウザプロファイルを使うと試用データやPWAキャッシュが再び見えることがあり、専用プロファイルを推奨。古いデータ移行不要。
- Windows実機/既存Python・iPhone実機・実SBI・収益改善・Muse双方実アプリの同一ファイル往復は未確認。RC63の相互適合kitは別成果物。本ZIPは販売・公開版でもiPhoneアプリでもなく、架空データのPC試用に限定。

## 起動
ZIPをすべて展開 → Start-TradeRisk.cmd をダブルクリック。Python 3.8以上の既存環境・pyランチャーがない場合は停止。自動導入・管理者権限・設定変更なし。既存Python本体のみある場合は確認済みpython.exeで `python serve_local.py`。ブラウザが開かなければ `http://127.0.0.1:48765/` を入力。終了は黒いウィンドウでCtrl+C。固定ポート使用中は中止、別ポート引数は受け付けず、既存プロセスは停止しない。
iPhoneはPC localhostへ接続不可。LAN公開・トンネルを行わない。サーバー停止後もオフラインキャッシュが残る場合があるため、試用データを削除する場合は48765のみのサイトデータを対象とする。公開版・RC61を削除しない。

## 架空例で確認する
「今日」純実現損益未連携・未確定。「注文前」で架空候補を登録・本人確認の一時試算。RC64の個別/登録済み口座・テーマ・日週予算の数値参考上限と、確認済時のみ明示再試算。RC65の「登録した計画を独立JSONで保存」→再読込→「保存済みの計画履歴JSONを復元」で明示確認、旧版・期限切れ転記不可、最新も別確認が必要。成績・検証は合成のみ。実発注なし、データ自動送信なし。履歴JSONには入力した自由文・候補価格などが含まれ得るため端末内の保管に限定、署名なしで真正性や前の承認は証明できない。Museに渡す匿名相互kitとは異なる。

## 再生成
この資料枝の `tools/local-trial-rc65/` を用い、元commitのGitオブジェクトを含む既存ローカルcheckoutから以下を実行。ネットアクセス・checkout変更はスクリプトが行わない。
```text
python tools/local-trial-rc65/make_local_trial.py --repo . --output TradeRisk-RC65-local-trial.zip
```
元commitのsw.js資産リスト→git show→固定順・日時・ZIP_STORED・manifestで再生成。今回クラウドで遠隔元commitのGit blob SHAを全件取得し、旧完全一致資産59個・現作業正本一致11個から構成した。展開後manifest全SHA、CRC、同一bytesでの再生成成功。元commitのcheckoutからgit showを直接実行するWindows実機検証は未実施。

## 再展開パッケージ検証
- CRC良好・74許可エントリのみ・SHA256/Git blob SHA全70一致・資産改変/余計なファイル/元commit不一致manifest起動拒否。
- 再展開したフォルダの同梱静的サーバーをLinuxで実行。localhost固定bind、HTTP200全70とハッシュ一致、Host/Origin/禁止method/任意path・ポート競合/上書き拒否、CSP・CORP等、起動時の外部通信なし。停止後両試用port接続不可。
- 既存RC61と同時起動した合成ブラウザで48761保存markerと48765保存領域が独立し、前者変更なし。
- Chromium390pxタッチ模擬：RC65表示、初期損益未確定、架空注文100株/5,000円参考損失、新版登録旧一時欄解除、実履歴ダウンロード、PWA70キャッシュ、オフライン再読込/2版復元→旧版不可→最新版別確認転記。RC64架空個別3,000円→通常300/急落100明示再試算。既存4鍵変更なし、外部/404/JS/CSPエラー0（意図したHTTP拒否試験を除く）。
- Windows/Python導入有無/iPhone実機/実運用/収益向上は未検証。アプリ内部以外のブラウザ拡張機能やOS通信は保証範囲外。
- テストは `tools/local-trial-rc65/test_package_integrity.py`、`test_local_trial.py`、`test_local_trial.cjs`。後2者はZIP展開済み親フォルダから、同梱server起動中に実行。既存Playwright/Chromium開発環境用（ZIPに同梱なし）。FIXTURE_MODULEは既存 `test-pretrade-period-cap.js`、OLD_TRIAL_URLは任意の旧RC61クラウド試用origin（実データなし）。公開main/Pages無変更。
