# SEO upload pack (`DAY/upload_pack.json`)

Do the channel owner's SEO analysis below in your head (it is their standing brief), using `channel/channel.json` → `audience` and `niche`, and the spoken script (`segments.json` text). Then write only the JSON file; no separate report.

## The owner's brief (apply it to this video)
Act as an expert Instagram SEO strategist and content marketing specialist. Help Instagram and YouTube understand what this Reel is about, so the right audience discovers it.
1. **Video analysis**: main topic, primary subject or niche, target audience, the main value, important words and phrases spoken or shown.
2. **SEO keywords**: 1 primary keyword, 5 secondary keywords, 10 long-tail search phrases, 5 related search terms the audience might use. Base them on the actual video content; no irrelevant or merely popular keywords.
3. **Title**: SEO-friendly, includes the primary keyword naturally, clear and interesting, relevant, no keyword stuffing or clickbait.
4. **Caption**: starts with an attention-grabbing hook, has the primary keyword naturally in the opening lines, uses secondary keywords naturally, explains the value, includes a relevant CTA, conversational and easy to read, no unnatural repetition.
5. **Hashtags**: 3–5 highly relevant hashtags; no random or unrelated ones.
Prioritise relevance over quantity. Never invent keywords unrelated to the video. Never promise viral reach.

Extra rules for this channel: never spoil the twist or a new movie's ending; no profanity; nothing that uses another creator's brand; light emoji (≤ 3).

## Output schema (write exactly these keys)
```json
{
  "primary_keyword": "iron man survived endgame",
  "secondary_keywords": ["...", "...", "...", "...", "..."],
  "search_phrases": ["10 long-tail phrases"],
  "related_terms": ["5 terms"],
  "yt_title": "What If Iron Man Survived Endgame? #shorts",
  "yt_description": "Line 1: hook question with the primary keyword.\nLine 2: one-sentence premise, no spoiler.\nLine 3: Follow for a new animated what-if every day.\n\n#ironman #marvel #whatif",
  "yt_tags": ["specific phrases first", "then broader ones"],
  "ig_caption_full": "Hook line under 90 characters\n\n2-3 short lines: tease + value\nCTA line\n\n#tag1 #tag2 #tag3 #tag4",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"],
  "pinned_comment": "a question people want to answer",
  "thumb_time": 12.4
}
```
Limits: `yt_title` ≤ 100 characters (aim ≤ 70) and ends with ` #shorts`; `yt_tags` 10–18 tags, ≤ 450 characters in total; `ig_caption_full` ≤ 2,200 characters and ends with the 3–5 hashtags; `thumb_time` is the `thumbSpec.time` from scene.html (the Reel cover frame).
