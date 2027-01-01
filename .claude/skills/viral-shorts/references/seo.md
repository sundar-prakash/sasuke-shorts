# SEO upload pack (`DAY/upload_pack.json`)

Run the channel owner's SEO brief below **in full, every step**, for this video. Fill its three blanks from the files:
- target audience → `channel/channel.json` → `audience`
- content niche → `channel/channel.json` → `niche` (plus this video's format: build_it / what-if / science)
- video script → the spoken text of `DAY/segments.json` (all segments, in order), plus the words shown on screen (signs, labels, end card) in `scene.html`

Write the result of every step into `DAY/upload_pack.json` (schema below): step 1 goes in `analysis`, step 2 in the keyword keys, step 3 in `title_options` (all five) and the chosen `yt_title`, step 4 in `ig_caption_full` (and the YouTube description from the same thinking), step 5 in `hashtags`. No separate report.

## The owner's brief (verbatim; do not shorten it)
> Act as an expert Instagram SEO strategist and content marketing specialist. I am pasting the script of my Instagram Reel below. Analyse the script carefully and help me optimise it for Instagram search and discoverability.
>
> MY OBJECTIVE: I want Instagram to better understand what my Reel is about and help the right audience discover my content.
>
> STEP 1 – VIDEO ANALYSIS. Identify:
> - Main topic of the video.
> - Primary subject or niche.
> - Target audience.
> - Main problem or value addressed.
> - Important words, phrases and concepts spoken or shown in the video.
>
> STEP 2 – SEO KEYWORDS. Generate:
> - 1 primary keyword.
> - 5 secondary keywords.
> - 10 relevant long-tail search phrases.
> - 5 related search terms that my target audience might use.
> Choose keywords based on the actual video content. Avoid irrelevant or unnecessarily popular keywords.
>
> STEP 3 – INSTAGRAM REEL TITLE. Create 5 SEO-friendly Reel titles. Requirements:
> - Include the primary keyword naturally.
> - Make the title clear and interesting.
> - Keep it relevant to the video's actual topic.
> - Avoid keyword stuffing and clickbait.
>
> STEP 4 – INSTAGRAM CAPTION. Write an engaging, SEO-friendly Instagram caption. Requirements:
> - Start with an attention-grabbing hook.
> - Include the primary keyword naturally in the opening lines.
> - Use relevant secondary keywords naturally.
> - Explain the value of the video.
> - Include a relevant CTA.
> - Make it conversational and easy to read.
> - Avoid repeating keywords unnaturally.
>
> STEP 5 – HASHTAGS. Suggest 3–5 highly relevant hashtags based on the topic and audience. Do not add random or unrelated hashtags.
>
> STEP 6 – FINAL SEO PACKAGE. Present the final result in this format: 1. Primary keyword 2. Secondary keywords 3. Search phrases 4. Recommended Reel title 5. Ready-to-copy Instagram caption 6. Relevant hashtags
>
> IMPORTANT:
> - Prioritise relevance over keyword quantity.
> - Do not invent keywords unrelated to the video.
> - Do not guarantee viral reach or rankings.
> - Make all recommendations specific to this Reel.
>
> My target audience is: [audience]  My content niche is: [niche]  My video script: [script]

How the brief maps onto both platforms:
- The **recommended Reel title** (one of the five) is the YouTube title (`yt_title` + ` #shorts`) and also the **first line of the Instagram caption** (Instagram has no title box; its first line is what search and viewers read).
- Pick the title a viewer would actually type or tap: plain words, the primary keyword near the start.
- Keywords come from what is **said or shown** in this video. A word nobody hears or sees in the Reel does not go in.

## Reach rules (on top of the brief: the owner found the first packs "too simple to reach a wider audience")
1. **Both names, every time.** The audience is in India and worldwide. Use the Indian and the global word for the thing in the keywords, tags, description and caption: lift + elevator, petrol bunk + gas station + petrol pump, flyover + overpass, mobile + phone, torch + flashlight. The **primary keyword uses the name most people search worldwide** ("how an elevator works"); the other name goes in the title options, secondary keywords and the first caption lines.
2. **Questions people really type.** `search_phrases` are the questions viewers ask Google/YouTube ("why do lifts have two doors", "what happens if an elevator cable snaps"); each hidden detail in the video should match at least one.
3. **Title = search + curiosity.** Search words first, then a twist: "How Does an Elevator Work? (The Hidden Block)". ≤ 60 visible characters before ` #shorts`. All five options must be different angles (search, curiosity, safety/fear, "you never noticed", challenge).
4. **YouTube description (5–8 lines, ≤ 1,000 characters):** line 1 hook question with the primary keyword; lines 2–3 what we build and the hidden details, naturally using 3+ secondary keywords and both names; a line "You'll learn: <3 short items>"; a comment question; "Follow @sasuke.explores for a new \"let's build it\" every day."; then 3–5 hashtags (YouTube shows the first three above the title).
5. **Tags:** 15–25, ≤ 480 characters in total: exact search phrases first, then both regional names, then topic, then format ("lets build it", "how things work", "3d animation").
6. **Instagram caption:** the first 125 characters show before "more", so the title/hook and the primary keyword go there. Then 3–6 short lines with the hidden details (keywords natural, both names), a **save** prompt ("Save this for your next lift ride"), a **share** prompt ("Send this to the friend who…"), a comment question, then the hashtags. Saves and shares are what push a Reel to new people.
7. **Hashtags: exactly 5** (Instagram's limit), each with a job: 1 broad niche (#howthingswork), 2 topic (#elevator #lift), 1 field (#engineering / #science), 1 discovery (#didyouknow or #sciencefacts). No #fyp, #viral, #reels or other empty tags.
8. **Category:** `yt_category_id` "28" (Science & Technology) for build_it and science, "27" (Education) for pure explainers, "24" (Entertainment) for what-if and parody stories.
9. **Translations (`localizations`):** the YouTube title and a 2–3 line description in **every big viewer language**: Hindi (hi), Tamil (ta), Telugu (te), Kannada (kn), Malayalam (ml), Bengali (bn), Marathi (mr), Gujarati (gu), Punjabi (pa), Urdu (ur), Spanish (es), Portuguese (pt), French (fr), German (de), Russian (ru), Arabic (ar), Indonesian (id), Turkish (tr), Vietnamese (vi), Thai (th), Filipino (fil), Japanese (ja), Korean (ko) — 23 in all, written the way a native speaker would search (keep brand and object names people search in English, e.g. "ATM", "Bullet"). Titles ≤ 100 characters and end with ` #shorts`. YouTube shows them to viewers in those languages and indexes them for search; captions and their auto-translation come from YouTube automatically.
10. **Pinned comment:** a question with easy answers that also asks what to build next (comments feed the next topics).

Extra rules for this channel: never spoil the twist or a new movie's ending; no profanity; nothing that uses another creator's brand; light emoji (≤ 3).

## Output schema (write exactly these keys)
```json
{
  "analysis": {
    "main_topic": "what happens to the petrol from the underground tank to your car",
    "niche": "how-things-work explainer (build it step by step)",
    "audience": "curious 13-30 year-olds who pass a petrol bunk every day",
    "value": "the hidden safety parts nobody notices: double tank, vent net, auto-stop nozzle, breakaway hose",
    "key_terms": ["petrol bunk", "underground tank", "vent pipe", "nozzle click", "breakaway hose"]
  },
  "primary_keyword": "iron man survived endgame",
  "secondary_keywords": ["...", "...", "...", "...", "..."],
  "search_phrases": ["10 long-tail phrases"],
  "related_terms": ["5 terms"],
  "title_options": ["5 titles from step 3, best first"],
  "yt_title": "What If Iron Man Survived Endgame? #shorts",
  "yt_description": "Line 1: hook question with the primary keyword.\nLine 2: one-sentence premise, no spoiler.\nLine 3: Follow for a new animated what-if every day.\n\n#ironman #marvel #whatif",
  "yt_tags": ["specific phrases first", "then broader ones"],
  "ig_caption_full": "Recommended title / hook line under 90 characters\n\n2-3 short lines: tease + value\nCTA line\n\n#tag1 #tag2 #tag3 #tag4",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"],
  "yt_category_id": "28",
  "localizations": {
    "hi": {"title": "Hindi title (natural, not word-for-word) #shorts", "description": "2-3 line Hindi description + the same hashtags"},
    "ta": {"title": "...", "description": "..."}, "te": {"title": "...", "description": "..."},
    "es": {"title": "...", "description": "..."}, "pt": {"title": "...", "description": "..."},
    "id": {"title": "...", "description": "..."}, "ar": {"title": "...", "description": "..."},
    "kn": {}, "ml": {}, "bn": {}, "mr": {}, "gu": {}, "pa": {}, "ur": {}, "fr": {}, "de": {}, "ru": {},
    "tr": {}, "vi": {}, "th": {}, "fil": {}, "ja": {}, "ko": {}
  },   // every language gets the same {title, description} shape; `finish` flags fewer than 20
  "ig_audio_name": "short name for the Reel's original sound (e.g. 'Why hybrids get 9 km more')",
  "pinned_comment": "a question people want to answer",
  "thumb_time": 12.4
}
```
Counts are checked by `finish`: `secondary_keywords` 5, `search_phrases` 10, `related_terms` 5, `title_options` 5, `hashtags` 5, `yt_tags` 15–25.
Limits: `yt_title` ≤ 100 characters (aim ≤ 70) and ends with ` #shorts`; `yt_tags` 15–25 tags, ≤ 480 characters in total; `ig_caption_full` ≤ 2,200 characters and ends with the 5 hashtags; `thumb_time` is the `thumbSpec.time` from scene.html (the Reel cover frame).
