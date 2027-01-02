#!/usr/bin/env python3
"""Check freshly extracted static ZIP, reproduce exact bytes and reject altered assets."""
from make_local_trial import ROOT, TEMPLATES, FIXTURE, FIXTURE_SPEC, fixture_spec, write_zip
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import zipfile

here = pathlib.Path(__file__).resolve().parent
archive = pathlib.Path(sys.argv[1]) if len(sys.argv) == 2 else pathlib.Path("TradeRisk-RC72-local-trial.zip")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    names = z.namelist()
    assert len(names) == 82 and all(x.startswith(ROOT) for x in names)
    manifest = json.loads(z.read(ROOT + "ASSET-MANIFEST.json"))
    assert manifest["sourceCommit"] == "bd2b76ffea14b057b7b8a0e0021dd3f45e198759"
    assert set(names) == {ROOT + "app/" + x for x in manifest["assets"]} | {ROOT + "ASSET-MANIFEST.json"} | {ROOT+t for t in TEMPLATES} | {ROOT+FIXTURE}
    fixture = z.read(ROOT+FIXTURE)
    assert manifest["fixtures"] == {FIXTURE:FIXTURE_SPEC} and fixture_spec(fixture)==FIXTURE_SPEC
    assets = {name: z.read(ROOT+"app/"+name) for name in manifest["assets"]}
    assert len(assets) == 77
    for k,b in assets.items():
        assert hashlib.sha256(b).hexdigest() == manifest["assets"][k]["sha256"]
        assert hashlib.sha1(("blob " + str(len(b)) + "\0").encode() + b).hexdigest() == manifest["assets"][k]["gitBlobSha"]
    with tempfile.TemporaryDirectory() as tmp:
        target = pathlib.Path(tmp)/"repro.zip"
        write_zip(target, assets, here/"templates", fixture)
        assert target.read_bytes() == archive.read_bytes()
        orig = pathlib.Path(tmp)/"orig"
        z.extractall(orig)
        base = orig/ROOT
        for mode in ["modified", "extra", "manifest", "fixture", "extra_fixture"]:
            dst = pathlib.Path(tmp)/mode
            shutil.copytree(base,dst)
            if mode == "modified":
                (dst/"app"/"risk.js").write_bytes(b"changed")
            if mode == "extra":
                (dst/"app"/"extra.js").write_bytes(b"extra")
            if mode == "fixture":
                (dst/FIXTURE).write_bytes(b"changed")
            if mode == "extra_fixture":
                (dst/"fixtures"/"extra.json").write_bytes(b"{}")
            if mode == "manifest":
                mf = dst/"ASSET-MANIFEST.json"
                d = json.loads(mf.read_text())
                d["sourceCommit"] = "bad"
                mf.write_text(json.dumps(d))
            result = subprocess.run([sys.executable,str(dst/"serve_local.py"),"--no-browser"],capture_output=True,text=True,timeout=4)
            assert result.returncode != 0 and "did not start" in result.stderr+result.stdout, (mode,result.returncode)
print("PASS CRC/82 expected entries/77 app hashes and fixed fixture/byte reproducibility/modified+extra+invalid manifest+fixture change/extra rejected")
