"""Asks Meta why Instagram posting fails. Prints only error codes and messages, never the token."""
import json, os, requests
G = "https://graph.facebook.com/v27.0"
tok, uid = os.environ["IG_TOKEN"], os.environ["IG_USER_ID"]

def ask(label, path, **params):
    params["access_token"] = tok
    try:
        r = requests.get(f"{G}/{path}", params=params, timeout=60)
        body = r.json()
    except Exception as e:
        print(f"[{label}] request failed: {type(e).__name__}"); return
    body = json.loads(json.dumps(body).replace(tok, "***"))
    if "error" in body:
        e = body["error"]
        keep = {k: e.get(k) for k in ("message", "type", "code", "error_subcode", "error_user_title", "error_user_msg", "is_transient")}
        print(f"[{label}] HTTP {r.status_code} ERROR {json.dumps(keep, ensure_ascii=False)}")
    else:
        if label == "token":
            d = body.get("data", {})
            body = {k: d.get(k) for k in ("is_valid", "type", "application", "expires_at", "data_access_expires_at", "scopes", "error")}
        print(f"[{label}] HTTP {r.status_code} OK {json.dumps(body, ensure_ascii=False)[:600]}")

ask("token", "debug_token", input_token=tok)
ask("me", "me", fields="id,name")
ask("ig account", uid, fields="username,account_type,media_count")
ask("publish limit", f"{uid}/content_publishing_limit", fields="config,quota_usage")
ask("recent media", f"{uid}/media", fields="id,timestamp", limit=3)
