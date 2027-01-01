# RC58 R2 independent synthetic episode-link proof (not shipping)
Base RC57 R2 23c6389728f3c61c0d8e7a4ad0ce1cbdde5128c2; RC57 CI ongoing. Independent proof only, not normal candidate; no UI/PWA integration or real broker data.
Reuses actual RC57 registered demo record and RC56 LocalSettlementImport.preview/SettlementWorkflow.build. No automatic matching. Explicit account-local fill/settlement IDs, same security/direction, JST date and confirmed synthetic event sequence; earlier revision can record execution, flagged superseded-at-one-or-more-opens, plan adherence remains unverified. New opens before registration or expiry rejected. Real SBI quantity/time/ID/fee and fill order not available; no FIFO inference, no price×quantity recalculation of net. Partials contribute linked settlement net but do not add completed episode win rate. Separate account same ID valid. Independent Astra6.2 review: pure synthetic proof acceptable; R2 addresses revision provenance, short/JST boundary; actual data/quantity and fees still require verification, not integrated. No external send, no orders. Next check RC57 final branch, then explicit preview + user-confirmed links without touching existing portfolio data; keep proof separate until actual coherent user workflow verified.
Node test actual output:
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
        "revisionAtOpen": "latest-known-at-opens",
        "planAdherence": "unverified",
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
        "revisionAtOpen": "latest-known-at-opens",
        "planAdherence": "unverified",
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
        "revisionAtOpen": "latest-known-at-opens",
        "planAdherence": "unverified",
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
        "revisionAtOpen": "latest-known-at-opens",
        "planAdherence": "unverified",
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
  "oldVersion": {
    "classification": "synthetic-only",
    "unit": "explicit-trade-episode",
    "sourceComplete": false,
    "brokerVerified": false,
    "completed": 0,
    "open": 1,
    "wins": 0,
    "losses": 0,
    "flat": 0,
    "winRate": null,
    "realizedLinkedNetYen": "4900",
    "completedNetYen": null,
    "settlementRowsLinked": 1,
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
        "revisionAtOpen": "superseded-at-one-or-more-opens",
        "planAdherence": "unverified",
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
  "short": {
    "classification": "synthetic-only",
    "unit": "explicit-trade-episode",
    "sourceComplete": false,
    "brokerVerified": false,
    "completed": 1,
    "open": 0,
    "wins": 1,
    "losses": 0,
    "flat": 0,
    "winRate": 1,
    "realizedLinkedNetYen": "4900",
    "completedNetYen": "4900",
    "settlementRowsLinked": 1,
    "settlementRowsUnlinked": 0,
    "details": [
      {
        "episodeId": "e-A",
        "planId": "demo-short",
        "revision": 1,
        "account": "A",
        "security": "0000",
        "direction": "short",
        "opened": 100,
        "closed": 100,
        "remaining": 0,
        "realizedNetYen": "4900",
        "completed": true,
        "revisionAtOpen": "latest-known-at-opens",
        "planAdherence": "unverified",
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
PASS: synthetic open/close, partial/complete, short, JST boundary, superseded plan provenance and rejection cases

```
