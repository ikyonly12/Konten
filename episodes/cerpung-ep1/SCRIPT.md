# Cerpung EP1 (benchmark 30 dtk) — "My Shadow Quit"

## Konsep
Theo (9, anak AS, rim cyan) bangun pagi dan bayangannya, Pip (kartu bayangan
ungu, rim magenta), **mengundurkan diri** — meninggalkan catatan di trotoar.
Theo mengejar Pip dari penyeberangan sekolah (pagi cerah, tanpa glow) ke
underpass (interior hangat, echo, debu berkas cahaya) sampai atap gedung saat
senja. Ternyata Pip pergi karena Theo, malu ditertawakan saat jatuh, berteriak
"stop following me" — dan bayangan ikut jatuh setiap hari tanpa bisa menangis.
Payoff: Theo menawarkan Pip berjalan **di samping**, bukan di belakang.
Callback punchline: "Fine. But on Fridays, I lead." Loop: frame akhir = komposisi
hook (trotoar pagi) tetapi Pip di depan, Theo mengikuti — echo loop.

Anti-repetisi: bukan kereta salju, bukan mercusuar/dermaga, bukan pachinko,
bukan savana. Struktur = kejar + rekonsiliasi emosional; 3 kondisi cahaya
(siang cerah / interior / senja) membuktikan matriks adaptasi STYLE.md;
karakter orisinal 3 (Theo, Pip, Mrs. Alvarez penjaga penyeberangan).
Signage in-world: "STOP" paddle, "SCHOOL XING", grafiti underpass
"NO FOLLOWING", papan atap "FRIDAY →". Caption 1 kata sinkron VO
(`caption-words.json`), warna per pembicara.

## Naskah v2 (66 kata, dialog semua, tanpa narator) — dipotong dari 80 kata v1 untuk pacing
| # | Waktu (dtk) | Set | Pembicara | Baris | Ekspresi / aksi per beat |
|---|---|---|---|---|---|
| 1 | 0,06–1,63 | 1 penyeberangan pagi | THEO | "My shadow quit this morning!" | CU Theo gasp O-mouth, menunjuk tanah kosong di kakinya; hook paradoks ≤2,7 dtk |
| 2 | 1,91–3,98 | 1 | THEO | "It left a note: stop stepping on me!" | Insert catatan kertas di trotoar, tangan Theo gemetar; SFX kertas |
| 3 | 4,30–5,98 | 1 | MRS. ALVAREZ | "Theo, shadows don't quit." | Medium, senyum kaku deadpan, paddle STOP turun; alis asimetris |
| 4 | 6,22–7,30 | 1 | THEO | "Why is yours waving?!" | Re-hook: bayangan Mrs. Alvarez melambai sendiri; mata Theo lebar, tunjuk thrust+overshoot; bel sekolah |
| 5 | 7,60–9,61 | 2 underpass | THEO | "Pip! Wait! I'm sorry!" | Tracking lari masuk underpass, lengan 3-segmen berayun siku lentur, langkah + echo |
| 6 | 9,87–11,83 | 2 | PIP | "You said stop following me!" | Pip muncul di dinding, arms crossed, side-eye licik→sakit; rim magenta menyala lampu praktis |
| 7 | 12,11–13,55 | 2 | THEO | "Kids laughed when I fell." | CU Theo menunduk, blush malu, bahu turun; flash insert siluet jatuh (0,6 dtk) |
| 8 | 13,89–16,05 | 2 | PIP | "I fell too. Every day." | Pip meniru jatuh perlahan di dinding, ekspresi sedih; jeda hening musik turun |
| 9 | 16,35–17,75 | 2 | THEO | "I didn't know it hurt." | Theo berlutut, tangan terulur ragu; mata berkaca |
| 10 | 18,05–21,33 | 2→3 tangga | PIP | "Shadows feel everything. We can't cry." | CU Pip, kelopak separuh; kamera push-in, Pip naik tangga ke cahaya senja; hening pra-payoff |
| 11 | 22,05–23,64 | 3 atap senja | THEO | "Walk beside me. Side by side." | Wide atap oranye-ungu, Theo mengulurkan tangan dua lengan presentasi; partikel debu emas |
| 12 | 23,90–24,84 | 3 | PIP | "Beside you?" | CU Pip kaget, alis naik, kepala miring; rim senja oranye |
| 13 | 25,06–26,25 | 3 | THEO | "Beside me. Forever." | Theo senyum grin mata tertutup, angguk; Pip melompat ke samping, burst sparkle |
| 14 | 26,57–29,02 | 3→loop 1 | PIP | "Fine. Fridays, I lead!" | Pip hands-on-hips bangga, menunjuk ke depan; cut match-on-action ke trotoar pagi, Pip di depan memimpin, Theo mengikuti tertawa; frame akhir bergerak = loop ke hook |

