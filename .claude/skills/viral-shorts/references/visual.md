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
  POSES, walkPose, runSceneHarness, useHDRI, pbr, loadModel, assetsReady, contactShadow } from '/engine.js';
const VOICE_SEGMENTS = await (await fetch('/voice_timings.json')).json();   // never paste these in
const CAPTIONS = await (await fetch('/captions.json')).json();
const DUR = (await (await fetch('/audio.json')).json()).duration;
const studio = createStudio({ watermark: 'sasuke.explores' });
const { scene, camera } = studio;            // NEVER create another camera
const lightRig = createLightingRig(scene);
// 1) build ALL sets once, each in its own THREE.Group (sets.street, sets.office, …); toggle .visible per shot
// 2) build characters once with createCharacter3D(...)
// 3) const director = createShotDirector({ studio, camera, shots: SHOTS, onEnter });
await assetsReady();                         // every photo texture loaded before the first frame
runSceneHarness({ studio, scene, camera, captions: CAPTIONS, voiceSegments: VOICE_SEGMENTS, totalDuration: DUR,
  thumbSpec: { headline: '<THUMB_HOOK>', time: <hero second> },
  onUpdate(t) { const { shot, index, k } = director.update(t); /* visibility, lighting, poses, prop animation */ } });
</script></body></html>
```
Expected size: **900–1600 lines**. Put repeated things (windows, cars, chairs, crowd people, stars) in loops with a seeded random generator (`makeRng(seed)` as in the example), so every render is identical.

## 0c. Explainer toolkit (style `real`: the reference-video look)
Import from `/engine.js`: `sentenceCaptions, toScreen, drawCallout, drawStat, drawBadge, drawGauge, xray, glowPath, flowLines`. Use them in every `real` video; each shot should show one of them. Overlays are queued inside `onUpdate` with `studio.overlay(ctx => { … })` and drawn over that frame only.
```js
const CAPS = sentenceCaptions(VOICE_SEGMENTS, { highlight: ['1 litre', 'extra 9 km'] });   // pass as captions: CAPS
const lane = glowPath([[1.6, 0.03, -2], [1.6, 0.03, -30]], { color: '#3FE0B0', radius: 0.35 }); lane.mesh.scale.y = 0.08; scene.add(lane.mesh);
const unX = xray(carShell);                       // see-through shell with glowing edges; unX() restores it
const flow = glowPath(points, { color: '#3FE0B0', radius: 0.04 });   // energy / water / current moving along a path
const wind = flowLines({ from: [-3, 0.2, -0.6], to: [3, 2, 0.6], bend: (y, z, x) => [...] });   // air streamlines
// Wind lines are a hint, never a curtain: 8–16 lines, opacity 0.2–0.35, and if you scale the group up pass
// radius ≈ 0.012 / scale (a group scaled 9× needs radius ≈ 0.0025) so the lines stay hair-thin. They must never
// cover the machine or its new part; in a storm let rain, dark sky and motion carry it, not thicker lines.
onUpdate(t) {
  lane.update(t, growK); flow.update(t); wind.update(t, strength);
  studio.overlay(ctx => {
    drawStat(ctx, { x: W * 0.7, y: H * 0.3, value: 20.3, unit: 'km', label: 'hybrid', color: '#3FE0B0', k });   // counts up with k
    drawBadge(ctx, { x: W / 2, y: H * 0.18, text: '+9.5 km', k: (t - t0) / 0.6 });
    const p = toScreen(battery, camera); if (p) drawCallout(ctx, { x: p.x, y: p.y, title: 'Battery', sub: 'never needs a plug', k });
    drawGauge(ctx, { x: W * 0.78, y: H * 0.22, value: 0.7, label: 'WIND' });
  });
}
```
- Colour code for the whole video: orange `#FFB23F` = the normal/old one, green `#3FE0B0` = the clever one.
- Keep overlays out of the caption band (y 0.62–0.78 of the frame) and the bottom 20%.
- Vehicles and machines: build them from `pbr` parts (painted metal `metal_plate` tinted, rubber = dark `rusty_metal_02` low roughness, glass = transparent physical material) with real proportions; X-ray the body to show the parts that matter. Never leave a plain box car on screen.

## 0b. The real-world look (required: this is what stops it looking cheap)

**Bright, clear light (the owner found a video "too dull overall"):** phone screens are small and often in sunlight, so every shot must read bright and crisp. Day: `toneMappingExposure` about 1.2, hemisphere ≥ 0.5, environment ≥ 1.0, fog thin (density ≤ 0.0025); vignette ≤ 0.18 alpha. Storms and nights are "dark blue but readable" (exposure ≥ 1.25, the machine still clearly lit); sunsets warm but not washed out white. In QA, a frame that looks grey, muddy or hazy is a medium fix.

