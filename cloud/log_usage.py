"""Read a `claude -p --output-format json` result, print Claude's final text, and add the run's usage to channel/usage.json.
usage.json keeps one row per Claude call: date, phase, model cost-equivalent in USD, tokens, minutes, turns."""
import json
import sys
import time
from pathlib import Path

src, phase, date = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
raw = src.read_text(errors="replace")
try:
    r = json.loads(raw[raw.index("{"):])
except Exception:
    print(raw[-3000:])
    sys.exit(0)
print(str(r.get("result", ""))[-3000:])
u = r.get("usage") or {}
row = {"date": date, "phase": phase, "at": int(time.time()),
       "cost_usd": round(float(r.get("total_cost_usd") or 0), 3),
       "input_tokens": u.get("input_tokens", 0), "output_tokens": u.get("output_tokens", 0),
       "cache_read_tokens": u.get("cache_read_input_tokens", 0), "cache_write_tokens": u.get("cache_creation_input_tokens", 0),
       "minutes": round((r.get("duration_ms") or 0) / 60000, 1), "turns": r.get("num_turns", 0), "ok": not r.get("is_error", False)}
p = Path("channel/usage.json")
rows = json.loads(p.read_text()) if p.exists() else []
rows.append(row)
p.write_text(json.dumps(rows, indent=1))
month = time.strftime("%Y-%m")
tot = sum(x["cost_usd"] for x in rows if time.strftime("%Y-%m", time.localtime(x["at"])) == month)
print(f"\nClaude usage for {phase}: {row['minutes']} min, {row['output_tokens']} output tokens, "
      f"${row['cost_usd']} API-equivalent. This month (this project): ${tot:.2f}", file=sys.stderr)
