# VO v3 — Resep Emosi/Penekanan Terukur (benchmark cerpung EP1)

Riset 2026-12-20. Menjawab kritik user atas v2: (1) penekanan kata kunci
tidak terasa seperti pachinko (triple durasi+pitch+energi), (2) Theo baju
biru artikulasinya tidak jelas karena efek berlebihan (Pocket `marius`
+2 st, tempo 0,94). Dokumen ini resep + bukti ukur; tidak ada audio yang
diregenerasi/dirender dalam pembuatannya.

Pasangan: `styles/cerpung/PACHINKO-AUDIO-DISSECTION.md` §2.5/§8,
`styles/cerpung/KOKORO-EMOTION-RECIPE.md`, `SCRIPT.md` (14 baris, 66 kata).

## 0. Verdict

1. **Penekanan v2 tidak pernah diarahkan.** `gen_vo.py` memecah frasa dan
   memilih take **median durasi** dari 3 — prosedur yang secara aktif
   membuang take paling ekspresif (paling panjang). Tidak ada spesifikasi
   kata highlight, target F0/durasi/energi, atau skor seleksi take.
   Hasilnya kontras kata kunci acak: sebagian kebetulan lolos
   (`waving?!`, `following`, `cry.`), kata payoff justru gagal total
   (`beside` durasi ratio 1,0 dan −2,8 dB dari median barisnya).
2. **Theo bukan kurang efek — Theo kelebihan efek di atas bahan yang
   sudah ekstrem.** `marius` mentah sudah F0 median ±250–330 Hz dan
   246–400 wpm di mayoritas frasa Theo. Post +2 st mendorongnya ke
   ±315–370 Hz (anak 9 tahun: ±220–270 Hz), sementara tempo 0,94 hanya
   memangkas laju 6% (tetap 231–376 wpm). Rubberband pitch+tempo
   sekaligus mengaburkan transien konsonan. Terukur: probabilitas
   whisper turun sesudah post (`quit` 0,93→0,39; `Walk` 0,47→terbaca
   "What" 0,13; `laughed`→"left").
3. **Energi antarfrasa acak, bukan busur emosi.** Normalisasi RMS per
   frasa di `mix.py` (target 0,16, gain clamp 0,7–2,0) jenuh di clamp
   atas untuk **semua** frasa Pocket (gain selalu 2,0; hanya `alba`
   1,38), jadi ia tidak menormalisasi apa pun — sebaran RMS mentah
   antarfrasa 13 dB (`Kids laughed` −36,8 dBFS vs `Stop stepping on
   me!` −23,6) lolos apa adanya sebagai "dinamika" yang tidak
   diarahkan. Payoff `Walk beside me.` adalah frasa Theo terpelan
   kedua (−35,9 dBFS mentah).
4. **Perbaikan v3 = arahkan penekanan, kurangi efek global Theo.**
   Highlight dibuat di sintesis (chunking + seleksi take berskor
   prosodi) dan dirapikan di post **hanya pada segmen kata highlight**
   (pitch/durasi/gain lokal), bukan pitch-shift seluruh suara Theo.
   Theo global: **+0 st** (maks +0,5), tempo diperlambat lewat pilihan
   take/tanda baca, bukan rubberband global.

## 1. Bukti ukur v2

Metode: durasi/RMS per kata dari `caption-words.json` × `master-30s.wav`
(66 kata; RMS master terkontaminasi musik ±10 dB di bawah VO — arah
kontras valid, absolut ±). F0 per kata di master **tidak bisa diukur**:
PYIN terkunci ke root akor musik (87/98/110/131 Hz = F/G/A/C) — gate F0
v3 wajib di stem VO sebelum mix (§6). F0 frasa mentah: YIN frame energi
tertinggi pada `audio-phrases-v2/*.wav`, dicek autokorelasi
(`Forever.` 300 Hz, `Side by side.` 338 Hz, `My shadow quit` 315 Hz —
bukan kesalahan oktaf). Transkrip: faster-whisper **base.en** (satu-
satunya model lokal; `SCRIPT.md` memakai small.en — angka probabilitas
di sini relatif untuk A/B, bukan absolut).

