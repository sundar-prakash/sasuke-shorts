# Direction: the shot list (`prompt.md`)

`prompt.md` starts with these lines, exactly:
```
# Title: <punchy curiosity title, ≤ 60 chars>
**Category:** <number_mystery | versus | build_it | xray_inside | myth_test | why_daily | what_if | pop_parody | danger_science | unnoticed | true_story | fiction_story>
**Tone:** <funny | eye_opening | dramatic | cozy>
**Easter egg:** <custom_slug | start–end s | shot # | random topic-specific 2–3 s 2D Sasuke cameo description (story.md, Easter egg)>
**Style:** <real | toon>
**Premise:** <one sentence>
**Hook Claim:** <Step 0 hook claim, ≤ 15 words>
**One-line Why:** <Step 0 one-line why>
**Loop-closer:** <Step 0 last sentence>
**Mind-Flip Revelation:** <the fact the viewer learns>
**ThumbHook:** <2–4 ALL-CAPS WORDS: a question or shock the video answers, e.g. WOULD YOU RIDE THIS?; plus the highlight word and the cover moment (visual.md 6a)>
**World:** <the one connected world, e.g. "a cargo spaceship orbiting Earth + its Mission Control">
**Sets:** <6–10 named sets, comma separated>
**Cast:** <each character: role | shirt colour hex | hair/hat | outfit | name tag text>
```
Then a `## Shot Table` with **one row per shot: 25–35 rows for ~60 s**. Columns:

| # | t_start–t_end | set | shot type | camera move (from → to) | who + expression + gesture | what moves / prop action | readable world text | transition in | lighting_preset |

Write the table before the voice exists, with estimated times; after `studio.py voice`, re-time the shots against `voice_timings.json` inside scene.html (cuts land in pauses or on connector words), not by rewriting prompt.md.

Leave `readable world text` as `—` in most rows: only 4–8 rows in the whole table carry a short gag (≤ 4 words).

## Pacing
- Shot length 1.2–3.5 s. Hook shots (0–6 s) and twist shots are **1–2 s**. Mechanism close-ups may hold 3–4 s if the camera keeps moving.
- **Cut on the narration's connector words** ("But", "So", "That night") and on each new noun the narrator introduces. Never cut in the middle of a character's line.
- Never two consecutive shots with the same set **and** the same angle. Alternate wide, medium, close.
- What is on screen matches what is being said at that second. If the narrator says "Above him, the monitor flashes red", both him and the monitor are in frame.

## Shot types
1. **Hero medium**: 1–3 characters waist-up to full body, slight low angle, facing camera (3/4 at most), detailed background.
2. **Establishing aerial or exterior**: high angle (25–60° down) over the whole world. Slow crane or orbit (≤ 30°).
3. **Screen or monitor insert**: a wall screen, phone or scoreboard with one big animated word, number or icon. Often **pull back out of the screen** into the room.
4. **Macro prop close-up**: a bolt, lever, nozzle, spike tip. Slow push-in, sparkles or glints.
5. **Interior POV / over-the-shoulder**: behind the wheel, a cockpit window, through office blinds. The POV must be physically possible.
6. **Reaction punch-in**: a fast 1 s push onto a face for an expression snap (eye roll, shock, sweat drop).
7. **Crowd or group**: 5–30 stick-people, each a little different.

## Transitions
`cut` (default, most cuts) · `whip` (fast pan blur, "meanwhile") · `push_through` (fly through a window or porthole into the next set) · `pull_out_of_screen` (start full-screen on a monitor, pull back to the room) · `match` (same shape in the next set) · `dissolve` (0.4 s, only for time jumps) · `flash` (white pop for an impact).

## Lighting presets (one per row)
`day_city`, `office`, `night_street`, `car_day`, `car_night`, `spacecraft`, `mission_control`, `deep_space`, `kitchen_day`, `kitchen_night`, `bedroom_night`. A mood shift (day → night) happens at beat 4. Keep lighting continuous inside one location: do not change preset between two shots of the same room unless the story changes it (an alarm goes off).
