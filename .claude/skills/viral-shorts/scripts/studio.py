#!/usr/bin/env python3
"""studio.py: the hands of the viral-shorts skill. Every command prints one JSON line.

  studio.py voice  DAY            Kokoro TTS + procedural SFX/music mix -> audio.mp3, audio.json, voice_timings.json, captions.json
  studio.py check  DAY            fix common typos, syntax-check scene.html, smoke-render 3 frames, report JS errors
  studio.py sheets DAY [--times S1,S2,..]   3 fps contact sheets (3x3) -> DAY/qa/sheet_NN.jpg (or recheck_NN.jpg with --times)
  studio.py render DAY [--fps N]  full render, frames piped straight into ffmpeg -> video.mp4 + thumbnail.jpg
  studio.py thumb DAY             only the designed cover image -> thumbnail.jpg (seconds)
  studio.py topic "start" "end"   search YouTube Shorts for this idea: is it already taken? (seconds)
  studio.py finish DAY            fallback upload pack, append channel/history.json, copy small files to channel/log/

DAY is a run folder (e.g. runs/2027-01-02). Channel settings come from channel/channel.json.
"""
from __future__ import annotations

import argparse
import http.server
import json
import math
import os
import platform
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"   # CC0 HDRIs, PBR textures and models (see assets/README.md)
ENGINE = HERE / "engine.js"
SR = 24000                       # Kokoro's native rate; the final mix is written at 44.1 kHz by ffmpeg
LEAD_IN = 0.15                   # silence before the first word so players never clip it


def find_repo() -> Path:
    for p in [Path.cwd(), *Path.cwd().parents, HERE, *HERE.parents]:
        if (p / "channel" / "channel.json").exists():
            return p
    return Path.cwd()


REPO = find_repo()


def cfg() -> dict:
    try:
        return json.loads((REPO / "channel" / "channel.json").read_text())
    except Exception:
        return {}


def out(obj: dict, code: int = 0):
    print(json.dumps(obj))
    sys.exit(code)


def load(p: Path, default=None):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except Exception:
        return default


# ── narration clean-up: what the script writes vs what the voice engine can say clearly ──
SENT_GAP = {".": 0.26, "!": 0.28, "?": 0.32}       # seconds of silence after a sentence (before speed)
ACRONYMS = {"ATM", "LPG", "CNG", "TV", "OK", "USA", "UK", "UPI", "ISRO", "NASA", "GPS", "LED", "USB", "AC", "DC",
            "CCTV", "PIN", "SIM", "PVC", "CO2", "DNA", "AI", "IPL", "BMW", "SOS", "RBI", "SBI", "UV", "WiFi"}


def _speakable(text: str) -> str:
    t = str(text).strip()
    t = re.sub(r"\s*(\.\.\.+|…)\s*(?=\S)", ", ", t)          # "tall... thin" -> "tall, thin" (no long hole)
    t = re.sub(r"\s*(\.\.\.+|…)\s*$", ".", t)
    t = re.sub(r"\s*[\u2014\u2013]\s*|\s+-\s+", ", ", t)    # dashes -> comma
    t = re.sub(r",\s*([.!?])", r"\1", t)
    t = re.sub(r"([!?.]){2,}", r"\1", t)
    # ALL-CAPS words get shouted stress on every word ("RIGHT. NOBODY. CAN") -> normal case; real acronyms stay
    def caps(m):
        w = m.group(0)
        return w if w in ACRONYMS or not re.search(r"[AEIOUY]", w) else w.lower()
    t = re.sub(r"\b[A-Z][A-Z']+\b", caps, t)
    # one-word staccato sentences ("Where. Is. My. Petrol?") -> one normal sentence
    sents = re.split(r"(?<=[.!?])\s+", t)
    outp, run = [], []
    def flush():
        if len(run) >= 2:
            joined = " ".join(x.rstrip(".!?") for x in run) + run[-1][-1:]
            outp.append(joined[:1].upper() + joined[1:].lower() if all(len(x.split()) == 1 for x in run) else joined)
        else:
            outp.extend(run)
        run.clear()
    for sn in sents:
        if len(sn.split()) == 1 and sn[-1:] in ".!?" and sn.rstrip(".!?").lower() not in ("hello", "hi", "hey", "yes", "no", "wow", "oops", "boom", "right", "okay", "ok", "so", "stop", "wait"):
            run.append(sn)
        else:
            flush()
            outp.append(sn)
    flush()
    t = " ".join(x for x in outp if x)
    # first letter of each sentence capital (the lowering above may have left "nobody can...")
    t = re.sub(r"([.!?]\s+)([a-z])", lambda m: m.group(1) + m.group(2).upper(), t)
    return t


OPENERS = r"(hello|hi|hey|right|actually|so|okay|ok|wait|oh|well|now|look|yes|no|wow|oops|listen|fine|great|boom|see|nope|yep|first|next|then|finally|congratulations)"
ADJ = set("""tall thin big small long short little old new hot cold thick heavy strong round flat dark bright tiny huge deep wide
narrow soft hard smooth shiny sharp tough cheap simple clever quick slow quiet loud clean dirty dry wet light empty full""".split())


# hesitations and reaction sounds: said a little drawn out and slower, then a thinking pause
FILLERS = [(r"u+m+", "Ummm"), (r"u+h+", "Uhh"), (r"h+m+", "Hmmm"), (r"e+r+m+|e+r+", "Errm"), (r"a+h+", "Ahh"),
           (r"uh[- ]oh", "Uh-oh"), (r"oh no", "Oh no"), (r"phew", "Phew"), (r"whoa+", "Whoa"), (r"o+ps", "Oops")]
FILLER_RE = re.compile(r"(?<![\w-])(" + "|".join(f for f, _ in FILLERS) + r")(?![\w-])[,.!?…]*", re.I)
FILLER_GAP, FILLER_SPEED = 0.38, 0.85


def _filler_word(w: str) -> str:
    for pat, say in FILLERS:
        if re.fullmatch(pat, w, re.I):
            return say
    return w


