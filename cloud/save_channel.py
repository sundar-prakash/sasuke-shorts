"""Commit this run's channel/ changes without ever losing them to a clash with another run or a manual push.
Keeps our history/usage rows, takes everything else from the latest main, retries a few times."""
import json
import subprocess
import sys
import time
from pathlib import Path

MSG = sys.argv[1]
JSON_LISTS = {"channel/history.json": lambda r: r.get("date"), "channel/usage.json": lambda r: (r.get("at"), r.get("phase"))}


def sh(*a, check=True):
    return subprocess.run(list(a), check=check, capture_output=True, text=True)


ours = {p: json.loads(Path(p).read_text()) for p in JSON_LISTS if Path(p).exists()}
new_files = [l.split(maxsplit=1)[1] for l in sh("git", "status", "--porcelain", "--untracked-files=all", "channel").stdout.splitlines()
             if l.startswith("??")]
saved = {f: Path(f).read_bytes() for f in new_files}
for attempt in range(5):
    sh("git", "fetch", "-q", "origin", "main")
    sh("git", "reset", "-q", "--hard", "origin/main")
    for f, b in saved.items():                          # this run's new files (logs)
        Path(f).parent.mkdir(parents=True, exist_ok=True)
        Path(f).write_bytes(b)
    for p, key in JSON_LISTS.items():                   # merge rows: latest main + ours (ours wins per key)
        if p not in ours:
            continue
        theirs = json.loads(Path(p).read_text()) if Path(p).exists() else []
        merged = {key(r): r for r in theirs}
        for r in ours[p]:
            k = key(r)
            merged[k] = {**merged.get(k, {}), **r}
        Path(p).write_text(json.dumps(list(merged.values()), indent=1))
    sh("git", "add", "channel")
    if sh("git", "diff", "--cached", "--quiet", check=False).returncode == 0:
        print("nothing to save"); sys.exit(0)
    sh("git", "commit", "-q", "-m", MSG)
    if sh("git", "push", "-q", "origin", "HEAD:main", check=False).returncode == 0:
        print("saved"); sys.exit(0)
    time.sleep(5 + attempt * 5)
print("could not save after 5 tries"); sys.exit(1)