### 1.1 Kontras kata highlight v2 (vs median kata lain di baris yang sama)

| # | Highlight | Durasi (ratio) | RMS master (Δ dB) | Triple? |
|---|---|---|---|---|
| 1 | quit | 0,32 dtk (1,6×) | −17,4 (−2,0) | durasi saja |
| 2 | stepping | 0,36 (2,0×) | −15,8 (+1,7) | hampir |
| 3 | quit. (Alvarez) | 0,24 (0,63×) | −15,7 (−1,4) | tidak (deadpan, tapi tak diarahkan) |
| 4 | waving?! | 0,42 (2,6×) | −14,9 (+4,2) | **lolos** |
| 5 | sorry! | 0,36 (1,5×) | −16,3 (−0,7) | durasi saja |
| 6 | following | 0,44 (1,8×) | −14,9 (+2,1) | **lolos** |
| 7 | laughed | 0,28 (1,3×) | −18,6 (−0,3) | tidak |
| 8 | day. | 0,38 (1,4×) | −16,1 (+1,3) | lemah |
| 9 | hurt. | 0,22 (1,0×) | −17,7 (−0,6) | **gagal** |
| 10 | cry. | 0,56 (1,4×) | −15,3 (+2,1) | **lolos** |
| 11 | beside (payoff) | 0,22 (1,0×) | −20,8 (−2,8) | **gagal total — kata terpelan di master** |
| 12 | Beside | 0,52 (1,9×) | −14,7 (−0,6) | durasi saja |
| 13 | Forever. | 0,28 (1,0×) | −15,2 (+0,5) | **gagal** |
| 14 | lead! | 0,34 (1,7×) | −14,5 (+1,5) | hampir |

Pembanding pachinko: kata kunci 0,72–0,92 dtk vs median kata 0,36
(2,0–2,5×), F0 kata kunci 324–383 Hz, RMS kata kunci −9,6 s.d. −12,7
vs kata fungsi −21,6 s.d. −23,6 dBFS (rentang antarkata ±14 dB).
Median kata v2 = 0,25 dtk; rentang RMS kata konten v2 hanya
−20,8 s.d. −12,5 dan arahnya acak terhadap naskah.

### 1.2 Theo: laju dan F0 mentah vs post

| Frasa Theo | wpm mentah → post 0,94 | F0 median mentah (YIN) |
|---|---|---|
| My shadow quit | 309 → 291 | 291 Hz |
| this morning! | 267 → 251 | 281 |
| It left a note. | 346 → 326 | 300 |
| Stop stepping on me! | 310 → 291 | 252 |
| Why is yours waving?! | 246 → 231 | 288 |
| Pip! / Wait! / I'm sorry! | 276 / 161 / 209 | 352 / 138* / 119* |
| Kids laughed / when I fell. | 273 / 321 → 256 / 302 | 101* / 311 |
| I didn't know... it hurt. | 168 → 158 | 249 |
| Walk beside me. | **400 → 376** | 326 |
| Side by side. | 297 → 279 | 328 |
| Beside me. / Forever. | 273 / 323 → 257 / 303 | 318 / 310 |

\* frasa sangat pendek/berjeda internal; YIN tidak stabil, jangan
dikutip sebagai register. Pola yang kokoh: frasa Theo utuh duduk di
±250–330 Hz dan 246–400 wpm **sebelum** post apa pun. Sebagai
pembanding register: Pip/`javert` F0 median ±66–86 Hz (132–187 wpm di
frasa utuh), Mrs. Alvarez/`alba` 143 Hz, 146 wpm. Kontras karakter
sebenarnya sudah besar dari casting; yang rusak adalah artikulasi
Theo dan arah penekanan, bukan beda register.

