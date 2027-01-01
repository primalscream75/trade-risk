# RC67 R2 未公開PC統合試用ZIP

正本アプリコミット `eb05883211559f064141f5d59d6cdd40e64b0bfc`。`TradeRisk-RC67-local-trial.zip`、746710 bytes、SHA256 `16d7549be06cf3153ca8ef23efd1e23311228a9d870422c32c8181bd35e492a8`。既存公開main/Pages、RC61/RC65 ZIPと保存領域は変更しない。RC63相互キットは別配布。架空データ専用、実金融情報/認証/個人データなし。ZIPは本人向けに別保存、GitHubに個人専用配布物を置かない。

## 試用方法（Windows PC）
ZIPを全展開、既存Python3.8以上/pyランチャーのあるPCで `Start-TradeRisk.cmd` を実行。`http://127.0.0.1:48767/`。停止は黒いウィンドウでCtrl+C。Python未導入なら停止、管理者権限も追加インストールも自動実施しない。Windows実機/既存Pythonの有無は未確認。実iPhoneやLANからは使えない。旧RC61:48761とRC65:48765と公開Pagesは別origin。RC67の同一ブラウザ/同一origin試用保存は残る。既存現用データを移行しない。詳しくは同梱README。

## 再現と検証
ドキュメント枝には起動器、厳格manifest/loopbackサーバー、生成器、テストを保持する。ソースは固定親commit。両旧版も別起動できる場合のみ分離試験を追加できる。Python3.8+。実際のCloud生成はGitHub固定コミットのblob SHAと照合した74資産（66旧RC65一致/8新資産）を使用した。Windows上でのgit生成・ランチャーは未実行。

```sh
python tools/local-trial-rc67/make_local_trial.py --repo . --output TradeRisk-RC67-local-trial.zip
python tools/local-trial-rc67/test_package_integrity.py TradeRisk-RC67-local-trial.zip
# 展開先の親ディレクトリでサーバー起動中に実行（TradeRisk-RC67/ がある場所）
python /path/to/repo/tools/local-trial-rc67/test_local_trial.py
```

同梱74 app資産＋4起動/検証/README/manifest=78 ZIP entries。CRC・再現同一bytes・全サイズ/SHA256/Git blob SHA・全HTTP取得照合済。改変/追加ファイル/manifest source不一致で起動拒否、固定ポートoverride拒否・競合停止。他サーバーを停止させない。loopbackのみ、Host/Origin/GET HEADのみ、安全なpath/CSP/no外部取得。Cloud Linux実ブラウザ390px/タッチで実ZIPアプリからオフラインPWA/統合フローを試験し、外部通信0、予期しない404/CSP/JSエラー0。両旧origin保存値維持、4鍵不変、終了後3ポート閉。代表ケース・証拠は[統合受入](INTEGRATED-ACCEPTANCE-RC67.md)。

統合実ブラウザ試験はZIP展開したRC67サーバー起動中に、同コミットのリポジトリテストfixture、既存Playwright/Chromiumを用意して実行する。実機・実SBI・実収益・Muse双方往復を合格と扱わない。
