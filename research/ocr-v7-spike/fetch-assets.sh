#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p packages extracted/{tesseract,core,jpn,eng} dist/{core,lang}
for p in tesseract.js@7.0.0 tesseract.js-core@7.0.0 @tesseract.js-data/jpn@1.0.0 @tesseract.js-data/eng@1.0.0; do
 npm pack "$p" --ignore-scripts --pack-destination packages --cache "$PWD/npm-cache" --registry=https://registry.npmjs.org
done
sha256sum -c logs/package-sha256.txt
python - <<'PY'
import pathlib,json,base64,hashlib
for pkg,key in [('tesseract.js-7.0.0.tgz','tesseract.js_7.0.0'),('tesseract.js-core-7.0.0.tgz','tesseract.js-core_7.0.0'),('tesseract.js-data-eng-1.0.0.tgz','_tesseract.js-data_eng_1.0.0'),('tesseract.js-data-jpn-1.0.0.tgz','_tesseract.js-data_jpn_1.0.0')]:
 raw=pathlib.Path('packages',pkg).read_bytes()
 assert 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==json.load(open('logs/'+key+'.meta.json'))['dist.integrity'],pkg
PY
tar -xzf packages/tesseract.js-7.0.0.tgz -C extracted/tesseract
tar -xzf packages/tesseract.js-core-7.0.0.tgz -C extracted/core
tar -xzf packages/tesseract.js-data-jpn-1.0.0.tgz -C extracted/jpn
tar -xzf packages/tesseract.js-data-eng-1.0.0.tgz -C extracted/eng
cp extracted/tesseract/package/dist/{tesseract.min.js,worker.min.js} dist/
cp extracted/core/package/tesseract-core*lstm.wasm* dist/core/
cp extracted/{eng/package/4.0.0_best_int/eng,jpn/package/4.0.0_best_int/jpn}.traineddata.gz dist/lang/
python - <<'PY'
import pathlib,json,hashlib
manifest=json.load(open('asset-manifest.json'))
assert len(manifest)==10
for p,m in manifest.items():
 raw=pathlib.Path(p).read_bytes()
 assert len(raw)==m['bytes'] and hashlib.sha256(raw).hexdigest()==m['sha256'],p
print('All 10 manifest assets verified.')
PY