Shot visual turunan: 16 beat gambar (14 baris + insert catatan + insert flash
jatuh), rata-rata ±1,8 dtk; cut hanya antar set (match-on-action lari/naik
tangga), dalam set long-take kamera truck/push-in sesuai aturan v3.

## Audio
- VO v2: **Pocket TTS (Kyutai)** preset saja, per FRASA (`audio-phrases-v2/`,
  `gen_vo.py`, 3 take/frasa pilih median): Theo=`marius`, Pip=`javert`,
  Mrs. Alvarez=`alba`. Jeda emosi antar frasa terkontrol (Theo intrinsik
  ±260 wpm di baris pendek), silence internal Pip di-cap 0,15 dtk.
  Post rubberband: Theo +2 st tempo **0,94**; Pip +1 st tempo **1,00** +
  echo 95 ms di underpass; Mrs. Alvarez tempo 1,00. Tanpa gap squeeze
  (gap eksplisit, median 0,30 dtk, pra-payoff 0,72 dtk).
  Terukur: 66 kata, span **136,8 wpm**, artikulasi **159,6 wpm**
  (v1: 80 kata, Theo 264 wpm, baris pengakuan 438 wpm).
- Musik: bed prosedural kontinu 112 BPM (pluck arpeggio + pad + bass,
  Am–F–C–G, lift C mayor di payoff), ducking sidechain VO −7 dB, arc dinamik
  + dip pra-payoff. Tanpa trek eksternal.
- SFX diegetik sintetis: kertas catatan, bel sekolah, whoosh transisi set,
  langkah lari + echo, tetesan underpass, langkah kerikil atap, chime motif
  penutup. Ambience per set: burung+lalulintas pagi / hum+tetes interior /
  angin atap senja. Semua prosedural seeded di `mix.py` (deterministik).
- Master v2: `master-30s.wav` 48 kHz stereo **30,000 dtk**, terukur
  **−13,97 LUFS-I, TP −1,50 dBTP, LRA 2,3** (ffmpeg loudnorm 2-pass);
  `master-30s.mp3` 192 kbps. `premaster.wav` sebelum loudnorm.
- Caption: `caption-words.json` (faster-whisper small.en, word timestamps,
  64/66 kata terdeteksi) + `timeline.json`. Caption 1 kata TETAP di tengah
  (540,1120). Catatan jujur: whisper masih melewatkan "Pip!" dan "Walk"
  (timing diinterpolasi dari struktur frasa); sisanya terbaca persis
  termasuk "Shadows feel everything. We can't cry." dan
  "Fine. Fridays, I lead!".

## Lisensi (dicatat untuk ledger)
- Pocket TTS: kode MIT; weights `pocket-tts-without-voice-cloning` **CC BY 4.0**
  (atribusi Kyutai wajib di deskripsi/ledger).
- Preset `marius` + `javert`: Unmute Voice Donation Project, **CC0**.
- Preset `alba`: rekaman Alba MacKenna via Kyutai `tts-voices`, **CC BY 4.0**
  (atribusi Alba MacKenna + Kyutai).
- Dihindari: `cosette` (Expresso) dan `jean` (EARS) = CC BY-NC, tidak komersial.
- Musik/SFX/ambience: prosedural buatan sendiri di `mix.py`, tanpa sampel pihak
  ketiga. Fallback Kokoro blend tidak dipakai karena Pocket lolos lisensi.
- Atribusi yang harus menyertai publikasi: "Voice synthesis: Pocket TTS by
  Kyutai (CC BY 4.0); preset voice 'alba' from recordings by Alba MacKenna
  (CC BY 4.0); 'marius'/'javert' CC0 voice donations."
