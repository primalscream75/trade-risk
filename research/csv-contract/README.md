# Generic CSV contract research (合成・設計用)

SBI実CSVのヘッダ/表現/文字コード/全件性は未確認。アプリに接続していない汎用読取純粋モデルで、実SBI形式対応・売買区分/銘柄/明細IDを推定しない。一次資料と将来の検証条件は [SBI-CSV-LOCAL-IMPORT-PLAN](../../SBI-CSV-LOCAL-IMPORT-PLAN.md) を参照。

RFC4180相当の引用/カンマ/改行/エスケープ、UTF-8/Shift_JIS明示選択、BOM、空/重複header・列数不一致・空行/破損・認識不能形式は全拒否、入力サイズ/行/列/セル上限、セルは文字列のまま（数式として評価しない）。同じコード文字列を含む2行も別記録のまま、sourceComplete=false、行番号はlotIDではない。端末内File読み・アプリ保存・口座mapping・現実の金融値解釈や送信は未実装。

合成単体検証: `cd research/csv-contract && node test-csv-synthetic-contract.js` PASS。未確認実形式が入手できるまでこの研究枝を本体へ統合せず、実機・許諾・全件性・安全レビュー/CI後にのみ候補化。公開 main/Pages 不変。
