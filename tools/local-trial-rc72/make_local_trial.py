#!/usr/bin/env python3
"""Reproducible static trial ZIP builder, from an existing local git checkout."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import zipfile

COMMIT = "bd2b76ffea14b057b7b8a0e0021dd3f45e198759"
HERE = pathlib.Path(__file__).resolve().parent
TEMPLATES = ("serve_local.py", "Start-TradeRisk.cmd", "README-LOCAL-JA.txt")
ROOT = "TradeRisk-RC72/"
FIXTURE = "fixtures/fabricated-plan-history.json"
FIXTURE_SOURCE = "fixtures/rc69/fabricated-plan-history.json"
FIXTURE_SPEC = {"sha256":"f56afd8b4728e600ca93f18583935e381ed7aabc7996a13bbd168d077e9a5212",
                "gitBlobSha":"be348fd82e9cba1c1b527838e6d24c8f20ff2a12","bytes":1518}

def from_git(repo):
    def read(name):
        return subprocess.check_output(["git", "-C", str(repo), "show", COMMIT + ":" + name])
    sw = read("sw.js")
    files = set(re.findall(rb"'\./([^']*)'", sw.split(b";self.addEventListener")[0]))
    names = {x.decode("ascii") or "index.html" for x in files} | {"sw.js"}
    if len(names) != 77 or any(not re.fullmatch(r"[A-Za-z0-9_.-]+", x) or x.startswith(".") for x in names):
        raise ValueError("unexpected PWA asset manifest")
    return {name:read(name) for name in sorted(names)}, read(FIXTURE_SOURCE)

def make_assets_manifest(assets, fixture):
    assert fixture_spec(fixture) == FIXTURE_SPEC, "fixed synthetic fixture mismatch"
    content = {}
    for name, data in sorted(assets.items()):
        blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
        content[name] = {"gitBlobSha":blob, "sha256":hashlib.sha256(data).hexdigest(), "bytes":len(data)}
    return (json.dumps({"schema":"trade-risk-local-trial-assets-v2","sourceCommit":COMMIT,
                        "assets":content,"fixtures":{FIXTURE:FIXTURE_SPEC}},indent=2)+"\n").encode("utf-8")

def fixture_spec(data):
    return {"sha256":hashlib.sha256(data).hexdigest(),
            "gitBlobSha":hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest(),
            "bytes":len(data)}

def write_zip(output, assets, template_dir, fixture):
    manifest = make_assets_manifest(assets, fixture)
    payload = {"app/"+name:data for name,data in assets.items()}
    payload["ASSET-MANIFEST.json"] = manifest
    payload[FIXTURE] = fixture
    for name in TEMPLATES:
        raw = (template_dir/name).read_bytes()
        raw = raw.replace(b"\r\n",b"\n")
        if name.endswith(".cmd"):
            raw=raw.replace(b"\n",b"\r\n")
        payload[name]=raw
    with zipfile.ZipFile(output,"w",compression=zipfile.ZIP_STORED) as z:
        for name,data in sorted(payload.items()):
            info=zipfile.ZipInfo(ROOT+name,date_time=(2027,1,1,0,0,0))
            info.compress_type=zipfile.ZIP_STORED
            info.create_system=3
            info.external_attr=0o100644 << 16
            z.writestr(info,data)
    print("ZIP SHA256",hashlib.sha256(pathlib.Path(output).read_bytes()).hexdigest())

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--repo",type=pathlib.Path,required=True,help="existing local trade-risk Git checkout")
    p.add_argument("--output",type=pathlib.Path,required=True)
    args=p.parse_args()
    assets, fixture = from_git(args.repo)
    write_zip(args.output, assets, HERE / "templates", fixture)
