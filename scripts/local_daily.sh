#!/bin/bash
# Makes today's Short on this Mac (GPU render, a few minutes) and publishes it through GitHub (publish.yml holds the keys).
# Usage: bash scripts/local_daily.sh [--no-publish] [--title "Exact title"]
# Prints progress lines and ends with one JSON line. Safe to re-run: a day that is already published is skipped.
set -uo pipefail
cd "$(dirname "$0")/.."
REPO=sundar-prakash/sasuke-shorts
S=.claude/skills/viral-shorts/scripts
PY=.venv/bin/python
PUBLISH=1; TITLE=""
while [ $# -gt 0 ]; do case "$1" in --no-publish) PUBLISH=0;; --title) TITLE="$2"; shift;; esac; shift; done
DATE=$(TZ=Asia/Kolkata date +%F); DAY="runs/$DATE"
say() { echo "[$(date +%H:%M:%S)] $*"; }
done_json() { echo "{\"ok\": $1, \"day\": \"$DATE\", \"step\": \"$2\", \"detail\": \"$3\"}"; gh auth switch -h github.com -u Antrailinc >/dev/null 2>&1; exit 0; }

gh auth switch -h github.com -u sundar-prakash >/dev/null 2>&1 || done_json false setup "gh account sundar-prakash not logged in"
git pull -q --rebase 2>/dev/null || true
[ -f "channel/log/$DATE/upload_pack.json" ] && done_json true skip "today's video already exists"
mkdir -p "$DAY"
$PY $S/fetch_assets.py > /dev/null || say "asset fetch had errors (continuing with what is cached)"

P="Use the viral-shorts skill. Run phase make for DAY=$DAY (today is $DATE). "
if [ -n "$TITLE" ]; then P="$P Title: $TITLE"; else P="$P Pick the title yourself from channel/strategy.json and channel/history.json."; fi
P="$P This run is unattended: never ask questions, decide and finish."
say "make: Claude writes story, voice and scene"
PATH="$PWD/.venv/bin:$PATH" claude -p "$P" --model opus --fallback-model sonnet --effort high --dangerously-skip-permissions --output-format text > "$DAY/claude_make.log" 2>&1
{ [ -f "$DAY/scene.html" ] && [ -f "$DAY/audio.json" ]; } || done_json false make "no scene or audio (see $DAY/claude_make.log)"
$PY $S/studio.py check "$DAY" > "$DAY/check.json" || done_json false check "scene does not compile (see $DAY/check.json)"
cp "$DAY/scene.html" "$DAY/scene.make.html"

say "qa: Claude checks every frame and writes the upload pack"
PATH="$PWD/.venv/bin:$PATH" claude -p "Use the viral-shorts skill. Run phase qa for DAY=$DAY. This run is unattended: never ask questions, decide and finish." \
  --model sonnet --effort medium --dangerously-skip-permissions --output-format text > "$DAY/claude_qa.log" 2>&1
$PY $S/studio.py check "$DAY" > /dev/null || cp "$DAY/scene.make.html" "$DAY/scene.html"

say "render (GPU)"
$PY $S/studio.py render "$DAY" > "$DAY/render.json" || done_json false render "render failed (see $DAY/render.json)"
$PY $S/studio.py finish "$DAY" > /dev/null || done_json false finish "finish failed"

git add channel && { git diff --cached --quiet || git commit -q -m "Daily short $DATE (made on Mac)"; }
git pull -q --rebase && git push -q || done_json false push "could not push channel history"

if [ "$PUBLISH" = 1 ]; then
  say "publish: upload files and start the Publish workflow"
  gh release delete "short-$DATE" --repo $REPO --yes --cleanup-tag >/dev/null 2>&1
  gh release create "short-$DATE" "$DAY/video.mp4" "$DAY/thumbnail.jpg" "$DAY/upload_pack.json" --repo $REPO \
    --title "Short $DATE" --notes "Made on the Mac; published by the Publish workflow." >/dev/null || done_json false release "release upload failed"
  gh workflow run publish.yml --repo $REPO -f day="$DATE" || done_json false publish "could not start the Publish workflow"
  done_json true published "video $DAY/video.mp4; Publish workflow started"
fi
done_json true made "video $DAY/video.mp4 (not published)"
