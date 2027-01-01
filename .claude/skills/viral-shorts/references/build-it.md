# Format: "Let's build it" (category `build_it`)

**The proven shape** (the "You Made It" style: "How a crate becomes a plane" 14M views, "How a cave becomes a home" 26M, "How a jungle hole becomes the Cu Chi Tunnels" 38M): **start with something small that everybody knows, and end with something huge.** Something goes wrong, you add one real part to fix it, then something else goes wrong… The viewer has to see how it ends. Every "But" is a new problem, every "So" is the answer, and the next problem is already waiting: very hard to swipe away.

Use this file **instead of the 7 beats in story.md** for `build_it`. story.md's writing-for-the-ear rules and output files still apply.

## 1. The idea gate (do this BEFORE writing; most failures are the topic, not the animation)
Write 10 ideas as "**small everyday thing → huge famous thing**" (tea kettle → steam train, crate → plane, cave → home). Rank them, then check the best one:
1. **Small → huge.** The start is something a child has at home (kettle, bottle, kite, candle, bicycle, paper boat, torch, balloon, straw, umbrella); the end is big, famous and impressive (steam train, jet plane, lighthouse, submarine, skyscraper, rocket, dam, cruise ship, metro, wind turbine). Not the same thing made "better" (a basket → a lift is weak: it is already a lift).
2. **You can see the parts.** Every fix is a visible, physical part you can model in 3D.
3. **Something moves.** Steam pushes, wheels spin, water flows, wings lift. A machine that does nothing visible is out.
4. **A stranger would care.** The end is something people already wonder about.
5. **Not already done.** Run `python $S/studio.py topic "<start>" "<end>"` and also a web search (`youtube shorts "<start>" "<end>"`). If 3 or more Shorts already tell the same start → end, **drop it** and take the next idea. Never reuse a known hit (kettle → steam train, crate → plane, cave → home, jungle hole → tunnels, bucket → elevator, hole → petrol bunk, basket → lift). Same shape, your own object.
Write the 10 ideas, the checks and the search result for the chosen one at the top of `DAY/script.md`.

## 2. Facts first
List every part you will add, **how it really works, and a source URL** (use web search) in `DAY/facts.md`. Every fix must be the real engineering answer (a slide valve, a crank, fire tubes, flanged wheels), in the real order an engineer would hit the problems. If the comments can prove it wrong, it is wrong.

## 3. The script (45 s, about 110–130 words)
```
If you <do the small thing>, you get <result>, but <problem>.
So you <add real part> <what it does>. But <new problem you can SEE>.
So you <add real part>. But <new problem>.
… (6–7 fixes in total) …
Congratulations, you've built a <huge thing>.
```
Example (do not reuse this topic): "If you boil a kettle, you get escaping steam, but all that steam escapes into the air without pushing anything. So you trap it in a cylinder to push a piston rod. But once the piston hits the end, it stops dead. So you add a sliding valve to push steam from both ends. But pushing back and forth still moves nothing forward. So you link that rod to a cranked wheel that spins. But one flame cannot boil enough water fast enough. So you thread hot fire tubes straight through the water tank. But smooth wheels still slip sideways off rough dirt ground. So you lock flanged steel wheels onto twin iron rails. Congratulations, you've built a steam train."
- **Every sentence is a "But" (problem) or a "So" (fix).** No asides, no jokes in the narration, no "ever noticed", no recap.
- **Each problem is something the eye can see** (it stops dead, it slips, it leaks, it tips over, it overheats).
- Each fix names the real part in plain words ("a sliding valve", "fire tubes"): that is what the viewer learns.
- Simple words; a 12-year-old follows every sentence on the first listen.
- After "Congratulations, you've built a ___." add only the short outro ("Like," / "follow," / "and subscribe for more!").
- Title: "How a <Start> Becomes a <End>" or "<Start> to <End>, One Part at a Time" (≤ 60 characters).

## 4. The shot plan (readable with the sound off)
For every sentence write: what moves, which part is new, what the camera does.
- **Problem = visible failure**: the part shakes and flashes red, stops dead, slips off, steam leaks, it overheats (red glow). Hold it ~1 s.
- **New part = the camera moves in close** as it arrives (it drops/slides into place with a small bounce and a glow outline), then pulls back so you see it working with the rest.
- **One object, growing in one place.** The kettle physically becomes the train: every earlier part stays, in the same spot. No set changes, no characters needed (a pair of hands at most).
- **Big and whole**: the machine fills 60–80% of the frame on wide shots; never half outside the picture; move the camera back as it grows.
- **Real detail**: spoked wheels not flat discs, bolts, pipes, a real flame, water you can see through glass; `pbr` metals, X-ray (`xray`) to show inside, glowing flow (`glowPath`) for steam/water/current, a short label (`drawCallout`) with the part's name as it arrives.
- Sentence captions (`sentenceCaptions`) with the part names highlighted; style `real`.

## 5. Build once, fix once
Build the scene from the plan in one go. In QA, watch all the sheets, then fix everything in one pass (qa.md): framing (whole machine in frame, big enough), detail, and that each problem and fix is visible.
