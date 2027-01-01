# Story: writing the script

Each video is a **55–65 second vertical animated story** with a **real-world mind-flip** at the end: flat 2D stick-people in a dense, sunny, toy-like 3D world, narrated by a calm, clever storyteller. The best videos in this format run 60 s, have 200–220 spoken words (about 3.5 words a second, brisk, with tiny pauses), cut every ~2 s, and never swear.

## Step 0: the one-idea test (write these three lines before the script)
- **Hook claim**: the weird consequence, ≤ 15 words, concrete everyday nouns. The topic's famous character or show belongs here ("If Iron Man secretly survived…").
- **One-line why**: the whole mechanism in ONE sentence a 10-year-old gets ("Every safety feature makes you feel safer, so you drive a little worse.").
- **Loop-closer**: the last sentence, which answers the hook with the hook's key noun ("…the only way to find home is by lining up the real stars.").

If the why needs two sentences or a technical word, the angle is too complicated: pick a simpler angle of the same topic. Everything in the script serves this one idea; cut anything that doesn't.

## How great Shorts hold attention (use these moves)
1. **Sentence 1 opens a question** ("how can a flush stop you getting home?") that stays unanswered until ~33 s.
2. **Sentence 2 starts "You see,"** and gives ONE setup fact: who is in charge and the one rule.
3. **A relatable character says what the viewer is thinking** ("It's a toilet. What's it going to do?"). The viewer takes his side, then gets proven wrong with him.
4. **Every sentence is caused by the one before.** Start sentences with So / And / Then / But / Well / That night / The next morning. Never list facts.
5. **Show the strange consequence BEFORE explaining it** (new stars appear; the radio crackles: "Who flushed?").
6. **At the turn, the narrator asks the viewer's question out loud** ("But how do you get lost from one flush?"), then explains.
7. **The explanation is ONE chain of 3–4 physical steps with ONE everyday comparison** ("like a tiny, tiny rocket"). Each step is something you can see.
8. **The last story sentence closes the loop** on the hook's key noun. No cliff-hanger fragments. Then add the outro as three short segments (see hooks-and-titles.md, Channel outro).

## The 7 beats
| # | Beat | Time | What happens | Example (spaceship toilet) |
| :- | :- | :- | :- | :- |
| 1 | Hook claim | 0–3 s | The weird consequence | "If you flush the toilet on a spaceship, you'll never make it back to Earth." |
| 2 | "You see," + the rule | 3–9 s | One setup fact: who is in charge and the rule | Mission Control tells astronauts exactly when they may flush. |
| 3 | The doubter | 9–17 s | A relatable character thinks the rule is dumb (one short line in his own voice) | "It's a toilet. What's it going to do?" |
| 4 | The act | 17–25 s | Mood shift (night, quiet). The irreversible action, shown close | While everyone sleeps, he floats to the back and flushes. |
| 5 | Strange consequence | 25–33 s | Visible, funny fallout BEFORE any explanation; one reaction line | Hundreds of new stars. Radio: "You're drifting off course. Who flushed?" |
| 6 | "But how…?" + the why | 33–55 s | The viewer's question, then the why as 3–4 visible steps with one comparison | The hose sprays into space, kicks the ship like a tiny rocket, the spray freezes into crystals that glitter like stars. |
| 7 | Loop-closer + outro | 55–63 s | The last sentence answers the hook, then the outro line "Like, follow and subscribe for more!" (~2 s) | "…the only way to find home is by lining up the real stars." |

"What if" stories about famous characters use the same beats: the hook states the twist, beat 2 sets the world and its rule, the doubter or villain acts, the consequence lands, then "But how…?" explains the twist in one chain and the last line closes the loop.

