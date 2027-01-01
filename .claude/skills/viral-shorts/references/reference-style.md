# The reference videos (what "good" looks like for this channel)

The owner's two reference Reels (Tamil, `REFERENCES/` in the repo; ~1M views each while our first videos got ~1K):
1. **Hybrid car**: "Same car. Same 1 litre. This one does 10.8 km, this one 20.3 km. Where does the extra 9 km come from?" (59 s)
2. **Bullet vs sports bike**: "When a lorry passes, which bike wobbles? Why?" (2 min 23 s, a build-and-test story ending in a wind tunnel)

Study these rules before writing. Our old videos lost because the writing was a joke premise with talking over the picture; these win because every second **shows** a surprising, checkable fact about something the viewer uses daily.

## Writing (what makes people stay)
1. **Hook = a contradiction with numbers from daily life, in the first 3 seconds.** "Same car, same 1 litre: 10.8 km vs 20.3 km." "Push a door and a foam sheet at the same speed: which goes further?" The viewer must feel "wait, why?" before second 3. No setup, no greeting, no joke first.
2. **One question, answered step by step.** Each step is one short sentence + one picture that proves it. Nothing off-topic.
3. **Show a test, don't just tell.** Put two things side by side and do the same thing to both (push them, drive them, heat them). The result on screen is the explanation.
4. **Everyday analogy for the hard idea.** "Air pushes like water." "Shaped like a fish." "A lunchbox in a lunchbox."
5. **Build, test, new problem, fix** (the bike video is a build_it story): change one thing, test it, a new problem appears ("Oh no, the front lifts!"), fix it, name the real part ("This is a winglet").
6. **Recap with the numbers** in one or two lines at the end: "Traffic jam? Engine off. Braking power reused. That's the extra 9 km."
7. **An honest trade-off** makes it trustworthy: "But a hybrid costs more to buy."
8. **End with a side-taking question tied to the viewer's life**, not a generic CTA: "Which team are you: heavy Bullet or shaped sports bike?" "Is your daily road a traffic jam or a highway?" Then the short outro.
9. **Local and real.** Indian roads, a Bullet, a lorry, palm trees, TN number plate, rupees, kilometres. Real brands only as generic look-alikes; numbers from a real test, with a tiny source line on screen ("City test, 1 litre: Autocar India").
10. Short, spoken sentences a 10-year-old follows. One new word per step at most, and it is named on screen.

## Look (what makes it feel expensive)
- **Real objects are the characters.** Cars, bikes, engines, doors, fans: realistic, textured, lit by a real sky. People, if any, are background or hands. (Stick figures are for the comedy categories only.)
- **Explainer overlays every few seconds** (engine.js "Explainer toolkit"):
  - glowing comparison lanes with **counting numbers** (`glowPath` + `drawStat`), a result badge ("+9.5 km", "OFF!") (`drawBadge`);
  - **X-ray** the outer shell to show the parts inside (`xray`), parts labelled with a **callout** ("Battery / never needs a plug") (`drawCallout`);
  - **energy or fluid flow** as moving glowing dashes along a path (`glowPath`);
  - **air flow** as white streamlines that bend around the object (`flowLines`);
  - **gauges** for force, speed or pressure (`drawGauge`).
- **Sentence captions**, 1–2 lines, bold white with the key words in orange/green (`sentenceCaptions(VOICE_SEGMENTS, { highlight: [...] })`), centre-low. Comedy categories may keep the 1–2 word pop captions.
- A new shot every ~2 s; macro close-ups of the moving part (piston, wheel, battery) between wide shots; a fast camera move into the cut-away.
- Colour code that stays the same all video: orange = the old/normal one, green = the clever one.

## Pace
- 55–65 s is the default; a build-and-test story may run to 90 s if every step is a new test (the bike video holds 2+ minutes).
- About 3 words a second, a cut every ~2 s, no shot longer than 4 s.