def _phrases(t: str):
    """[(text, gap_after_seconds, speed_factor)]: a breath after every sentence, a short beat after an opener
    ("Hello," "Right,"), and a real thinking pause after a hesitation ("Um, is this safe?")."""
    out = []
    for sent in _sentences(t):
        sent = re.sub(r"\b(\w+), (?=(\w+)\b)", lambda m: m.group(1) + (" " if m.group(1).lower() in ADJ and m.group(2).lower() in ADJ else ", "), sent)
        end_gap = SENT_GAP.get(sent.rstrip()[-1:], 0.24)
        pos = 0
        for m in FILLER_RE.finditer(sent):
            before = sent[pos:m.start()].strip(" ,")
            if before:
                out.append((before + ",", 0.14, 1.0))
            w, punct = _filler_word(m.group(1)), m.group(0)[len(m.group(1)):].strip()
            hes = w in ("Ummm", "Uhh", "Hmmm", "Errm")
            mark = punct[-1:] if punct[-1:] in "!?" else ("..." if hes else ",")
            out.append((w + mark, FILLER_GAP, FILLER_SPEED if hes else 0.95))
            pos = m.end()
        sent = sent[pos:].strip(" ,")
        if not sent:
            out[-1] = (out[-1][0], max(out[-1][1], end_gap), out[-1][2])
            continue
        if pos:
            sent = sent[:1].upper() + sent[1:] if pos and not out else sent
        m = re.match(rf"^{OPENERS},\s+(.+)$", sent, re.I)
        if m and len(m.group(2).split()) >= 2:
            out.append((sent[:m.end(1)] + ",", 0.16, 1.0))
            sent = m.group(2)
        out.append((sent, end_gap, 1.0))
    return out


def _sentences(t: str):
    out = [x.strip() for x in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"'])", t) if x.strip()]
    return out or [t]


