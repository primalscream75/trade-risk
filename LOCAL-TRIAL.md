# 株トレード防衛 RC61 ローカル限定試用パッケージ

- 元コード固定 commit `41b52dba9f0819dae497f3fbf009aaec856ed735`（RC61 CI両成功、公開main/Pagesとは別）
- ZIP名 `TradeRisk-RC61-local-trial.zip` / 665,355 bytes / SHA256 `0fcfa045423f24d58345775f87561cdd5146ce964574a8b5ddd1ccda2eb29f53`
- 実行資産69個と端末内ランチャー/静的サーバー/利用案内/ハッシュmanifestのみ。資産69個は全て当該commit Git blob SHA一致。開発用テスト、.git、認証情報、個人金融データなし。
- Windows実機のPython導入状況、起動結果、iPhone実機は未確認。iPhoneからこのPC用127.0.0.1アドレスに接続することはできない。LAN公開・トンネルなし。実機アプリではなくPCでの合成データ試用である。

## 試す（既存Python 3.8+だけ、追加導入は行わない）
ZIPを全展開→`Start-TradeRisk.cmd` をダブルクリック。既存 py launcher と Python 3.8以上がなければ起動不可として終了し、追加インストール・管理者権限・システム設定変更をしない。Python本体だけ既存なら既知の実行ファイルで `python serve_local.py`。自動ブラウザ起動に失敗したら `http://127.0.0.1:48761/` を入力する。終了は黒いウィンドウでCtrl+C。ポート衝突時は起動を中止し既存プロセスを停止しない。別ポートを選ぶ場合は `Start-TradeRisk.cmd --port 48762`（別origin）。

公開Pagesとは別origin。同一ブラウザプロファイルと同一loopback originの試用入力・PWAキャッシュは次回残り得る。専用プロファイルで架空例だけを使い、既存公開版の実データをコピー・復元しない。サーバー終了後もオフラインキャッシュで表示できる場合がある。実金融情報・認証情報の入力・本物の発注禁止。HTTPサーバーは127.0.0.1の厳格bind、Host/Origin検査、GET/HEADのみ固定asset許可リスト、CSPで外部connect/script等を拒否し、リクエスト内容をログに残さない。

## 再現方法
この資料枝から `tools/local-trial/` を取得し、元commitのオブジェクトが存在する既存ローカルGitチェックアウトを指定（ネットアクセスやcheckout変更をスクリプトは行わない）。
```text
python tools/local-trial/make_local_trial.py --repo . --output TradeRisk-RC61-local-trial.zip
```
元commitの `sw.js` の固定PWAリストを読み込み、git showで全69実行資産を抽出、manifestにgit blob SHAとSHA256を記録し、ZIP_STORED・固定日時・固定順で生成する。ZIPのSHA256を上記と比較する。今回の成果はコネクタで元commitのbase64原本または同じGit blob SHAを取得して生成。git checkoutを利用した再現コマンドはネイティブWindowsでは未実行。

## 検証記録
Linuxのクラウドから**ZIPを再展開したフォルダ**で同一ランチャーの静的サーバーを実行した。69資産すべてHTTP200・SHA256一致、Host spoof/外部Origin/禁止メソッド/任意ファイルのアクセス拒否、ポート既使用時の失敗、終了後loopback socket閉鎖を確認した。実Chromium390pxでRC61表示、合成計画100株の5,000円参考損失、合成成績ボタン、PWAキャッシュ69個とオフライン3,000円参考計算。意図した禁止パス試験を除き404、アプリ外部通信、JSエラー、CSPエラー0。ユーザーの実口座は入力せず、Windowsネイティブ・iPhone実機・収益改善は未確認。ユーザーが使うPC/iPhoneの実用性は保証しない。

再現テストファイル（ブラウザ検証用Playwright/Chromiumは既存開発環境のみ使用、ZIPへの同梱なし）：
- `tools/local-trial/test_local_trial.py`
- `tools/local-trial/test_local_trial.cjs`

展開済みの親フォルダでサーバーを起動し、テストは同じ環境で実行する。テストは架空データのみ。ローカル試用用ZIPにサーバー以外の開発依存を入れていない。公開main/Pagesは無変更。