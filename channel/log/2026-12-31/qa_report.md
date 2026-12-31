# QA report: How to Build a Petrol Bunk (Starting From a Hole)
Sheets: 20 · Frames: 177 · Clean frames: 156 (88%) · Verdict: FIX
Sheets were rendered with the "cpu" quality preset (half-resolution 3D, no bloom), so they do not show final-render lighting.

| Second(s) | Severity | What is wrong | Fix |
|---|---|---|---|
| 0.48–0.82 | medium | shovel's ring handle covers the builder's face in the hook | shovel shortened to 0.7 during `dig`, hands moved with it |
| 16.9–17.85 | medium | builder and flame cut off at the frame edges | `spark` camera pulled back, flame moved inward |
| 33.15–34.65 | medium | builder's face half out of frame | `itself` camera re-aimed left, less push-in |
| 41.82–42.48 | medium | builder's face half out of frame | `click` camera re-aimed left and pulled back |
| 53.82–55.82 | medium | builder cut off at the left edge | `know` camera re-aimed, builder moved inward |

## Recheck
- Fixed: 0.48–1.15, 16.9–17.15, 32.82–33.48, 41.82–42.48, 53.82–55.15.

## Known (not fixed)
- 17.23–17.85 (medium): the edge of the builder's face and helmet still leaves the frame as they recoil from the fire.
- 33.82–34.65 (medium): the builder's helmet and head edge leave the frame at the end of the push-in; face mostly visible.
- 9.48–9.82 (low): the small lunchbox covers the builder's mouth.
- 5.48–5.82 (low): the PETROL BUNK sign is cut at the right edge.
- 43.82 (low): the driver is slightly cut at the left edge as the car leaves.
