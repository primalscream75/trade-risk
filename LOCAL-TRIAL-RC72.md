# RC72 未公開PC統合試用ZIP（架空データのみ）
RC72アプリ正本 `bd2b76ffea14b057b7b8a0e0021dd3f45e198759`、開発確定ログ `0f1956bb0308240d67aebd4116e5c91bcd8f5b22`。 [CI53235462665](https://github.com/primalscream75/trade-risk/actions/runs/53235462665) verify/mobile_smoke両成功・独立差分査読限定試用支持。既存RC69試用の安全境界を維持し、RC70/71/72の有効改善を一つの配布版にまとめた。
- `TradeRisk-RC72-local-trial.zip`、787022 bytes、SHA256 `59ac4326fe7eaa74731449d7601e9e2ed7b2234a7300d4be7fcc640948869d78`（本人用に別保存）。
- 固定77 app資産、4起動/manifest/README、独立固定架空履歴1=82ZIP entries。RC69既証明70資産同一、RC70〜72の更新7の最新Git blobを照合。fixtureは元 `fixtures/rc69/fabricated-plan-history.json`（1518bytes、Git blob be348fd82e9cba1c1b527838e6d24c8f20ff2a12、SHA256 f56afd8b4728e600ca93f18583935e381ed7aabc7996a13bbd168d077e9a5212）を app外 `fixtures/fabricated-plan-history.json` として同梱。HTTP・PWA配信不可、起動時に固定ハッシュとallowlistも確認。
- 固定loopback `http://127.0.0.1:48772/`。既存Python3.8+とWindows pyランチャーがある場合のみ、全ZIP新規フォルダに展開→Start-TradeRisk.cmd を起動、終了は黒い窓でCtrl+C。非管理者・追加導入なし。Windowsでの既存Python有無/実行は未確認。LAN他機器やiPhoneでは使えない。旧RC61:48761/RC65:48765/RC67:48767/RC69:48769・公開Pagesとは保存originを分離しており、同じRC72 originの試用保存は残る。実SBI、個人/金融情報・認証情報を読込しない。
## 試用の流れ
同梱READMEと [RC69固定架空履歴試用](LOCAL-TRIAL-RC69.md) が基本。注文前→計画履歴復元→同梱fixture→RC68/69約定例（1000→1000.8750円の数値参照、実約定/遵守/実利益ではない）。RC70は大量約定の表示検索、RC71は同型の列候補だけ再利用（別口座・ファイル・値/確認は毎回）、RC72は唯一の口座欄を計画取込前・急落と期間保有照合を結果近傍・未知/超過と参考通常/急落を優先。本人確認を省かない。各詳細 [RC70](EXECUTION-SCALE-RC70.md) [RC71](EXECUTION-FORMAT-REUSE.md) [RC72](PRETRADE-UX-RC72.md)。
## 再現・検証
開発者用 `tools/local-trial-rc72/` を保持。
```sh
python tools/local-trial-rc72/make_local_trial.py --repo . --output TradeRisk-RC72-local-trial.zip
python tools/local-trial-rc72/test_package_integrity.py TradeRisk-RC72-local-trial.zip
```
展開した新フォルダの親から、既存Node/Playwright/Chromiumを使用。必要に応じCHROME_BIN、SOURCE_ROOT（同正本のソース・合成fixtureがあるcheckout）。旧版を展開済の場合、次でorigin隔離追加試験を実行できる（旧版任意）。
```sh
SOURCE_ROOT=/path/to/repo python /path/to/repo/tools/local-trial-rc72/run_local_acceptance.py \
  --old61 /path/to/TradeRisk-RC61 --old65 /path/to/TradeRisk-RC65 \
  --old67 /path/to/TradeRisk-RC67 --old69 /path/to/TradeRisk-RC69
```
実Cloud生成はRC69正本照合済70資産と更新7のGit blob・固定fixtureを正本と照合。CRC/82entries/全SHA256・Git blob・size・byte再現性、余計/改変app資産・manifest・fixture拒否、HTTP77 exact allowlist/Host/Origin/GET HEAD/CSP/外部禁止、ポート衝突/override拒否。実展開Chromium390でPWA76種類precache集合（ルート/同index正規化、sw別HTTP）・オフライン再読込後 同梱履歴→RC68/69価格参照・4鍵不変、旧4origin各4合成鍵そのまま、HTTP/CSP/JSエラー/外部通信0。別の実展開RC72架空UXで口座先行→本人計画転記→700株/個別3000→急落1%・本人期間保有確認→通常300/急落100参考→明示300再試算、10/17控え・6978px、旧口座変更で一時値/承認解除、4鍵/通信/JSエラー0・横溢れなし。全5ポート閉鎖。旧61/65/67/69ZIPは元SHA同一。スクショ [架空約定参照](evidence/rc72-local-trial/execution-plan-compare-390.png) [口座先行](evidence/rc72-local-trial/pretrade-account-first-390.png) [参照上限](evidence/rc72-local-trial/pretrade-decision-390.png) [未確認](evidence/rc72-local-trial/pretrade-decision-unconfirmed-390.png)。
実SBI・実収益・人間操作時間/誤操作率・実iPhone/Windows・Muse実相互往復は未評価。公開main/Pages保全、RC69の本人受領ZIPは残す。

独立配布差分査読完了：実ZIP SHAと82entries/77app・固定fixture、固定48772と旧origin分離、資産照合、fixture別/HTTP拒否、READMEと試験定義を確認。限定架空試用支持、重大残存なし。実端末・実データ・実利益の確認ではない。
