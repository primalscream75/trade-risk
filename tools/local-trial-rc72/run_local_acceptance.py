#!/usr/bin/env python3
"""Run extracted RC72 on loopback and optionally old extracted archives. Needs existing Node/Playwright/Chromium."""
import argparse
import os
import pathlib
import signal
import socket
import subprocess
import sys
import time

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--old61",type=pathlib.Path)
    p.add_argument("--old65",type=pathlib.Path)
    p.add_argument("--old67",type=pathlib.Path)
    p.add_argument("--old69",type=pathlib.Path)
    a=p.parse_args()
    root=pathlib.Path.cwd()
    paths=[(48772,root/"TradeRisk-RC72"/"serve_local.py")]
    paths += [(port,folder/"serve_local.py") for port,folder in [(48761,a.old61),(48765,a.old65),(48767,a.old67),(48769,a.old69)] if folder is not None]
    code=pathlib.Path(__file__).resolve().parent
    # Refuse pre-existing listeners; don't stop unrelated servers.
    for port,_ in paths:
        with socket.socket() as sock:
            assert sock.connect_ex(("127.0.0.1",port))!=0, "Port already in use"
    proc=[];logs=[]
    try:
        for port,path in paths:
            log=open(root/("server-"+str(port)+".log"),"w",encoding="utf-8");logs.append(log)
            proc.append(subprocess.Popen([sys.executable,str(path),"--no-browser"],stdout=log,stderr=log))
        for port,_ in paths:
            for _ in range(50):
                try:
                    with socket.create_connection(("127.0.0.1",port),0.1):break
                except OSError:time.sleep(.1)
            else:raise RuntimeError("server not ready")
        subprocess.run([sys.executable,str(code/"test_local_trial.py")],check=True,cwd=root)
        for args in [["--no-browser"],["--no-browser","--port","9999"]]:
            result=subprocess.run([sys.executable,str(paths[0][1]),*args],capture_output=True,text=True,timeout=5)
            assert result.returncode!=0
            print("PASS port collision/override rejection",flush=True)
        env=os.environ.copy()
        env["TRIAL_ROOT"]=str(root/"TradeRisk-RC72")
        env["OLD_TRIAL_URLS"]=",".join("http://127.0.0.1:"+str(port)+"/" for port,_ in paths[1:])
        env.setdefault("EVIDENCE_DIR",str(root/"evidence"))
        subprocess.run(["node",str(code/"test_integrated_trial.cjs")],env=env,check=True)
        subprocess.run(["node",str(code/"test_pretrade_ux_package.cjs")],env=env,check=True)
    finally:
        for child in proc:
            if child.poll() is None:child.send_signal(signal.SIGINT)
        for child in proc:
            try:child.wait(timeout=5)
            except subprocess.TimeoutExpired:child.kill();child.wait()
        for log in logs:log.close()
        for port,_ in paths:
            with socket.socket() as sock:
                assert sock.connect_ex(("127.0.0.1",port))!=0
        print("PASS test ports closed",flush=True)
if __name__=="__main__":main()
