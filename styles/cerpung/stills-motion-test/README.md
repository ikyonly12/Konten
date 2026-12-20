# Cerpung motion test — anti-gepeng proof clip (2026-12-20)

Scene: `src/scenes/CerpungMotionTest.tsx` + choreography/atmosphere data in
`src/scenes/cerpungMotionData.ts` (single source of truth shared with the
gate). 15.0 s, 450 frames, 1080×1920, 30 fps. Rendered via GitHub Actions
shard workflow (run 50621457567, 15 shards, commit `cf528f9` on `cerpung`),
not locally. Dialogue is visual (lip-sync + subtitle capsules); audio track
is silent — no VO was in scope for this proof.

## Why the old wide shot looked gepeng, and the staging fix
Old shot 1 (f30): camera azimuth to keeper 30.1° / Mia 21.6°, but cards only
rotY +8.0° / −8.0° (Mia even turned the wrong way) → residual yaw
22.1° / 29.7°, card width compressed to 0.93× / 0.87×.
Fix, three layers:
1. **Frontal-cone staging** — camera azimuth to any character never exceeds
   20° wide / 15° medium / 10° CU (asserted per frame; measured max
   17.6° / 14.2° / 4.2°).
2. **Cheat angle** — each card yaws 72% of the way toward camera around its
   ground pivot (feet/shadow stay planted), leaving residual yaw ≤4.9°
   everywhere (width ≥0.996×).
3. **Drawn 3/4 variants** — travel/attention direction is artwork (face
   shifted in hood/beard, far eye compressed, legs stepping sideways),
   never achieved by turning the card side-on.

## Shots (cut on action throughout)
1. Wide walk-in — Mia walks in waving, footprints appear in the snow;
   camera truck R + push-in + pedestal down.
2. Medium two-shot — keeper anticipation crouch → point at the lighthouse
   (overshoot/settle); push-in + truck R.
3. CU reaction — rack focus foreground lantern → Mia, gasp, hop with
   squash-and-stretch; truck R + push-in.
4. Medium tracking walk-and-talk — both walk screen-left in drawn 3/4,
   lantern swinging with lag; tracking truck L + pedestal up.
5. Wide hero — pull-back + pedestal up, both wave, ship blinks back twice.
Acting throughout: pivot arms, walk cycle + bounce, breathing (2.8 s),
seeded blinks, lip-sync envelope, scarf-tail/pompom secondary motion,
breath steam in the cold.

## Atmosphere (measured, gate-report.json)
Three snow depth planes (foreground bokeh / sharp mid / background),
golden light dust, deck sparkles, mist sheets, depth fog, lighthouse beam
+ lamp shaft (fresnel-softened cones), festoon + rail string lights,
treeline silhouettes, moon glitter on the sea, wet-deck reflection
streaks, boat/chimney steam, icicles, sled/bucket/rope set dressing,
split-tone grade + vignette, bloom.
Projected readability (median per frame, sampled every 10 frames):
snow-bg 124 readable (6.7 px), snow-mid 99 (13.9 px), snow-fg-bokeh 7
(86 px soft discs) = **230 phone-readable flakes/frame**; light dust 26,
deck sparkles 81. Readable = ≥6 px at 1080 wide (≈2.2 px on a 390 px
phone) and alpha ≥0.3; bokeh ≥18 px.

## Gate (`scripts/cerpung-motion-gate.mjs`, all PASS)
- Yaw: max residual wide 4.93° (budget 20), medium 3.98° (15), CU 1.18°
  (10); hard cap 25° never approached. Per-frame data: `pose-data.json`.
- Particles: thresholds above, all pass.
- Motion (master MP4): frame-diff mean 5.95, median 5.26, near-static
  0.0%, last-second mean 5.05 (no frozen ending).

## Files
- `before-wide-old.png` / `after-wide-new.png` / `before-after-wide.png`
- `shot1..5-*.png` extracted from the master, `contact-sheet.png`
- `pose-data.json` (camera/character pose per frame), `gate-report.json`
- Master + WhatsApp MP4s delivered to `~/workspace/your_files/`
  (1080×1920 33 MB; 720×1280 6.5 MB).

## Honest weak points
Ship silhouette sits far right and reads mostly by its blink halo;
moon disc is a plain bright circle; hills still hint at cones behind the
treeline; mouth shapes are an amplitude envelope, not a viseme set;
keeper's white brows/eyes merge at small sizes.
