# QA report: Build a Lift in 60 Seconds
Sheets: 21 · Frames: 187 · Clean frames: about 149 (80%) · Verdict: FIX

| Second(s) | Severity | What is wrong | Fix |
| :- | :- | :- | :- |
| 46.8–47.5, 51.1–51.9, 55.4–56.8 | high | the large LIFT sign covers the rider, often the whole face | sign shown only in the cheer and early win shots |
| 45.4–47.5, 55.4–59.2 | medium | glass floor doors and blue frames cross the rider's face | floor doors hidden in the drop, phew, ride and sneak shots |
| 47.8–49.2 | medium | brake wedges flicker (z-fighting with their housings) | wedges moved slightly forward |
| 4.1–5.4 | medium | passenger and basket cut off at the right edge | strain shot reframed wider |
| 8.6–9.0 | medium | builder cut off at the lower left | climb shot end position reframed |
| 11.3–11.6 | medium | passenger half out of frame | bang shot pulled back |
| 21.0–21.3 | medium | passenger clipped at the right edge on the seesaw | seesaw shot pulled back |
| 40.0–41.5 | medium | only the top of the passenger's head peeks in at the bottom | rider hidden in the rope close-up |

## Recheck
`check` passed. The first run timed out on startup ("scene sent nothing in 180 s") and passed on one retry with no code change.
All rows above are fixed in the rechecked frames: the rider is clear of the sign and doors, the wedges are solid, and the characters are inside the frame.

## Known (not fixed)
- 1.8–2.5: the caption sits over the TOTALLY SAFE tag.
- 16–17.8: the motor wheel is cropped at the left; 17.8 is briefly an empty shaft.
- 26.8: builder cut at the left edge for one frame as the whip starts.
- 32.8–33.5: the floor number is partly behind the STEP 4 badge.
- 49.5–51: the doorstop close-up is plain and the doorknob goes off the top.
- 53.4–55.2: the rider is small and partly behind the floor doors and caption in the wide cheer shot.
- 11.4, 56.8–57.5: basket or cabin edge slightly cropped.