Laju bicara normal manusia ±130–190 wpm; komprehensi mulai menurun
moderat di atas ±225–275 wpm dan jatuh curam sesudahnya. Theo v2 di
291–376 wpm pada hook/payoff berada jauh di zona jatuh — dan itu
suara sintesis anak, bukan narator dewasa terlatih. Pachinko:
130 wpm rentang, 157 artikulasi, frasa payoff 83–94 wpm.

### 1.3 Artikulasi: transkrip A/B mentah vs post Theo (+2 st/0,94)

Whisper base.en per frasa, mentah → sesudah post v2 persis:

- `My shadow quit`: quit 0,93 → **0,39**
- `It left a note.`: It 0,56 → **0,27**
- `Why is yours waving?!`: waving 0,98 → 0,87
- `Kids laughed`: "Kids laughed" (0,36/0,36) → **"Kids left"**
- `Walk beside me.`: walk 0,47 → **"What beside me?" (0,13)**
- `Pip!`: kosong → "You" (0,01) — gagal di kedua versi; frasa 0,22 dtk
  terlalu pendek/lemah, harus disintesis ulang lebih panjang/keras.
- Di master: `Pip!` hilang, `Kids laughed` → "A kid's lap.",
  `Walk beside me.` hilang (terbaca "Side by side" dua kali).
  Tiga kegagalan master semuanya baris Theo. Pip dan Alvarez bersih
  di semua frasa.

Kesimpulan jujur: sebagian masalah artikulasi sudah ada di take
mentah (laju 300–400 wpm, frasa 0,19–0,45 dtk), post +2 st/0,94
memperburuknya terukur. Mengurangi efek saja tidak cukup; laju
sintesis Theo juga harus turun (§4).

### 1.4 Kenapa penekanan tidak muncul sendiri dari engine

- **Pocket TTS**: tidak ada parameter emosi/emphasis. `temp`
  (default 0,3) mengatur keragaman sampling, bukan kekuatan emosi;
  tag teks seperti `[angry]` bukan antarmuka yang didukung dan bisa
  terbaca. Emosi datang dari voice prompt/referensi + teks. Kapitalisasi
  dinormalisasi di persiapan teks. Tuas nyata: pilihan preset,
  tanda baca/pemecahan chunk, temperature untuk variasi take, lalu
  seleksi + post.
- **Kokoro**: sama — tanpa SSML/tag emosi; kapitalisasi terukur nol
  efek di uji lokal (`KOKORO-EMOTION-RECIPE.md` §4). Tuas nyata:
  blend voice (terbesar pra-post), `speed` per chunk, tanda baca,
  jeda eksplisit, fonem IPA/stress, post per frasa.
- Literatur prosodi: fokus/emphasis ditandai gabungan F0 naik
  (korelat terkuat untuk fokus), durasi memanjang, intensitas naik,
  **plus** kompresi/deaksentuasi sesudah fokus (pitch+intensitas
  ekor turun) — kontras dibuat dari dua sisi, bukan hanya kata
  highlight yang diangkat. Durasi dan spectral emphasis adalah
  korelat stress kata Inggris paling robust; F0 paling penting di
  awal kalimat, durasi/amplitudo relatif lebih berperan di akhir.

## 2. Target triple v3 (terukur di stem VO, sebelum musik)

Semua delta dihitung terhadap **median kata non-highlight di baris
yang sama** (stem VO kering, word timestamp dari whisper di stem):

