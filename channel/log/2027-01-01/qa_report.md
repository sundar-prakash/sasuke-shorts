# QA report: Let's Build an ATM From a Shoebox
Sheets: 22 · Frames: 194 · Clean frames: 173 (89%) · Verdict: FIX

| Second(s) | Severity | What is wrong | Fix |
|---|---|---|---|
| 15.15–16.82 | medium | customer's head and hair cut off by the right edge while prying the safe | pull the `rope` shot camera back and re-centre it |
| 48.15–51.15 | medium | TAKE CARD screen and red X cut in half at the left edge | wider, re-centred `cardout` and `nocash` cameras |
| 57.82–59.15 | medium | same cropped TAKE CARD screen on the loop-closer | same framing for the `click` shot |
| cover | medium | screen reads "AKE ARD" | wider cover camera |

## Recheck
- Customer is whole in the pry-bar shot.
- TAKE CARD and the red X are fully in frame in all three card-slot shots.
- Cover shows the whole TAKE CARD screen; face, headline and arrow are clear.
- `check` passes.

## Known (not fixed)
- The yellow arrow beside the card slot is partly off the right edge in the card-slot shots.
- The REJECT bin is cut at the right edge while the notes are stuck (26.85–28.6).
- Stacked notes clip slightly into the shelf around 33.8.
- The cover character's hair touches the right edge.
- The narration (locked) says "most ATMs give your card back first". This varies by country and machine; the upload text says "many".
