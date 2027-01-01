"""Download three.js (and only the add-ons the engine uses, with their imports) into scripts/vendor/three/,
so scenes never depend on a CDN while rendering. Run once when changing the three.js version."""
import re
import sys
import urllib.request
from pathlib import Path

VER = "0.170.0"
CDN = f"https://cdn.jsdelivr.net/npm/three@{VER}/"
OUT = Path(__file__).parent / "vendor" / "three"
ENTRY = ["build/three.module.js"] + [f"examples/jsm/{p}" for p in (
    "loaders/GLTFLoader.js", "loaders/RGBELoader.js", "postprocessing/EffectComposer.js", "postprocessing/GTAOPass.js",
    "postprocessing/OutputPass.js", "postprocessing/RenderPass.js", "postprocessing/UnrealBloomPass.js",
    "postprocessing/ShaderPass.js", "postprocessing/Pass.js", "utils/BufferGeometryUtils.js")]


def main():
    todo, seen = list(ENTRY), set()
    while todo:
        rel = todo.pop()
        if rel in seen:
            continue
        seen.add(rel)
        with urllib.request.urlopen(CDN + rel, timeout=60) as r:
            txt = r.read().decode("utf-8")
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(txt, encoding="utf-8")
        for m in re.findall(r"""(?:from|import)\s*['"](\.{1,2}/[^'"]+)['"]""", txt):
            todo.append(str((Path(rel).parent / m).as_posix()).replace("/./", "/"))
            # normalise ../
            parts = []
            for seg in todo[-1].split("/"):
                if seg == "..":
                    parts.pop()
                elif seg not in ("", "."):
                    parts.append(seg)
            todo[-1] = "/".join(parts)
    print(f"{len(seen)} files -> {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
