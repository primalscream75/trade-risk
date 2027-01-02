# RC71 独立UX操作証拠（2027-01-02）

完全架空データ限定。公開版変更なし。個人金融情報なし。操作実施者はAI/Playwright、実iPhone・人間の時間/判断を測ったものではない。

対象: 1.33.1-rc71、RC71 code 44e76274af3ac88859db1bfec8979089d4f710ed、docs fb2f1d3...。既存のローカルRC71ソースと既存headless-shell、独立ブラウザ context、ランダム127.0.0.1 port の静的配信。390×844 viewport、isMobile/hasTouch、fixture固定Clock。外部request 0、サーバーとブラウザ停止済み。実操作ログに基づく座標のみ、今回スクリーンショットは取得していない。

fixture-portfolio.json は既存の合成 test-pretrade-period-cap fixture の now と state、fixture-plan.json は同時刻の合成外部未確認計画（実Muse分析でない）。独立originにGuardedStorage.writeで合成stateと assets:1000000/risk:2 をセットしreload。コードの改変や現用データへのアクセスなし。

operations.csv は実ツール結果から転記。target座標は操作前のviewport座標（負数は画面上方）、scrollYとdocument heightはCSS px。OS UIの物理tap、貼付入力中の操作、レイアウト安定化の時間はカウントしない。

登録後の絶対座標: 口座selector 2575.1875px、転記button 2007.40625px。口座なしで転記した時entry=1000。後から口座A選択すると entry,stop,securityCode が空になることを実測。既存安全仕様どおり。誤順の転記完了は13コントロール、口座を事前選択する正順10は計画上の予測（未実測）、改善版と比較前に3操作減を達成と判定しない。

予定700株・個別3000円を入力後、当初の急落仮定では総合未判定、参考通常300/急落0。急落仮定1%入力と既存保有の期間照合を本人操作すると通常300/急落100。通常300再試算後qty=300、発注なし。急落仮定詳細が操作前viewport y3470、確認後に上限ボタンがy-1983、往復scrollが大きい。全件/実価格/費用/信用余力/注文可否未確認が画面に明示。

改善候補: ①一意の口座selectorを取込details前へ移し先に選択（口座変更時の旧値消去維持）。②全設定予算カードで未確認/既知超過と通常・急落参考値を優先し既存急落仮定/期間照合へ直接導線、確認後結果へ自然に戻す。詳細の警告/値と各本人確認は維持。既存機能の重複なし。実iPhone/人間10秒・60秒、収益効果は未検証。


## operations.csv

```csv
step,action,target_viewport_y_before,scroll_y_before,scroll_y_after,document_height_before,document_height_after
1,注文前,96,0,0,7105,2384
2,取引計画取込を展開,675,0,0,2384,3949
3,架空計画JSON貼付,865,0,453,3949,4003
4,プレビュー,736,453,453,4003,4058
5,本人登録確認,986,453,1027,4058,4058
6,登録,469,1027,1027,4058,4178
7,口座を選ばず利確候補,780,1027,1027,4178,4178
8,転記確認,944,1027,1559,4178,4178
9,一時試算へ転記,448,1559,2833,4178,4467
10,遅れて対象架空口座A,-99,2833,2962,4467,5327
11,再度利確候補,-943,2962,2962,5327,5327
12,再度転記確認,-778,2962,1772,5327,5327
13,再度一時転記,448,1772,3165,5327,5661
14,予定700株,400,3165,3165,5661,7461
15,個別許容3000円,680,3165,3165,7461,7503
16,急落仮定詳細を展開,3470,3165,6235,7503,7719
17,急落仮定1%,611,6235,6235,7719,7571
18,期間予算詳細を展開,924,6235,6727,7571,7787
19,既存保有の期間照合本人確認,555,6727,6651,7787,7710
20,通常参考300株で再試算,-1983,6651,4150,7710,7402

```


## fixture-plan.json