# ───────────────────────────── voice ─────────────────────────────
def _kokoro():
    import torch  # noqa: F401  (imported here so `check`/`render` never pay for it)
    from kokoro import KModel, KPipeline
    model = KModel(repo_id="hexgrad/Kokoro-82M").eval()
    pipes = {}

    def chunk(text: str, voice: str, speed: float):
        import numpy as np
        import torch
        import zlib
        lang = "b" if voice[:1] == "b" else "a"
        if lang not in pipes:
            pipes[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M", model=model)
        # a leading comma gives Kokoro a soft onset, so the first phoneme is not swallowed at speed > 1
        text = ", " + text.lstrip(" ,")
        torch.manual_seed(zlib.crc32(f"{voice}|{text}|{speed}".encode()))   # same text -> same audio
        chunks, words, off = [], [], 0.0
        for res in pipes[lang](text, voice=voice, speed=speed, split_pattern=r"\n+"):
            if res.audio is None:
                continue
            arr = res.audio.detach().cpu().numpy().astype("float32")
            prev_ws = " "
            for tok in res.tokens or []:
                w = (tok.text or "").strip()
                glued = prev_ws == ""
                prev_ws = getattr(tok, "whitespace", " ")
                if tok.start_ts is None or tok.end_ts is None or not w:
                    continue
                if re.fullmatch(r"[^\w']+", w) or (glued and re.fullmatch(r"['\u2019]+", w)):
                    if words:
                        words[-1]["word"] += w          # keep "insane?" / "Avengers'" together
                    continue
                words.append({"start": off + float(tok.start_ts), "end": off + float(tok.end_ts), "word": w})
            chunks.append(arr)
            off += len(arr) / SR
        if not chunks:
            raise RuntimeError(f"Kokoro produced no audio for: {text[:60]}")
        return np.concatenate(chunks), words

    def say(text: str, voice: str, speed: float):
        """Speak sentence by sentence with a real, fixed gap after each full stop / question / exclamation,
        so "...bunk. Actually" never runs together and "..." / dashes never make odd long holes."""
        import numpy as np
        parts, words, off = [], [], 0.0
        phrases = _phrases(_speakable(text))
        for k, (ph, gap, sf) in enumerate(phrases):
            a, ws = chunk(ph, voice, speed * sf)
            a, cut = _trim(a, ws)
            for w in ws:
                words.append({"start": off + max(0.0, w["start"] - cut), "end": off + max(0.0, w["end"] - cut), "word": w["word"]})
            parts.append(a)
            off += len(a) / SR
            if k < len(phrases) - 1:
                g = gap / max(0.8, speed)
                parts.append(np.zeros(int(SR * g), dtype="float32"))
                off += int(SR * g) / SR
        return np.concatenate(parts), words
    return say


def _trim(a, words):
    """Cut leading/trailing silence but never a soft first or last word."""
    import numpy as np
    loud = np.flatnonzero(np.abs(a) > 0.011)
    first, last = (loud[0], loud[-1]) if len(loud) else (0, len(a) - 1)
    if words:
        first = min(first, max(0, int((words[0]["start"] - 0.03) * SR)))
        w_end = min(len(a), int((words[-1]["end"] + 0.045) * SR))
        if last < int(words[-1]["start"] * SR):
            last = max(last, w_end - 1)
        else:
            last = max(last, min(w_end - 1, last + int(SR * 0.03)))
    s = max(0, first - int(SR * 0.04))
    e = min(len(a), last + 1 + int(SR * 0.045))
    seg = a[s:e].copy()
    f = min(int(SR * 0.008), len(seg) // 4)
    if f:
        ramp = np.linspace(0, 1, f, dtype="float32")
        seg[:f] *= ramp
        seg[-f:] *= ramp[::-1]
    return seg, s / SR


_ABBR = re.compile(r"^(mr|mrs|ms|dr|st|jr|sr|vs|prof|capt|gen)\.$", re.I)


def _clean_tok(t: str) -> str:
    t = re.sub(r"^[\-\u2014\u2013.,;:…\"'()\[\]\u201c\u2018]+", "", (t or "").strip())
    t = re.sub(r"[\-\u2014\u2013,;:…\"\u201d]+$", "", t)
    if t[-1:] in ("'", "\u2019") and t[-2:-1].lower() != "s":
        t = t[:-1]
    return t


def captions_from_words(events, total, max_words=2, max_chars=16):
    """1–2 word caption chunks [[start, end, text], ...]; names stay together, sentences never straddle."""
    clean = []
    for w in events:
        raw = str(w["word"]).strip()
        tok = _clean_tok(raw)
        if tok:
            clean.append({**w, "word": tok, "end": max(w["end"], w["start"] + 0.08),
                          "punct": bool(re.search(r"[.,;:?!…\u2014]$", raw)) and not _ABBR.match(tok)})
    chunks, cur = [], []

    def flush(nxt):
        if not cur:
            return
        text = re.sub(r"[\-\u2014,;:…]+$", "", " ".join(x["word"] for x in cur)).strip()
        if text:
            s = round(cur[0]["start"], 3)
            e = round(max(cur[-1]["end"] + 0.06, s + 0.16), 3)
            if nxt is not None and e > nxt:
                e = round(max(s + 0.10, nxt), 3)
            if nxt is None:
                e = round(max(s + 0.10, min(e, total)), 3)
            chunks.append([s, e, text])
        cur.clear()

    for w in clean:
        gap = w["start"] - cur[-1]["end"] if cur else 0
        brk = cur and (len(cur) >= max_words or sum(len(x["word"]) + 1 for x in cur) + len(w["word"]) > max_chars
                       or gap > 0.24 or cur[-1]["seg"] != w["seg"] or cur[-1]["punct"])
        if brk:
            carry = None
            if (len(cur) >= max_words and cur[-1]["seg"] == w["seg"] and not cur[-1]["punct"] and gap <= 0.24
                    and cur[-1]["word"][:1].isupper() and w["word"][:1].isupper() and not cur[-2]["punct"]
                    and len(cur[-1]["word"]) + 1 + len(w["word"]) <= max_chars):
                carry = cur.pop()            # "thought Iron" / "Man died" -> "thought" / "Iron Man"
            flush((carry or w)["start"])
            if carry:
                cur.append(carry)
        cur.append(w)
    flush(None)
    for i in range(len(chunks) - 1):
        if chunks[i + 1][0] - chunks[i][1] < 0.20:
            chunks[i][1] = chunks[i + 1][0]
    return chunks


def _onepole(x, a):
    """y += a*(x-y): a cheap low-pass used by the noise-based effects."""
    y, acc = [0.0] * len(x), 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def _sfx(kind: str, ev: dict, rng):
    """Procedural sound effects (no audio files). Returns a float32 array at SR."""
    import numpy as np

    def tt(d):
        return np.arange(int(d * SR), dtype="float64") / SR
    g = ev.get("gain")
    if kind == "pop":
        t = tt(0.08)
        return np.sin(2 * np.pi * (420 + 480 * (1 - t / 0.08)) * t) * np.exp(-t * 35) * 0.18
    if kind == "ping":
        t = tt(0.45)
        return (np.sin(2 * np.pi * 1046.5 * t) * 0.5 + np.sin(2 * np.pi * 1568 * t) * 0.3) * np.exp(-t * 7.5) * 0.14
    if kind == "pin":
        t = tt(0.28)
        ring = np.sin(2 * np.pi * 3120 * t) * 0.5 + np.sin(2 * np.pi * 4680 * t) * 0.35 + np.sin(2 * np.pi * 6240 * t) * 0.2
        return ring * np.exp(-t * 18) * (g or 0.22)
    if kind == "slap":
        t = tt(0.18)
        lp = np.array(_onepole(rng.uniform(-1, 1, len(t)), 0.35))
        thud = np.sin(2 * np.pi * (120 * np.exp(-t * 16) + 48) * t) * np.exp(-t * 24)
        return (thud * 0.72 + lp * np.exp(-t * 58) * 0.85) * (g or 0.32)
    if kind == "whoosh":
        d = float(ev.get("duration", 0.26))
        t = tt(d)
        n = rng.uniform(-1, 1, len(t))
        coef = 0.05 + 0.35 * np.sin(np.pi * t / d)
        y, acc = np.zeros(len(t)), 0.0
        for i in range(len(t)):
            acc += coef[i] * (n[i] - acc)
            y[i] = acc
        return y * np.sin(np.pi * t / d) ** 1.5 * (g or 0.16)
    if kind == "electric":
        d = float(ev.get("duration", 2.0))
        t = tt(d)
        ramp = np.minimum(1, t / 0.3) * (1 - np.clip((t - (d - 0.25)) / 0.25, 0, 1))
        chirp = np.sin(2 * np.pi * (1850 + 550 * np.sin(2 * np.pi * 27 * t)) * t)
        crack = (rng.random(len(t)) < 0.035).astype(float)
        lp = np.array(_onepole(rng.uniform(-1, 1, len(t)) * (0.2 + crack * 1.4), 0.4))
        return (chirp * 0.05 + lp * 0.14) * ramp
    if kind == "buzz":
        d = float(ev.get("duration", 1.4))
        t = tt(d)
        env = np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.18)
        f0 = 152 + 38 * np.sin(2 * np.pi * 7.5 * t)
        am = 0.65 + 0.35 * np.sin(2 * np.pi * 34 * t)
        wing = (np.sin(2 * np.pi * f0 * t) * 0.45 + np.sin(4 * np.pi * f0 * t) * 0.3 + np.sin(6 * np.pi * f0 * t) * 0.2) * am
        lp = np.array(_onepole(rng.uniform(-1, 1, len(t)), 0.22))
        return (wing * 0.68 + lp * 0.45) * env * (g or 0.24)
    if kind == "skitter":
        d = float(ev.get("duration", 2.0))
        y = np.zeros(int(d * SR) + int(0.02 * SR))
        tc = tt(0.018)
        cur = 0.0
        while cur < d:
            f = rng.uniform(1400, 3200)
            click = (np.sin(2 * np.pi * f * tc) * 0.5 + rng.uniform(-1, 1, len(tc)) * 0.5) * np.exp(-tc * 280) * (g or 0.18) * rng.uniform(0.55, 1)
            j = int(cur * SR)
            y[j:j + len(click)] += click
            cur += rng.uniform(0.028, 0.075)
        return y
    if kind == "boom":
        d = float(ev.get("duration", 2.8))
        t = tt(d)
        n = rng.uniform(-1, 1, len(t))
        cut = np.where(t < 0.045, 0.55, np.maximum(0.035, 0.38 * np.exp(-t * 1.45)))
        lp1, lp2 = np.zeros(len(t)), np.zeros(len(t))
        a1 = a2 = 0.0
        for i in range(len(t)):
            a1 += cut[i] * (n[i] - a1)
            a2 += 0.04 * (a1 - a2)
            lp1[i], lp2[i] = a1, a2
        sub = np.sin(2 * np.pi * (95 * np.exp(-t * 4.5) + 34) * t) * np.exp(-t * 2.1)
        env = np.minimum(1, t / 0.006) * np.exp(-t * 1.35)
        debris = np.where((t > 0.12) & (rng.random(len(t)) < 0.0045), n * 0.9, 0) * np.exp(-t * 1.6)
        return (sub * 0.72 + lp1 * 0.78 + lp2 * 0.9 + debris * 0.55) * env * (g or 0.82)
    return np.zeros(1)


def cmd_voice(a):
    import numpy as np
    import soundfile as sf
    day = Path(a.day).resolve()
    c = cfg()
    voices = c.get("voices", {"narrator": "am_fenrir", "male2": "am_puck", "male3": "bm_george", "female1": "af_heart", "female2": "af_bella"})
    speed = float(c.get("tts_speed", 1.15))
    segs = [s for s in (load(day / "segments.json", []) or []) if str(s.get("text", "")).strip()]
    if not segs:
        out({"ok": False, "error": "segments.json missing or empty"}, 1)
    say = _kokoro()
    parts = [np.zeros(int(SR * LEAD_IN), dtype="float32")]
    cursor, timings, events = LEAD_IN, [], []
    for i, s in enumerate(segs):
        key = str(s.get("voice", "narrator"))
        voice = voices.get(key, key if "_" in key else voices["narrator"])
        audio, words = say(str(s["text"]).strip(), voice, float(s.get("speed", speed)))
        audio, cut = _trim(audio, words)
        dur = len(audio) / SR
        for w in words:
            st = max(0.0, w["start"] - cut)
            events.append({"start": round(cursor + st, 3), "end": round(cursor + min(dur, max(st + 0.04, w["end"] - cut)), 3),
                           "word": w["word"], "seg": i})
        if not words:                                   # spread words evenly if Kokoro gave no stamps
            toks = str(s["text"]).split()
            for k, tok in enumerate(toks):
                events.append({"start": round(cursor + k * dur / len(toks), 3), "end": round(cursor + (k + 1) * dur / len(toks), 3), "word": tok, "seg": i})
        timings.append({"index": i, "speaker": s.get("speaker", "narrator"), "voice": voice, "start": round(cursor, 3),
                        "end": round(cursor + dur, 3), "text": str(s["text"]).strip()})
        parts.append(audio)
        cursor += dur
        if i < len(segs) - 1:
            pause = max(0, min(800, int(s.get("pause_ms", 200)))) / 1000
            if str(s["text"]).strip()[-1:] in ".!?":       # a finished sentence always gets a hearable gap
                pause = max(pause, 0.22)
            parts.append(np.zeros(int(SR * pause), dtype="float32"))
            cursor += int(SR * pause) / SR
    voice_track = np.concatenate(parts).astype("float64")
    total = len(voice_track) / SR
    N = len(voice_track)
    mix = voice_track.copy()
    rng = np.random.default_rng(42)

    # SFX: the voice is the star. Thin the list whatever sfx.json says: >=1.2 s apart, <=2 whooshes, <=12 cues.
    raw = [e for e in (load(day / "sfx.json", []) or []) if isinstance(e, dict)]
    silences = [(float(e.get("t", 0)), float(e.get("t", 0)) + float(e.get("duration", 0.7))) for e in raw if e.get("type") == "silence"]
    prio = {"boom": 0, "slap": 1, "pop": 2, "ping": 3, "pin": 4, "electric": 5, "buzz": 6, "skitter": 7, "whoosh": 8}
    kept, last, nwh = [], -9.0, 0
    for e in sorted((e for e in raw if e.get("type") != "silence"), key=lambda e: float(e.get("t", 0))):
        t0 = float(e.get("t", 0))
        if t0 - last < 1.2 or (e.get("type") == "whoosh" and nwh >= 2):
            continue
        nwh += e.get("type") == "whoosh"
        kept.append({**e, "gain": min(float(e.get("gain", 0.1)), 0.35)})
        last = t0
    if len(kept) > 12:
        kept = sorted(sorted(kept, key=lambda e: prio.get(e.get("type"), 9))[:12], key=lambda e: float(e.get("t", 0)))

    # music bed: a soft 120 BPM bass pulse + tick, muted inside "silence" windows
    lvl = float(c.get("music_level", 0.6))
    if lvl > 0:
        nl, tl, step = int(0.22 * SR), int(0.03 * SR), int(0.25 * SR)
        tn = np.arange(nl) / SR
        pats = [(np.sin(2 * np.pi * f * tn) * 0.7 + np.sin(4 * np.pi * f * tn) * 0.2) * np.exp(-tn * 14) * np.minimum(1, tn / 0.005) * 0.048 * lvl
                for f in (110.0, 110.0, 130.81, 146.83, 110.0, 110.0, 164.81, 146.83)]
        tick = rng.uniform(-1, 1, tl) * np.exp(-np.arange(tl) / SR * 120) * 0.012 * lvl
        for k in range(N // step):
            if any(s0 <= k * step / SR <= s1 for s0, s1 in silences):
                continue
            j = k * step
            p = pats[k % 8][: N - j]
            mix[j:j + len(p)] += p
            if k % 2:
                q = tick[: N - j]
                mix[j:j + len(q)] += q

    speech = np.zeros(N, dtype=bool)
    for w in events:
        speech[max(0, int((w["start"] - 0.06) * SR)):min(N, int((w["end"] + 0.10) * SR))] = True
    sbuf = np.zeros(N)
    for e in kept:
        y = _sfx(str(e.get("type", "pop")), e, rng)
        j = int(float(e.get("t", 0)) * SR)
        if 0 <= j < N:
            y = y[: N - j]
            sbuf[j:j + len(y)] += y
    mix += sbuf * float(c.get("sfx_level", 0.55)) * np.where(speech, float(c.get("sfx_duck", 0.35)), 1.0)
    mix = np.tanh(mix * 1.06)

    tmp = day / "_mix.wav"
    sf.write(tmp, mix.astype("float32"), SR)
    chain = "highpass=f=70,acompressor=threshold=-18dB:ratio=2:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=11"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", chain, "-ar", "48000", "-b:a", "256k", str(day / "audio.mp3")], check=True)
    tmp.unlink(missing_ok=True)
    caps = captions_from_words(events, total)
    (day / "voice_timings.json").write_text(json.dumps(timings, indent=1))
    (day / "captions.json").write_text(json.dumps(caps))
    words = sum(len(str(s["text"]).split()) for s in segs)
    (day / "audio.json").write_text(json.dumps({"duration": round(total, 3), "words": words, "sfx_kept": len(kept)}))
    lo, hi = c.get("duration_range", [50, 70])
    out({"ok": True, "duration": round(total, 2), "words": words, "segments": len(segs), "sfx_kept": len(kept), "sfx_requested": len(raw),
         "duration_ok": lo <= total <= hi, "target": f"{lo}-{hi}s"})


# ───────────────────────────── browser plumbing ─────────────────────────────
def chrome_bin() -> str:
    for c in [os.environ.get("CHROME_BIN", ""), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              shutil.which("google-chrome") or "", shutil.which("google-chrome-stable") or "", shutil.which("chromium") or "",
              shutil.which("chromium-browser") or ""]:
        if c and Path(c).exists():
            return c
    out({"ok": False, "error": "Chrome not found (set CHROME_BIN)"}, 1)


ERR_HOOK = ("<script>window.addEventListener('error',e=>{fetch('/err',{method:'POST',body:(e.message||'Error')+' @line '+(e.lineno||0)})});"
            "window.addEventListener('unhandledrejection',e=>{const r=e.reason;fetch('/err',{method:'POST',body:String(r&&(r.stack||r.message)||r)})});</script>")


def browse(day: Path, query: str, on_frame=None, on_thumb=None, timeout=120.0, idle=45.0, first=180.0) -> dict:
    """Serve DAY to headless Chrome, open scene.html with `query`, collect POSTed frames until /done."""
    html = (day / "scene.html").read_text(encoding="utf-8", errors="replace")
    html = html.replace("</head>", ERR_HOOK + "</head>", 1) if "</head>" in html else ERR_HOOK + html
    # three.js comes from the local copy (scripts/vendor), never the CDN: a stalled CDN fetch froze renders before
    html = re.sub(r"https://cdn\.jsdelivr\.net/npm/three@[\d.]+/", "/vendor/three/", html)
    page, eng = html.encode(), ENGINE.read_bytes()
    st = {"errors": [], "frames": 0, "done": threading.Event(), "last": 0.0, "first_at": None}
    lock = threading.Lock()

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _send(self, code, body=b"ok", ctype="text/plain"):
            try:
                self.send_response(code)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def do_GET(self):
            p = self.path.split("?")[0]
            if p == "/":
                self._send(200, page, "text/html; charset=utf-8")
            elif p in ("/engine.js", "/scripts/ricks_engine.js"):
                self._send(200, eng, "application/javascript")
            elif p.startswith("/vendor/") and ".." not in p and (HERE / p[1:]).is_file():
                self._send(200, (HERE / p[1:]).read_bytes(), "application/javascript")
            elif p.startswith("/assets/") and ".." not in p and (ASSETS / p[8:]).is_file():
                f = ASSETS / p[8:]
                ct = {".hdr": "application/octet-stream", ".jpg": "image/jpeg", ".png": "image/png", ".glb": "model/gltf-binary",
                      ".gltf": "model/gltf+json", ".bin": "application/octet-stream", ".json": "application/json"}.get(f.suffix, "application/octet-stream")
                self._send(200, f.read_bytes(), ct)
            elif re.fullmatch(r"/[\w.-]+\.json", p) and (day / p[1:]).exists():
                self._send(200, (day / p[1:]).read_bytes(), "application/json")
            else:
                self._send(404, b"not found")

        def do_POST(self):
            u = urlparse(self.path)
            body = self.rfile.read(int(self.headers.get("Content-Length", "0") or 0))
            st["last"] = time.time()
            if st["first_at"] is None:
                st["first_at"] = st["last"]
            if u.path == "/frame":
                with lock:
                    i = int(parse_qs(u.query).get("i", ["0"])[0])
                    if on_frame:
                        on_frame(i, body)
                    st["frames"] += 1
            elif u.path == "/thumb" and on_thumb:
                on_thumb(body)
            elif u.path == "/err":
                msg = body.decode("utf-8", "replace")[:600]
                if msg not in st["errors"]:
                    st["errors"].append(msg)
                st["done"].set()
            elif u.path == "/done":
                st["done"].set()
            self._send(200)

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    flags = ["--headless=new", "--window-size=1080,1920", "--hide-scrollbars", "--mute-audio", "--ignore-gpu-blocklist", "--enable-webgl"]
    if os.environ.get("STUDIO_GL_FLAGS"):          # cloud GPU (Modal): real GPU WebGL, flags chosen by the caller
        flags += os.environ["STUDIO_GL_FLAGS"].split()
    elif platform.system() == "Linux" or os.environ.get("STUDIO_SOFTGL"):   # CI runners have no GPU: SwiftShader software WebGL
        flags += ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]
    (day / "qa").mkdir(exist_ok=True)
    clog = open(day / "qa" / "chrome.log", "w")
    with tempfile.TemporaryDirectory(prefix="studio_chrome_", ignore_cleanup_errors=True) as prof:
        proc = subprocess.Popen([chrome_bin(), *flags, f"--user-data-dir={prof}", f"http://127.0.0.1:{port}/?port={port}&{query}"],
                                stdout=subprocess.DEVNULL, stderr=clog)
        t0 = time.time()
        reason = ""
        while not st["done"].wait(1.0):
            if proc.poll() is not None:
                reason = f"Chrome exited early (code {proc.returncode})"
                break
            if time.time() - t0 > timeout:
                reason = f"timed out after {int(timeout)} s"
                break
            if not st["last"] and time.time() - t0 > first:
                reason = f"scene sent nothing in {int(first)} s (slow start or a silent error; see qa/chrome.log)"
                break
            if st["last"] and time.time() - st["last"] > idle:
                reason = f"no progress for {int(idle)} s (frames so far: {st['frames']})"
                break
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
    srv.shutdown()
    clog.close()
    startup = round(st["first_at"] - t0, 1) if st["first_at"] else None
    return {"errors": st["errors"], "frames": st["frames"], "ok": st["done"].is_set() and not st["errors"], "reason": reason, "startup_s": startup}


# Render quality presets (URL flags read by engine.js). "cpu" is for GitHub runners (software WebGL):
# 3D at half resolution, no MSAA, no bloom; characters, captions and watermark stay full resolution.
QUALITY = {"full": "", "hq": "q=lite&scale=0.75&msaa=2", "hq2": "q=lite&scale=0.6&msaa=2&shadows=basic", "lite": "q=lite", "cpu": "q=lite&scale=0.5&msaa=0&bloom=0", "noao": "ao=0", "noao_lite": "q=lite&ao=0"}


def quality() -> str:
    return QUALITY.get(cfg().get("render_quality", "cpu"), QUALITY["cpu"])


def duration(day: Path) -> float:
    d = load(day / "audio.json", {}) or {}
    if not d.get("duration"):
        out({"ok": False, "error": "audio.json missing: run `studio.py voice` first"}, 1)
    return float(d["duration"])


# ───────────────────────────── check ─────────────────────────────
IMPORTMAP = ('<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",'
             '"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>')


def cmd_check(a):
    day = Path(a.day).resolve()
    f = day / "scene.html"
    if not f.exists():
        out({"ok": False, "error": "scene.html not found"}, 1)
    txt = orig = f.read_text(encoding="utf-8", errors="replace")
    txt = re.sub(r"\bnew\s+THREE\.(EffectComposer|RenderPass|UnrealBloomPass|OutputPass)\b", r"new \1", txt)
    txt = txt.replace("'/scripts/ricks_engine.js'", "'/engine.js'")
    if "importmap" not in txt:
        txt = txt.replace("<head>", "<head>\n" + IMPORTMAP, 1) if "<head>" in txt else IMPORTMAP + txt
    fixed = txt != orig
    if fixed:
        f.write_text(txt, encoding="utf-8")
    warnings = []
    js = "\n".join(b for attrs, b in re.findall(r"<script([^>]*)>([\s\S]*?)</script>", txt, re.I) if "importmap" not in attrs.lower())
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as tf:
        tf.write(js)
    node = shutil.which("node")
    if node:
        r = subprocess.run([node, "--check", tf.name], capture_output=True, text=True)
        os.unlink(tf.name)
        if r.returncode:
            out({"ok": False, "stage": "syntax", "error": (r.stderr or r.stdout).strip()[-900:], "auto_fixed": fixed}, 1)
    n_shots = len(re.findall(r"\bt\s*:\s*\[\s*[\d.]+\s*,\s*[\d.]+\s*\]", js))
    if n_shots and n_shots < 20:
        warnings.append(f"only {n_shots} shots found; a 60 s video needs 25-35")
    if re.search(r"Math\.random\(", js):
        warnings.append("Math.random() found: use a seeded RNG at build time so every render is identical")
    if js.count("new THREE.PerspectiveCamera") > 0:
        warnings.append("extra PerspectiveCamera found: use studio.camera only")
    if not re.search(r"\b(createCameo|createSasuke3D|createSasuke|createKuro3D|createKuro)\s*\(", js):
        warnings.append("no Sasuke cameo found: add a funny 2-3 s 2D createCameo()/createSasuke() easter egg (visual.md 6c)")
    dur = duration(day)
    times = ",".join(f"{t:.2f}" for t in (0.3, dur * 0.5, dur - 0.3))
    shots_dir = day / "qa"
    shots_dir.mkdir(exist_ok=True)
    saved = []

    def keep(i, body):
        p = shots_dir / f"smoke_{i}.jpg"
        p.write_bytes(body)
        saved.append(str(p))
    r = browse(day, f"qa=1&{quality()}&times={times}", on_frame=keep, timeout=300)
    if r["errors"] or not r["ok"]:
        out({"ok": False, "stage": "runtime", "errors": r["errors"], "reason": r["reason"], "auto_fixed": fixed, "warnings": warnings}, 1)
    out({"ok": True, "auto_fixed": fixed, "warnings": warnings, "smoke_frames": saved, "startup_s": r["startup_s"]})


# ───────────────────────────── sheets ─────────────────────────────
def cmd_sheets(a):
    day = Path(a.day).resolve()
    dur = duration(day)
    fps = cfg().get("qa_fps", 3)
    qa = day / "qa"
    qa.mkdir(exist_ok=True)
    if a.times:   # recheck: every flagged second ±0.5 s at the same 3 fps
        want = set()
        for s in a.times.split(","):
            s = float(s)
            for k in range(-1, 2):
                want.add(round(min(dur - 0.05, max(0.15, s + k / fps)), 2))
        times, prefix = sorted(want), "recheck"
    else:
        times = [round(min(dur - 0.05, 0.15 + i / fps), 2) for i in range(int((dur - 0.15) * fps) + 1)]
        prefix = "sheet"
    for old in qa.glob(f"{prefix}_*.jpg"):
        old.unlink()
    per = 9
    listing = []

    def keep(i, body):
        p = qa / f"{prefix}_{i:02d}.jpg"
        p.write_bytes(body)
        chunk = times[i * per:(i + 1) * per]
        listing.append({"file": str(p.relative_to(REPO) if p.is_relative_to(REPO) else p), "from": chunk[0], "to": chunk[-1]})
    r = browse(day, f"sheet=1&{quality()}&cols=3&rows=3&times={','.join(map(str, times))}", on_frame=keep,
               timeout=240 + 3.0 * len(times), idle=120)
    listing.sort(key=lambda x: x["from"])
    out({"ok": r["ok"], "frames": len(times), "sheets": listing, "errors": r["errors"], "reason": r["reason"],
         "how_to_read": "each sheet is 3x3, read left-to-right, top-to-bottom; the yellow label on each tile is its second"},
        0 if r["ok"] else 1)


# ───────────────────────────── render ─────────────────────────────
def cmd_render(a):
    day = Path(a.day).resolve()
    dur = duration(day)
    c = cfg()
    fps = int(a.fps or c.get("fps", 24))
    total = max(1, round(dur * fps))
    video = day / "video.mp4"
    # frames arrive as raw RGBA 1080x1920 (no JPEG step in the browser) and go straight into the encoder
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", "1080x1920", "-framerate", str(fps), "-i", "-",
                           "-i", str(day / "audio.mp3"), "-c:v", "libx264", "-preset", "medium", "-crf", str(c.get("crf", 17)),
                           "-profile:v", "high", "-level", "4.2", "-maxrate", "20M", "-bufsize", "40M", "-g", str(fps * 2),
                           "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                           "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(video)],
                          stdin=subprocess.PIPE)
    t0 = time.time()
    prog = {"n": 0}

    def feed(i, body):
        if len(body) != 1080 * 1920 * 4:
            raise RuntimeError(f"frame {i}: got {len(body)} bytes, expected raw RGBA")
        ff.stdin.write(body)
        prog["n"] += 1
        if prog["n"] % (fps * 10) == 0:
            el = time.time() - t0
            print(f"  frame {prog['n']}/{total}  {el:.0f}s elapsed, ~{el / prog['n'] * (total - prog['n']):.0f}s left", file=sys.stderr, flush=True)

    def thumb(body):
        (day / "thumbnail.jpg").write_bytes(body)
    r = browse(day, f"render=1&raw=1&fps={fps}&dur={dur:.3f}&{quality()}", on_frame=feed, on_thumb=thumb,
               timeout=240 + total * 3.0, idle=120)
    ff.stdin.close()
    ff.wait()
    if not r["ok"] or prog["n"] < total * 0.98 or not video.exists():
        out({"ok": False, "error": r["reason"] or "render incomplete", "errors": r["errors"], "frames": prog["n"], "expected": total}, 1)
    out({"ok": True, "video": str(video), "frames": prog["n"], "fps": fps, "seconds": round(time.time() - t0),
         "size_mb": round(video.stat().st_size / 1e6, 1), "thumbnail": (day / "thumbnail.jpg").exists(), "startup_s": r["startup_s"]})


