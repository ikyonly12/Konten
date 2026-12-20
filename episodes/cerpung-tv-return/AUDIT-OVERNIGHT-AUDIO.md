# Audit Overnight Audio + Caption — TV Return 60 dtk (2026-12-21)

Residual yang ditutup: LRA 2,0 (pachinko 3,8), caption tampil 131/135,
envelope VO kosong. Semua angka di bawah terukur dari file, bukan asumsi.
Stem VO tidak berubah sama sekali (sha256 `27e9f310…` sebelum = sesudah),
jadi casting F0, highlight triple, dan artikulasi stem persis seperti
`AUDIO-GATE.md`; yang berubah adalah mix/master/caption/scene-data.

## Hasil akhir

| Metrik | Sebelum | Sesudah | Catatan |
|---|---:|---:|---|
| Integrated | −14,21 LUFS | **−14,01 LUFS** | wav; m4a −14,04, mp3 −14,29 |
| True peak | −1,78 dBTP | **−1,57 dBTP** | ≤ −1,5 ✓ |
| LRA | 2,0 LU | **3,5 LU** | pachinko 3,8; premaster 4,8 |
| Caption tampil | 131/135 | **135/135, dwell ≥4 frame** | geser maks 27 ms dari kata terucap |
| Envelope VO | `{}` (fallback timing kata) | **1800 frame × 2 pembicara** | Dan 734 frame aktif, Maya 639 |
| Whisper master | 145/150 (96,7%) | **145/150 (96,7%)** | m4a 144/150 (96,0%) |
| Durasi | 60,000 dtk | 60,000 dtk | |

## Akar masalah (terukur)

1. **LRA sempit bukan cuma aransemen — mastering ikut menyusutkan.**
   Premaster lama LRA 2,9 → master 2,0. `mix.py` lama memakai
   loudnorm dua-pass `linear=true`, tapi gain +5 dB yang dibutuhkan
   menembus plafon TP sehingga ffmpeg diam-diam jatuh ke mode
   *dynamic* (gain bergerak jendela 3 dtk) dan meratakan dinamika.
   VO stem sendiri LRA 3,2; target RMS per baris lama hanya menyebar
   0,110–0,128 (1,3 dB) sehingga short-term 3 dtk hampir konstan
   (p10 −17,5 / p95 −15,7 dBFS).
2. **Caption 131/135 bukan file caption-nya** (`caption-words.json`
   sudah 135), melainkan `WORDS` di `cerpungTvReturnData.ts` yang
   diturunkan proporsional dari teks beat — dan teks beat menulis
   harga "two ninety-nine" 4×, membuang "hundred" 4 kata. Timing-nya
   juga proporsional, bukan timing VO asli.
3. **Bahkan dengan file caption, 2 kata tidak pernah tampil** di
   30 fps: "I" (24,18) dan "first" (52,90, kata highlight payoff)
   tertimpa kata berikutnya yang mulai di instans yang sama
   (span whisper degenerat 0,08 dtk; total 5 overlap, 8 kata ≤0,10 dtk).
   "first" sebenarnya terucap ~52,67 dan "deadline." ~56,58 —
   caption lama telat 0,23/0,24 dtk dari envelope VO.
4. **Ducking lama** (`lp(abs(vo),18Hz)`, kedalaman 0,72) tanpa
   attack/release: residual (musik+ambience+SFX, diekstrak persis dari
   premaster − 0,92·VO) hanya −2,5 dB di bawah VO di baris 17
   (musik callback arc 1,0 menimpa VO pelan + troli + pintu geser
   59,05 menimpa ekor "Maya." 59,06). Hening pra-payoff sebenarnya
   sudah bagus: residual −39,6 dBFS vs gap biasa −25,6.

## Perbaikan yang dipasang