| Korelat | Target umum | Payoff (baris 11, 13, 14) | Sedih/lembut (7, 8, 9) | Deadpan (3, `Fine.`) |
|---|---|---|---|---|
| Durasi highlight | ratio **1,6–2,2×**; ≥0,40 dtk 1 suku kata, ≥0,55 dtk 2 suku kata | ratio ≥1,8× | ratio ≥1,7× | ratio 1,3–1,5× |
| F0 highlight (median kata) | **+3 s.d. +5 st** | +3,5 s.d. +5 st | +1,5 s.d. +2,5 st (jangan teriak) | rentang F0 baris p10–p90 ≤3 st |
| RMS highlight | **+2,5 s.d. +4,5 dB** | +4 s.d. +5 dB | +1,5 s.d. +2,5 dB | +0,5 s.d. +1,5 dB |
| Jeda sebelum highlight | 0,12–0,25 dtk | 0,30–0,45 dtk | 0,20–0,30 dtk | 0,15–0,25 dtk |
| Ekor sesudah highlight | −1 s.d. −2 st, −1,5 dB (deaksentuasi) | sama | −2 st, −2 dB | datar |
| Kata fungsi (a, is, on, me, I) | −2 s.d. −4 dB dari highlight; durasi ≤0,18 dtk | sama | sama | — |

Aturan lolos per baris: **minimal 2 dari 3 korelat utama di dalam
target dan korelat ketiga tidak negatif** (ratio ≥1,2×, ΔF0 ≥+1 st,
ΔRMS ≥+1 dB). Baris payoff: ketiganya wajib. Cap ratio durasi 2,4×
dan ΔF0 +6 st — di atas itu parodi/chipmunk, bukan emphasis.

Angka ini diturunkan dari pachinko (ratio 2,0–2,5× pada median kata
yang lebih panjang; ΔRMS kata kunci vs fungsi ±9–14 dB di mix) yang
diskalakan ke median kata v2 yang lebih pendek (0,25 dtk) dan ke
dialog anak: kontras harus terasa di speaker ponsel tanpa membuat
Theo berteriak di semua baris.

## 3. Resep per baris (14 baris, 66 kata — teks/caption tidak berubah)

Chunk sintesis = unit `generate_audio` Pocket (atau `create` Kokoro).
Tanda `‖` = batas chunk dengan jeda eksplisit; jeda pra-highlight
dipasang di edit, bukan diharapkan dari koma. Highlight **tidak
pernah disintesis sebagai kata tunggal** (utterance 1 kata lemah di
Pocket maupun Kokoro: prosodi reset, koartikulasi hilang — bukti
`Pip!` 0,22 dtk dan `Forever.` 0,19 dtk di v2); highlight selalu
membawa ekor frasanya atau menutup chunk.

