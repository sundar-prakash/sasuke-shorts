"""Send a run folder to the deployed Modal GPU renderer and save video.mp4 + thumbnail.jpg back into it.
Usage: python cloud/render_remote.py runs/2027-01-01 [quality]     (needs MODAL_TOKEN_ID / MODAL_TOKEN_SECRET)
Prints one JSON line; exit code 0 only when the video was written."""
import io
import json
import sys
import tarfile
import time
from pathlib import Path

import subprocess

import modal

MONTHLY_CAP_USD = 4.0   # owner's rule: never spend more than ~$5 a month on Modal; above this we skip the GPU

day = Path(sys.argv[1]); quality = sys.argv[2] if len(sys.argv) > 2 else "full"
try:
    bill = json.loads(subprocess.run(["modal", "billing", "summary", "--for", "this month", "--json"],
                                     capture_output=True, text=True, timeout=60).stdout)
    used = float(bill.get("metered_cost", "0"))
except Exception as e:
    print(json.dumps({"ok": False, "error": f"could not read the Modal bill, so not spending: {e}"})); sys.exit(1)
if used >= MONTHLY_CAP_USD:
    print(json.dumps({"ok": False, "error": f"Modal usage this month is ${used:.2f} (cap ${MONTHLY_CAP_USD}); skipping the GPU"})); sys.exit(1)
buf = io.BytesIO()
with tarfile.open(fileobj=buf, mode="w:gz") as t:
    for f in day.iterdir():
        if f.is_file() and f.suffix in (".html", ".json", ".wav", ".mp3", ".m4a", ".txt", ".md"):
            t.add(f, arcname=f.name)
t0 = time.time()
res = modal.Function.from_name("sasuke-render", "render").remote(buf.getvalue(), quality)
ok = bool(res.get("ok") and res.get("video"))
if ok:
    (day / "video.mp4").write_bytes(res.pop("video"))
    if res.get("thumbnail"):
        (day / "thumbnail.jpg").write_bytes(res.pop("thumbnail"))
res.pop("video", None); res.pop("thumbnail", None)
res["wall_s"] = round(time.time() - t0, 1); res["modal_usage_this_month_usd"] = round(used, 3)
print(json.dumps(res)[:3000])
sys.exit(0 if ok else 1)
