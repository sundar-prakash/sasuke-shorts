---
name: viral-shorts
description: Makes one finished, publish-ready 60-second animated YouTube Short / Instagram Reel for the sasuke.explores channel: picks a fresh viral title, writes a hook-first story script, voices it, codes the 3D scene (realistic explainer or stick-figure comedy), checks every frame once, and writes the SEO upload pack. Use this skill whenever the task is to make, script, animate, render, QA or package a Short, Reel or daily video for the channel, run the daily video job, or plan the weekly growth review, even if the request only says "make today's video" or "run phase make/qa".
---

# viral-shorts

One run = one video in a run folder `DAY` (for example `runs/2027-01-02`). Runs are **unattended**: nobody will answer questions or approve anything. Make every decision yourself, never stop to ask, and finish the phase you were given.

The job is followed by humans in a hurry: a viewer decides in 1–2 seconds whether to keep watching. Every choice below serves three things, in this order: **a hook that stops the scroll, a story a 12-year-old follows on the first listen, and frames that look expensive.**

Tools live in `.claude/skills/viral-shorts/scripts/` (call it `$S`). Run them with `python $S/studio.py <cmd> DAY` and always pass a Bash timeout of 600000 ms (voice and sheets can take a few minutes on a CI runner). Every tool prints one JSON line: read it.

Channel state lives in `channel/`: `channel.json` (voices, audience, niche), `strategy.json` (this week's plan from the weekly review), `history.json` (every past video; never repeat a topic).

## Phase `make` (story → voice → scene)

1. **Pick the category, then the title.** Read `references/categories.md` and `references/reference-style.md` (the owner's reference videos: the quality bar). If the prompt gives a category or title, use it. Otherwise read `channel/strategy.json` and the last 30 entries of `channel/history.json`: follow the categories.md schedule (first two weeks) or `strategy.json` → `category_weights` (later), and the slot (A/B) in the prompt. Then pick a fresh topic for that category (strategy `title_ideas`, the categories.md topic bank, or your own; never one in history), **check it is not already done** with `python $S/studio.py topic …` plus a web search (categories.md rules), and write a title following `references/hooks-and-titles.md`.
2. **Write the story.** Category shapes are in categories.md; `build_it` also reads `references/build-it.md`, the toon categories (`what_if`, `pop_parody`) use the 7 beats in `references/story.md`. Everyone reads story.md's writing rules and reference-style.md's "Writing" section: hook with a daily-life contradiction in 3 s, show a test, an everyday analogy, recap with numbers, a side-taking ending question. Write `DAY/prompt.md` (header + shot table, format in `references/direction.md`), `DAY/script.md`, `DAY/segments.json`, `DAY/sfx.json`. Put `**Category:**` and `**Style:** real | toon` lines in the prompt.md header.
3. **Voice it:** `python $S/studio.py voice DAY`. If `duration_ok` is false, shorten or lengthen the script once (cut or add whole sentences in the explanation beat) and run it again. After that the script is **locked**: do not rewrite it again.
4. **Code the scene** following `references/visual.md` (read it fully, especially 0b: real sky, photo textures, scanned props, hands on props, 0c: the explainer toolkit for the `real` style, and 6c: the mandatory 2–3 s **2D Sasuke** cameo easter egg). Read `references/example_build_site.html` fully (the approved look). Then study `references/example_scene.html` for characters and shot-direction patterns, a complete scene that rendered well: read lines 1–520 (helpers, characters with costume add-ons, the first set) and lines 1190–1420 (the shot list, director and update loop with poses, expressions and set switching), and grep it for anything else you need. Before writing `DAY/scene.html`, read the last 15 `easter_egg` values in `channel/history.json` and **invent a brand-new, random, unpredictable, topic-specific 2–3 s 2D Sasuke cameo** tied directly to this video's title, topic, and set (using `createSasuke()` with custom choreography—do NOT just repeat or cycle through the 12 `createCameo()` presets). Write `DAY/scene.html` in one go.
5. **Run `python $S/studio.py check DAY`** and fix every error it reports until it prints `"ok": true`. This is compiling, not QA: no screenshots and no rounds of polish.
6. Before you finish, read the **preflight checklist** in `references/visual.md` against your own code (not against renders) and fix anything that fails. Doing it right here is what makes QA a formality.

## Phase `qa` (one honest look, one fix, done)

Follow `references/qa.md` exactly. In short:
1. `python $S/studio.py sheets DAY`: about 20 contact sheets at 3 frames per second, each tile labelled with its second.
2. Look at every sheet once. Write `DAY/qa_report.md` with each problem, the second(s) where it appears and the fix.
3. If there are high or medium problems, fix them in `scene.html` in one pass, run `check`, then `sheets DAY --times <flagged seconds>` and look once more. Never start a third round: anything left goes in the report as "known".
4. Write `DAY/upload_pack.json`: run the owner's full SEO brief in `references/seo.md` (all six steps, verbatim, with the real script) and store every step's result in the pack.

The workflow renders, publishes and logs the video after this phase. Do not render the full video yourself.

## Phase `weekly` (growth review)

Follow `references/growth.md`: read `channel/stats.json`, `channel/history.json` and `channel/log/`, research what is trending, and then write `channel/reports/<YYYY>-W<ww>.md` and a new `channel/strategy.json`.

## Rules that always apply

- **Every video ends with the channel outro**: "Like, … follow, … and subscribe for more!" as three slow segments right after the loop-closer, with the character waving and the LIKE · FOLLOW · SUBSCRIBE @sasuke.explores end card (hooks-and-titles.md and visual.md 6b).
- **Every video hides one random, topic-specific 2–3 s 2D Sasuke cameo** (visual.md 6c & story.md Easter egg): our fast-rendering 2D spiky-hair navy/white Sasuke mascot (`createSasuke()` in `engine.js`), doing a **fresh, unpredictable, funny, non-disturbing** slapstick gag inspired by *this* video's title, topic, and set—never a repeating pattern, never restricted to the 12 presets, random timing/position (after the first 3 s, never covering key parts/numbers).
- **Original work only.** Stick-figure versions of famous characters are fine (a look-alike in the right colours, named by role in the visuals). Never use official art, logos, footage, music or exact designs.
- **Real-life logic and safety**: every beat must make sense and be safe in the real world (story.md).
- **No profanity, gore or slurs.** Do not spoil a new movie's ending in the title or the first 3 seconds.
- **Use tokens sparingly.** Read a reference once, write each file once, and edit with targeted replacements rather than rewriting whole files. Never paste voice timings or captions into scene.html: it loads them with `fetch` (see visual.md).
- If a tool fails for a reason outside your control (no network, Chrome crash), retry once, then write what happened to `DAY/errors.md` and finish the phase.
