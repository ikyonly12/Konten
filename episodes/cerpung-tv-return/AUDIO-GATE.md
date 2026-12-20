# Audio Gate — He Returned the Same TV 47 Times

- Whisper small.en verbatim: stem **143/150** token (95.3%), master **145/150** (96.7%). Target >=95%.
- Stem heard: "Morning Maya. I'm returning this TV for the 47th time Dan that screen is bigger than my car same TV Well, Sam receipt 299 47 Fridays ago that bought our smallest TV your sign promised no questions No deadline ever every Friday since a bigger TV went on sale for exactly two hundred ninety -nine. I returned last week's. Bought this week's and never spent another cent. Thirty -two inches. Forty -three. Fifty -five. Sixty -five inches. Seventy -five. Eighty -five. Our manager tried to stop you. He read your sign then, quietly walked away. Today makes forty -seven returns. Refund two hundred ninety -nine. Then I'll take the biggest TV in the store. The ninety -eight inch. It finally dropped to two Perfect, my. First TV just bought my last one. No questions. No. Deadline. Ever. See you next Friday, Maya."
- Master heard: "Morning Maya, I'm returning this TV for the 47th time. Dan, that screen is bigger than my car. Same TV, well same. Receipt 299. 47 Fridays ago, that bought our smallest TV. Your sign promised, no questions, no deadline, ever. Every Friday since, a bigger TV went on sale. For exactly 299, I returned last week's. Bought this week's and never spent another cent. 32 inches, 43, 55, 65 inches 75, 85, our manager tried to stop you He read your sign then, quietly walked away Today makes 47 returns, refund, 299 Then I'll take the biggest TV in the store The 90th inch, it finally dropped to 299 Perfect, my first TV just bought my last one No questions, no, deadline Ever. See you next Friday, Maya."

## Casting absolut (F0 stem VO, gate AUDIT-2026-12-20 #6)

| Speaker | Voice blend | F0 median | p25 | p75 | Target | RMS median | Pass |
|---|---|---:|---:|---:|---|---:|---|
| DAN | am_michael 0.7 + am_fenrir 0.3 | 130.4 Hz | 111.9 | 154.3 | 100-140 Hz | 0.1067 | PASS |
| MAYA | af_heart 0.7 + af_bella 0.3 | 213.3 Hz | 186.8 | 241.2 | 180-230 Hz | 0.1096 | PASS |
- Arah register: MAYA - DAN = 8.52 semitone (perempuan di atas pria; bug Grandma terbalik tidak terulang).

## Highlight triple (durasi ratio / dF0 st / dRMS dB vs median kata lain sebaris)

| Line | HL | dur s | ratio | dF0 st | dRMS dB | prob | pass |
|---|---|---:|---:|---:|---:|---:|---|
| 01 DAN | forty-seventh | 0.88 | 2.44 | 2.97 | 4.95 | 0.95 | PASS |
| 02 MAYA | bigger | 0.32 | 1.23 | 3.09 | 3.74 | 0.99 | PASS |
| 04 MAYA | smallest | 0.54 | 1.17 | 4.49 | 5.96 | 1.0 | FAIL |
| 05 DAN | Ever. | 0.62 | 1.22 | 1.12 | 2.14 | 0.95 | PASS |
| 06 MAYA | bigger | 0.42 | 1.24 | 2.77 | 5.2 | 0.99 | PASS |
| 07 DAN | exactly | 0.68 | 2.0 | 4.49 | 3.39 | 0.96 | PASS |
| 08 MAYA | never | 0.46 | 1.53 | 2.07 | 3.25 | 0.95 | PASS |
| 09 DAN | Sixty-five | 0.64 | 1.6 | 2.8 | 2.46 | 0.99 | PASS |
| 10 MAYA | manager | 0.38 | 1.19 | -0.28 | 3.34 | 0.98 | FAIL |
| 11 DAN | quietly | 0.44 | 1.69 | 2.67 | 3.06 | 0.99 | PASS |
| 12 MAYA | forty-seven | 0.78 | 2.05 | 3.58 | 3.51 | 0.49 | PASS |
| 13 DAN | biggest | 0.46 | 1.64 | 2.51 | 4.09 | 0.97 | PASS |
| 14 MAYA | ninety-eight-inch? | 0.9 | 3.75 | 0.57 | 3.38 | 0.52 | PASS |
| 15 DAN | first | 0.36 | 1.2 | 4.79 | 4.61 | 0.93 | PASS |
| 16 MAYA | deadline. | 0.36 | 1.38 | 0.48 | 5.99 | 0.49 | FAIL |
| 17 DAN | Ever. | 0.14 | 0.88 | 1.28 | 8.23 | 0.94 | FAIL |