| # | Pembicara | Highlight (sekunder) | ΔF0 / ratio / ΔRMS target | Chunk sintesis |
|---|---|---|---|---|
| 1 | THEO | **quit** (shadow) | +4 st / 1,8× / +3,5 dB | `My shadow` ‖ `quit this morning!` — jeda 0,15 sebelum quit; morning ekor −1 st |
| 2 | THEO | **stepping** (note, stop) | +3,5 / 1,7× / +3 | `It left a note.` ‖ `Stop stepping on me!`; stop staccato pendek-keras, me deaksen |
| 3 | ALVAREZ | **quit.** deadpan | rentang ≤3 st / 1,4× / +1 | satu chunk utuh, tempo lambat; kontras = kerataan vs Theo |
| 4 | THEO | **waving** (why) | +4,5 / 1,9× / +4 | `Why is yours waving?!` utuh (v2 sudah lolos durasi/energi; jaga, jangan rusak) |
| 5 | THEO | **sorry** (Pip!, Wait!) | +2,5 / 1,6× / +2,5 | `Pip!` ‖ `Wait!` ‖ `I'm sorry!`; Pip!/Wait! masing-masing ≥0,35 dtk, +4 dB dari median baris, F0 +4 st — panggilan nama, bukan gumaman |
| 6 | PIP | **following** (stop) | +3,5 / 1,8× / +3,5 | `You said,` ‖ `stop following me!`; stop pendek +4 dB, me deaksen −2 dB |
| 7 | THEO | **laughed** (fell) | +1,5 / 1,7× / +1,5 | `Kids laughed` ‖ `when I fell.`; jeda 0,20 sebelum laughed; fell −2 st/−2 dB. Gain baris diarahkan naik ±+4 dB dari v2 (frasa terpelan) |
| 8 | PIP | **day** (every) | +2 / 1,7× / +2,5 | `I fell too.` ‖ `Every day.` |
| 9 | THEO | **hurt** | +2 / 1,9× / +2 | `I didn't know.` ‖ `it hurt.`; jeda 0,25 sebelum hurt (pengganti ellipsis yang tak terkontrol) |
| 10 | PIP | **cry** (everything) | +3 / 1,8× / +3,5 | `Shadows feel everything.` ‖ `We can't cry.`; everything ratio ≥1,6× |
| 11 | THEO | **beside** (side ke-2) — PAYOFF | +4 / 2,0× / +4,5 | `Walk` ‖ `beside me.` ‖ `Side by side.`; jeda 0,35 sebelum beside; side ke-2 +3 st/1,7×/+3 dB. Baris ini prioritas retake terbanyak |
| 12 | PIP | **Beside** (you?) | +3,5 / 1,7× / +3 | `Beside you?` utuh; you naik +2 st di akhir (tanya), bukan turun |
| 13 | THEO | **Forever** (beside) — PAYOFF | +3,5 / 2,0× (≥0,50 dtk) / +4 | `Beside me.` ‖ `Forever.`; Forever tidak boleh <0,45 dtk — bila take mentah pendek, stretch segmen §5 |
| 14 | PIP | **lead** (Fridays) — PAYOFF | +4,5 / 1,9× / +4,5 | `Fine.` ‖ `Fridays, I lead!`; Fine deadpan datar-pendek, Fridays +3 st/1,6×/+3 dB, I deaksen |

## 4. Theo v3: kurangi efek, perlambat di sintesis

1. **Pitch global +0 st** (uji A/B +0 vs +0,5; dilarang ≥+1).
   `marius` mentah 250–330 Hz sudah di/atas rentang anak 9 tahun
   (220–270 Hz); +2 st v2 = 315–370 Hz dengan formant dewasa yang
   dipertahankan (`formant=preserved` menahan envelope spektral
   aslinya) — kombinasi pitch anak-lewat + traktus dewasa yang
   terdengar artifisial dan mengaburkan vokal. Bila sesudah +0 st
   masih terasa chipmunk, uji **−1 st** formant preserved, bukan
   naik. Formant shifted hanya untuk segmen highlight bila perlu
   kesan lebih kecil/tegang, maks +2 st lokal.
2. **Tempo global rubberband dihapus** (1,00). Perlambatan dilakukan
   di sintesis: (a) chunk lebih pendek dengan tanda baca akhir
   (`My shadow.` bukan `My shadow`), (b) seleksi take memilih yang
   **paling lambat yang lolos intelligibility** untuk hook/payoff,
   (c) jeda eksplisit antar-chunk. Target laju artikulasi Theo per
   frasa: hook/payoff **170–210 wpm**, baris excited maks **230 wpm**
   (v2: 231–376). Bila take terbaik masih >240 wpm, satu-satunya
   rubberband yang diizinkan: `tempo=0.88–0.92, pitch=1.0,
   formant=preserved` sebagai transform tunggal — jangan gabung
   pitch+tempo lagi. Batas keras: tempo segmen mana pun ≥0,82.
3. **Presence, bukan pitch, untuk kejelasan**: highpass 80 Hz,
   presence +2 dB di 3–5 kHz khusus Theo (centroid kata Theo di
   master median 1034 Hz vs Pip 1417 — Theo paling gelap), tanpa
   echo/reverb di Theo di set mana pun. De-esser hanya bila sibilan
   naik sesudah presence; jangan kompres Theo lebih dari 2:1.
4. Pip: pitch global turun ke **+0,5 st** (dari +1), tempo 1,00,
   echo underpass dipertahankan tapi turun ke ≤0,12 wet (v2 0,16)
   agar highlight `following/cry` tidak berlumpur. Alvarez: tanpa
   post, seperti v2.
