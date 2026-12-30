# sasuke-shorts

A robot channel crew that lives on GitHub. Every day it writes, voices, animates, checks and publishes one 60-second animated Short to YouTube and Instagram. Every Sunday it reviews the numbers and plans next week. Your laptop can be off.

## How it works

```
GitHub Actions (free cloud computer, wakes up on a timer)
 └─ daily.yml  every day 17:47 IST
     1. Claude Opus  + viral-shorts skill → picks a fresh title, writes the story, voices it, codes the 3D scene
     2. Claude Sonnet + viral-shorts skill → looks at every frame (3 per second) once, fixes problems once, writes the SEO pack
     3. studio.py render                    → video.mp4 + thumbnail (no AI, just the computer)
     4. publish.py                          → YouTube Short + Instagram Reel
     5. saves channel/history.json          → so no topic ever repeats
 └─ weekly.yml every Sunday 10:07 IST
     stats from YouTube + Instagram → Claude Sonnet researches trends → report + next week's strategy.json
```

- **The skill** (`.claude/skills/viral-shorts/`) is the brain: how to pick viral titles and hooks, tell a clear story, direct shots, code the animation, do QA and write SEO. `SKILL.md` is the entry point; `references/` holds the details.
- **The tools** (`scripts/`) are the hands: `studio.py` (voice, check, contact sheets, render), `publish.py` (YouTube, Instagram, stats), `engine.js` (the 3D cartoon engine).
- **The channel memory** (`channel/`): settings, history of every video, this week's strategy and weekly reports. The workflows commit it back after each run.
- Videos are never stored in the repo. Each run keeps its video for 3 days as a download on the run's page (Actions tab → the run → Artifacts).

## One-time setup

Do these once. Each key goes into **GitHub → this repo → Settings → Secrets and variables → Actions**; nothing secret is ever written into the code.

### 1. Claude (required)
On a computer with Claude Code, logged in to the Claude account whose subscription should pay for the videos:
```
claude setup-token
```
It prints a long token (valid for 1 year). Save it as a secret named `CLAUDE_CODE_OAUTH_TOKEN`:
```
gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo sundar-prakash/sasuke-shorts
```
(paste the token when asked). If you change Claude accounts later, run both commands again.

### 2. YouTube
1. Go to console.cloud.google.com → create a project → **APIs & Services → Library** → enable **YouTube Data API v3** and **YouTube Analytics API**.
2. **OAuth consent screen**: External, add your Google account as a test user, then press **Publish app** so it is "In production" (in "Testing", Google expires the login after 7 days and uploads stop).
3. **Credentials → Create credentials → OAuth client ID → Desktop app** → download the JSON file.
4. On your computer, inside this repo:
   ```
   pip install -r requirements-publish.txt
   python .claude/skills/viral-shorts/scripts/publish.py setup-youtube --client-json ~/Downloads/client_secret_XXXX.json --repo sundar-prakash/sasuke-shorts
   ```
   A browser opens: pick the channel's Google account and allow. The script stores `YT_CLIENT_ID`, `YT_CLIENT_SECRET` and `YT_REFRESH_TOKEN` in GitHub for you, without printing them. Then delete the downloaded JSON file.
5. **Public uploads need Google's audit.** Until a new Google Cloud project passes the free YouTube API audit, YouTube forces API uploads to *private*. Apply at support.google.com/youtube/contact/yt_api_form (takes days to weeks). Until then, each day's Short lands as private and you press "Public" in YouTube Studio (one click).

### 3. Instagram
Instagram only allows API posting for a **professional (Business or Creator) account linked to a Facebook Page**.
1. In the Instagram app: Settings → Account type → switch to Professional. Link it to a Facebook Page (create one if needed).
2. Go to developers.facebook.com → **Create app** → use case "Other" → type **Business**. Add the products **Instagram** (API setup with Facebook Login) and **Facebook Login for Business**.
3. Open **Tools → Graph API Explorer**, pick your app, click **Generate Access Token**, and tick: `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`, `business_management`. Copy the token.
4. App settings → Basic: copy the **App ID** and **App Secret**. Then run:
   ```
   python .claude/skills/viral-shorts/scripts/publish.py setup-instagram --app-id APP_ID --app-secret APP_SECRET --token THE_TOKEN --repo sundar-prakash/sasuke-shorts
   ```
   It stores `IG_TOKEN` (a Page token that does not expire) and `IG_USER_ID` in GitHub.
5. Your app can stay in Development mode as long as you are its admin and only post to your own account.

### 4. Test it
- **Actions → Self-test → Run workflow**: voices and renders a sample video with no Claude and no keys. It checks the cloud studio and shows how many minutes a render takes. Download the result under Artifacts.
- **Actions → Daily Short → Run workflow**: a real run. Untick "Publish" for a dry run, or type a title to choose the topic.
After that it runs by itself every day. GitHub emails you if a run fails.

## Costs and limits (stays free)
| What | Budget |
|---|---|
| GitHub Actions minutes (private repo: 2,000 free a month) | daily ≈ 45–60 min × 30 + weekly ≈ 10 min × 4 ≈ 1,400–1,850 min. The Self-test tells you the real number. If it is too close, make the repo public (free unlimited minutes, faster machines; your keys stay secret) or change `fps` to 20 in `channel/channel.json`. |
| GitHub storage (500 MB free) | videos are kept 3 days (~25 MB each); caches are free up to 10 GB |
| Claude | 2 sessions a day (Opus for the creative part, Sonnet for QA) + 1 a week. Fits a Max plan comfortably; on Pro it may hit the 5-hour limit, so the run fails and the next day tries again. |
| Voice, music, sound effects | free: Kokoro voice runs on the GitHub machine, sound effects and music are generated by code |

## Everyday controls
- **Pick tomorrow's topic**: edit `title_ideas` in `channel/strategy.json` (the top ideas not yet made are used first), or run Daily Short by hand with a title.
- **Change voices, speed, loudness**: `channel/channel.json`.
- **Pause**: Actions → Daily Short → ⋯ → Disable workflow.
- **Change the time**: the `cron` line in `.github/workflows/daily.yml` (it is in UTC; IST = UTC + 5:30).
