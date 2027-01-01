# Weekly growth review

Goal: more followers and subscribers on YouTube Shorts and Instagram Reels. Every week, learn from the numbers, check what is trending, and hand next week's daily runs a sharper plan (`channel/strategy.json`, which the `make` phase reads).

## Inputs
- `channel/stats.json`: per video, YouTube (views, likes, comments, average view duration and percentage, shares, subscribers gained) and Instagram (views, reach, likes, comments, shares, saves, average watch time). Some numbers may be missing if a platform is not connected yet; say so and work with what exists.
- `channel/history.json` (titles, hooks, dates) and `channel/log/<date>/` (each video's script, plan, QA report and upload pack).
- Last week's `channel/strategy.json` and the latest report in `channel/reports/`.

## Steps
1. **Rank the categories and styles** (the experiment, categories.md): average retention, shares+saves, follows and views per `category`, per `style` and per `tone` (from history.json + stats.json). Then **rank the week's videos** by what matters for growth: average percentage viewed (retention) and shares/saves first, then subscribers or follows gained, then views. A video with fewer views but much higher retention is the better template.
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
  "title_ideas": [{"title": "≤ 60 chars", "angle": "one line: the one idea + why it will hook", "category": "number_mystery|versus|build_it|xray_inside|myth_test|why_daily|what_if|pop_parody|danger_science|unnoticed|true_story|fiction_story", "tone": "funny|eye_opening|dramatic|cozy"}],
  "category_weights": {"number_mystery": 0.2, "...": 0.1}
}
```
   Give 14 `title_ideas` (2 videos a day), none already in history.json, at least 3 riding a current trend. During the first two weeks (from `experiment_start`) keep `category_weights` empty so the categories.md rotation runs; after that give 70% of the weight to the top 3 categories and 30% to the rest.

Keep the whole review under ~15 minutes and a modest token budget: read only the files listed, and do not open videos or images.

## Posting times
Videos post at `channel/channel.json` → `post_times_ist` (slot A, slot B; now 12:30 and 19:30 IST: India lunch break and evening peak, which also land in the UK afternoon and US morning). Each week compare slot A vs slot B on first-48-hour views and retention. After 3 weeks, if one slot clearly wins, move the weaker slot by 1–2 hours towards a window the data favours (Shorts: 4–7 pm local; Reels: 7–9 pm local; weekends later) and write the new times into channel.json. Never post between 00:00 and 07:00 IST.

## Owner's format rule
The owner likes `build_it`: keep it in the mix and report how it does against the others, but let the numbers decide its share after the first two weeks.
