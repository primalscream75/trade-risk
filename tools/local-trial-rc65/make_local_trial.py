#!/usr/bin/env python3
"""Reproducible static trial ZIP builder, from an existing local git checkout."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import zipfile

COMMIT = "1028c80de8ca5630213e3a488543629757e6132d"
HERE = pathlib.Path(__file__).resolve().parent
TEMPLATES = ("serve_local.py", "Start-TradeRisk.cmd", "README-LOCAL-JA.txt")
ROOT = "TradeRisk-RC65/"

def from_git(repo):
    def read(name):
        return subprocess.check_output(["git", "-C", str(repo), "show", COMMIT + ":" + name])
    sw = read("sw.js")
    files = set(re.findall(rb"'\./([^']*)'", sw.split(b";self.addEventListener")[0]))
    names = {x.decode("ascii") or "index.html" for x in files} | {"sw.js"}
    if len(names) != 70 or any(not re.fullmatch(r"[A-Za-z0-9_.-]+", x) or x.startswith(".") for x in names):
        raise ValueError("unexpected PWA asset manifest")
    return {name:read(name) for name in sorted(names)}

def make_assets_manifest(assets):
    content = {}
    for name, data in sorted(assets.items()):
        blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
        content[name] = {"gitBlobSha":blob, "sha256":hashlib.sha256(data).hexdigest(), "bytes":len(data)}
    return (json.dumps({"schema":"trade-risk-local-trial-assets-v1","sourceCommit":COMMIT,
                        "assets":content},indent=2)+"\n").encode("utf-8")

def write_zip(output, assets, template_dir):
    manifest = make_assets_manifest(assets)
    payload = {"app/"+name:data for name,data in assets.items()}
    payload["ASSET-MANIFEST.json"] = manifest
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
    write_zip(args.output,from_git(args.repo),HERE / "templates")
