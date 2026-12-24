# Motion

Everything moves like hair: it has weight, it resists, it follows through once, it settles. Nothing bounces twice and nothing fades up just because it entered the screen.

| Name | Curve | Time | Used for |
|---|---|---|---|
| Settle | `--ease-settle`: passes its mark by about 4%, returns once | 1000 to 1900ms | Locs that swing, part or drop |
| Draw | `--ease-draw`: quick start, long finish | 700ms | A picture opening from its centre parting |
| Touch | browser default ease | 150ms | Colour change on press or hover |
| Rope | simulated: 16 points, gravity, damping | until still | The Strand when it hangs |

| Moment | What moves | Why |
|---|---|---|
| Arrival | The Strand falls into the light (One Light) or the curtain parts (The Parting) | Says "locs" before a word is read |
| Scroll and touch | The hanging loc sways away from the finger | Shows weight; rewards touch |
| Slot chosen | The coil winds on, or the next loc drops to length | Progress you can feel |
| Passion speaking | The loc carries a wave along its length | Shows who has the turn |

**Limits.** Transform, opacity and clip-path only, except The Strand's canvas, which draws thin slices of one prepared image. It stops drawing when still or off screen. With reduced motion or data saver it is drawn once, at rest. Target is 60fps on a mid-range Android; this has not been measured on a real phone yet.