### Mix (`mix.py`, deterministik, stem VO identik)
- **Arc dinamika makro per baris** (gain whole-mix, ramp di jeda
  antarbaris): hook +1,0 → flashback/setup −1,6…−1,2 → eskalasi
  naik → hening pra-payoff −1,2 → payoff 13/14/15 +1,7/+1,9/+2,1 →
  callback −0,3/+0,9 dB. Karena gain diterapkan ke seluruh mix,
  rasio VO:musik di dalam baris tidak berubah — kejelasan dialog
  tidak dikorbankan untuk LRA. RMS master per baris kini menyebar
  −19,0 (baris 04 flashback intim) s.d. −14,6 (payoff), sebelumnya
  −17,4…−15,2.
- **Ducking attack/release**: follower attack 12 ms / release 250 ms,
  kedalaman 0,80, normalisasi /0,35 sehingga musik *swell* kembali di
  jeda antarbaris (gap master −23,5…−31,7 dBFS) tanpa pumping antar
  kata. Arc musik: flashback 0,62, eskalasi 0,95, callback turun ke
  0,82, drop-out 0,25 sebelum "Ever.", hush 0,12 + ambience menipis
  0,5 (bukan nol digital). Hush terukur −42,3 dBFS, ±27 dB di bawah
  baris payoff — lubang hening yang disengaja, lalu stinger pluck
  lembut satu kali di pintu masuk baris 13 (bukan tiap joke; sparkle
  baris 15 yang lama dipertahankan).
- **SFX**: troli baris 17 diperlembut (0,05→0,032), pintu geser akhir
  digeser 59,05→59,32 (sesudah ekor "Maya."). Penempatan lain sudah
  selaras kata: stempel 40,78 sebelum "forty-seven" 40,88, beep kasir
  42,0 sebelum "Refund:" 42,18, flip price-tag 48,65 di dalam
  "ninety-eight-inch?" 48,08–48,98.
- **Mastering**: limiter peak-only (`alimiter`, iterasi limit sampai
  TP prediksi ≤ −1,6) + **satu gain linear** ke −14 LUFS. LRA
  premaster 4,8 → master 3,5 (limiter tetap memakan sebagian;
  loudnorm dinamis pada arc yang sama hanya memberi 3,5 ebur128
  dengan integrated meleset −14,4). Premaster dinormalisasi peak
  konstan 0,89 agar PCM16 tidak clip di payoff.
- **`vo-envelope.json`** ditulis mix.py: RMS per frame 30 fps /0,22,
  decay kausal di dalam baris saja, nol di luar baris pembicara
  sendiri (mulut pendengar netral).

### Caption + scene data (`gate.py`, `sync_scene_data.py` baru)
- `gate.py`: start caption monoton, spasi minimum 0,12 dtk (pinjam
  dari span kata sebelumnya) — span degenerat tidak lagi menelan kata.
- `sync_scene_data.py`: (1) span degenerat (durasi ≤0,10 dtk / spasi
  <0,115 dtk) diperhalus terhadap envelope VO — onset sesudah hening
  ≥60 ms, batas antar kata di minimum energi terdekat, offset speech
  untuk kata akhir baris. Koreksi: I 24,12–24,24, bought 25,54,
  It 49,27, **first 52,67–52,96**, No 55,09, **deadline. 56,58–57,14**,
  you/next, Maya. (2) `WORDS` di scene data kini verbatim
  caption-words.json (135 kata, Dan→hank, Maya→clerk, beatId per
  sub-beat montage) di antara marker; teks beat diperbaiki jadi
  "two hundred ninety-nine". (3) `VO_ENVELOPE` diisi 1800×2 nilai.
  (4) `public/cerpung-tv-return-60s.m4a.b64` diperbarui dari master baru.
- Caption display memakai schedule ala Grandma: dwell minimum
  4 frame, pinjam maks ±3 frame → **135/135 tampil ≥4 frame**,
  geser maks 27 ms dari kata terucap.
- `mouthAt`: envelope menggerakkan amplitudo, lantai flap saat kata
  aktif, tertutup di jeda (gate: flap 1381/1381 frame bicara,
  non-speaker netral, envelope=VO).

## Verifikasi
- `node scripts/cerpung-tv-return-gate.mjs`: semua PASS kecuali
  `camera-dwell` (lihat residual). Caption 135 kata, anchor utuh.
