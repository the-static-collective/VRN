#!/usr/bin/env python3
"""CARPPENDIX 002: discover missing exact source, propose and explicitly stage recovery."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ARCHIVE_SHA="ad6d89749d73f60dab5e9c081a6985536751aa7c923ca2973df8649d2fecadce"
DRIVER_SHA="8343f7e6ae4808b7d9949545629be3e5b32232e150407a31ff12f934da5329aa"
DRIVER_REF="d0739daebf17137e3fb3989b59b37dbe8793bccd"
ORGANS={
    "graft":("understory",9470,"84fd439583c923de4b85fcf60613b42f6c347a351ea1f480bae02248cab0d09b"),
    "memento":("rhizome",4625,"951339c72a7f7e5ba65d973a8eff85edad6d37e3746dfbd117fe9928a8c4b28d"),
    "motif":("lineage-review",1419,"793e9cf8ac37e22b3f0941ac30e8b51adb7fa549432a04081a73417ca90e8f29"),
}
def sha(data):return hashlib.sha256(data).hexdigest()
def need(ok,message):
    if not ok:raise ValueError(message)
def matches(path,size,digest):
    return path.is_file() and not path.is_symlink() and path.stat().st_size==size and sha(path.read_bytes())==digest
def identify(intent):
    words=set(intent.lower().replace("-"," ").split())
    found=[name for name,(organ,_,_) in ORGANS.items() if name in words or set(organ.split("-"))<=words]
    need(len(found)==1,"Specify exactly one known organ: GRAFT, MEMENTO or MOTIF.")
    need(bool(words & {"recover","restore","replace","replacement","repair"}),"This doorway handles recovery intentions only.")
    return found[0]
def plan(intent,objects):
    name=identify(intent);organ,size,digest=ORGANS[name]
    need(objects.is_dir(),"Choose the existing content-addressed object directory.")
    target=objects/digest
    state="PRESENT_VERIFIED" if matches(target,size,digest) else ("DAMAGED_OR_UNSAFE" if target.exists() or target.is_symlink() else "MISSING")
    return {"schema":"vrn.recovery-proposal/v1","intention":intent,"organ":organ,"project":name.upper(),
            "target_sha256":digest,"target_bytes":size,"availability":state,
            "capability":"pegasus.xylem.selective-recovery" if state!="PRESENT_VERIFIED" else None,
            "carrier_sha256":ARCHIVE_SHA,"driver_commit":DRIVER_REF,"driver_sha256":DRIVER_SHA,
            "next":"Explicit local run into a fresh staging directory" if state!="PRESENT_VERIFIED" else "No recovery needed",
            "authority":"none","admission":"none","payment":"none"}
def recover(intent,objects,archive,driver,out):
    p=plan(intent,objects)
    need(p["availability"]!="PRESENT_VERIFIED","Exact source already present; no work needed")
    need(archive.is_file() and archive.stat().st_size==5797821 and sha(archive.read_bytes())==ARCHIVE_SHA,"Wrong or unavailable PEGASUS archive")
    need(driver.is_file() and driver.stat().st_size<128000,"Recovery driver unavailable")
    code=driver.read_bytes();need(sha(code)==DRIVER_SHA,"Recovery driver differs from tested pin")
    need(not out.exists() and out.parent.is_dir(),"Choose a new output directory with existing parent")
    need(not out.is_relative_to(objects) and not objects.is_relative_to(out),"Staging must be separate from the original object store")
    env={k:v for k,v in os.environ.items() if k in {"PATH","LANG","LC_ALL","SYSTEMROOT","WINDIR"}}
    env.update(PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")
    with tempfile.TemporaryDirectory(prefix="vrn-recovery-") as tmp:
        home=Path(tmp);script=home/"resurrect.py";script.write_bytes(code);env["HOME"]=tmp
        r=subprocess.run([sys.executable,str(script),str(archive),str(out),"--missing",p["organ"]],
                         env=env,cwd=tmp,capture_output=True,text=True,timeout=150,stdin=subprocess.DEVNULL)
    need(r.returncode==0,"Native recovery refused: "+r.stderr[:400])
    receipt=json.loads((out/"receipt.json").read_text())
    need(receipt.get("status")=="RESTORED_REVIEW_ONLY" and receipt.get("missing_organ")==p["organ"]
         and receipt.get("archive_sha256")==ARCHIVE_SHA and receipt.get("native_tests_passed")==5
         and receipt.get("authority")=="none" and receipt.get("admission")=="none"
         and receipt.get("tampered_packet")=="REFUSED" and receipt.get("socket_probe")=="PASSED"
         and receipt.get("source_objects_unchanged") is True,"Unexpected native receipt")
    staged=out/"working"/"objects"/p["target_sha256"]
    need(matches(staged,p["target_bytes"],p["target_sha256"]),"Staged source identity mismatch")
    result={"schema":"vrn.recovery-result/v1","proposal":p,"status":"RECOVERED_FOR_REVIEW",
            "verified_staged_source":str(staged.relative_to(out)),"native_receipt":receipt,
            "original_store_modified":False,"authority":"none","admission":"none",
            "nonclaims":["No full fleet recovery, automatic replacement, source permission, or physical boot.",
                         "Local synthetic composition; no independent provider or complete security sandbox."]}
    with (out/"vrn-result.json").open("x",encoding="utf-8") as f:json.dump(result,f,indent=2);f.write("\n")
    return result
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("mode",choices=["plan","run"])
    cli.add_argument("intent")
    cli.add_argument("--objects",required=True,type=Path)
    cli.add_argument("--archive",type=Path);cli.add_argument("--driver",type=Path);cli.add_argument("--output",type=Path)
    a=cli.parse_args()
    try:
        if a.mode=="plan":result=plan(a.intent,a.objects.resolve())
        else:
            need(all((a.archive,a.driver,a.output)),"Run requires archive, driver and fresh output")
            result=recover(a.intent,a.objects.resolve(),a.archive.resolve(),a.driver.resolve(),a.output.resolve())
        print(json.dumps(result,indent=2))
    except (ValueError,OSError,subprocess.SubprocessError,KeyError,TypeError) as e:cli.exit(2,"HOLD: "+str(e)[:500]+"\n")
if __name__=="__main__":main()