5. **Normalisasi per frasa diganti gain diarahkan**: hapus target
   RMS 0,16 clamp 2,0. Setiap baris punya gain relatif tertulis di
   beat sheet (highlight baris payoff +4–5 dB di atas median baris
   netral; baris sedih 7–9 −1,5 dB; deadpan Alvarez 0 dB), diterapkan
   sesudah seleksi take. Kompresi bus VO ringan saja (≤2:1) agar
   kontras yang dibangun tidak diratakan lagi; loudnorm master
   tetap −14±1 LUFS, TP ≤−1,5 dBTP.

## 5. Cara membuat highlight (urutan wajib)

1. **Sintesis banyak take, skor prosodi — bukan median.**
   Per chunk: 8–12 take Pocket (`temp` 0,3–0,5; di atas 0,5 variasi
   prosodi naik tapi artefak ikut naik — temperature bukan tuas
   emosi). Skor tiap take dari stem kering:
   `skor = min(ratio_durasi/1,8, 1,2) + min(ΔF0_st/4, 1,2) +
   min(ΔRMS_dB/3,5, 1,2)` dengan syarat keras: whisper mentranskrip
   chunk verbatim dan laju frasa di dalam cap §4. Pilih skor
   tertinggi; catat skor + angka mentah per take di laporan gate.
   Untuk Kokoro fallback: blend per karakter tetap, `speed` chunk
   highlight 0,85–0,90 vs chunk ekor 1,0–1,05, stress IPA pada
   highlight bila perlu; kapitalisasi tidak dipakai (nol efek).
2. **Post lokal hanya bila take terbaik belum lolos §2.**
   Potong segmen kata highlight dari word timestamp whisper di stem
   (±30 ms margin), lalu satu transform rubberband pada segmen itu
   saja: `tempo=0,82–0,88` (durasi ×1,15–1,22) dan/atau
   `pitch=+1,5 s.d. +2,5 st formant=preserved`, gain +2–3 dB,
   presence +2 dB @3–5 kHz; crossfade 30–50 ms di kedua ujung.
   Ekor sesudah highlight: pitch −1 st, gain −1,5 dB (deaksentuasi
   post-fokal). Total pitch segmen highlight Theo tidak boleh
   melewati +2,5 st dari mentah — karena pitch global sekarang 0,
   anggaran pitch dipakai di highlight, tempat ia bekerja.
3. **Jeda adalah korelat keempat.** Jeda pra-highlight §2 dipasang
   eksplisit di edit (hening stem, musik duck/hush mengikuti
   `PACHINKO-AUDIO-DISSECTION.md` §8 P0.6). Jangan meregangkan kata
   fungsi untuk mengisi waktu.
4. **Anggaran durasi 30 dtk.** Memanjangkan 14 highlight menambah
   ±0,12–0,18 dtk per baris (±1,9 dtk) dan memperlambat Theo
   menambah lagi; offset wajib: jeda internal antarfrasa v2 total
   ±3,9 dtk (pause_after × PAUSE_SCALE) dipangkas menjadi hanya
   jeda pra-highlight + jeda kalimat 0,22–0,28 dtk (hemat ±1,8 dtk),
   kata fungsi/ekor dideaksen lebih cepat, gap pra-payoff 0,72
   dipertahankan. Gate: kata terakhir selesai ≤29,2 dtk seperti v2;
   bila tidak muat, keputusan memperpanjang master ke 31–32 dtk ada
   di koordinator/user — jangan mengorbankan highlight payoff demi
   memaksa 30,0.

## 6. Gate transkrip + prosodi v3 (semua di stem VO sebelum musik)

