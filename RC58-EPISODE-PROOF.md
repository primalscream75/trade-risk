# RC58 independent synthetic episode-link proof (not shipping)
2027-01-01. Base RC57 work-in-progress 44e12130... (RC57 independent review/CI still ongoing; do not adopt this branch as the candidate).
The proof reuses actual TradePlanCore.register demo record and SettlementWorkflow.build on LocalSettlementImport.preview reconciled synthetic source. Explicit account-local fill/settlement identifiers, same security/direction, JST date and explicit fill order, known plan version, registeredAt/expiry for new opens; no automated matching, real broker data rejected. Does not infer FIFO or calculate net from prices; uses validated settlement-row cost-after net. Partial closes have realized linked net but do not contribute to episode completed win-rate. Reentry requires distinct episode ID. Same ID can occur across different accounts. Actual quantity/time are NOT verified by RC56 settlement file. No UI/storage/external send; not a released feature. Next: independently review proof with RC57 fixed source; establish actual approved plan/settlement references and preview/approval path after real SBI format acceptance. Plan contract not formally agreed with Muse.
Node actual output on synthetic only:
```
{
  "partial": {
    "classification": "synthetic-only",
    "unit": "explicit-trade-episode",
    "sourceComplete": false,
    "brokerVerified": false,
    "completed": 1,
    "open": 1,
    "wins": 0,
    "losses": 1,
    "flat": 0,
    "winRate": 0,
    "realizedLinkedNetYen": "800",
    "completedNetYen": "-4100",
    "settlementRowsLinked": 2,
    "settlementRowsUnlinked": 1,
    "details": [
      {
        "episodeId": "e-A",
        "planId": "demo-1799020800000",
        "revision": 1,
        "account": "A",
        "security": "0000",
        "direction": "long",
        "opened": 200,
        "closed": 100,
        "remaining": 100,
        "realizedNetYen": "4900",
        "completed": false,
        "quantityBasis": "synthetic-fixture-not-on-settlement-row",
        "brokerVerified": false
      },
      {
        "episodeId": "e-B",
        "planId": "demo-1799020800000",
        "revision": 1,
        "account": "B",
        "security": "0000",
        "direction": "long",
        "opened": 100,
        "closed": 100,
        "remaining": 0,
        "realizedNetYen": "-4100",
        "completed": true,
        "quantityBasis": "synthetic-fixture-not-on-settlement-row",
        "brokerVerified": false
      }
    ],
    "limitations": [
      "合成明示リンクのみ。決済明細の費用後実績を再計算しない。",
      "部分決済の実現損益と未完了取引を区別。未完了の勝敗は未計上。",
      "数量は合成約定の提示値。元の決済CSVには数量・時刻が必須でないため実データ紐付け済みとはしない。"
    ]
  },
  "closed": {
    "classification": "synthetic-only",
    "unit": "explicit-trade-episode",
    "sourceComplete": false,
    "brokerVerified": false,
    "completed": 2,
    "open": 0,
    "wins": 1,
    "losses": 1,
    "flat": 0,
    "winRate": 0.5,
    "realizedLinkedNetYen": "-1300",
    "completedNetYen": "-1300",
    "settlementRowsLinked": 3,
    "settlementRowsUnlinked": 0,
    "details": [
      {
        "episodeId": "e-A",
        "planId": "demo-1799020800000",
        "revision": 1,
        "account": "A",
        "security": "0000",
        "direction": "long",
        "opened": 200,
        "closed": 200,
        "remaining": 0,
        "realizedNetYen": "2800",
        "completed": true,
        "quantityBasis": "synthetic-fixture-not-on-settlement-row",
        "brokerVerified": false
      },
      {
        "episodeId": "e-B",
        "planId": "demo-1799020800000",
        "revision": 1,
        "account": "B",
        "security": "0000",
        "direction": "long",
        "opened": 100,
        "closed": 100,
        "remaining": 0,
        "realizedNetYen": "-4100",
        "completed": true,
        "quantityBasis": "synthetic-fixture-not-on-settlement-row",
        "brokerVerified": false
      }
    ],
    "limitations": [
      "合成明示リンクのみ。決済明細の費用後実績を再計算しない。",
      "部分決済の実現損益と未完了取引を区別。未完了の勝敗は未計上。",
      "数量は合成約定の提示値。元の決済CSVには数量・時刻が必須でないため実データ紐付け済みとはしない。"
    ]
  }
}
PASS: explicit synthetic episode links, partial/complete and 14 rejection cases

```
