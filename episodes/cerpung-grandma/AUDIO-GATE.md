# Audio Gate — Grandma's Wi-Fi Password

- Whisper small.en verbatim: stem **142/146** token, master **141/146** token.
- Stem heard: "Grandma, my homework video call starts in five minutes. Please, what's the Wi -Fi password? The screen is locked. Oh dear, I hid that password from burglars and from myself. But I left myself clues. Start with the fridge, sweetheart. On the recipe note. First, my favorite grandson. That's me. L -E -O, one clue down. Now the old photo. The year I married your grandpa. 1962, so far. Leo, 1962. Mochi guards the ending. Check the tag on her collar. Her tag says, wait, ehh, exclamation mark. Really? Okay, Leo 1962. Exclamation mark, typing. It failed? Grandma. The router is blinking red. Read the little router sticker, dear. Caps lock. Grandma. Capital L, E, O, 1962. Exclamation mark. Green light. It worked. I'm in, Grandma. Of course, sweetheart. You are simply unforgettable. Plus punctuation, Grandma. Plus punctuation!"
- Master heard: "Grandma, my homework video call starts in five minutes. Please, what's the Wi -Fi password? The screen is locked. Oh dear, I hid that password from burglars and from myself, but I left myself clues. Start with the fridge, sweetheart. On the recipe note, first, my favorite grandson. That's me, L -E -O, one clue down. Now the old photo, the year I married your grandpa. 1962, so far, Leo, 1962. Mochi guards the ending. check the tag on her collar her tag says wait an exclamation mark really okay Leo 1962 exclamation mark typing it failed grandma the router is blinking red read the little router sticker dear caps lock grandma capital L oh 1962 exclamation mark green light it worked I'm in grandma of course sweetheart you who are simply unforgettable. Plus punctuation, Grandma. Plus punctuation."

| Line | HL | dur s | ratio | ΔF0 st | ΔRMS dB | prob | pass |
|---|---|---|---|---|---|---|---|
| 01 LEO | five | 0.3 | 1.07 | 4.21 | 4.97 | 0.54 | FAIL |
| 02 LEO | password? | 0.4 | 1.67 | -0.1 | -0.67 | 1.0 | FAIL |
| 03 GRANDMA | myself. | 0.42 | 2.1 | 0.0 | 1.75 | 1.0 | FAIL |
| 04 GRANDMA | fridge, | 0.48 | 2.18 | -1.64 | -1.48 | 0.94 | FAIL |
| 05 LEO | grandson. | 0.38 | 3.17 | None | 2.2 | 1.0 | FAIL |
| 06 LEO | L-E-O! | 0.76 | 3.62 | -5.1 | 7.62 | 0.72 | FAIL |
| 07 GRANDMA | married | 0.56 | 1.87 | 2.08 | 1.19 | 0.91 | PASS |
| 08 LEO | sixty-two. | 0.58 | 1.61 | None | -7.49 | 1.0 | FAIL |
| 09 GRANDMA | collar. | 0.58 | 2.23 | -0.09 | -4.39 | 0.97 | FAIL |
| 10 LEO | exclamation | 0.14 | 0.58 | None | -4.64 | 0.99 | FAIL |
| 11 LEO | exclamation | 0.26 | 0.5 | 0.19 | -3.71 | 0.97 | FAIL |
| 12 LEO | red! | 0.38 | 1.12 | -2.58 | 8.5 | 0.99 | FAIL |
| 13 GRANDMA | Caps | 0.36 | 1.29 | -0.34 | -5.25 | 0.93 | FAIL |
| 14 LEO | Capital | 0.36 | 0.9 | 6.43 | 1.4 | 0.8 | FAIL |
| 15 LEO | Green | 0.22 | 0.85 | 0.48 | 1.12 | 0.99 | FAIL |
| 15 LEO | worked! | 0.34 | 1.31 | 0.81 | 6.02 | 1.0 | FAIL |
| 16 GRANDMA | unforgettable. | 0.52 | 2.36 | -1.61 | 1.13 | 0.99 | FAIL |
| 17 LEO | punctuation! | 0.56 | 0.93 | -3.51 | 7.22 | 0.7 | FAIL |