- `npx tsc --noEmit --skipLibCheck`: bersih.
- Whisper small.en master baru 145/150 token (96,7%), sama seperti
  sebelum; yang hilang di alignment tetap `receipt:`/`promised:`/
  `Refund:` (terdengar, tidak ter-align) dan "ninety-eight" terdengar
  "90th" — residual artikulasi lama, bukan regresi mix.
- Casting/highlight/jeda tidak berubah karena stem identik: Dan F0
  median 130,4 Hz, Maya 213,3 Hz (beda 8,52 st), highlight 12/16,
  jeda antarbaris median 0,38 dtk, hening VO pra-payoff 0,67 dtk
  (terasa lebih panjang karena musik+ambience ikut turun).
  Highlight caption kini terbaca penuh termasuk first 0,29 dtk dan
  deadline. 0,56 dtk (sebelumnya 0,08/0,08).

## Riset yang dipakai
- LRA = selisih persentil 95−10 loudness short-term 3 dtk sesudah
  gate absolut −70 LUFS + relatif −20 LU (EBU Tech 3342) — jadi LRA
  hanya naik bila ada *segmen* ≥3 dtk yang sungguh lebih pelan/keras;
  stinger sesaat atau hening 0,7 dtk saja tidak menggerakkannya.
  Karena itu arc per baris (segmen 2,5–4 dtk), bukan kompresi/ekspansi.
  https://tech.ebu.ch/files/live/sites/tech/files/shared/tech/tech3342v2_0.pdf
- Ducking dialog: attack cepat (1–10 ms) agar suku kata pertama
  bersih, release 200–500 ms agar tidak pumping antar kata, kedalaman
  6–12 dB. https://infinitecreation.io/tutorial-ducking-music
- Hening sebelum punchline + sting satu kali di payoff, musik keluar
  dari momen joke; sting tiap joke membunuh kejutan.
  https://www.soundslankamusic.com/2026/11/ai-music-comedy-sketches.html
- loudnorm `linear=true` jatuh ke dynamic bila gain menembus TP/LRA;
  gain konstan mempertahankan dinamika. https://reelsdk.com/guides/ffmpeg-loudnorm

## Residual jujur
- **LRA 3,5 vs pachinko 3,8** — naik 1,5 dari 2,0 tanpa mengorbankan
  kejelasan; mengejar 3,8 persis berarti flashback/callback lebih
  pelan lagi atau payoff lebih keras (limiter makan lebih banyak).
  Versi arc lebih agresif sempat terukur 3,8 tapi gap musik mati
  (−35 dBFS) dan callback tenggelam −18,8; dipilih yang lebih musikal.
- **`camera-dwell` gate FAIL b09b/b16** — terungkap oleh timing kata
  asli (sebelumnya lolos karena timing proporsional palsu): anchor
  montage berjarak 0,84 dtk dan "deadline." 56,58 → "Ever." 57,48,
  dwell 0,8 dtk + tiba −0,15 dtk di anchor berikut mustahil bersamaan.
  Ini pekerjaan visual (tahan shot montage/callback menyatu), gate
  tidak dilemahkan diam-diam.
- Highlight triple tetap 12/16 (stem tidak diubah); mp3 −14,29 LUFS
  (encoder), wav/m4a yang mengikat −14,0. Baris 04 paling pelan
  (−19,0 dBFS RMS) — disengaja intim, pantau di speaker HP saat
  render berikutnya.
- File audio hasil: `master-60s.wav/.mp3/.m4a` lokal (tidak di-commit,
  aturan repo biner besar = `.b64`); yang di-commit
  `public/cerpung-tv-return-60s.m4a.b64` (AAC 192k, −14,04 LUFS,
  TP −1,61, LRA 3,5) untuk render cloud.

## Reproduksi
```
cd episodes/cerpung-tv-return
~/workspace/tools/tts-torch-venv/bin/python mix.py
~/workspace/tools/tts-torch-venv/bin/python sync_scene_data.py
node ../../scripts/cerpung-tv-return-gate.mjs
```
