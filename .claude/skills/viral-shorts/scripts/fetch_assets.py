#!/usr/bin/env python3
"""Download the CC0 asset pack listed in assets/manifest.json (Poly Haven, 1k) into assets/.

Already-downloaded files are skipped, so it is cheap to run every time. Prints one JSON line.
Layout: assets/hdri/<name>.hdr, assets/tex/<name>/{diff,nor,rough}.jpg, assets/models/<name>/<name>.gltf (+ bin, textures).
"""
import json, sys, time, concurrent.futures as cf
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parent.parent / "assets"
API = "https://api.polyhaven.com/files/"
UA = {"User-Agent": "viral-shorts-asset-fetch/1.0"}


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(1.5 * (i + 1))


def save(url, dest: Path):
    if dest.exists() and dest.stat().st_size > 0:
        return 0
    dest.parent.mkdir(parents=True, exist_ok=True)
    data = get(url)
    tmp = dest.with_suffix(dest.suffix + ".part")
    tmp.write_bytes(data)
    tmp.replace(dest)
    return len(data)


def jobs_for(kind, name):
    files = json.loads(get(API + name))
    out = []
    if kind == "hdris":
        out.append((files["hdri"]["1k"]["hdr"]["url"], ROOT / "hdri" / f"{name}.hdr"))
    elif kind == "textures":
        pick = {"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough"}
        for key, short in pick.items():
            node = files.get(key, {}).get("1k", {}).get("jpg")
            if node:
                out.append((node["url"], ROOT / "tex" / name / f"{short}.jpg"))
    else:
        g = files["gltf"]["1k"]["gltf"]
        base = ROOT / "models" / name
        out.append((g["url"], base / f"{name}.gltf"))
        for rel, node in (g.get("include") or {}).items():
            out.append((node["url"], base / rel))
    return out


def main():
    man = json.loads((ROOT / "manifest.json").read_text())
    jobs, errors = [], []
    with cf.ThreadPoolExecutor(8) as ex:
        futs = {ex.submit(jobs_for, k, n): (k, n) for k in ("hdris", "textures", "models") for n in man.get(k, [])}
        for f in cf.as_completed(futs):
            try:
                jobs += f.result()
            except Exception as e:
                errors.append(f"{futs[f][1]}: {e}")
    got = 0
    with cf.ThreadPoolExecutor(8) as ex:
        for f in cf.as_completed([ex.submit(save, u, d) for u, d in jobs]):
            try:
                got += f.result()
            except Exception as e:
                errors.append(str(e))
    total = sum(p.stat().st_size for p in ROOT.rglob("*") if p.is_file())
    print(json.dumps({"ok": not errors, "files": len(jobs), "downloaded_mb": round(got / 1e6, 1), "pack_mb": round(total / 1e6, 1), "errors": errors[:10]}))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