# ───────────────────────────── topic check ─────────────────────────────
def cmd_topic(a):
    """Is this idea already done to death? Searches YouTube (several phrasings) and lists the Shorts found, with views.
    Usage: studio.py topic "tea kettle" "steam train"   (start object, end object)  or  studio.py topic "any idea text" """
    start, end = a.day, (a.end or "")
    qs = ([f"{start} becomes {end}", f"{start} to {end} shorts", f"build a {end} from a {start}", f"how a {start} becomes a {end}",
           f"congratulations you built a {end}", f"{start} {end} you made it", f"{end} step by step animation"] if end else [start, f"{start} shorts", f"{start} explained animation"])
    ytdlp = shutil.which("yt-dlp") or str(Path(sys.executable).parent / "yt-dlp")
    seen, found = set(), []
    for q in qs:
        try:
            r = subprocess.run([ytdlp, "--flat-playlist", "--dump-json", "--no-warnings", f"ytsearch20:{q}"],
                               capture_output=True, text=True, timeout=60)
        except Exception:
            continue
        for line in r.stdout.splitlines():
            try:
                d = json.loads(line)
            except Exception:
                continue
            if d.get("id") in seen:
                continue
            seen.add(d.get("id"))
            dur = d.get("duration") or 0
            if dur and dur <= 75:
                found.append({"title": d.get("title", ""), "views": d.get("view_count") or 0, "seconds": dur,
                              "channel": d.get("channel") or d.get("uploader") or "", "url": f"https://youtube.com/shorts/{d.get('id')}"})
    found.sort(key=lambda x: -x["views"])
    words = {w for w in re.findall(r"[a-z]{3,}", f"{start} {end}".lower()) if w not in ("the", "and", "from", "how", "build")}
    similar = [f for f in found if len(words & set(re.findall(r"[a-z]{3,}", f["title"].lower()))) >= max(1, min(2, len(words)))]
    out({"ok": True, "searches": len(qs), "shorts_found": len(found), "similar": similar[:15], "top_other_shorts": found[:5],
         "how_to_read": "similar = Shorts whose titles share the idea's words. Read the titles: 3+ that tell the same start->end "
                        "transformation (or the same question) means the idea is taken; pick another. High views on a similar one = "
                        "proven demand but taken; find a fresh object with the same shape."})