## Clarity rules (the first-time viewer test)
- A 12-year-old who has never seen the show must understand **every sentence on the first listen**. No lore, no jargon. If one technical term is unavoidable, say what it does in the same sentence (max 1 per video).
- **The first 15 seconds deliver only three things**: the weird claim, the world and its rule, and the person about to break it.
- **Max 2 characters besides the narrator**, named by role ("the new guy", "the master"). At most ONE proper name in the whole script; a famous character's name is that one name, said once (ideally in the hook), then "he" or a role.
- **Max 3 things the viewer must remember.** One new thing per sentence. 5–13 words per sentence. At most 1 number in the whole script.
- **One comparison family only.** Never mix metaphors (trucks + keys + pipes = lost viewer).
- **The why (beat 6) is at most 5 sentences** and must be a true, specific fact or mechanism (for fiction: a twist that follows the story's own rule).
- Third-person storyteller, present or simple past tense. 1–3 character lines in the whole video, each 2–6 words, in a different voice.

### A rejected script, and why
"Why Demon Slayer Breathing Makes You Pass Out" lost viewers within 15 s: the hook needed anime knowledge, beat 2 packed three facts and lore, there were four names to track, the why mixed three metaphors and four facts, and it ended on a fragment. The same topic done right (one idea: *breathing too fast throws away the gas your brain needs to stay open*): "If you breathe super fast to get stronger, you'll pass out. You see, at this fighting school, the master has one rule: breathe slow. But the new kid thinks that's dumb. 'More air, more power!' So that night, he sneaks out and breathes as fast as he can. Ten seconds later, his hands tingle. The yard spins. And he faints, face-first, into the grass. But how do you faint from too much air? Well, your blood is already full of oxygen, so extra breaths add nothing. They only throw away a gas your brain needs to keep its blood pipes open. Without it, those pipes squeeze shut. So the boy who grabbed the most air ends up with the least."

## Real-life logic and safety (the owner's rule)
Every scene must make sense to an adult who knows the real world. Before locking the script, check each beat: would a real person do this here, with this object, in this place? Is it safe? Characters never do something dangerous as if it were normal (eating next to fireworks or chemicals, phones at a petrol pump, touching wires), unless the danger is the point of the story and is shown as a mistake with its consequence. Objects behave physically: liquids pour down, heavy things fall, held things are held. If a beat fails this test, change the beat, not just the picture.

## Writing rules
- **170–200 spoken words, 55–65 s.** Leave a 300–500 ms pause after the hook and a 600–800 ms pause before "But how…?".
- Banned clichés: WWII bomber bullet holes, tuned mass dampers, airplane window holes, "what if the internet died", helicopter live-wire workers.
- Parodies of anime, games or movies use only the **famous premise anyone gets in one sentence**; generic look-alike characters named by role in the visuals.
- Every ending is a complete sentence. Ending mode: `clean_payoff` unless the strategy asks otherwise (see hooks-and-titles.md).

## Output files
1. `prompt.md`: the director blueprint (format in direction.md).
2. `script.md`: Step 0's three lines, then the beats with the exact spoken text.
3. `segments.json`: `[{"speaker":"narrator"|"<role>","voice":"narrator"|"male2"|"male3"|"female1"|"female2","text":"…","pause_ms":200}]`.
   One segment per sentence. Character lines get their own segment and voice. `pause_ms` is 80–250 normally, 300–500 after the hook and 600–800 on the line before "But how…?".
   Write words the way they are said ("ten" not "10", "Doctor" not "Dr."); the voice engine reads text literally.
   **Write for the ear (the voice engine is a robot reading punctuation):**
   - No ALL-CAPS for emphasis ("RIGHT. NOBODY CAN" comes out shouted and blurred). Emphasis goes in the captions and visuals; the text stays normal case. Only real acronyms (ATM, LPG) are capitals.
   - No word-by-word drama ("Where. Is. My. Petrol?"). Write the normal sentence: "Where is my petrol?"
   - No "…" or "—" inside a line (they make long, odd gaps: "tall……thin pipe"). Use a comma, or end the sentence.
   - Two sentences in one segment are fine; the engine puts a real breath after every full stop. A character's exclamation ("Hello?") is its own short segment with `pause_ms` 200+.
   - Hesitations and reactions ("Um, is this safe?", "Hmm.", "Uh-oh!") are fine and fun: write them plainly with a comma or full stop; the engine draws them out and adds a thinking pause. Do not spell them as "Ummmm" or "Um..." yourself.
   - Read each line aloud in your head at speaking speed: if a listener could hear two words as one ("bunk-actually"), split the sentence or add a comma.
4. `sfx.json`: `[{"t":seconds,"type":"pop|ping|slap|skitter|electric|buzz|boom|pin|whoosh|silence","gain":0.04-0.15,"duration":s}]`.
   **The voice is the star; sound effects are seasoning.** 6–10 cues for the whole video, only on story moments (the act, the strange consequence, a comic reaction, the reveal). No sound on ordinary cuts, `whoosh` max 2, no cue during the hook line, cues at least 2 s apart. Add one `silence` (0.6–0.8 s) in the pause before "But how…?". You do not know exact timings until the voice runs, so estimate from ~3.4 words a second; the mixer thins and ducks cues automatically, and you can fine-tune `t` against `voice_timings.json` afterwards (re-run voice only if you changed sfx.json and the duration is fine; it is cheap).


## Easter egg: Sasuke's random topic-specific 2D cameo in every video (2–3 s)
The channel's mascot is **2D Sasuke** (`createSasuke()` in `engine.js` — fast to render, sharp cartoon look): asymmetrical swept-back spiky blue-black ducktail hair, navy headband with our silver lightning-bolt plate, high-collar navy tunic, white arm warmers, white shorts/trousers with thigh pouch, white shin wraps, blue sandals, deadpan face, and glowing red lightning-spark rage eyes (`rage: true`). Stick with **2D Sasuke**.

Think of the running **Zack D Films bicycle-girl cameo**, pushed even further: **no fixed list, no repeating pattern, no formula.** Every video invents one **completely random, creative, funny (never disturbing)** slapstick moment tied directly to **that video's title, topic, and set**, where 2D Sasuke pops in out of nowhere, causes or suffers something absurdly silly related to the topic, and the video moves right on as if nothing happened.
- **Invent it fresh for THIS topic — don't just pick from 12 presets.** First read the video's title and core objects, then brainstorm 3 silly physical gags using *this* video's world (e.g., pressure cooker → peeks over the pot and gets a gentle steam-puff hair flip; ATM → chases a rejected card boinging away with rage eyes; bridge/dam → tries a cool ninja balance on a pebble and flops into dust; fridge/AC → shivers stiff and tips over like a frozen plank; ceiling fan → tiny dizzy spin floating sideways; lightning car → metal headband snaps harmlessly toward a magnet while he deadpans; petrol bunk → slips comically on soap foam). Pick the funniest, most unexpected one!
- **Randomize everything (zero pattern):** vary **when** it happens (any random shot after `t = 3 s` — early, middle, or late; never the same time window as the last 2 videos), **where** he enters (left, right, background, foreground, peeking from behind the hero prop, dropping from top, popping up from bottom), and **how** it plays out. Viewers should never be able to predict when or what happens next.
- **One per video, 2–3 seconds, for no reason.** Never in the first 3 s hook, never covering a key part, number, or caption. Keep him whole in frame (roughly 25–40% of frame height) and clearly readable.
- **Funny, wholesome, never disturbing.** Pure cartoon slapstick: clumsy trips, comical physics fails, harmless puffs/boings, dizzy or angry red-spark cartoon eyes. Zero gore, weapons, pain realism, or scary imagery.
- **No repeats (check the last 15 `easter_egg` entries in `channel/history.json`).** Never reuse a gag concept, prop joke, or placement from the last 15 videos. The 12 `createCameo()` presets (`bike_wipeout`, `invisible_trip`, `tomato_chase`, `banana_slip`, `box_stack`, `wind_umbrella`, `scooter_wobble`, `parkour_fail`, `crow_snack_heist`, `skateboard_split`, `parachute_drop`, `moonwalk_bonk`) are **only optional helper shortcuts**—most videos should write a bespoke `createSasuke()` cameo tailored to the topic.
- **Our own rendered art.** Never use ripped official art, logos, clan crests, leaf symbols, or exact Sharingan patterns.
- **Quiet comic SFX:** You may add one soft `sfx.json` cue (`pop`, `slap`, `skitter`, or `whoosh`, gain 0.05–0.10) on the impact/fall moment, never louder than the narration.
- Log it in `prompt.md` as: `**Easter egg:** <gag_id> | <start–end>s | shot <n> | <one-line description>`. The `pinned_comment` may tease it ("Did you spot Sasuke? 👀"); the title and caption never do.
