# QA: one honest look, one fix, done

QA is a **failsafe**, not a second chance at making the video. If the `make` phase did its job, most frames are already right and QA only catches a few broken seconds. So: look once, carefully, fix once, confirm once.

## 1. Make the contact sheets
`python $S/studio.py sheets DAY` (timeout 600000). It returns a list of sheets with the time range of each. Each sheet is a 3×3 grid read left-to-right, top-to-bottom; every tile has its second printed in yellow in the top-left corner. Three tiles cover one second.

## 2. Look at every sheet once
Open each sheet with the Read tool. For each tile, check:
- **Characters**: present where the story needs them, whole (not cut in half or sunk into the floor), facing the camera, not seen from behind, correct costume for that moment, expression fits the line, never two copies of the same character.
- **Objects and sets**: the right set for the narration at that second, nothing floating, no giant prop blocking the camera, no camera inside a wall or looking at the back of a set, no empty void or flat grey ground, no z-fighting flicker.
- **Background**: dense and layered, not blank.
- **Lights and shadows**: readable faces, not muddy or black, not blown out white; night scenes still have warm practicals.
- **Text and captions**: captions readable and not over a face; at most one readable sign; nothing mid-air.
- **Hands and props**: every held prop is in the character's hands (no floating shovel or can); bodies are solid, nothing shows through a character.
- **Real-life logic**: nothing unsafe or impossible shown as normal (story.md, Real-life logic). A logic break that the picture alone can fix is high.
- **Outro**: the last 2–3 s show the LIKE · FOLLOW · SUBSCRIBE @sasuke.explores end card, readable and inside the safe area; missing = high.
- **Story sync**: compare with `voice_timings.json`; what is on screen matches what is said at that second.
- **Easter egg**: the **2D Sasuke** cameo from the `**Easter egg:**` line is on screen for **2–3 s** (at a random shot after t = 3 s), feels **topic-related & fresh** (not just a recycled preset or repeating the last 15 videos' gags/timing pattern), is clearly visible and whole in frame, funny and non-disturbing, and never covers a key part, number, or caption (**missing = high**, clipped/tiny/hard to spot/off-topic repeat = **medium**).
- **Brightness and wind**: no grey, muddy or hazy frames; wind lines thin and see-through, never hiding the machine (medium).
- **Relevance**: every object, texture, sky and label on screen belongs to the topic and the line being said (a kitchen for a kettle, not a random city; a real-looking part, not a shape that means nothing). Anything that doesn't fit is removed, not kept as decoration: an empty but clean background beats a wrong one. Irrelevant = high.

## 2b. Look at the cover once
`python $S/studio.py thumb DAY` (seconds), then open `DAY/thumbnail.jpg`. It must make a stranger tap: a big, readable 2–4 word hook, a character face fully visible and big with a strong expression, the funny or dangerous thing clearly visible (circled or arrowed), no face under the words or cut by the zoom. If not, fix `thumbSpec` (visual.md 6a) in the same fix pass and make it again. A covered or cut face, or unreadable words, counts as **high**.

Severity:
- **high**: breaks the video for a viewer: black/blank/void frames, a missing or wrong main character, the camera inside geometry, a frame that contradicts the narration, a character from behind, a face under the captions for more than a second.
- **medium**: clearly visible but the video survives: a character cut off at the edge, a prop clipping through a body, a floating object, a muddy dark shot, a wrong costume for under a second.
- **low**: polish (slightly sparse background, a tiny clip). Record it, do not fix it.

Judge proportionately. If 90% or more of the tiles have no high or medium issue, the video passes; fix only the listed seconds. Do not redesign shots that work.

## 3. Write `DAY/qa_report.md`
```
# QA report: <title>
Sheets: <n> · Frames: <n> · Clean frames: <n> (<pct>%) · Verdict: PASS | FIX
| Second(s) | Severity | What is wrong | Fix |
| 12.15–12.82 | high | camera inside the kitchen wall, only a beige plane visible | move shot 7 camera from z 6.2 to 4.8 inside the room |
...
## Known (not fixed)
- <low items, and anything left after the recheck>
```

## 4. Fix once, confirm once
- Fix every high and medium item in `scene.html` with targeted edits (shot camera positions, visibility, poses, timings). Do not rewrite the file.
- `python $S/studio.py check DAY` must print `"ok": true`.
- `python $S/studio.py sheets DAY --times <comma list of the flagged seconds>` renders only those seconds (±⅓ s) as `recheck_NN.jpg`. Look at them once. Add a `## Recheck` section to the report with what is now fixed.
- **No third round.** Anything still wrong goes under "Known". The video ships.
