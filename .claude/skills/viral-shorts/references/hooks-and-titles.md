# Hooks and titles: winning the first 2 seconds

On Shorts and Reels the algorithm tests every video on a small audience first. What decides whether it spreads is **how many people keep watching past the first 2–3 seconds, how much of the video they watch (replays count) and whether they share or follow**. A title and a hook are one promise: the title makes them tap, and the first spoken line must pay that promise instantly.

## Picking the title

Score candidates quickly against this list and pick the best one:
1. **A famous thing plus an impossible twist.** A character, game, show or everyday object the audience already knows, colliding with a question they never thought to ask: "What If Doctor Doom Ran Your School?", "What If Real Life Had GTA 6 Physics?", "Why You Can Never Kill a Cockroach".
2. **Rides something people care about this week** (from `strategy.json` → `topic_themes`, or a new trailer, a game launch, a season premiere, a holiday). Around 3 of 7 videos a week should ride a trend; the rest are evergreen curiosities.
3. **The answer is one simple, true mechanism or one satisfying twist** a 12-year-old gets in one sentence. If the payoff needs lore or two ideas, drop the title.
4. **Visual potential:** can it be shown as a busy, funny stick-figure world with 6–10 sets? Abstract topics (taxes, algorithms) are hard to animate; prefer physical situations.
5. **Not in history.json** (same topic with a new angle counts as a repeat, unless the strategy asks for a part 2).

Title rules: ≤ 60 characters, plain words, curiosity first, the famous name early, no clickbait lies, no spoiler of a new release, no ALL CAPS words except one if needed.

Patterns that work for this channel (rotate them; do not use the same one twice in a row):
- What if [famous character] [did an everyday job / lived in an everyday place]?
- What if [video-game / anime rule] worked in real life?
- Why [everyday thing] actually [surprising fact]
- [Famous power] vs [boring everyday thing], and the boring thing wins
- What happens if you [do an extreme everyday thing]?
- The [hero / villain] nobody noticed

## The spoken hook (first sentence, 0–3 s)

- **Say the claim, not a setup.** The first words are the weird consequence: "If you flush the toilet on a spaceship, you'll never make it back to Earth." Never "Hey guys", "Today we...", "Did you know..." or a slow scene-setter.
- **≤ 15 words, concrete nouns, the famous name in it** ("What if Iron Man survived Endgame? He just let the world think he was dead.").
- **Open a loop the viewer needs closed**: the hook raises a "how?" that is only answered near the end (around 33 s). The last line of the video answers it with the hook's key noun, so the end flows back into the start and people rewatch.
- **Picture matches the words in the first frame.** The first shot shows the hook's subject already in action (the famous look-alike, the toilet, the car), the camera moving, no title card.

## Retention moves inside the video

- A new shot about every 2 seconds; something changes on screen at least every second (a gesture, an expression, a prop moving).
- A pattern interrupt around 25–33 s: the strange consequence happens on screen before it is explained.
- The narrator asks the viewer's own question out loud just before the explanation ("But how do you get lost from one flush?").
- End on the loop-closer line, then the short channel outro (below). Keep the outro under 3 s so the video still ends while the viewer is satisfied.

## Channel outro (every video, the owner's rule)

Every video ends right after the loop-closer with the outro, spoken slowly and clearly as **three separate segments** in segments.json (one fast sentence slurs into "likfollow"; the owner approved this version):
```json
{"speaker":"narrator","voice":"narrator","text":"Like,","pause_ms":160,"speed":0.95},
{"speaker":"narrator","voice":"narrator","text":"follow,","pause_ms":160,"speed":0.95},
{"speaker":"narrator","voice":"narrator","text":"and subscribe for more!","pause_ms":300,"speed":1.0}
```
On screen at the same moment: the main character waves or points at the viewer, and a clear end card reads LIKE · FOLLOW · SUBSCRIBE with @sasuke.explores (see visual.md, end card).

## Follow and share triggers (optional, at most one per video, before the outro)

- `clean_payoff` (default): no extra CTA. The loop-closer and the outro do the work.
- `open_question`: one short, specific question that people want to answer in comments ("Would you drive with the spike?").
- `meaningful_cta`: a line earned by the story ("Send this to the friend who never sleeps.").
Do not add any other "like/subscribe" lines inside the story: the outro is the only one.