**Where pictures come from:** only the 3D scene itself, built in code, plus the bundled free (CC0) asset pack in `assets/` (photo skies, photo-scanned textures, scanned props). Never download pictures from Google or other sites (copyright strikes) and never use AI-generated images. Use an asset only when it fits the topic; if nothing in the pack fits, model the thing from shapes or leave it out.

The owner rejected flat, hand-coloured worlds as "cheap graphics". Every scene is built from the CC0 asset pack (real photographed sky, photo-scanned textures, scanned 3D props); hand-coded shapes are only for things the pack does not have. The characters stay flat 2D stick figures: rich real world + simple characters is the channel's look. Study `references/example_build_site.html` (a short scene that the owner approved): it shows all of this in ~330 lines.

- **Light = a real sky image.** `await useHDRI(studio, name, { intensity: 0.9, rotation })` once per set (call it again in `onEnter` only when the set's sky changes). It lights everything, gives real reflections and becomes the background. Then keep one sun for crisp shadows: `lightRig.setPreset(...)`, then set `lightRig.hemi.intensity ≈ 0.25`, `lightRig.key` warm and strong (≈3), placed so shadows fall towards the camera side. HDRIs: `kloofendal_48d_partly_cloudy_puresky`, `venice_sunset`, `potsdamer_platz`, `satara_night`, `brown_photostudio_02`, `small_empty_room_3` (sky/sunset/city-day/night/studio/interior).
- **Every large surface uses a photo material**: `pbr(name, { repeat: [x, y], color })` (colour + bumps + roughness; `color` tints it). Ground, walls, floors, roads, pavements, pits, mounds. Set `repeat` so one tile is about 1–3 m. Textures: `brown_mud_02`, `dry_ground_01`, `gravel_road`, `asphalt_02`, `grass_path_2`, `concrete_floor_02`, `red_brick_03`, `plastered_wall_02`, `wood_planks`, `metal_plate`, `rusty_metal_02`, `floor_tiles_06`, `painted_concrete`, `coast_sand_01`.
- **Props are scanned models**: `await loadModel(name, { scale })` returns a group sitting on y = 0 in real-world metres (`group.userData.size`), shadows on. Load them all with `await Promise.all([...])` at build time; clone by loading again (cached). Models: `metal_jerrycan`, `Barrel_01`, `cement_bag`, `concrete_road_barrier`, `cardboard_box_01`, `wooden_crate_01`, `plastic_crate_01`, `old_tyre`, `wooden_ladder`, `metal_toolbox`, `tool_cart`, `modular_chainlink_fence`, `street_lamp_01`, `fire_hydrant`, `metal_trash_can`, `korean_fire_extinguisher_01`, `utility_box_01`, `WetFloorSign_01`, `potted_plant_01`, `planter_box_01`, `rock_07`, `boulder_01`, `wooden_picnic_table`, `painted_wooden_bench`, `exterior_aircon_unit`, `flood_lights`, `wooden_hammer_01`. Use them generously (a wide shot needs 10+ real props) and hand-code only what is missing (with `pbr` materials, never flat colours).
- **Soft contact shadows** under every prop and character: `contactShadow(group, x, z, width, depth)`.
- Ambient occlusion is automatic (soft shading in corners and where things meet). Do not add transparent planes over characters; keep decals `transparent: true`.
- **Hands hold what they use.** Any prop a character uses (shovel, can, phone, steering wheel) is gripped: compute world-space grip points on the prop every frame (`obj.updateMatrixWorld(true); v.set(lx, ly, lz); obj.localToWorld(v)`) and pass them as `handR` / `handL` to `character.update`. Never let a held prop float next to a character. Lean long tools towards the character so the grip points sit between waist and chest, never at the face.
- Width check for 9:16: the frame shows only about ±0.2 m of width per metre of camera distance. Aim each camera's `look` at the character or prop the narration names, and check that everything important is inside that width.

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
The engine draws captions and the faint watermark.

## 6a. Thumbnail (the cover: people decide to tap from this one image)
`thumbSpec` makes a designed cover, not a plain frame: punch-in zoom, richer colour, huge 2-line hook with one word on a tilted yellow sticker, optional red circle or arrow. It is used as the YouTube thumbnail and the Instagram cover.
```js
thumbSpec: { headline: 'WOULD YOU RIDE THIS?', highlight: 'RIDE', time: 1.3,
             zoom: 1.12, focus: [0.5, 0.42], circle: [0.72, 0.52, 0.15], textAt: 'bottom' }
```
- **headline**: 2–4 words, a question or a shock that the video answers (`WOULD YOU RIDE THIS?`, `NO MOTOR?!`, `WHY 2 TANKS?`). Never the title repeated, never a spoiler of the answer. **highlight**: the one word that carries the curiosity (goes on the yellow sticker).
- **time**: the most dramatic, character-rich second: a character with a big expression (SHOCKED/SCARED/SMUG) next to the funny or dangerous thing. If no frame is good enough, use `onThumbSetup(t)` to pose it on purpose: call `onUpdate(t)`, then move the camera closer, set the expression to SHOCKED, add a flying prop, and so on (it only affects the cover).
- **Faces fully visible and big** (at least one face ≥ 15% of the frame width), never under the words or cut by the zoom. Put the words where there are no faces: `textAt: 'top'` (default, top 30%) or `'bottom'`.
- **circle** `[x, y, r]` or **arrow** `{ from: [x, y], to: [x, y] }` (0–1 of the frame before zoom) on the hidden detail or the joke (the sign, the crack, the second tank). One of them, not both.
- **zoom** 1.0–1.4 and **focus** `[x, y]`: crop in so the subject fills the frame; check no face is cut.
- Optional **badge**: a small red tag (`STEP 1`, `PART 2`, `SAFE?`).
- Look at the rendered `thumbnail.jpg` once in QA (it is in the run folder after `render`, or make it alone with the thumb check in qa.md). Fix if a face is covered/cut or the words are hard to read.


## 6b. End card (every video)

During the final outro segment ("Like, follow and subscribe…"), the main character turns to camera and waves or points at the viewer, and a bold end card fades in over the scene: **LIKE · FOLLOW · SUBSCRIBE** on one or two lines, with **@sasuke.explores** under it, centred, high contrast, inside the safe area (keep clear of the bottom 20% and the right edge where the apps put their buttons). Draw it on the 2D overlay the same way captions/titles are drawn in the example, timed from that segment's start in /voice_timings.json. Hold it to the last frame.

## 6c. Easter-egg cameo (every video, 2–3 s, 2D Sasuke — ALWAYS bespoke & random)

**Default: invent a brand-new, topic-related cameo using `createSasuke()`** tailored to THIS video's title, topic, props, and world — never fall into a predictable pattern or keep rotating through the 12 built-in presets! Vary the **timing** (random shot after `t = 3 s` — early-mid, dead-center, or late, never the same spot twice in a row), **placement** (left/right background, foreground corner, peeking over a prop, dropping from above, sliding past), and **gag** every single video.
```js
const sasuke = createSasuke({ height: 1.65 });   // fast 2D Sasuke with white shorts, wraps, ducktail spikes
scene.add(sasuke.root);                          // or attach to that shot's set group so it hides on other sets
// inside onUpdate(t): show only for 2.0–3.0 s during the chosen cameo shot
const ck = (t - CAMEO_T) / CAMEO_DUR;
sasuke.root.visible = ck >= 0 && ck <= 1;
if (sasuke.root.visible) {
  // custom slapstick tied to this video's topic + props!
  sasuke.root.position.set(/* move across or drop in */, /* bounce/fall */, /* z */);
  sasuke.update({ ...POSES.armsUp, expr: ck > 0.55 ? 'ANGRY' : 'DEADPAN', rage: ck > 0.7 }, t, camera, VOICE_SEGMENTS);
  sasuke.bodyMesh.rotation.z = /* funny tilt/tumble */;
}
```
The 12 presets in `createCameo({ type, start, dur, pos, rotY, scale })` (`bike_wipeout`, `invisible_trip`, `tomato_chase`, `banana_slip`, `box_stack`, `wind_umbrella`, `scooter_wobble`, `parkour_fail`, `crow_snack_heist`, `skateboard_split`, `parachute_drop`, `moonwalk_bonk`) are **optional helper shortcuts only**—use one only if it genuinely fits the topic and hasn't been used in the last 15 videos; otherwise **write a creative custom gag** using this video's own props (e.g., pressure cooker steam puffing him up, a magnet pulling his metal headband sideways, slipping on spilled petrol foam, static hair from lightning, getting spun gently by a fan). Keep it **funny, wholesome, and never disturbing**, and add at most one quiet comic SFX cue (`pop`, `slap`, `skitter`, `whoosh`, gain 0.05–0.10) timed to the punchline.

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
7a-2. A **brand-new, random, topic-related, funny, non-disturbing 2–3 s 2D Sasuke cameo** (`createSasuke` custom gag preferred, or a fresh unused `createCameo` shortcut) is wired in, plays in an unpredictable shot after t = 3 s, stays whole inside the frame, and does NOT repeat the gag, prop, or timing pattern of the last 15 `history.json` `easter_egg` entries.
7. Costume/state toggles happen exactly when the story says (e.g. suit on after the line that says so); the two versions are never visible together.
7b. Every big surface uses `pbr(...)`, the set has an HDRI (`useHDRI`), wide shots have 10+ `loadModel` props with `contactShadow`s, and every held prop is gripped with `handR`/`handL` (no floating props).
8. Lighting preset matches the time of day of the story beat; night shots still have warm practicals so faces are readable (no muddy black frames).
9. 4–8 readable gags total, max one per frame, none repeating the narration; no floating text in mid-air.
10. Expressions/gestures change at least every 1.5 s for visible characters; speaking characters have `speaker` names that match `VOICE_SEGMENTS`.
11. No `Math.random`, no per-frame allocations, no second camera.