| Line | speaker | words | wpm span | wpm speech |
|---|---|---|---|---|
| 01 | LEO | 9 | 171 | 188 |
| 02 | LEO | 9 | 200 | 239 |
| 03 | GRANDMA | 11 | 204 | 234 |
| 04 | GRANDMA | 10 | 173 | 234 |
| 05 | LEO | 8 | 183 | 348 |
| 06 | LEO | 6 | 144 | 212 |
| 07 | GRANDMA | 10 | 186 | 213 |
| 08 | LEO | 7 | 156 | 223 |
| 09 | GRANDMA | 10 | 151 | 166 |
| 10 | LEO | 8 | 163 | 308 |
| 11 | LEO | 7 | 167 | 184 |
| 12 | LEO | 8 | 168 | 212 |
| 13 | GRANDMA | 9 | 163 | 307 |
| 14 | LEO | 6 | 118 | 129 |
| 15 | LEO | 7 | 157 | 233 |
| 16 | GRANDMA | 7 | 152 | 200 |
| 17 | LEO | 5 | 100 | 113 |

Highlight lolos: 1/18. Post lokal terpasang: {"01": [{"word": "five", "start": 2.32, "end": 2.6, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 0.0}], "02": [{"word": "password?", "start": 1.21, "end": 1.59, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 2.5}], "03": [{"word": "myself.", "start": 2.98, "end": 3.4, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 1.45}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.0}], "04": [{"word": "fridge,", "start": 2.17, "end": 2.65, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.0}], "05": [{"word": "grandson.", "start": 2.28, "end": 2.66, "tempo": 1.0, "pitch_st": 0.0, "gain_db": 2.27}], "06": [{"word": "L-E-O!", "start": 0.83, "end": 1.57, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 0.0}], "08": [{"word": "sixty-two.", "start": 2.23, "end": 2.79, "tempo": 1.0, "pitch_st": 0.0, "gain_db": 2.5}], "09": [{"word": "collar.", "start": 2.84, "end": 3.44, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.0}], "10": [{"word": "exclamation", "start": 1.63, "end": 2.09, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 2.5}], "11": [{"word": "exclamation", "start": 2.16, "end": 2.42, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 2.5}], "12": [{"word": "red!", "start": 2.45, "end": 2.83, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 0.0}], "13": [{"word": "Caps", "start": 1.92, "end": 2.28, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.0}], "14": [{"word": "Capital", "start": 0.05, "end": 0.41, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.5}], "15": [{"word": "Green", "start": 0.0, "end": 0.22, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.5}, {"word": "worked!", "start": 1.0, "end": 1.3, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 0.0}], "16": [{"word": "unforgettable.", "start": 2.25, "end": 2.79, "tempo": 1.0, "pitch_st": 1.0, "gain_db": 2.5}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.0}], "17": [{"word": "punctuation!", "start": 1.46, "end": 2.04, "tempo": 0.88, "pitch_st": 1.0, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -1.5}]}

## Catatan jujur gate (2026-12-20)

- Verbatim: stem 142/146 token, master 141/146 (whisper small.en).
  4 token "hilang" di stem adalah artefak alignment (`note:`, `far:`,
  `Okay:` sebenarnya terdengar; `an` terdengar `and`). Di master,
  `E` pada "Capital L-E-O" terdengar `oh`. Sisanya verbatim, termasuk
  L-E-O, 1962, exclamation, Caps, Plus punctuation.
- Triple highlight ketat resep VO-V3 (2/3 korelat dalam target + ketiga
  tidak negatif; payoff 3/3): **1/18 lolos penuh** (married). Per korelat:
  ratio durasi >=1,6 pada 9/18, ΔRMS >= target pada 6/18, ΔF0 >= target
  pada 3/18. Kelemahan utama ΔF0: kata highlight di akhir chunk mengalami
  penurunan pitch final alami vs median baris. Pengukuran juga bising:
  span kata whisper bergeser antar-run (mis. exclamation baris 10
  0,46 -> 0,14 dtk) sehingga ΔRMS/ΔF0 per kata tidak stabil.
- Post lokal agresif (pitch segmen +2,5 st, gain +4,5 dB) **diuji dan
  dibatalkan**: verbatim stem turun 142 -> 137 dan baris 17 hilang dari
  transkrip stem. Master final memakai post ringan saja (pitch <=+1 st,
  gain <=+2,5 dB, tempo >=0,88, terpisah tempo-saja/pitch-saja) di atas
  chunking highlight awal/akhir chunk + gain diarahkan per kelas emosi.
- Leo pitch global +0 st (presence EQ saja), Grandma alba tanpa post
  global. Wpm span per baris 100-204 (Leo maks 200), jeda antarbaris
  0,22-0,4 dtk, beat visual petunjuk di dalam jendela baris.
- Master: tepat 60.000 dtk, -14,06 LUFS, TP -1,69 dBTP (loudnorm
  2-pass, target TP -1,8 agar hasil <=-1,5).