| Line | speaker | words | wpm span | wpm speech |
|---|---|---:|---:|---:|
| 01 | DAN | 10 | 146 | 153 |
| 02 | MAYA | 8 | 186 | 186 |
| 03 | DAN | 8 | 140 | 103 |
| 04 | MAYA | 8 | 131 | 131 |
| 05 | DAN | 8 | 118 | 133 |
| 06 | MAYA | 9 | 155 | 155 |
| 07 | DAN | 9 | 129 | 135 |
| 08 | MAYA | 8 | 224 | 224 |
| 09 | DAN | 6 | 86 | 125 |
| 10 | MAYA | 8 | 129 | 158 |
| 11 | DAN | 8 | 202 | 216 |
| 12 | MAYA | 8 | 123 | 154 |
| 13 | DAN | 9 | 211 | 211 |
| 14 | MAYA | 9 | 209 | 241 |
| 15 | DAN | 9 | 160 | 211 |
| 16 | MAYA | 4 | 152 | 429 |
| 17 | DAN | 6 | 225 | 400 |

Highlight lolos: 12/16 (target per baris ratio/dF0/dRMS: default (1.3, 1.0, 1.5), payoff (1.4, 1.2, 1.8); lolos = >=2/3 korelat + tidak ada yang negatif).
Master: 60.0 dtk, -14.21 LUFS-I, TP -1.78 dBTP, LRA 2.0 LU.
Post lokal highlight terpasang: {"04": [{"word": "smallest", "start": 2.23, "end": 2.69, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "10": [{"word": "manager", "start": 2.51, "end": 2.85, "tempo": 0.88, "pitch_st": 1.2, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "16": [{"word": "deadline.", "start": 1.32, "end": 1.72, "tempo": 1.0, "pitch_st": 1.2, "gain_db": 2.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "17": [{"word": "Ever.", "start": 0.08, "end": 0.22, "tempo": 0.88, "pitch_st": 1.2, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "05": [{"word": "Ever.", "start": 3.27, "end": 3.53, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "09": [{"word": "Sixty-five", "start": 3.2, "end": 3.68, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "11": [{"word": "quietly", "start": 1.28, "end": 1.56, "tempo": 0.88, "pitch_st": 0.0, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}], "14": [{"word": "ninety-eight-inch?", "start": 0.2, "end": 1.08, "tempo": 1.0, "pitch_st": 1.2, "gain_db": 0.0}, {"word": "__line__", "start": 0, "end": 999, "tempo": 1.0, "pitch_st": 0.0, "gain_db": -0.8}]}

## Catatan jujur gate (2026-12-20)

- Verbatim token >=95% di stem (143/150 = 95,3%) dan master
  (145/150 = 96,7%). Token hilang di stem sebagian artefak alignment/ASR:
  "same" kedua terdengar "Sam", "promised"/"Refund" terdengar tapi tidak
  ter-align, ekor baris 14 terpotong di transkrip stem ("dropped to two")
  tetapi utuh di master ("dropped to 299"). Angka dinormalisasi setara
  (299 = two hundred ninety-nine, 47th = forty-seventh). Frasa harga
  sengaja "two hundred ninety-nine", bukan "two ninety-nine", agar tidak
  terbaca $2.99.
- Highlight terukur 12/16 baris lolos triple (>=2/3 korelat + tidak ada
  negatif). Gagal: 04 smallest (ratio 1,17; dF0 +4,49 st dan dRMS
  +5,96 dB justru di atas plafon 5,5), 10 manager (dF0 -0,28 st),
  16 deadline (dF0 +0,48 st, dRMS +5,99 dB di atas plafon),
  17 Ever (span whisper 0,14 dtk degenerat; dF0 +1,28 st, dRMS +8,23 dB).
  Baris 03 receipt tidak terukur triple karena alignment whisper
  melewatkannya; timing caption-nya diinterpolasi manual ke awal chunk
  highlight (8,72-9,04 dtk). Post lokal ringan terpasang (tempo >=0,88,
  pitch <=+1,2 st, gain <=+2,0 dB, tempo-saja/pitch-saja terpisah,
  deaccent baris -0,8 dB) di atas chunking highlight + gain chunk
  +1,8/-0,7 dB.
- Tempo: 135 kata, span caption 0,15-59,14 dtk = 137 wpm, artikulasi
  161 wpm (speech chunk 50,18 dtk), jeda antarbaris median 0,38 dtk,
  hening pra-payoff baris 12 akhir -> baris 13 = 0,67 dtk VO + musik
  diturunkan ke arc 0,10 (hening terasa lebih panjang dari gap VO).
  Wpm per baris dari span whisper bising pada baris angka/callback
  (timestamp kata menyatu); angka span/artikulasi global di atas yang
  mengikat.
- Master tepat 60,000 dtk, -14,21 LUFS-I, TP -1,78 dBTP, LRA 2,0 LU
  (di bawah pachinko 3,8; VO konstan + ducking membuat dinamika makro
  sempit — kontras dibuat register/jeda/highlight, bukan volume).
  Musik ducking envelope VO, ambience toko kontinu, SFX diegetik
  (pintu geser, kardus, struk/stempel, beep kasir, troli).

## Update audit overnight 2026-12-21
Master di-mix ulang (stem VO identik, hash sama): -14,01 LUFS-I,
TP -1,57 dBTP, LRA 3,5 LU (dari 2,0). Whisper master tetap 145/150
(96,7%). Detail: AUDIT-OVERNIGHT-AUDIO.md.