# ───────────────────────────── master ─────────────────────────────
def cmd_master(a):
    """YouTube upload master: the 1080x1920 render scaled to 2160x3840 (lanczos), high bitrate, 48 kHz stereo audio.
    YouTube gives 4K uploads its better codec (VP9/AV1) and bitrate, so every viewer, even at 1080p, sees a sharper Short.
    Instagram keeps video.mp4 (1080x1920 is its maximum)."""
    day = Path(a.day).resolve()
    src, dst = day / "video.mp4", day / "video_yt.mp4"
    if not src.exists():
        out({"ok": False, "error": "video.mp4 missing"}, 1)
    t0 = time.time()
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vf", "scale=2160:3840:flags=lanczos",
                        "-c:v", "libx264", "-preset", "faster", "-crf", "19", "-profile:v", "high", "-level", "5.2",
                        "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                        "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(dst)],
                       capture_output=True, text=True)
    if r.returncode or not dst.exists():
        out({"ok": False, "error": r.stderr[-500:]}, 1)
    out({"ok": True, "video_yt": str(dst), "size_mb": round(dst.stat().st_size / 1e6, 1), "seconds": round(time.time() - t0)})


# ───────────────────────────── thumb ─────────────────────────────
def cmd_thumb(a):
    """Make only the cover image (thumbnail.jpg) from thumbSpec, in a few seconds, to look at it in QA."""
    day = Path(a.day).resolve()
    r = browse(day, f"thumb=1&{quality()}", on_thumb=lambda b: (day / "thumbnail.jpg").write_bytes(b), timeout=180)
    ok = r["ok"] and (day / "thumbnail.jpg").exists()
    out({"ok": ok, "thumbnail": str(day / "thumbnail.jpg") if ok else "", "errors": r["errors"], "reason": r["reason"]}, 0 if ok else 1)


