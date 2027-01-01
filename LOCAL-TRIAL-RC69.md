# RC69 未公開PC統合試用ZIP（架空固定履歴同梱）
正本アプリコミット `b61f649112f810485a326463f4b0bee490d2e15b`、実コード4b1a62be。CI [53194017619](https://github.com/primalscream75/trade-risk/actions/runs/53194017619) verify/mobile_smoke両成功、独立査読限定合成試用支持。RC67の統合合成受入を保持し、RC68・69の新経路を実ZIPで再確認した。

- ZIP: `TradeRisk-RC69-local-trial.zip` 776762 bytes、SHA256 `3b12f3b0a1c443a00b5a8fb48fa3c0186ae604d8fab969bd51329b9bd361ec39`。本人向けに別保存。
- 77 app資産（旧RC67正本検証済71同一・RC68/69変更/追加6のGit blob SHA一致）、起動器・README・manifestの4ファイル、固定架空fixture 1ファイル、ZIP 82 entriesのみ。固定ソースの `fixtures/rc69/fabricated-plan-history.json` を `fixtures/fabricated-plan-history.json` として同梱、1518 bytes、元Git blob `be348fd82e9cba1c1b527838e6d24c8f20ff2a12`、SHA256 `f56afd8b4728e600ca93f18583935e381ed7aabc7996a13bbd168d077e9a5212`。app資産やHTTP/PWA cacheとは分離、原本改変・任意fixture追加で起動拒否。
- 固定loopback `http://127.0.0.1:48769/`、既存Python3.8+とWindows pyランチャーがあれば、全展開→Start-TradeRisk.cmd。ない場合は無断導入せず停止。Ctrl+Cで停止。非管理者、LAN/iPhoneから使用不可。同じRC69 originの試用データは残る。旧RC61(48761)、65(48765)、67(48767)、公開Pagesと別origin。旧ZIP3件無変更をSHA確認済み。実データ・認証情報の読込禁止。Windows/iPhone実機、そのPCのPython有無は未検証。

## 手入力不要の架空試用
注文前→登録履歴復元→ZIP内の `fixtures/fabricated-plan-history.json` を本人選択・確認して復元。期限切れ歴史参照のみ。連携・記録→SBIデータ取込→約定CSV照合→架空A口座、架空例→定義確認→照合。全3約定/2注文400株・405262.500円（費用別）・明示費用40円。新規注文ord1と固定元版を個別選択、元計画も架空と本人確認して比較。候補1000.0000円→資料内平均1000.8750円、2fill/300株、代金300262.500円、明示費用30円。買の不利方向の数値差、実損益・実約定・実際の執行遵守・総費用・実注文株数/全件性は未確認。返済ord2は比較対象外。ユーザーがJSONを編集する必要なし。詳しくは同梱READMEと[参照仕様](EXECUTION-PLAN-REFERENCE.md)。

## 再現（開発者）
ドキュメント枝の `tools/local-trial-rc69/` を使用。アプリ正本の固定Gitコミットをローカルcheckoutに確保する。

```sh
python tools/local-trial-rc69/make_local_trial.py --repo . --output TradeRisk-RC69-local-trial.zip
python tools/local-trial-rc69/test_package_integrity.py TradeRisk-RC69-local-trial.zip
```

ZIPを作業フォルダに全展開後、その親フォルダ（TradeRisk-RC69/が見える場所）から既存Node/Playwright/Chromium（必要に応じ CHROME_BIN を指定）で次を実行。旧版既存の展開先を指定すれば同時origin隔離試験を追加する。

```sh
python /path/to/repo/tools/local-trial-rc69/run_local_acceptance.py \
  --old61 /path/to/TradeRisk-RC61 --old65 /path/to/TradeRisk-RC65 \
  --old67 /path/to/TradeRisk-RC67
```

実際はCloud上でRC67の正本照合済み71資産と、RC68/69の最新コミット6更新/追加資産のGit blob照合を再利用して生成。fixtureも固定Git blobに一致。全ZIP CRC・Git blob/SHA256/size・byte再現、全77HTTP資産・exact allowlist/Host/Origin/GET HEAD/CSP/port collision/override拒否、資産/manifest/fixture変更・任意追加拒否を検証。HTTPでfixture・manifest・任意path取得不可。PWA precache集合76種類（index.htmlとルートを同一実資産として正規化。sw.jsはHTTP配信照合のみ）に一致、オフライン再読込後に同梱架空履歴→比較の実操作、4既存保存鍵および旧3originの各4合成鍵不変、外部通信0、JSエラー0。終了後全4ポート閉鎖。初回の試験はサービスワーカー制御前待機とキャッシュ数の解釈を修正（アプリ/ZIP変更なし）。[実画390](evidence/rc69-local-trial/execution-plan-compare-390.png)。
既存RC67の[統合14受入](INTEGRATED-ACCEPTANCE-RC67.md)も参照。実SBI、実収益、実iPhone/Windows、Muse両アプリ同一ファイル往復、実大量明細性能は未検証。CI成功・架空算術を収益改善と扱わない。公開main/Pages不変。

独立配布査読（RC69最終ZIP）：固定接続先・旧版保存領域分離・全実行資産照合・架空元計画ファイル分離を確認、限定試用支持。Windows/iPhone実機・SBI実データ・Muse相互連携・実収益改善は未検証。
