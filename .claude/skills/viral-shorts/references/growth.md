# Weekly growth review

Goal: more followers and subscribers on YouTube Shorts and Instagram Reels. Every week, learn from the numbers, check what is trending, and hand next week's daily runs a sharper plan (`channel/strategy.json`, which the `make` phase reads).

## Inputs
- `channel/stats.json`: per video, YouTube (views, likes, comments, average view duration and percentage, shares, subscribers gained) and Instagram (views, reach, likes, comments, shares, saves, average watch time). Some numbers may be missing if a platform is not connected yet; say so and work with what exists.
- `channel/history.json` (titles, hooks, dates) and `channel/log/<date>/` (each video's script, plan, QA report and upload pack).
- Last week's `channel/strategy.json` and the latest report in `channel/reports/`.

## Steps
1. **Rank the week's videos** by what matters for growth: average percentage viewed (retention) and shares/saves first, then subscribers or follows gained, then views. A video with fewer views but much higher retention is the better template.
2. **Explain winners and losers** from their actual scripts: the hook's first sentence, the topic's pull (trend or evergreen), clarity (one idea or too many), pacing, title and cover. Be specific: quote the hook line.
3. **Research trends** with web search (3–6 searches, no more): what's trending this week in anime, superhero movies, games, viral science, and holidays/events in the next 7–10 days; which Shorts/Reels formats are getting shares. Only keep trends this channel can tell as a 60 s stick-figure what-if or explainer, without spoilers.
4. **Write the report** `channel/reports/<YYYY>-W<ww>.md` (ISO week), short and plain:
   - Scoreboard table (video, YT views, IG views, retention, shares/saves, follows).
   - What worked (3 bullets, with evidence) and what went wrong (3 bullets, with evidence).
   - How to fix it next week (concrete rules).
   - Trends to ride, with a one-line angle each.
5. **Write `channel/strategy.json`** (replace it), in this format:
```json
{
  "week": "2027-W01",
  "do": ["concrete rules the scripts must follow next week"],
  "avoid": ["concrete things to stop, including topics not to repeat"],
  "hook_patterns": ["5 fill-in-the-blank hook patterns that fit the winners"],
  "topic_themes": ["4-6 themes worth riding next week"],
  "title_ideas": [{"title": "≤ 60 chars", "angle": "one line: the one idea + why it will hook", "category": "build_it|how_it_works|explanation|real_story|fictional_story|comedy_skit|anime_parody|series_parody"}]
}
```
   Give 7–10 `title_ideas`, none already in history.json, at least 3 riding a current trend.

Keep the whole review under ~15 minutes and a modest token budget: read only the files listed, and do not open videos or images.

## Owner's format rule
Keep `channel/channel.json` → `format_mix` (the owner's choice): every `strategy.json` must contain at least that many `build_it` title ideas per 7 (see build-it.md for good topics). Report how `build_it` videos perform against the others in the weekly report, but never drop the format on your own.