1. **Verbatim 66/66** di stem VO kering dan di master, whisper
   small.en (model yang sama dengan caption; base.en hanya untuk
   A/B relatif). Kata yang wajib eksplisit lolos karena gagal di v2:
   `Pip!`, `laughed`, `Walk`, `beside`, `Forever`, `lead`.
   Probabilitas kata highlight ≥0,75, semua kata ≥0,60 (small.en);
   penurunan probabilitas mentah→post per highlight ≤0,10.
2. **Triple gate §2 per baris** diukur di stem: ratio durasi, ΔF0
   (PYIN 60–500 Hz di stem kering; tolak frame oktaf dengan median
   filter dan cek autokorelasi pada highlight), ΔRMS. Laporan gate
   memuat tabel 14 baris × 3 korelat + jeda pra-highlight, bukan
   hanya rata-rata episode.
3. **Laju**: artikulasi total ≤165 wpm, rentang ≤140 wpm; frasa Theo
   mana pun ≤230 wpm, hook/payoff ≤210 wpm. (Pachinko 157/130;
   v2 159,6/136,8 total tapi Theo per frasa 231–376 — rata-rata
   episode menyembunyikan masalahnya, jadi gate per frasa.)
4. **Batas efek**: pitch global Theo ≤+0,5 st, Pip ≤+0,5 st; pitch
   segmen highlight ≤+2,5 st; tempo segmen ≥0,82; tidak ada
   transform pitch+tempo gabungan; tidak ada normalisasi RMS per
   frasa yang meratakan gain diarahkan.
5. **Dengar buta**: pendengar yang belum membaca naskah menandai kata
   paling menonjol per baris — highlight §3 terpilih di ≥11/14 baris;
   pembicara teridentifikasi ≥90% (bible). Bila angka lolos tapi
   telinga tidak, telinga menang dan target §2 dinaikkan, bukan
   diturunkan.

## 7. Sumber

- Pocket TTS parameter & temperature (bukan kontrol emosi):
  https://deepwiki.com/kyutai-labs/pocket-tts/6.1-generation-parameters
- Pocket TTS tanpa parameter emosi/tag, emosi dari referensi:
  https://github.com/IceFog72/pocket-tts-openapi
- Kokoro tanpa SSML/tag emosi, kapitalisasi bukan emphasis:
  https://deapi.ai/blog/kokoro-tts-guide-how-to-control-41-voices-with-nothing-but-punctuation
- Korelat fokus: F0 vs amplitudo vs durasi (JASA):
  https://pubs.aip.org/asa/jasa/article-split/102/5_Supplement/3203/555619/Interactions-among-F0-duration-and-amplitude-in
- Stress kata Inggris: durasi + spectral emphasis paling robust:
  https://lacuna.tiptreesystems.com/work/the-acoustics-of-word-stress-in-english
- Fokus kontrastif: durasi fokus naik, F0 jatuh sesudahnya:
  https://pubmed.ncbi.nlm.nih.gov/4019901/
- Deaksentuasi post-fokal (kompresi pitch/intensitas ekor):
  https://www.sciencedirect.com/science/article/abs/pii/S0167639304001104
- Laju bicara normal 130–190 wpm, batas komprehensi kecepatan:
  https://pmc.ncbi.nlm.nih.gov:443/articles/PMC6622343/
- F0/formant anak vs dewasa (Hillenbrand/Lee norms):
  https://pmc.ncbi.nlm.nih.gov:443/articles/PMC13397368/table/T1/
- Rubber Band formant preservation & crispness/transien:
  https://www.breakfastquay.com/rubberband/usage.txt
- Formant vs pitch (chipmunk = formant ikut naik):
  https://coproducer-stems.vercel.app/blog/pitched-vocal-sounds-like-a-chipmunk-fix-the-formants.html

*Angka v2 di §1 diukur 2026-12-20 dari file repo apa adanya
(`master-30s.wav`, `audio-phrases-v2/`, `caption-words.json`,
`gen_vo.py`, `mix.py`). File ini satu-satunya yang ditulis; commit
oleh koordinator.*
