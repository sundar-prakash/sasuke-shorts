"""GPU render service on Modal (modal.com): renders a run folder made by the viral-shorts skill in a few minutes.

Deploy once (and again whenever the engine, studio.py or the asset manifest changes):
    modal deploy cloud/modal_render.py
Check that Chrome really draws on the GPU:
    modal run cloud/modal_render.py::probe
Render a run folder from anywhere (GitHub Actions uses cloud/render_remote.py):
    python cloud/render_remote.py runs/2027-01-01
"""
import io
import json
import os
import subprocess
import tarfile
import tempfile
from pathlib import Path

import modal

SKILL = Path(__file__).resolve().parent.parent / ".claude" / "skills" / "viral-shorts"

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg", "wget", "gnupg", "ca-certificates", "fonts-inter", "fonts-montserrat", "fonts-noto-color-emoji",
                 "libvulkan1", "vulkan-tools", "libegl1", "libgl1", "libgles2", "xdg-utils")
    .run_commands(
        "wget -q -O /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb",
        "apt-get install -y /tmp/chrome.deb && rm /tmp/chrome.deb",
        # NVIDIA Vulkan loader entry (the driver libraries themselves are mounted by Modal at run time)
        "mkdir -p /usr/share/vulkan/icd.d && printf '%s' '{\"file_format_version\":\"1.0.0\",\"ICD\":{\"library_path\":\"libGLX_nvidia.so.0\",\"api_version\":\"1.3\"}}' > /usr/share/vulkan/icd.d/nvidia_icd.json",
    )
    .env({"NVIDIA_DRIVER_CAPABILITIES": "all", "CHROME_BIN": "/usr/bin/google-chrome"})
    .add_local_file(str(SKILL / "assets" / "manifest.json"), "/skill/assets/manifest.json", copy=True)
    .add_local_file(str(SKILL / "scripts" / "fetch_assets.py"), "/skill/scripts/fetch_assets.py", copy=True)
    .run_commands("python /skill/scripts/fetch_assets.py")          # the asset pack is baked into the image
    .add_local_dir(str(SKILL / "scripts"), "/skill/scripts")       # engine.js + studio.py (refreshed on every deploy)
    .add_local_file(str(SKILL.parent.parent.parent / "channel" / "channel.json"), "/repo/channel/channel.json")
)

app = modal.App("sasuke-render", image=image)

# Chrome flags that make headless Chrome use the NVIDIA GPU. probe() tries these in order and reports which one works.
GPU_FLAG_SETS = [
    "--no-sandbox --disable-dev-shm-usage --use-angle=vulkan --enable-features=Vulkan,VulkanFromANGLE,DefaultANGLEVulkan --disable-vulkan-surface --enable-unsafe-webgpu",
    "--no-sandbox --disable-dev-shm-usage --use-gl=angle --use-angle=gl-egl",
    "--no-sandbox --disable-dev-shm-usage --use-gl=egl",
]

PROBE_HTML = """<html><body><script>
const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');
let r='NO WEBGL';if(gl){const e=gl.getExtension('WEBGL_debug_renderer_info');r=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}
document.body.setAttribute('data-r', r);document.title=r;</script></body></html>"""


def _renderer(flags: str) -> str:
    with tempfile.TemporaryDirectory() as d:
        page = Path(d) / "p.html"; page.write_text(PROBE_HTML)
        out = subprocess.run(["/usr/bin/google-chrome", "--headless=new", "--ignore-gpu-blocklist", "--enable-webgl", *flags.split(),
                              f"--user-data-dir={d}/prof", "--virtual-time-budget=3000", "--dump-dom", f"file://{page}"],
                             capture_output=True, text=True, timeout=60)
        import re
        m = re.search(r'data-r="([^"]*)"', out.stdout)
        return m.group(1) if m else ("ERR " + out.stderr[-300:])


def _gpu_flags() -> str:
    for f in GPU_FLAG_SETS:
        r = _renderer(f)
        if "SwiftShader" not in r and "NO WEBGL" not in r and not r.startswith("ERR") and "llvmpipe" not in r:
            return f
    return ""


@app.function(gpu="T4", timeout=300, max_containers=1, retries=0)
def probe() -> dict:
    res = {f: _renderer(f) for f in GPU_FLAG_SETS}
    res["nvidia-smi"] = subprocess.run(["bash", "-lc", "nvidia-smi --query-gpu=name,driver_version --format=csv,noheader || true"],
                                       capture_output=True, text=True).stdout.strip()
    print(json.dumps(res, indent=1))
    return res


@app.function(gpu="T4", timeout=1200, cpu=4.0, memory=8192, max_containers=1, retries=0)   # cost guard: 20 min max (about $0.18), one at a time
def render(tar_bytes: bytes, quality: str = "full") -> dict:
    """tar_bytes: a .tar.gz of the run folder. Returns the mp4, thumbnail and the render tool's JSON line.
    If Chrome hangs while starting the GPU (it happens now and then), try again, then with the next GPU mode."""
    good = [f for f in GPU_FLAG_SETS if (lambda r: "SwiftShader" not in r and "NO WEBGL" not in r
                                         and not r.startswith("ERR") and "llvmpipe" not in r)(_renderer(f))]
    if not good:
        return {"ok": False, "error": "Chrome could not use the GPU on this machine", "gpu": probe.local()}
    attempts, info = [good[0]] + good[:2], {}
    tries = []
    for flags in attempts[:3]:
        info = _render_once(tar_bytes, quality, flags)
        tries.append({"flags": flags.split("--use-")[1][:30] if "--use-" in flags else flags[:30],
                      "ok": bool(info.get("ok")), "error": str(info.get("error", ""))[:120]})
        # a real scene error (frames rendered, then a failure) will not be fixed by retrying
        if info.get("ok") or int(info.get("frames", 0) or 0) > 0:
            break
    info["attempts"] = tries
    return info


def _render_once(tar_bytes: bytes, quality: str, flags: str) -> dict:
    work = Path(tempfile.mkdtemp())
    day = work / "day"; day.mkdir()
    with tarfile.open(fileobj=io.BytesIO(tar_bytes), mode="r:gz") as t:
        t.extractall(day, filter="data")
    cfg = json.loads(Path("/repo/channel/channel.json").read_text()); cfg["render_quality"] = quality
    (work / "channel").mkdir(); (work / "channel" / "channel.json").write_text(json.dumps(cfg))
    env = dict(os.environ, STUDIO_GL_FLAGS=flags)
    # studio.py finds channel/ relative to the working directory and assets/ next to its scripts folder
    os.makedirs("/skill/assets", exist_ok=True)
    p = subprocess.run(["python", "/skill/scripts/studio.py", "render", str(day)], cwd=work, env=env, capture_output=True, text=True)
    line = (p.stdout.strip().splitlines() or ["{}"])[-1]
    try:
        info = json.loads(line)
    except Exception:
        info = {"ok": False, "error": (p.stdout + p.stderr)[-1500:]}
    info["gpu_flags"] = flags
    if info.get("ok") and (day / "video.mp4").exists():
        info["video"] = (day / "video.mp4").read_bytes()
        if (day / "thumbnail.jpg").exists():
            info["thumbnail"] = (day / "thumbnail.jpg").read_bytes()
    else:
        info["stderr"] = p.stderr[-1500:]
        log = day / "qa" / "chrome.log"
        if log.exists():
            info["chrome_log"] = log.read_text()[-1500:]
    return info
