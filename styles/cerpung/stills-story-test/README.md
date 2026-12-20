# Cerpung storytelling test stills (2026-12-20)

Scene: `src/scenes/CerpungStoryTest.tsx` — original characters (lighthouse
keeper, cyan rim; Mia, orange rim) drawn procedurally on canvas as 2D cards
(thick outline, per-character rim-light shader, glow silhouette, contact
shadow) acting in a Three.js snowy night pier. Deterministic pure function
of frame (seeded RNG, quantised lip-sync mouth). Rendered locally with
`remotion still --gl=angle` at full 1080×1920 (scale 1.0).

## Night story — "The Last Light" (`CerpungStoryTest`, 240f = 4×60f)
- `shot1-wide.png` f30 — wide establishing: pier, lighthouse, lamp, title.
  Mia asks: "You really keep the light on all night?"
- `shot2-two-shot.png` f90 — medium two-shot, keeper points at the light:
  "Every night. The ships are counting on it."
- `shot3-cu-reaction.png` f150 — CU reaction, keeper's edge in frame:
  "Even in a snowstorm?!"
- `shot4-ots-insert.png` f210 — OTS (keeper's back foreground) + lantern
  insert in Mia's hands: "Especially in a snowstorm."

## Condition adaptation proof (same characters/world)
- `condition-day.png` (`CerpungDay`) — neon rim/glow OFF. Shared warm sun
  rim from the right, glow 0.06, saturation 1.16, warm-brown outline tint,
  softer contact shadow, lighthouse/lamp/lantern unlit, light subtitle
  capsule. Readable, no night-glow weirdness.
- `condition-dusk.png` (`CerpungDusk`) — sunset rim (keeper #ff7a4d, Mia
  #ffb84d) from the right, glow 0.24, pink-purple-orange palette, lamps on.
- `condition-interior.png` (`CerpungInterior`) — keeper's cottage: warm
  practicals (fireplace left, hanging lamp) vs blue night window (right,
  moon + lighthouse silhouette). Rim follows the practicals: keeper warm
  amber from fireplace side, Mia cool blue from window side. Mug prop
  replaces the lantern indoors.

## Rim/glow adaptation matrix used
| condition | rim | glow | saturation | outline | shadow | bloom |
|---|---|---|---|---|---|---|
| night | per-character neon (cyan/orange) | 0.20 | 1.02 | navy | 0.78 | 0.38 @0.88 |
| day | shared warm sun #fff0c4 | 0.06 | 1.16 | warm brown 0.55 | 0.42 | 0.16 @0.88 |
| dusk | sunset orange both | 0.24 | 1.10 | plum 0.30 | 0.55 | 0.42 @0.85 |
| interior | practical-driven (amber/blue) | 0.22/0.18 | 1.05 | dark warm 0.25 | 0.50 | 0.42 @0.85 |

## Honest assessment
Works: dialogue coverage (wide/two-shot/CU/OTS) reads clearly; rim identity
survives night, adapts believably day/dusk/interior; two-temperature light,
snow particles, contact shadows, subtitle capsules all present; characters
are cute and legible at thumbnail size.
Weak: background hills still read as low pyramids; lighthouse beam has a
hard straight edge; snow patches on the deck are flat discs; keeper's white
brows/beard sit close to bloom threshold in dusk/interior; interior fireplace
is partly cropped by design of the frame; card characters have no turn-around
except keeper back view — profile/3-4 acting still unproven. Mouth shapes are
open/closed only (no viseme set yet).
