#!/usr/bin/env python3
"""Publish a finished run to YouTube Shorts and Instagram Reels, and collect stats for the weekly review.

In GitHub Actions the keys come from environment variables (GitHub Secrets), never from files in the repo:
  YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN      YouTube (OAuth "Desktop app" client + refresh token)
  IG_TOKEN, IG_USER_ID                                   Instagram (Page token that does not expire + IG professional account id)

  publish.py youtube   DAY            upload video.mp4 with upload_pack.json; records the id in channel/history.json
  publish.py instagram DAY            resumable Reel upload; records the id in channel/history.json
  publish.py stats                    write channel/stats.json for every published video (last 60 days)

One-time setup on your own computer (stores the keys straight into GitHub Secrets with `gh`, never prints them):
  publish.py setup-youtube   --client-json path/to/client_secret.json --repo OWNER/REPO
  publish.py setup-instagram --app-id ID --app-secret SECRET --token SHORT_LIVED_USER_TOKEN --repo OWNER/REPO
Every command prints one JSON line.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import requests

GRAPH_VER = "v27.0"
GRAPH = f"https://graph.facebook.com/{GRAPH_VER}"
YT_SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly",
             "https://www.googleapis.com/auth/yt-analytics.readonly"]


def repo_root() -> Path:
    for p in [Path.cwd(), *Path.cwd().parents]:
        if (p / "channel").is_dir():
            return p
    return Path.cwd()


ROOT = repo_root()
HIST = ROOT / "channel" / "history.json"


def out(obj, code=0):
    print(json.dumps(obj))
    sys.exit(code)


def load(p, d=None):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except Exception:
        return d


def record(day: Path, platform: str, info: dict):
    hist = load(HIST, []) or []
    for h in hist:
        if h.get("date") == day.name:
            h[platform] = info
            break
    else:
        hist.append({"date": day.name, platform: info})
    HIST.write_text(json.dumps(hist, indent=1))


def published(day: Path, platform: str) -> dict:
    return next((h.get(platform) or {} for h in (load(HIST, []) or []) if h.get("date") == day.name), {})


def env(*names):
    vals = [os.environ.get(n, "").strip() for n in names]
    if not all(vals):
        return None
    return vals


# ───────────── YouTube ─────────────
def yt_creds():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    v = env("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")
    if not v:
        raise RuntimeError("YouTube secrets are not set (YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN)")
    c = Credentials(None, refresh_token=v[2], client_id=v[0], client_secret=v[1], token_uri="https://oauth2.googleapis.com/token", scopes=YT_SCOPES)
    c.refresh(Request())
    return c


def cmd_youtube(a):
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    day = Path(a.day).resolve()
    if published(day, "youtube").get("id"):
        out({"ok": True, "skipped": "already on YouTube"})
    if not env("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"):
        out({"ok": True, "skipped": "YouTube not connected yet"})
    pk = load(day / "upload_pack.json", {}) or {}
    privacy = (load(ROOT / "channel" / "channel.json", {}) or {}).get("youtube_privacy", "public")
    yt = build("youtube", "v3", credentials=yt_creds(), cache_discovery=False)
    body = {"snippet": {"title": str(pk.get("yt_title") or day.name)[:100], "description": str(pk.get("yt_description", ""))[:4900],
                        "tags": list(pk.get("yt_tags", []))[:40], "categoryId": str(pk.get("yt_category_id") or "28"), "defaultLanguage": "en", "defaultAudioLanguage": "en"},
            "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False, "embeddable": True, "publicStatsViewable": True,
                       "license": "youtube", "containsSyntheticMedia": False}}   # stylised animation, not realistic people/events
    # translated titles/descriptions: the video shows up in searches in those languages (YouTube auto-captions and
    # auto-translates the English speech for viewers by itself because defaultAudioLanguage is set)
    loc = {}
    for lang, v in (pk.get("localizations") or {}).items():
        if isinstance(v, dict) and v.get("title"):
            loc[str(lang)] = {"title": str(v["title"])[:100], "description": str(v.get("description", ""))[:4900]}
    parts = "snippet,status" + (",localizations" if loc else "")
    if loc:
        body["localizations"] = loc
    src = day / "video_yt.mp4" if (day / "video_yt.mp4").exists() else day / "video.mp4"   # 4K master when present
    def upload(parts, body):
        req = yt.videos().insert(part=parts, body=body, notifySubscribers=True,
                                 media_body=MediaFileUpload(str(src), mimetype="video/mp4", chunksize=16 * 1024 * 1024, resumable=True))
        resp = None
        while resp is None:
            _, resp = req.next_chunk()
        return resp
    try:
        resp = upload(parts, body)
    except Exception as e:     # a rejected translation or status field must never cost the upload
        if "400" not in str(e) and "invalid" not in str(e).lower():
            raise
        body.pop("localizations", None)
        body["status"].pop("containsSyntheticMedia", None)
        loc = {}
        resp = upload("snippet,status", body)
    vid = resp["id"]
    thumb_note = "no thumbnail.jpg"
    if (day / "thumbnail.jpg").exists():
        try:
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(day / "thumbnail.jpg"), mimetype="image/jpeg")).execute()
            thumb_note = "custom thumbnail set"
        except Exception as e:   # never fail the upload for it, but say why
            msg = str(e)
            thumb_note = ("custom thumbnail refused: verify the channel once at https://www.youtube.com/verify (phone number)"
                          if "permission" in msg.lower() or "forbidden" in msg.lower() or "403" in msg else f"custom thumbnail failed: {msg[:200]}")
    actual = ((yt.videos().list(part="status", id=vid).execute().get("items") or [{}])[0].get("status", {}).get("privacyStatus", privacy))
    info = {"id": vid, "url": f"https://youtube.com/shorts/{vid}", "privacy": actual, "at": int(time.time()), "thumbnail": thumb_note,
            "uploaded": src.name, "languages": sorted(loc)}
    if actual != privacy:
        info["note"] = "Locked to private until the Google Cloud project passes the YouTube API audit; publish it from YouTube Studio meanwhile."
    if pk.get("pinned_comment"):
        info["pinned_comment_suggestion"] = pk["pinned_comment"]
    record(day, "youtube", info)
    out({"ok": True, **info})


# ───────────── Instagram ─────────────
def graph(method, path, **kw):
    r = requests.request(method, path if path.startswith("http") else f"{GRAPH}/{path}", timeout=120, **kw)
    try:
        data = r.json()
    except Exception:
        data = {"raw": r.text[:300]}
    if r.status_code >= 400 or (isinstance(data, dict) and data.get("error")):
        err = data.get("error", {}) if isinstance(data, dict) else {}
        extra = " ".join(f"{k}={err[k]}" for k in ("code", "error_subcode", "error_user_msg") if err.get(k))
        raise RuntimeError(f"Instagram API {r.status_code}: {err.get('message') or str(data)[:300]} {extra}".strip())
    return data


def gh_host(video: Path, name: str, mime: str = "video/mp4"):
    """Put the video at a public URL (a GitHub release asset of this public repo) so Instagram can fetch it.
    Returns (url, cleanup) or (None, noop) when not running in GitHub Actions."""
    tok, repo = os.environ.get("GITHUB_TOKEN", ""), os.environ.get("GITHUB_REPOSITORY", "")
    if not (tok and repo):
        return None, lambda: None
    api, h = f"https://api.github.com/repos/{repo}", {"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json"}
    r = requests.get(f"{api}/releases/tags/ig-media", headers=h, timeout=60)
    if r.status_code == 404:
        r = requests.post(f"{api}/releases", headers=h, timeout=60, json={
            "tag_name": "ig-media", "name": "Instagram upload staging", "prerelease": True,
            "body": "Temporary copies of videos while Instagram fetches them. Each file is deleted right after."})
    r.raise_for_status()
    rel = r.json()
    for old in rel.get("assets", []):
        if old["name"] == name:
            requests.delete(f"{api}/releases/assets/{old['id']}", headers=h, timeout=60)
    with open(video, "rb") as fh:
        up = requests.post(rel["upload_url"].split("{")[0], params={"name": name}, data=fh, timeout=900,
                           headers={**h, "Content-Type": mime, "Content-Length": str(video.stat().st_size)})
    up.raise_for_status()
    asset = up.json()
    return asset["browser_download_url"], lambda: requests.delete(f"{api}/releases/assets/{asset['id']}", headers=h, timeout=60)


def ig_container(uid, token, pk, video: Path, method: str, url: str = "", cover: str = ""):
    params = {"media_type": "REELS", "caption": str(pk.get("ig_caption_full", ""))[:2200],
              "share_to_feed": "true", "access_token": token,
              # names the original sound, so others can reuse it and lead viewers back to the Reel
              "audio_name": str(pk.get("ig_audio_name") or pk.get("yt_title", "")).replace(" #shorts", "")[:60] or "sasuke.explores original audio"}
    if cover:
        params["cover_url"] = cover          # the designed thumbnail (hook text) as the Reel cover
    elif pk.get("thumb_time"):
        params["thumb_offset"] = str(int(float(pk["thumb_time"]) * 1000))
    if method == "url":
        params["video_url"] = url
        return graph("POST", f"{uid}/media", params=params)["id"]
    params["upload_type"] = "resumable"
    cont = graph("POST", f"{uid}/media", params=params)
    cid = cont["id"]
    data = video.read_bytes()
    up = requests.post(cont.get("uri") or f"https://rupload.facebook.com/ig-api-upload/{GRAPH_VER}/{cid}", data=data, timeout=900,
                       headers={"Authorization": f"OAuth {token}", "offset": "0", "file_size": str(len(data)),
                                "Content-Type": "application/octet-stream"})
    if up.status_code >= 400:
        raise RuntimeError(f"upload failed {up.status_code}: {up.text[:300]}")
    return cid


def ig_wait(cid, token):
    for _ in range(60):                      # up to ~10 minutes of processing
        st = graph("GET", cid, params={"fields": "status_code,status", "access_token": token})
        if st.get("status_code") == "FINISHED":
            return
        if st.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"processing {st.get('status_code')}: {st.get('status', '')}")
        time.sleep(10)
    raise RuntimeError("still processing after 10 minutes")


def cmd_instagram(a):
    day = Path(a.day).resolve()
    if published(day, "instagram").get("id"):
        out({"ok": True, "skipped": "already on Instagram"})
    v = env("IG_TOKEN", "IG_USER_ID")
    if not v:
        out({"ok": True, "skipped": "Instagram not connected yet"})
    token, uid = v
    pk = load(day / "upload_pack.json", {}) or {}
    video = day / "video.mp4"
    errors, cid = [], None
    url, cleanup = None, lambda: None
    cover, cleanup2 = "", lambda: None
    stamp = int(time.time())
    try:
        url, cleanup = gh_host(video, f"{day.name}-{stamp}.mp4")
    except Exception as e:
        errors.append(f"hosting: {e}")
    if (day / "thumbnail.jpg").exists():
        try:
            cover, cleanup2 = gh_host(day / "thumbnail.jpg", f"{day.name}-{stamp}-cover.jpg", "image/jpeg")
            cover = cover or ""
        except Exception as e:
            errors.append(f"cover hosting: {e}")
    try:
        # Instagram fetching the file from a public URL is the most reliable path; direct upload is the backup.
        for method in (["url"] if url else []) + ["resumable"]:
            try:
                cid = ig_container(uid, token, pk, video, method, url or "", cover)
                ig_wait(cid, token)
                break
            except Exception as e:
                errors.append(f"{method}: {e}")
                cid = None
    finally:
        for c in (cleanup, cleanup2):
            try:
                c()
            except Exception:
                pass
    if not cid:
        out({"ok": False, "error": "Instagram failed: " + " | ".join(errors)[:900]}, 1)
    mid = graph("POST", f"{uid}/media_publish", params={"creation_id": cid, "access_token": token})["id"]
    link = ""
    try:
        link = graph("GET", mid, params={"fields": "permalink", "access_token": token}).get("permalink", "")
    except Exception:
        pass
    info = {"id": mid, "url": link, "at": int(time.time())}
    record(day, "instagram", info)
    out({"ok": True, **info, "cover": "designed thumbnail" if cover else "video frame", **({"notes": errors} if errors else {})})


# ───────────── Stats for the weekly review ─────────────
def cmd_stats(_a):
    hist = load(HIST, []) or []
    cutoff = time.time() - 60 * 86400
    recent = [h for h in hist if max((h.get(p) or {}).get("at", 0) for p in ("youtube", "instagram")) > cutoff]
    res, notes = {}, []
    yt_ids = {h["youtube"]["id"]: h["date"] for h in recent if (h.get("youtube") or {}).get("id")}
    if yt_ids and env("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"):
        try:
            from googleapiclient.discovery import build
            c = yt_creds()
            yt = build("youtube", "v3", credentials=c, cache_discovery=False)
            for it in yt.videos().list(part="statistics", id=",".join(yt_ids)).execute().get("items", []):
                s = it["statistics"]
                res.setdefault(yt_ids[it["id"]], {})["youtube"] = {"views": int(s.get("viewCount", 0)), "likes": int(s.get("likeCount", 0)),
                                                                   "comments": int(s.get("commentCount", 0))}
            try:
                ya = build("youtubeAnalytics", "v2", credentials=c, cache_discovery=False)
                rep = ya.reports().query(ids="channel==MINE", startDate=time.strftime("%Y-%m-%d", time.gmtime(cutoff)), endDate=time.strftime("%Y-%m-%d"),
                                         dimensions="video", metrics="views,averageViewDuration,averageViewPercentage,shares,subscribersGained",
                                         filters="video==" + ",".join(yt_ids)).execute()
                cols = [x["name"] for x in rep.get("columnHeaders", [])]
                for row in rep.get("rows", []):
                    d = dict(zip(cols, row))
                    res.setdefault(yt_ids[d.pop("video")], {}).setdefault("youtube", {}).update(d)
            except Exception as exc:
                notes.append(f"YouTube Analytics unavailable: {str(exc)[:150]}")
        except Exception as exc:
            notes.append(f"YouTube stats failed: {str(exc)[:200]}")
    v = env("IG_TOKEN", "IG_USER_ID")
    for h in recent:
        mid = (h.get("instagram") or {}).get("id")
        if not (mid and v):
            continue
        vals = {}
        for metrics in ("views,reach,likes,comments,shares,saved,total_interactions,ig_reels_avg_watch_time", "reach,likes,comments,shares,saved"):
            try:
                for m in graph("GET", f"{mid}/insights", params={"metric": metrics, "access_token": v[0]}).get("data", []):
                    vals[m["name"]] = (m.get("values") or [{}])[0].get("value", (m.get("total_value") or {}).get("value"))
                break
            except Exception as exc:
                vals["_error"] = str(exc)[:150]
        res.setdefault(h["date"], {})["instagram"] = vals
    for d, r in res.items():
        r["title"] = next((h.get("title", "") for h in hist if h.get("date") == d), "")
    if not yt_ids and not any((h.get("instagram") or {}).get("id") for h in recent):
        notes.append("No published videos in the last 60 days (platforms not connected yet?)")
    (ROOT / "channel" / "stats.json").write_text(json.dumps({"generated": int(time.time()), "videos": res, "notes": notes}, indent=1))
    out({"ok": True, "videos": len(res), "notes": notes})


# ───────────── one-time setup (run on your computer) ─────────────
def gh_secret(repo: str, name: str, value: str):
    r = subprocess.run(["gh", "secret", "set", name, "--repo", repo], input=value, text=True, capture_output=True)
    if r.returncode:
        raise RuntimeError(f"gh secret set {name} failed: {r.stderr.strip()[:200]}")


def cmd_setup_youtube(a):
    from google_auth_oauthlib.flow import InstalledAppFlow
    flow = InstalledAppFlow.from_client_secrets_file(a.client_json, YT_SCOPES)
    creds = flow.run_local_server(port=0, open_browser=True, prompt="consent", access_type="offline",
                                  success_message="YouTube connected. You can close this tab.")
    if not creds.refresh_token:
        out({"ok": False, "error": "Google returned no refresh token; remove the app's access at myaccount.google.com/permissions and retry"}, 1)
    cj = json.loads(Path(a.client_json).read_text())
    cj = cj.get("installed") or cj.get("web") or {}
    gh_secret(a.repo, "YT_CLIENT_ID", cj["client_id"])
    gh_secret(a.repo, "YT_CLIENT_SECRET", cj["client_secret"])
    gh_secret(a.repo, "YT_REFRESH_TOKEN", creds.refresh_token)
    from googleapiclient.discovery import build
    ch = build("youtube", "v3", credentials=creds, cache_discovery=False).channels().list(part="snippet", mine=True).execute()
    out({"ok": True, "channel": ((ch.get("items") or [{}])[0].get("snippet") or {}).get("title", ""), "saved": ["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"]})


def cmd_setup_instagram(a):
    ll = graph("GET", "oauth/access_token", params={"grant_type": "fb_exchange_token", "client_id": a.app_id,
                                                     "client_secret": a.app_secret, "fb_exchange_token": a.token})
    pages = graph("GET", "me/accounts", params={"fields": "name,access_token,instagram_business_account{id,username}", "access_token": ll["access_token"]})
    hit = next((p for p in pages.get("data", []) if p.get("instagram_business_account")), None)
    if not hit:
        out({"ok": False, "error": "No Facebook Page with a linked Instagram professional account was found for this login"}, 1)
    gh_secret(a.repo, "IG_TOKEN", hit["access_token"])           # a Page token from a long-lived user token does not expire
    gh_secret(a.repo, "IG_USER_ID", hit["instagram_business_account"]["id"])
    out({"ok": True, "instagram": hit["instagram_business_account"].get("username", ""), "page": hit.get("name", ""), "saved": ["IG_TOKEN", "IG_USER_ID"]})


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    for n in ("youtube", "instagram"):
        sub.add_parser(n).add_argument("day")
    sub.add_parser("stats")
    y = sub.add_parser("setup-youtube")
    y.add_argument("--client-json", required=True)
    y.add_argument("--repo", required=True)
    i = sub.add_parser("setup-instagram")
    for f in ("--app-id", "--app-secret", "--token", "--repo"):
        i.add_argument(f, required=True)
    a = ap.parse_args()
    fn = {"youtube": cmd_youtube, "instagram": cmd_instagram, "stats": cmd_stats,
          "setup-youtube": cmd_setup_youtube, "setup-instagram": cmd_setup_instagram}[a.cmd]
    try:
        fn(a)
    except SystemExit:
        raise
    except Exception as exc:
        out({"ok": False, "error": f"{type(exc).__name__}: {str(exc)[:500]}"}, 1)


if __name__ == "__main__":
    main()
