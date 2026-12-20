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

## Naskah final (80 kata, dialog semua, tanpa narator)
| # | Waktu (dtk) | Set | Pembicara | Baris | Ekspresi / aksi per beat |
|---|---|---|---|---|---|
| 1 | 0,06–1,06 | 1 penyeberangan pagi | THEO | "My shadow quit this morning!" | CU Theo gasp O-mouth, menunjuk tanah kosong di kakinya; hook paradoks ≤2,7 dtk |
| 2 | 1,22–3,49 | 1 | THEO | "It left me a note. Stop stepping on me!" | Insert catatan kertas di trotoar, tangan Theo gemetar; SFX kertas |
| 3 | 3,69–5,48 | 1 | MRS. ALVAREZ | "Theo, honey, shadows don't quit." | Medium, senyum kaku deadpan, paddle STOP turun; alis asimetris |
| 4 | 5,61–6,86 | 1 | THEO | "Then why is yours waving at me?!" | Re-hook: bayangan Mrs. Alvarez melambai sendiri; mata Theo lebar, tunjuk thrust+overshoot; bel sekolah |
| 5 | 7,17–8,90 | 2 underpass | THEO | "Pip! Wait for me! I'm sorry!" | Tracking lari masuk underpass, lengan 3-segmen berayun siku lentur, langkah + echo |
| 6 | 9,06–11,07 | 2 | PIP | "You said, stop following me!" | Pip muncul di dinding, arms crossed, side-eye licik→sakit; rim magenta menyala lampu praktis |
| 7 | 11,30–12,51 | 2 | THEO | "The other kids laughed when I fell." | CU Theo menunduk, blush malu, bahu turun; flash insert siluet jatuh (0,6 dtk) |
| 8 | 12,72–15,98 | 2 | PIP | "I tripped too. Every single day." | Pip meniru jatuh perlahan di dinding, ekspresi sedih; jeda hening musik turun |
| 9 | 16,33–17,15 | 2 | THEO | "I didn't know it hurt you." | Theo berlutut, tangan terulur ragu; mata berkaca |
| 10 | 17,38–20,46 | 2→3 tangga | PIP | "Shadows feel everything. We just can't cry." | CU Pip, kelopak separuh; kamera push-in, Pip naik tangga ke cahaya senja; hening pra-payoff |
| 11 | 20,93–22,57 | 3 atap senja | THEO | "Walk with me. Side by side." | Wide atap oranye-ungu, Theo mengulurkan tangan dua lengan presentasi; partikel debu emas |
| 12 | 22,78–23,67 | 3 | PIP | "Beside you?" | CU Pip kaget, alis naik, kepala miring; rim senja oranye |
| 13 | 23,83–25,06 | 3 | THEO | "Beside me. Forever." | Theo senyum grin mata tertutup, angguk; Pip melompat ke samping, burst sparkle |
| 14 | 25,36–28,55 | 3→loop 1 | PIP | "Fine. But on Fridays, I lead!" | Pip hands-on-hips bangga, menunjuk ke depan; cut match-on-action ke trotoar pagi, Pip di depan memimpin, Theo mengikuti tertawa; frame akhir bergerak = loop ke hook |

Shot visual turunan: 16 beat gambar (14 baris + insert catatan + insert flash
jatuh), rata-rata ±1,8 dtk; cut hanya antar set (match-on-action lari/naik
tangga), dalam set long-take kamera truck/push-in sesuai aturan v3.

## Audio
- VO: **Pocket TTS (Kyutai)** preset saja, per baris (`audio-lines/`, `gen_vo.py`):
  Theo=`marius`, Pip=`javert`, Mrs. Alvarez=`alba`. Post rubberband ringan:
  Theo +2 st tempo 1,12; Pip +1 st tempo 1,10 + echo 95 ms di underpass;
  Mrs. Alvarez tempo 1,10. (Post agresif +3 st formant-shifted terbukti
  merusak intelligibility payoff — diturunkan.)
- Musik: bed prosedural kontinu 112 BPM (pluck arpeggio + pad + bass,
  Am–F–C–G, lift C mayor di payoff), ducking sidechain VO −7 dB, arc dinamik
  + dip pra-payoff. Tanpa trek eksternal.
- SFX diegetik sintetis: kertas catatan, bel sekolah, whoosh transisi set,
  langkah lari + echo, tetesan underpass, langkah kerikil atap, chime motif
  penutup. Ambience per set: burung+lalulintas pagi / hum+tetes interior /
  angin atap senja. Semua prosedural seeded di `mix.py` (deterministik).
- Master: `master-30s.wav` 48 kHz stereo **30,000 dtk**, terukur
  **−14,51 LUFS-I, TP −1,77 dBTP, LRA 3,1** (ffmpeg loudnorm); `master-30s.mp3`
  192 kbps untuk dengar cepat. `premaster.wav` sebelum loudnorm.
- Caption: `caption-words.json` (faster-whisper small.en, word timestamps,
  77 kata terdeteksi) + `timeline.json` (start/end per baris dari mix).
  Gate verbatim: hook, "shadows don't quit", "stop following me",
  "Shadows feel everything. We just can't cry.", "Side by side / Beside you /
  Beside me. Forever.", "Fine. But on Fridays, I lead." terbaca persis.
  Catatan jujur: whisper melewatkan nama "Pip!" (terdengar "Whoop") dan
  "Walk with me" di baris 11 (hanya "Side by side" terdeteksi) — onset baris
  Pocket lembut; dengarkan manusia untuk vonis akhir, atau naikkan gain onset
  bila perlu.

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
