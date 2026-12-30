# Visual: coding `scene.html` with `/engine.js`

The look: **flat 2D cartoon stick-people living in a dense, sunny, toy-like 3D world.** What makes it look expensive:
1. **Cut every ~2 s and never stop the camera.** Every shot has camera motion *and* something moving inside it.
2. **Many sets, one world.** 6–10 places that belong to the same story world, joined by clever transitions.
3. **Dense, believable sets.** Clean bevelled shapes, crisp brick, tiles, carpet, glass, glossy paint. Three depth layers in every frame: foreground prop, characters in the middle, detailed background. No empty rooms, no blank walls, no void.
4. **Expressive characters**: change expression or gesture on every beat.
5. **Bright, cinematic light**: warm sun and cool shadows, glowing screens and lamps; night scenes deep blue with warm practical lights; soft shadows under everything.

## 0. File skeleton (follow it)
```html
<!DOCTYPE html><html><head><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
</head><body><script type="module">
import { THREE, W, H, TextureFactory, makeCanvasTex, createStudio, createLightingRig, createCharacter3D, createCloudSprite,
  buildBeveledBuilding, buildPaintedCar, buildRoomShell, buildSignBoard, buildScreen, createShotDirector,
  POSES, walkPose, runSceneHarness } from '/engine.js';
const VOICE_SEGMENTS = await (await fetch('/voice_timings.json')).json();   // never paste these in
const CAPTIONS = await (await fetch('/captions.json')).json();
const DUR = (await (await fetch('/audio.json')).json()).duration;
const studio = createStudio({ watermark: 'sasuke.explores' });
const { scene, camera } = studio;            // NEVER create another camera
const lightRig = createLightingRig(scene);
// 1) build ALL sets once, each in its own THREE.Group (sets.street, sets.office, …); toggle .visible per shot
// 2) build characters once with createCharacter3D(...)
// 3) const director = createShotDirector({ studio, camera, shots: SHOTS, onEnter });
runSceneHarness({ studio, scene, camera, captions: CAPTIONS, voiceSegments: VOICE_SEGMENTS, totalDuration: DUR,
  thumbSpec: { headline: '<THUMB_HOOK>', time: <hero second> },
  onUpdate(t) { const { shot, index, k } = director.update(t); /* visibility, lighting, poses, prop animation */ } });
</script></body></html>
```
Expected size: **900–1600 lines**. Put repeated things (windows, cars, chairs, crowd people, stars) in loops with a seeded random generator (`makeRng(seed)` as in the example), so every render is identical.

## 1. Characters: `createCharacter3D(cfg)`
Big round white head (~33% of height), thick black outline, small simple face, bean-shaped coloured body, thin black stick limbs, round hands and feet, real hair or hats, outfit details.
```js
const newGuy = createCharacter3D({
  shirtColor: '#F2C230', outfit: 'jumpsuit', nametag: 'NEW GUY',  // outfit: plain|jumpsuit|vest|suit|labcoat|uniform|hoodie
  hair: 'tuft', hairColor: '#8A5A2B',                              // hair: tuft|messy|bob|bun|spiky|curly|long|bald
  hat: '',                                                         // hat: ''|cap|police|helmet|beanie|headset|chef
  speaker: 'new_guy', height: 1.75, blinkOffset: 0.7 });
scene.add(newGuy.root); newGuy.root.position.set(x, 0, z);
// every frame:
newGuy.update({ expr: 'SMUG', ...POSES.handsOnHips, look: [0.4, 0], lean: 0.05, sweat: false }, t, camera, VOICE_SEGMENTS);
```
- **Expressions**: `NEUTRAL, HAPPY, GRIN, TALK, SHOCKED, DEADPAN, SMUG, ANGRY, EYE_ROLL, NERVOUS, SAD, GRIMACE, SLEEPY, CONFUSED`; `sweat: true` adds a sweat drop; `look: [x,y]` (−1..1) moves the pupils.
- **Poses**: `POSES.idle, handsOnHips, wave('L'|'R'), point('L'|'R'), armsUp, shrug, facepalm, holdFront, crossArms, thinking, sit`, and `walkPose(t, speed)`. Mix by spreading (`{...POSES.point('R'), expr:'ANGRY'}`).
- Change expression or gesture **every 1–1.5 s**. Speaking characters lip-sync automatically when `speaker` matches a speaker in `VOICE_SEGMENTS` (the speaker names come from segments.json). Add idle life: `lean` sway (±0.04), `bob` hops, `look` towards whoever talks.
- To walk, move `root.position` and use `walkPose(t)`. To grip 3D props pass world-space `handL`/`handR` (`THREE.Vector3`); seated characters can pass `footL`/`footR`.
- Characters always face the camera (automatic billboard): **never orbit more than ~35° around a standing character**, and never show a character from behind.
- Famous characters: a look-alike built from colours and simple add-on meshes parented to `root` (cape, helmet, mask, glowing chest light, beard drawn on a canvas). See the example's `makeTonyBeard` and armour add-ons. Every character must look different (colour, hair or hat, outfit). Bright clothing colours.
- Animals and acting objects are 3D but get cartoon eyes (white spheres with black pupils).
- **Costume changes**: build two characters (e.g. casual and armoured) and toggle `root.visible`; never morph meshes per frame.