# ───────────────────────────── finish ─────────────────────────────
def _field(md: str, name: str) -> str:
    m = re.search(rf"^\**{name}:?\**:?\s*(.+)$", md, re.M | re.I)
    return m.group(1).strip().strip("*").strip() if m else ""


def cmd_finish(a):
    day = Path(a.day).resolve()
    plan = (day / "prompt.md").read_text(encoding="utf-8") if (day / "prompt.md").exists() else ""
    title = re.sub(r"^#\s*Title:\s*", "", (re.search(r"^#\s*Title:.*$", plan, re.M) or [day.name])[0]).strip()
    pack = load(day / "upload_pack.json", None)
    if not pack:   # the SEO step failed: ship a plain but valid pack rather than nothing
        tag = cfg().get("default_hashtags", ["#shorts", "#animation", "#whatif"])
        hook = _field(plan, "Hook Claim") or title
        pack = {"yt_title": (title[:88] + " #shorts"), "yt_description": f"{hook}\n\nA new animated story every day. Follow for more.\n\n{' '.join(tag)}",
                "yt_tags": [w for w in re.findall(r"[A-Za-z]{4,}", title)][:10], "ig_caption_full": f"{hook}\n\nFollow for a new one every day.\n\n{' '.join(tag[:5])}",
                "fallback": True}
        (day / "upload_pack.json").write_text(json.dumps(pack, indent=2))
    hist_p = REPO / "channel" / "history.json"
    hist = load(hist_p, []) or []
    entry = {"date": day.name, "title": title, "hook": _field(plan, "Hook Claim"), "why": _field(plan, "One-line Why"), "style": _field(plan, "Style"),
             "category": _field(plan, "Category"), "tone": _field(plan, "Tone"), "easter_egg": _field(plan, "Easter egg"), "yt_title": pack.get("yt_title", ""), "duration": (load(day / "audio.json", {}) or {}).get("duration")}
    hist = [h for h in hist if h.get("date") != day.name] + [entry]
    hist_p.write_text(json.dumps(hist, indent=1))
    log = REPO / "channel" / "log" / day.name
    log.mkdir(parents=True, exist_ok=True)
    for n in ("prompt.md", "script.md", "qa_report.md", "upload_pack.json", "audio.json"):
        if (day / n).exists():
            shutil.copy2(day / n, log / n)
    need = {"analysis": None, "primary_keyword": None, "secondary_keywords": (5, 5), "search_phrases": (10, 10),
            "related_terms": (5, 5), "title_options": (5, 5), "hashtags": (5, 5), "yt_tags": (15, 25), "ig_caption_full": None, "yt_title": None}
    seo_gaps = [k for k, n in need.items() if not pack.get(k) or (n and not (n[0] <= len(pack.get(k) or []) <= n[1]))]
    langs = [k for k, v in (pack.get("localizations") or {}).items() if isinstance(v, dict) and v.get("title")]
    if len(langs) < 20:
        seo_gaps.append(f"localizations ({len(langs)} of 23 languages)")
    out({"ok": True, "title": title, "history_items": len(hist), "fallback_pack": bool(pack.get("fallback")),
         **({"seo_brief_gaps": seo_gaps} if seo_gaps and not pack.get("fallback") else {})})


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    for n in ("voice", "check", "sheets", "render", "thumb", "master", "finish", "topic"):
        p = sub.add_parser(n)
        p.add_argument("day")
        if n == "sheets":
            p.add_argument("--times", default="")
        if n == "render":
            p.add_argument("--fps", type=int, default=0)
        if n == "topic":
            p.add_argument("end", nargs="?", default="")
    a = ap.parse_args()
    try:
        {"voice": cmd_voice, "check": cmd_check, "sheets": cmd_sheets, "render": cmd_render, "thumb": cmd_thumb, "master": cmd_master, "finish": cmd_finish, "topic": cmd_topic}[a.cmd](a)
    except SystemExit:
        raise
    except Exception as exc:
        import traceback
        traceback.print_exc(file=sys.stderr)          # full trace in the log; the JSON line stays short
        out({"ok": False, "error": f"{type(exc).__name__}: {exc}"[:800]}, 1)


if __name__ == "__main__":
    main()
