# Content categories (the experiment)

The channel posts **2 videos a day** and, for the first weeks, **tests many categories and styles** to find what the audience wants. Each video has one category and one style, logged in history (`**Category:**` and `**Style:**` lines in prompt.md). The weekly review ranks them by views, average view duration and follows gained, and moves the mix towards the winners (growth.md).

Styles:
- **real**: the reference-video look (reference-style.md): realistic objects as the characters, X-ray, glowing lanes and counters, callouts, flow lines, gauges, sentence captions. No stick figures (hands or a background person at most).
- **toon**: the stick-figure comedy look (visual.md characters) in a real-textured world, 1–2 word pop captions.

| # | Category | Style | Hook pattern | Shape | Ending question |
|---|---|---|---|---|---|
| 1 | `number_mystery` | real | "Same X, same Y. This one does A, this one does B. Where does the difference come from?" | hook numbers → look inside → 3–4 steps, each a part + what it does → recap with the numbers → honest trade-off | "Is your daily life A or B?" |
| 2 | `versus` | real | "Which one wins when …?" (two everyday things in one test) | side-by-side test → surprising result → why (analogy + test) → second test that flips it → who wins when | "Which team are you: A or B?" |
| 3 | `build_it` | real or toon | "If you tie a basket to a rope, you've built a lift." | build-it.md: dumb start → 4–5 problem→fix steps, each a hidden detail → "Congratulations, you built a proper ___" | "What should we build next?" |
| 4 | `xray_inside` | real | "You use this every day. Here's what's happening inside." | close-up of the object → X-ray → follow the flow (water, air, current) part by part with callouts → the one part nobody knew about | "Did you know about the ___?" |
| 5 | `myth_test` | real | "Everyone says ___. Let's test it." | the claim → a fair side-by-side test with a gauge/number → verdict stamp TRUE / FALSE / HALF TRUE → the real reason | "Did you believe this?" |
| 6 | `why_daily` | real | "Why does ___ always ___?" (something seen daily, never explained) | the thing in close-up → the problem it solves, shown as a disaster without it → the clever design → one extra surprise | "What else have you always wondered about?" |
| 7 | `what_if` | toon | "What if ___?" (science what-if, funny) | story.md 7 beats: claim, rule, who breaks it, escalation, twist, payoff | "What should happen next?" |
| 8 | `pop_parody` | toon | "What if [famous hero/villain] ran [everyday place]?" | one famous premise, spoiler-free, trend-riding | "Who should we try next?" |
| 9 | `danger_science` | real | "What actually happens if ___?" (lightning hits a car, a lift cable snaps, a tyre bursts) | the scary moment → slow-motion X-ray of what really happens → the safety design that saves you → one safety tip | "Would you have known this?" |

Rules:
- Real facts only; every number from a real, checkable source, shown as a tiny source line. No dangerous how-to: `danger_science` explains safety, never how to cause harm.
- Everyday, Indian-and-global objects: bikes, cars, buses, trains, lifts, fans, ACs, fridges, pressure cookers, mixies, phones, ATMs, petrol bunks, roads, bridges, dams.
- The `real` style needs objects the asset pack can show convincingly (visual.md 0b lists them); build vehicles and machines from `pbr` parts when no model exists, and keep the camera on the parts that matter.
- Never repeat a topic from the last 60 history entries.

## The first two weeks (14 days × 2 = 28 videos)
Rotate through the table so each category runs at least twice and each style at least 10 times, in this order (slot A = first video of the day, slot B = second):

| Day | Slot A | Slot B |
|---|---|---|
| 1 | number_mystery | what_if |
| 2 | versus | xray_inside |
| 3 | build_it | myth_test |
| 4 | why_daily | pop_parody |
| 5 | danger_science | number_mystery |
| 6 | versus | what_if |
| 7 | xray_inside | build_it |
| 8 … 14 | repeat days 1–7 with new topics | |

From week 3 the weekly review sets `channel/strategy.json` → `category_weights`: 70% to the top 3 categories, 30% still exploring the rest. Slot choice: pick the category furthest behind its weight in the last 14 history entries (ties: the table order).

## Topic bank (starting ideas; the weekly review adds more)
- number_mystery: hybrid vs petrol km per litre; why a 5-star AC uses half the power; why a pressure cooker cooks in 10 min not 40; why a train ticket is cheaper per km than a bus; why LED bulbs cost more but save money.
- versus: Bullet vs sports bike in side wind; gas stove vs induction (which boils faster); AC vs air cooler in Chennai humidity; ceiling fan vs table fan; steel vs non-stick pan.
- xray_inside: pressure cooker whistle; mixie jar blades; ceiling fan capacitor; phone charger; RO water purifier; ATM cash counter; fridge (why the back is hot).
- myth_test: phone in rice; AC at 18 °C cools faster; switching off the fan saves a lot; keeping batteries in the fridge; hot water freezes faster.
- why_daily: why buses have ribbed floors; why the last train coach has an X; why milestones have coloured tops; why tyres are black; why tall buildings sway.
- danger_science: lightning hits a car; a lift cable snaps; a tyre bursts on the highway; touching a fallen electric wire (why you must not); a pressure cooker without a whistle.
- build_it: petrol bunk, lift (done); ATM, dam, traffic signal, bridge, metro train, water tank on the roof.
- what_if / pop_parody: see strategy.json `hook_patterns` and trends.