```json
{
  "schema": "trade-risk-plan-v0.1",
  "classification": "external-unverified",
  "planId": "ux-fabricated-plan",
  "revision": 1,
  "previousRevision": null,
  "source": {
    "kind": "muse-security",
    "modelVersion": "demo-v1"
  },
  "analysisAt": "2027-01-06T00:59:00.000Z",
  "dataAsOf": "2027-01-06T00:58:00.000Z",
  "expiresAt": "2027-01-06T02:00:00.000Z",
  "currency": "JPY",
  "security": {
    "code": "0001",
    "name": "架空UX銘柄"
  },
  "direction": "cash",
  "style": "day",
  "theme": [
    "AI"
  ],
  "method": "合成デモ",
  "market": null,
  "entry": {
    "price": "1000",
    "condition": "架空の条件が成立した場合のみ"
  },
  "exit": {
    "stop": "990",
    "targets": [
      "1100"
    ]
  },
  "rationale": "架空の操作性確認",
  "holdingPeriod": "当日",
  "invalidation": "架空の撤退条件",
  "events": null,
  "confidence": null
}

```


## fixture-portfolio.json

```json
{
  "now": "2027-01-06T01:00:00.000Z",
  "fixture": {
    "accounts": [
      {
        "id": "a",
        "name": "架空a",
        "equity": 1000000,
        "limit": 2,
        "themeLimit": 2
      },
      {
        "id": "b",
        "name": "架空b",
        "equity": 1000000,
        "limit": 2,
        "themeLimit": 2
      }
    ],
    "positions": [
      {
        "id": "p-a",
        "account": "a",
        "code": "0001",
        "name": "架空1",
        "kind": "cash",
        "entry": 1000,
        "current": 1000,
        "qty": 100,
        "stop": 980,
        "theme": "AI",
        "updatedAt": "2027-01-06T01:00:00.000Z",
        "quoteObservedAt": "2027-01-06T01:00:00.000Z",
        "quoteSource": "manual-confirmation"
      },
      {
        "id": "p-b",
        "account": "b",
        "code": "0001",
        "name": "架空1",
        "kind": "cash",
        "entry": 1000,
        "current": 1000,
        "qty": 100,
        "stop": 980,
        "theme": "AI",
        "updatedAt": "2027-01-06T01:00:00.000Z",
        "quoteObservedAt": "2027-01-06T01:00:00.000Z",
        "quoteSource": "manual-confirmation"
      }
    ],
    "periodLossBudget": {
      "schemaVersion": 1,
      "limits": {
        "a": {
          "day": 10000,
          "week": 15000,
          "themes": {
            "AI": {
              "day": 13000,
              "week": 20000
            }
          }
        },
        "b": {
          "day": 10000,
          "week": 15000,
          "themes": {
            "AI": {
              "day": 13000,
              "week": 20000
            }
          }
        }
      },
      "snapshots": {
        "[\"a\",\"2027-01-04\"]": {
          "accountId": "a",
          "dateJST": "2027-01-04",
          "loss": 400,
          "observedAt": "2027-01-05T01:00:00.000Z",
          "scope": "closed",
          "basis": "gross-loss",
          "themesComplete": true,
          "themeLosses": {
            "AI": 400
          }
        },
        "[\"a\",\"2027-01-05\"]": {
          "accountId": "a",
          "dateJST": "2027-01-05",
          "loss": 400,
          "observedAt": "2027-01-06T00:00:00.000Z",
          "scope": "closed",
          "basis": "gross-loss",
          "themesComplete": true,
          "themeLosses": {
            "AI": 400
          }
        },
        "[\"a\",\"2027-01-06\"]": {
          "accountId": "a",
          "dateJST": "2027-01-06",
          "loss": 3000,
          "observedAt": "2027-01-06T01:00:00.000Z",
          "scope": "through",
          "basis": "gross-loss",
          "themesComplete": true,
          "themeLosses": {
            "AI": 3000
          }
        },
        "[\"b\",\"2027-01-06\"]": {
          "accountId": "b",
          "dateJST": "2027-01-06",
          "loss": 9999,
          "observedAt": "2027-01-06T01:00:00.000Z",
          "scope": "through",
          "basis": "gross-loss",
          "themesComplete": true,
          "themeLosses": {
            "AI": 9999
          }
        }
      }
    }
  }
}

```