## 2. Sets
- Each set is a `THREE.Group`, built once at start-up; toggle `.visible` per shot (`onEnter`).
- **Per wide shot: at least 40 visible meshes and 8 different prop types**, in three depth layers.
- **Exterior city**: `buildBeveledBuilding` rows (brick `#B5452F`, teal `#1FB5A4`, cream `#E8DCC0`, orange `#E07B39`), sidewalks with curbs, crosswalks, lane lines, lamps, traffic lights, awnings, shop signs, trees, `buildPaintedCar` parked and moving, distant towers in fog, `createCloudSprite` clouds.
- **Interiors**: `buildRoomShell` + place-specific furniture (desk, chair, computer, mug, bin, files, posters, clock, plant, shelves, lamp, cables, window with a view).
- **Space**: `THREE.Points` starfield (2–4k), Earth sphere with a canvas texture + atmosphere rim, a detailed ship.
- **Readable world text**: 4–8 short gags in the whole video (≤ 4 words) via `buildSignBoard` or `buildScreen`, big and high-contrast. Jokes or labels, never a repeat of the narration. Max one readable sign per frame. Most props carry no text.
- Ground is never a flat grey plane: give it a texture (`TextureFactory`) or detail (tiles, grass, road markings).

## 3. Animated screens: `buildScreen({ w, h, draw(ctx, cw, ch, t), fps: 12, glow: 1.2 })`
Returns `{ group, update(t) }`; call `update(t)` every frame. One big word, number or icon (countdown, alert, map with a moving dot), not dashboards.

## 4. Camera: `createShotDirector({ studio, camera, shots, onEnter })`
```js
const SHOTS = [
  { t: [0.0, 1.6], set: 'bathroom', light: 'spacecraft', from: { pos: [0, 1.5, 3.2], look: [0, 1.2, 0], fov: 42 },
    to: { pos: [0, 1.45, 2.6], look: [0, 1.25, 0] }, ease: 'inOut', transition: 'cut' },
  // … 25–35 shots covering 0 → DUR with no gaps …
];
const director = createShotDirector({ studio, camera, shots: SHOTS, onEnter: (shot) => {
  for (const k in sets) sets[k].visible = k === shot.set; lightRig.setPreset(shot.light); } });
```
- `ease`: `linear | in | out | inOut`. `transition`: `cut | whip | flash | dissolve | push_through | pull_out_of_screen`.
- **Time the cuts from `VOICE_SEGMENTS`**: a cut lands in a pause between segments or on a connector word, never inside a character's line. The last shot ends at `DUR`.
- **Every shot moves**: a 3–12% push or pull, a 0.3–1.2 m truck or crane, or ≤ 30° orbit.
- FOV: 35–45 exteriors and groups, 40–55 interiors, 28–35 macro close-ups.
- **9:16 framing**: faces in the upper-middle (25–60% of height). Keep 62–78% of the height free of faces (captions sit at ~70%). Keep the top 10% and bottom 12% free of key info (platform UI).

## 5. Lighting: `lightRig.setPreset(name)`
Presets: `day_city, office, night_street, car_day, car_night, spacecraft, mission_control, deep_space, kitchen_day, kitchen_night, bedroom_night`. Add **practical lights** in each set: lamps (warm `PointLight` + glowing bulb mesh), big screens (cool `PointLight` in front), street lamps at night (`SpotLight`), dashboard glow. Emissive screens and lamps may bloom; heads and clothes never glow.

## 6. Captions, watermark, thumbnail
The engine draws captions and the faint watermark. Set `thumbSpec.time` to the most dramatic, character-rich second; `headline` is the ThumbHook.

## 6b. End card (every video)

During the final outro segment ("Like, follow and subscribe…"), the main character turns to camera and waves or points at the viewer, and a bold end card fades in over the scene: **LIKE · FOLLOW · SUBSCRIBE** on one or two lines, with **@sasuke.explores** under it, centred, high contrast, inside the safe area (keep clear of the bottom 20% and the right edge where the apps put their buttons). Draw it on the 2D overlay the same way captions/titles are drawn in the example, timed from that segment's start in /voice_timings.json. Hold it to the last frame.

## 7. Performance and determinism (renders run on a CPU in the cloud)
- Everything depends only on `t`: no `Math.random()` (seeded RNG at build time), no `Date.now()`, no `performance.now()`.
- Never create geometries, materials, textures or vectors inside `onUpdate`; pre-allocate.
- `InstancedMesh` for >50 repeats. Keep shadow casters to big objects and characters. Hide sets that are not on screen (visibility toggling does this).
- Keep canvas textures ≤ 1024 px; screens use `fps: 12`.

## Preflight checklist (check your own code against it before finishing `make`)
These are the mistakes that QA keeps finding. Fixing them in code is far cheaper than finding them in renders.
1. Every second from 0 to DUR is covered by exactly one shot; 25–35 shots; no shot longer than 4 s.
2. Every shot's camera `from`/`to` actually frames its subject: the look target is on the character or prop the narration names at that moment, and nothing large sits between camera and subject (walls, a set's back side, another character's head).
3. The camera is inside the set's room for interior shots (not outside a wall looking at its back face), and above the ground plane.
4. Only the current set is visible; characters that are not in the current set are hidden (`root.visible = false`), so nobody floats in the wrong place.
5. Characters stand on the floor (`y = 0` or the surface they are on), are not cut in half by the frame edges unless it is a close-up, and their faces are not in the caption band (62–78% of height).
6. No character is seen from behind or edge-on (camera within ~35° of their front).
7a. The end card and the wave appear during the outro segment and stay until the last frame.
7. Costume/state toggles happen exactly when the story says (e.g. suit on after the line that says so); the two versions are never visible together.
8. Lighting preset matches the time of day of the story beat; night shots still have warm practicals so faces are readable (no muddy black frames).
9. 4–8 readable gags total, max one per frame, none repeating the narration; no floating text in mid-air.
10. Expressions/gestures change at least every 1.5 s for visible characters; speaking characters have `speaker` names that match `VOICE_SEGMENTS`.
11. No `Math.random`, no per-frame allocations, no second camera.
