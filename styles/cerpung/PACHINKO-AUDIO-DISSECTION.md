# PACHINKO — Bedah Audio Mendalam Terukur

Bedah 2026-12-20 atas video referensi user (64,32 dtk, 720×1280) — pasangan
`PACHINKO-GAP-ANALYSIS.md`, fokus khusus audio: VO/prosodi, musik, SFX,
ambience, mixing, sinkron audio-visual. Karakter/IP/cerita TIDAK ditiru;
yang diambil tekniknya.

**Metode**: ffprobe/ffmpeg (`loudnorm`, `ebur128`, `astats`, `volumedetect`,
`silencedetect`), faster-whisper small (Bahasa Indonesia, word timestamps),
librosa 1.0.1 (PYIN F0, onset, beat, chroma, HPSS), pyloudnorm, scipy
(Welch/STFT/true-peak oversample 4×), PySceneDetect threshold 27, frame-diff
zona caption (OpenCV), spektrogram + contact sheet visual untuk pencocokan
aksi. Semua di `~/workspace/tools/upgrade-venv`.

**Batas bukti (penting)**: file adalah transcode HE-AAC 56 kbps — stem
VO/musik/SFX/ambience TIDAK bisa dipisah bersih (tidak ada torch/Demucs di
mesin; dan kalaupun ada, hasil separasi dari 56 kbps tetap estimasi).
Setiap klaim ditandai **TERBUKTI** (terukur langsung dari file) atau
**INFERENSI** (tafsiran dari spektrum/onset/visual). Angka F0/energi per
frasa adalah ukuran *mix*, terkontaminasi musik di bawah VO; arah dan
kontras antarfrasa valid, nilai absolut ±.

## 0. Verdict ringkas

1. **Ini video VO-sentris ekstrem** (TERBUKTI): 82% frame adalah kata VO,
   95,3% energi spektral di 120 Hz–4 kHz (pita suara manusia), musik hanya
   bed tipis ±10 dB di bawah VO, SFX diegetik nyaris tidak ada sebagai
   lapisan terpisah — hanya 15 dari 302 onset (5%) jatuh di luar kata VO.
2. **Akting suara adalah senjata utamanya** (TERBUKTI): satu suara menggeser
   register F0 median per frasa dari 139 Hz ("Pegawai itu tersenyum kaku")
   ke 336 Hz ("Tolong, tukar jadi uang") — rentang >1 oktaf antarfrasa,
   plus kontras energi 5,5 dB RMS antarfrasa dan penekanan kata kunci
   lewat durasi+ pitch+energi sekaligus.
3. **Bukan Kokoro** (INFERENSI kuat): VO Bahasa Indonesia fasih dengan
   akting register; Kokoro-82M tidak punya voice/bahasa Indonesia (54 voice,
   9 bahasa/dialek: Inggris AS/UK, Spanyol, Prancis, Hindi, Italia,
   Portugis BR, Mandarin, Jepang). Bukti forensik mengarah ke TTS
   ekspresif multibahasa kelas ElevenLabs (atau manusia teredit rapi):
   tanpa napas, jeda kalimat sangat teratur, prosodi ter-script per kata
   kunci. Detail §3.
4. **Musik bukan beat-driven** (TERBUKTI koreksi): estimasi lama "112 BPM"
   adalah artefak `beat_track` di pita rendah. Autokorelasi onset lemah di
   semua metode (r=0,03–0,07); tidak ada drum/kick/hat terukur. Bed-nya
   pluck/bell synth lembut + pad + bass sub (INFERENSI instrumen), dengan
   nada chime E6 (1319/2637/5300 Hz) berulang di jeda dan ekor.
5. **Ducking nyata tapi halus** (TERBUKTI): pita 40–120 Hz (wilayah musik,
   suara manusia hampir tidak punya energi di sana) 3,3 dB *lebih rendah*
   saat VO bicara vs jeda antarkata; korelasi envelope pita suara vs pita
   rendah r=−0,31. Musik naik di jeda kalimat, turun di bawah VO.
6. **Hening dipakai sebagai punctuation, bukan celah** (TERBUKTI): tidak ada
   hening ≥0,08 dtk di bawah −35 dB di seluruh video; tapi jeda sebelum
   punchline sengaja dikosongkan (RMS jeda −35,0 s.d. −37,4 dBFS sebelum
   "Terus ini dijual di mana?", "Emas masuk", callback akhir) vs jeda
   transisi aksi yang diisi swell (−17,6 s.d. −21,1 dBFS).
7. **Mixing platform-keras, sempit, mono** (TERBUKTI): −14,41 LUFS-I,
   TP −0,63 dBTP, LRA 3,8 LU, korelasi L/R 0,998, side −29,3 dB di bawah
   mid. Dinamika short-term hanya ±2,5 LU di sekitar median — semua beat
   sama keras, kontras dibuat oleh *register dan jeda*, bukan volume besar.
8. **Sinkron AV adalah hasil edit dari VO** (TERBUKTI): median |cut −
   awal kata| = 0,05 dtk, 77% cut ≤0,15 dtk dari awal kata; ganti caption
   median +0,01 dtk dari awal kata, 90% kata punya pergantian caption
   dalam ±0,2 dtk. Gambar dan teks diturunkan dari timestamp VO.
9. **Ambience per set tidak ada** (TERBUKTI negatif): lantai noise dan
   warna spektral tidak berubah sistematis antara interior aula, konter,
   gang, dan jalan kota — satu bed kontinu lintas cut, tanpa room tone
   per lokasi. Ini kelemahan mereka yang bisa kita lampaui.
10. **Akhir tidak fade** (TERBUKTI): kata terakhir berakhir 63,52 dtk,
    ekor 0,8 dtk berisi nada musik (E) meluruh ke −39 dBFS RMS 50 ms
    terakhir, tanpa fade-out buatan dan tanpa hening penutup — loop
    langsung ke hook yang mulai di 0,00 dtk.

## 1. Mixing / master (TERBUKTI)

| Ukuran | Nilai |
|---|---|
| Codec | HE-AAC stereo 44,1 kHz, 56 kbps (audio), durasi 64,32 dtk |
| Integrated loudness | **−14,41 LUFS** (ffmpeg loudnorm) / −14,33 (pyloudnorm) / −14,3 (ebur128) |
| True peak | **−0,63 dBTP** (loudnorm; oversample 4× mandiri −0,62) — mepet, di atas batas aman kita −1,5 |
| Sample peak / RMS | −0,64 dBFS / −17,36 dBFS, crest factor 16,7 dB |
| LRA | **3,8 LU** (low −16,0, high −12,1 LUFS) |
| Short-term loudness (3 dtk) | p5 −17,2 · p50 −14,7 · p95 −12,1 · maks −11,2 LUFS |
| Momentary (400 ms) | p5 −23,3 · p50 −15,2 · p95 −10,9 · maks −6,8 LUFS |
| RMS jendela 100 ms | p10 −29,8 · p50 −19,2 · p90 −13,7 dBFS |
| RMS jendela 3 dtk | p10 −18,7 · p50 −17,5 · p90 −16,1 dBFS (rentang antar-beat sempit) |
| Sampel >−3 dB / >−6 dB | 0,12% / 0,91% — limiter hanya menyentuh puncak, bukan brickwall |
| Stereo | korelasi L/R **0,998** (per 4 dtk: 0,995–0,9997), L/R RMS beda 0,006 dB, side/mid **−29,3 dB** |
| Isi side signal | lebih cerah dari mid (1–4 kHz: 38,8% vs 19,8%) tapi 29 dB di bawah — sisa reverb/width musik + artefak parametric stereo HE-AAC (INFERENSI) |
| Noise floor (astats) | −35,4 dB; DC offset −0,0005; tanpa clipping (flat factor 0) |
| Hening | nol hening ≥0,08 dtk di bawah −35 dB; di −25 dB hanya 16 celah 0,09–0,43 dtk (terpanjang 29,90–30,33, sebelum pertanyaan) |

**Spektrum band (Welch, % energi total, TERBUKTI)**:

| Band | % | | Band | % |
|---|---|---|---|---|
| 20–40 Hz | 0,10 | | 500–1000 Hz | **39,45** |
| 40–60 Hz | 0,13 | | 1000–2000 Hz | 15,79 |
| 60–120 Hz | 0,30 | | 2000–4000 Hz | 3,95 |
| 120–250 Hz | 10,97 | | 4000–6000 Hz | 0,65 |
| 250–500 Hz | 26,58 | | 6000–12000 Hz | 0,42 |
| | | | >12000 Hz | 0,03 |

Rolloff kumulatif: 50% energi <621 Hz, 85% <1137 Hz, 95% <2027 Hz,
99% <4236 Hz. Centroid spektral median 1986 Hz (p10 1271, p90 2994),
flatness median 0,0043 (sangat tonal, bukan noise). **Tafsir (INFERENSI)**:
mix didominasi fundamental+harmonik suara; hampir tidak ada sub/kick
(<120 Hz total 0,53%) dan hampir tidak ada udara/hat (>6 kHz total 0,45%)
— sebagian karena HE-AAC 56 kbps memotong ekstrem, sebagian karena memang
tidak ada elemen itu di mix. Di speaker ponsel ini justru efisien: semua
energi di pita yang speaker kecil bisa bunyikan.

**Kompresi/dinamika (INFERENSI dari angka di atas)**: LRA 3,8 + short-term
p5–p95 hanya 5,1 LU + crest 16,7 dB = kompresi bus ringan-sedang +
loudness dinormalkan ke target platform −14, bukan limiter agresif.
Kontras emosi tidak datang dari lompatan volume makro (RMS per 2 dtk hanya
−13,7 s.d. −20,2 dBFS, dan itu pun didorong register VO), melainkan dari
pitch, tempo, dan jeda.

**Kepala/ekor (TERBUKTI)**: RMS 50 ms pertama −31,6 → −25,8 → −21,9 →
−15,4 dBFS: VO masuk praktis di sampel pertama (kata pertama 0,00 dtk),
tanpa intro musik. Ekor 63,52–64,32: nada musik meluruh −15 s.d. −39 dBFS,
tanpa fade buatan; frame terakhir masih bergerak (gap analysis) — loop
audio-visual mulus ke hook.

## 2. VO — prosodi, akting, emosi per beat

Transkrip faster-whisper small (id): **138 kata, 26 segmen/kalimat**,
0,00–63,52 dtk. (Hitungan lama 139 kata = beda tokenisasi "ke kasir".)

### 2.1 Tempo dan jeda (TERBUKTI)

- **130 wpm** atas rentang bicara; **157 wpm artikulasi** (hanya waktu
  kata, 52,7 dtk); ±287 suku kata (estimasi gugus vokal) = 4,5 suku
  kata/dtk rentang, 5,4/dtk artikulasi. Cepat tapi tidak ngebut —
  kejelasan dijaga jeda, bukan pelan.
- Durasi kata: mean 0,38, median 0,36, p90 0,59, maks 0,92 dtk.
- Jeda antarkata: median 0,00 (kata menyambung), 28 jeda ≥0,25 dtk,
  8 jeda ≥0,40 dtk, total waktu jeda 10,8 dtk (17% rentang).
- **Jeda antarkalimat: median 0,34 dtk, mean 0,32, sd 0,13, rentang
  0,26–0,50** (di luar 2 sambungan 0,00–0,08). Sangat teratur — pola
  edit/generate per kalimat lalu dirangkai dengan gap tetap ±0,3 dtk
  (INFERENSI proses, lihat §3).
- Tempo per frasa bervariasi liar dan disengaja: 83 wpm ("Namanya
  Pachinko." — penamaan dilambatkan) s.d. 214 wpm ("Jadi kamu keluar,")
  dan 212 wpm ("Maaf, di sini tidak ada uang."). Frasa payoff/penamaan
  dilambatkan, frasa transisi/jawaban dikebut.

### 2.2 F0 global (TERBUKTI, dengan kontaminasi musik)

PYIN (60–450 Hz, hop 256 @22,05 kHz): frame voiced 62%. F0 median
**213 Hz**, p10 132, p25 157, p75 273, p90 326 Hz. Distribusi bimodal:
gugus rendah ±140–180 Hz dan gugus tinggi ±260–350 Hz — dua register
akting, bukan satu rentang bicara datar. Jitter antarframe median
0,10 semitone (kontur mulus). Catatan jujur: sebagian frame tinggi bisa
terkontaminasi nada musik; tapi spektrogram memperlihatkan tangga
harmonik suara yang jelas mengikuti kontur tinggi itu pada frasa dialog
(mis. 20,2–21,6 dtk: F0 ±330 Hz dengan harmonik 660/990/1320), jadi
register tinggi adalah suara, bukan musik.

### 2.3 Tabel per frasa (TERBUKTI — ukuran mix)

F0 med/p10/p90 Hz; `rendah` = % frame F0 <180 Hz, `tinggi` = % >260 Hz;
RMS = energi mix selama frasa (VO+musik).

| Mulai | Frasa | Kata | wpm | Jeda sblm | F0 med | p10–p90 | Rendah | Tinggi | RMS dBFS |
|---|---|---|---|---|---|---|---|---|---|
| 0,00 | Di Jepang, judi uang itu dilarang. | 6 | 151 | — | 213 | 140–315 | 40% | 26% | −17,4 |
| 2,46 | Tapi jutaan bola besi ini bisa berubah jadi uang tunai. | 10 | 146 | 0,08 | 199 | 167–301 | 29% | 24% | −17,0 |
| 6,90 | Namanya Pachinko. | 2 | 83 | 0,32 | 221 | 197–315 | 7% | 24% | −16,8 |
| 8,60 | Dan tempatnya ada ribuan di seluruh negeri. | 7 | 159 | 0,26 | 183 | 131–281 | 49% | 20% | −18,2 |
| 11,62 | Kamu duduk, putar kenop dan bola menghujani mesin. | 8 | 133 | 0,38 | 230 | 119–314 | 33% | 39% | −17,2 |
| 15,64 | Jackpot, keranjangmu penuh bola. | 4 | 94 | 0,40 | 295 | 202–351 | 4% | **75%** | **−14,6** |
| 18,50 | Kamu lari ke kasir. | 3 | 143 | 0,32 | 218 | 128–292 | 48% | 31% | −16,4 |
| 20,12 | "Tolong, tukar jadi uang." | 4 | 167 | 0,36 | **336** | 294–355 | 5% | **93%** | **−12,3** |
| 21,98 | "Maaf, di sini tidak ada uang." | 6 | 212 | 0,42 | 164 | 135–258 | 57% | 9% | −17,5 |
| 24,04 | Yang ada cuma coklat, pulpen dan satu hadiah aneh. | 9 | 148 | 0,36 | 216 | 145–345 | 36% | 41% | −17,3 |
| 27,70 | Kepingan emas kecil dalam plastik. | 5 | 132 | 0,00 | 254 | 147–324 | 14% | 42% | −19,1 |
| 30,24 | Terus ini dijual di mana? | 5 | 205 | 0,26 | 220 | 168–379 | 18% | 48% | −16,9 |
| 32,20 | Pegawai itu tersenyum kaku. | 4 | 154 | 0,50 | **139** | 116–200 | **84%** | 0% | −18,6 |
| 34,08 | "Saya tidak tahu." | 3 | 184 | 0,32 | 211 | 203–215 | 0% | 0% | −17,7 |
| 35,50 | Padahal dia tahu. | 3 | 127 | 0,44 | 243 | 130–263 | 31% | 16% | −16,6 |
| 37,36 | Soalnya, kalau dia menunjukkan jalannya, | 5 | 135 | 0,44 | 206 | 160–343 | 31% | 31% | −15,9 |
| 39,90 | tempat itu bisa dianggap bandar judi. | 6 | 168 | 0,32 | 228 | 147–277 | 33% | 19% | −18,2 |
| 42,38 | Jadi kamu keluar, | 3 | 214 | 0,34 | 148 | 117–168 | 100% | 0% | −18,3 |
| 43,66 | belok di gang dan menemukan jendela kecil tanpa papan nama. | 9 | 160 | 0,44 | 212 | 145–289 | 39% | 27% | −16,7 |
| 47,44 | Emas masuk, uang keluar. | 4 | 152 | 0,40 | 168 | 113–337 | 54% | 33% | −16,5 |
| 49,48 | Lalu emas yang sama dijual lagi ke tempat Pachinko tadi. | 10 | 186 | 0,46 | 205 | 145–315 | 37% | 27% | −16,5 |
| 53,10 | Ibarat bola pingpong, emasnya bolak-balik, | 6 | 150 | 0,40 | 176 | 141–320 | 52% | 26% | −16,4 |
| 55,76 | uangnya lewat pintu belakang. | 4 | 194 | 0,26 | 216 | 152–343 | 27% | 45% | −15,7 |
| 57,00 | Polisi, mereka tahu dan membiarkannya. | 5 | 94 | 0,00 | 240 | 136–289 | 33% | 35% | −18,0 |
| 60,50 | Jadi apakah ini judi? | 4 | 138 | 0,30 | 208 | 147–357 | 16% | 23% | −18,7 |
| 62,52 | "Saya tidak tahu." | 3 | 180 | 0,28 | 210 | 140–235 | 33% | 0% | −18,8 |

### 2.4 Narator vs dialog dikutip — beda register (TERBUKTI)

Satu suara, tiga mode akting yang terukur beda:

- **Narator** (mayoritas): F0 median 176–254 Hz, campuran register
  rendah-tinggi, RMS −16,4 s.d. −19,1. Orang kedua ("Kamu duduk…")
  menempatkan penonton sebagai pelaku.
- **Dialog protagonis** ("Tolong, tukar jadi uang."): F0 median **336 Hz**
  (93% frame >260), RMS **−12,3 dBFS** — frasa terkeras di video,
  +5,5 dB di atas frasa terpelan, +4 dB di atas narator rata-rata.
  Kata "Tolong," sendiri RMS −9,6 dBFS, kata terkeras dari 138 kata.
  Antusias/naif = register naik ±1 oktaf dari narator + energi naik.
- **Dialog pegawai** ("Maaf, di sini tidak ada uang." 164 Hz, 212 wpm,
  RMS −17,5; "Saya tidak tahu." 211 Hz dengan rentang p10–p90 hanya
  **203–215 Hz = 1,0 semitone**, RMS −17,7, peak hanya −3,3 dBFS):
  datar, cepat, tanpa melodi = deadpan birokratis. Kerataan F0
  "Saya tidak tahu" pertama adalah yang paling ekstrem di video —
  punchline disampaikan dengan *menghilangkan* ekspresi.
- **Narator ikut berakting**: sebelum dialog pegawai, narasi "Pegawai itu
  tersenyum kaku." diturunkan ke 139 Hz (84% frame rendah, 0% tinggi,
  jeda sebelum terpanjang 0,50 dtk) — narator "menyiapkan" karakter.
  "Padahal dia tahu." naik lagi (243 Hz) sebagai aside licik ke penonton.
- **Callback**: "Saya tidak tahu." kedua (62,52) F0 median 210 Hz —
  nyaris identik dengan yang pertama (211) — tapi RMS 1,1 dB lebih
  pelan dan rentang lebih lebar (140–235). Korelasi silang gelombang
  kedua frasa hanya 0,117 = **bukan take yang sama dipakai ulang**
  (TERBUKTI), melainkan diperankan/digenerate ulang dengan register
  yang sama. Konsistensi karakter dijaga, bukan copy-paste.

### 2.5 Penekanan kata kunci (TERBUKTI)

Penekanan selalu triple: **durasi panjang + F0 tinggi + energi naik**,
pada kata benda/kejutan, bukan kata fungsi:

- Kata terpanjang: "Polisi," 0,92 dtk, "Pachinko." 0,88, "membiarkannya."
  0,88, "menghujani" 0,86, "jutaan" 0,82, "Kepingan" 0,78, "Jackpot,"
  0,72 dtk (vs median kata 0,36 — 2–2,5×).
- F0 kata tertinggi: "Terus" 383 Hz (awal pertanyaan), "Jadi" 356
  (callback), "uang." 347, "putar" 345, "tukar" 343, "penuh" 342,
  "Jackpot," 324 Hz.
- RMS kata tertinggi: "Tolong," −9,6, "belok" −11,7, "uang." −11,8,
  "bola." −12,2, "Jackpot," −12,7 dBFS. Kata fungsi terpelan:
  "ini" −23,6, "mereka" −23,5, "dan" −21,7, "itu" −21,6 — rentang
  energi antarkata ±14 dB di dalam mix yang LRA-nya hanya 3,8.
- Pertanyaan ditandai lonjakan awal frasa ("Terus" 383 Hz, "Jadi" 356)
  lalu turun — bukan kenaikan akhir klasik; jeda hening sebelum
  pertanyaan yang bekerja (lihat §5/§6).

### 2.6 Emosi per beat (INFERENSI dari angka §2.3–2.5)

Hook paradoks: register tengah-tegas, tempo 151 → janji: naik di "uang
tunai" → penamaan: dilambatkan 83 wpm, kata kunci 0,88 dtk → skala:
turun-pelan (183 Hz, −18,2) → cara main: naik bertahap → **jackpot:
295 Hz, 94 wpm, −14,6** (euforia dilambatkan agar terasa) → lari:
tempo naik → **dialog tolong: puncak energi+register** → penolakan:
jatuh ke 164 Hz/212 wpm (kontras komedi) → daftar hadiah: list intonasi
naik-turun per item → kepingan emas: melambat+mengecil (−19,1, frasa
terpelan; misteri) → pertanyaan: lonjakan 383 Hz → senyum kaku: register
terendah+jeda terpanjang (tahan) → **deadpan 1 semitone** (punchline) →
aside "Padahal dia tahu" naik → sebab hukum: serius tengah → keluar:
register jatuh 148 Hz/214 wpm (transisi dibuang cepat) → gang: narasi
mengalir → emas masuk/keluar: staccato dua arah → loop: tempo naik 186
→ pingpong: register turun-naik mengikuti metafora → polisi: dilambatkan
94 wpm, "Polisi," 0,92 dtk (ancaman ditahan) → callback: pertanyaan
lonjakan awal, jawaban deadpan lebih pelan. **Pola: setiap beat punya
tanda tangan register+tempo+energi sendiri; tidak ada dua frasa
berurutan dengan profil sama.**

## 3. Sumber suara — Kokoro? TTS? Manusia? (forensik)

Pertanyaan user: bagaimana Kokoro bisa senatural/emosional ini?
**Jawaban: hampir pasti bukan Kokoro** (INFERENSI kuat, bukti di bawah).

- **Bahasa**: VO Bahasa Indonesia fasih 138 kata. Kokoro-82M tidak
  memiliki voice maupun pipeline Bahasa Indonesia — 54 voice dalam
  9 bahasa/dialek (Inggris AS/UK, Spanyol, Prancis, Hindi, Italia,
  Portugis BR, Mandarin, Jepang). Memaksa teks Indonesia ke voice
  Inggris Kokoro menghasilkan fonetik Inggris yang rusak, bukan ini.
- **Akting register**: geser median F0 139→336 Hz antarfrasa dengan
  karakter dialog yang konsisten (protagonis tinggi-antusias, pegawai
  datar) adalah kemampuan TTS ekspresif multibahasa generasi baru
  (kelas ElevenLabs v3 / sejenis dengan arahan emosi per baris) atau
  pengisi suara manusia. Kokoro adalah TTS netral per voice: pitch
  bisa digeser global, tapi tidak berakting per karakter dalam satu
  take dan tidak berbahasa Indonesia.
- **Tanpa napas/klik mulut** (TERBUKTI): energi pita 4–10 kHz di jeda
  antarkalimat bimodal — jeda "musik" ±−41 dBFS RMS vs jeda "hening"
  −55 s.d. −61 dBFS — tanpa semburan noise napas sebelum kalimat
  (napas manusia = burst broadband 4–10 kHz di jeda). Lantai sangat
  bersih untuk rekaman manusia tanpa editing berat.
- **Jeda teratur** (TERBUKTI): jeda antarkalimat 0,26–0,50 dtk,
  median 0,34, sd 0,13 — pola generate/edit per kalimat dengan gap
  yang dipasang, bukan napas alami yang bervariasi mengikuti panjang
  kalimat berikutnya.
- **Prosodi ter-script** (TERBUKTI pola): penekanan triple
  (durasi+pitch+energi) selalu tepat di kata kunci naskah; kerataan
  deadpan 1,0 semitone yang disengaja; callback register identik tapi
  gelombang berbeda (xcorr 0,117) = generate/perankan ulang per baris,
  bukan satu take kontinu.
- **Kontur mulus**: jitter F0 antarframe median 0,10 semitone; tidak ada
  serak/pecah suara di puncak register 336–383 Hz.

**Kesimpulan jujur**: dari file transcode tidak bisa dibuktikan brand
TTS-nya. Yang terbukti: (1) bukan Kokoro-82M standar, (2) perilaku
akustiknya konsisten dengan TTS ekspresif multibahasa per-baris atau
manusia yang diedit per kalimat. **Implikasi produksi kita**: jangan
kejar hasil ini dengan Kokoro untuk Bahasa Indonesia. Untuk episode
Bahasa Inggris, Kokoro `am_michael` tetap casting terkunci kita, tapi
akting register per karakter harus dibangun dari *penulisan + arahan
per baris + edit jeda + (bila perlu) geser pitch/tempo per baris di
post*, dan diuji buta — bukan diharapkan muncul sendiri dari model.
Bila episode Bahasa Indonesia diinginkan, perlu TTS multibahasa
ekspresif lain atau manusia; itu keputusan user (audio boundary
ElevenLabs saat ini: tidak dipakai).

## 4. Musik

### 4.1 Level dan peran (TERBUKTI)

- RMS jeda antarkalimat (musik+ekor saja, tanpa VO): median ±−27 dBFS,
  rentang −17,6 (swell transisi) s.d. −37,4 (hush). RMS frasa VO
  median ±−17 dBFS. **Bed duduk ±10 dB di bawah VO** di jeda, lebih
  dalam lagi saat VO bicara (ducking §4.4).
- 82% frame adalah VO; musik tidak pernah tampil solo lebih dari
  0,8 dtk (ekor akhir). Musik adalah perekat emosi, bukan atraksi.
- HPSS: energi harmonik 26,5% vs perkusif 73,5% — tapi "perkusif" di
  sini didominasi konsonan VO, bukan drum (INFERENSI; jangan baca
  sebagai aransemen).

### 4.2 BPM/beat — koreksi angka lama (TERBUKTI)

Estimasi lama "±112 BPM" **tidak kokoh** dan sebaiknya tidak dipakai
sebagai fakta gaya:

| Metode | Hasil | Kekuatan |
|---|---|---|
| librosa beat_track, mix penuh | 123,0 BPM, 130 beat | — (mengikuti suku kata VO) |
| beat_track, komponen perkusif HPSS | 129,2 BPM | — |
| beat_track, lowpass <150 Hz | 112,3 BPM | — |
| beat_track, highpass >4 kHz | 123,0 BPM | — |
| Autokorelasi envelope onset | puncak 90–93 & 179–180 BPM | r=0,035 (sangat lemah) |
| Autokorelasi envelope pita 40–120 Hz | puncak 167–170 & 70 BPM | r=0,068 (lemah) |

Tidak ada periodisitas beat yang kuat di metode mana pun, dan spektrum
<120 Hz hanya 0,53% energi (tidak ada kick/bass drum), >6 kHz hanya
0,45% (tidak ada hat/shaker). **Verdict: bed tanpa drum, tanpa pulse
yang mengikat edit.** Ritme video datang dari VO (130 wpm, frasa
±2,5 dtk) dan cut 1,8 dtk, bukan dari grid musik. Kalau ada tempo
nominal di trek aslinya, ia terkubur di bawah VO dan tidak berfungsi
sebagai metronom visual (INFERENSI).

### 4.3 Instrumen/genre (INFERENSI dari spektrum jeda)

- Nada tonal berulang di jeda dan ekor dengan seri harmonik murni
  **1319 / 2637 / 5300 Hz (≈E6–E7–E8)** — karakter bell/music-box/
  pluck synth, bukan piano/akustik (harmonik terlalu bersih, decay
  panjang di ekor 63,6–64,3).
- Pita rendah kontinu ±55–90 Hz di spektrogram (bass sub/pad root),
  hilang di segmen aerial 9–11,5 dtk (bed menipis saat kota wide).
- Puncak tonal jeda lain: ±339, ±667–750, ±1324 Hz berulang; chroma
  khusus-jeda terkuat di A# (0,106), B (0,100), E (0,088) — profil
  datar, kunci tidak bisa ditetapkan jujur dari mix ini (korelasi
  profil kunci terbaik hanya 0,31, A# mayor — jangan dikutip sebagai
  fakta).
- Genre terdekat: **cute explainer BGM** — pluck/bell lembut + pad
  hangat + bass sub, mayor-ceria, tanpa drum. Fungsinya menandai
  "ringan/lucu", bukan membangun ketegangan.

### 4.4 Ducking (TERBUKTI)

Median energi STFT per band, frame VO vs frame jeda antarkata ≥0,18 dtk:

| Band | Saat VO | Saat jeda | Selisih |
|---|---|---|---|
| 40–120 Hz | −43,8 | −40,5 | **−3,3 dB (musik turun saat VO)** |
| 120–250 Hz | −32,3 | −45,7 | +13,4 (suara) |
| 250–500 Hz | −29,1 | −44,2 | +15,1 (suara) |
| 500–1000 Hz | −35,5 | −42,2 | +6,7 |
| 1000–2000 Hz | −36,5 | −45,4 | +8,9 |
| 2000–4000 Hz | −37,3 | −45,3 | +8,0 |
| 6000–12000 Hz | −45,5 | −51,9 | +6,4 |

Pita 40–120 Hz adalah proksi musik paling bersih (fundamental suara
≥110 Hz, energi suara di sana kecil): ia *lebih rendah* saat VO bicara.
Korelasi envelope pita suara (300–3400) vs pita rendah (40–120)
r=−0,31 pada lag 0, minimum −0,36 di lag +43 ms — pola sidechain
ducking klasik (musik menunduk mengikuti VO, release di jeda).
Besaran ±3 dB di pita rendah; di pita tengah ducking tertutup suara
sehingga tidak bisa diukur langsung (INFERENSI: ducking broadband
3–6 dB seperti bible kita sudah searah).

### 4.5 Struktur dan loop (TERBUKTI + INFERENSI)

- Bed kontinu 0–64,3 dtk tanpa intro/outro, tanpa drop/breakdown yang
  terukur; energi per 2 dtk mengikuti VO, bukan aransemen (terkeras
  20–22 dtk = dialog "Tolong", bukan chorus).
- Variasi struktur datang dari **jeda**: swell di transisi aksi
  (jeda RMS −17,6 s.d. −23), hush sebelum pertanyaan/punchline
  (−31,8 s.d. −37,4). Ini otomasi volume mengikuti naskah, bukan
  struktur lagu (INFERENSI).
- Loop: ekor nada E meluruh tanpa fade, kepala langsung VO+bed —
  titik loop adalah batas kalimat, bukan batas bar musik. Chroma
  blok 4 dtk tidak menunjukkan pengulangan periodik yang bersih
  (VO mendominasi chroma), jadi klaim "loop musik X bar" tidak bisa
  dibuktikan dari file ini.

## 5. SFX diegetik — inventaris jujur

**Temuan utama (TERBUKTI negatif)**: SFX diegetik sebagai lapisan
terpisah nyaris **tidak ada**. Dari 302 onset terdeteksi (4,7/dtk),
287 (95%) jatuh di dalam kata VO (konsonan/suku kata), hanya **15
onset residual** di luar kata. Tidak ada clatter bola besi broadband
(pita >4 kHz hanya 1,1% energi), tidak ada fanfare jackpot terpisah,
tidak ada langkah/sepeda/keramaian aula yang terukur. Yang terdengar
"hidup" adalah VO + bed + swell jeda.

15 onset residual + swell jeda terkeras, dicocokkan ke frame visual
(TERBUKTI waktu/energi; label bunyi INFERENSI):

| Waktu | Konteks visual | Ukuran | Tafsir |
|---|---|---|---|
| 6,73 | hujan uang "tunai." → judul | onset di jeda 6,58–6,90, RMS jeda −30,0 | chime transisi judul |
| 15,42 | mesin → jackpot | jeda 15,24–15,64 RMS −24,1 | riser/stinger jackpot |
| 16,60 | insert 777, bola jatuh | onset dalam jeda kata "Jackpot,"→"keranjangmu" | sparkle/coin tick |
| 18,41 | keranjang penuh bola | jeda 18,18–18,50 peak **−3,3 dBFS** | thump/aksi angkat keranjang |
| 30,05 | "plastik." → pertanyaan | jeda terhening −35,0 | hampir hening, onset kecil = napas edit |
| 31,90 | reaksi "mana?" ikon ? | jeda 31,70–32,20 RMS −20,7, peak −6,0 | stinger reaksi/komedi |
| 33,88 | "kaku." → dialog | jeda −31,8 | tick transisi ke punchline |
| 37,22 | thought-bubble "tahu." | jeda 36,92–37,36 RMS −20,6 | swell aside |
| 42,26 | "judi." polisi/BANDAR JUDI?! | akhir frasa hukum | stinger ancaman |
| 43,40 | keluar pintu | jeda 43,22–43,66 RMS **−17,6**, peak **−1,2** — jeda terkeras | whoosh/pintu/transisi set terbesar |
| 49,30 | jendela tukar "keluar." | jeda 49,02–49,48 RMS −24,8, chime E6 | coin/chime tukar emas |
| 52,92 | sepeda melintas "tadi." | jeda 52,70–53,10 RMS −25,1 | whoosh sepeda (lemah) |
| 54,33/54,45 | pingpong "emasnya" | 2 onset rapat di dalam frasa | tick pingpong (satu-satunya foley ritmis) |
| 55,57 | "bolak-balik," | jeda 55,50–55,76 RMS −25,7 | tick pantulan |
| 60,33 | polisi, ikon nada musik | jeda 60,20–60,50 RMS −23,3 | stinger callback |
| 63,83 | lambaian "tahu."" | ekor musik E | nada penutup/loop |

Pola: SFX = **stinger transisi di jeda kalimat**, bukan foley aksi
kontinu. Setiap pergantian set/beat besar ditandai satu swell/onset di
jeda sebelum kalimat berikutnya; aksi di dalam shot (putar kenop, bola
menghujani, lari) tidak di-foley terpisah — tertutup VO. Ini hemat
produksi dan efektif di ponsel, tapi juga celah: foley diegetik yang
benar (bola, kenop, langkah, sepeda) adalah lapisan yang bisa membuat
kita *melebihi* referensi, sesuai bible (foley memberi berat).

## 6. Ambience per set (TERBUKTI negatif)

| Set | Rentang | RMS | Lantai p10 (100 ms) | <250 Hz | >4 kHz |
|---|---|---|---|---|---|
| Jalan kota malam (hook) | 0,0–6,9 | −17,4 | −28,0 | 18,5% | 1,5% |
| Presentasi + aerial kota | 6,9–11,6 | −18,2 | −29,8 | 14,9% | 1,0% |
| Aula mesin | 11,6–18,5 | −16,3 | −27,7 | 9,8% | 1,3% |
| Konter hadiah | 18,5–35,5 | −17,3 | −32,5 | 9,3% | 1,1% |
| Konter (sebab hukum) | 35,5–42,4 | −17,3 | −26,7 | 17,3% | 0,9% |
| Gang + jendela tukar | 42,4–49,4 | −17,4 | −30,1 | 10,0% | 0,8% |
| Kota loop/pingpong | 49,4–57,4 | −16,9 | −27,6 | 7,4% | 1,0% |
| Polisi + callback | 57,4–64,3 | −18,8 | −29,9 | 16,8% | 1,2% |

Tidak ada tanda tangan ambience per lokasi: aula mesin tidak lebih
"ramai" dari gang, eksterior tidak lebih "terbuka" dari interior;
perbedaan lantai mengikuti dinamika VO/jeda, bukan set. Satu bed
kontinu lintas semua cut (konsisten dengan bible kita: ambience
kontinu lintas cut — tapi mereka bahkan tanpa lapisan ambience-nya).
**Celah adopsi**: ambience tipis per set (−30 s.d. −25 dBFS, berubah
karakter interior/eksterior) adalah peningkatan yang tidak mereka
punya; jangan sampai mengotori kejernihan VO yang jadi kekuatan mereka.

## 7. Sinkron audio-visual (TERBUKTI)

- **Cut ↔ kata**: PySceneDetect thr27 = 40 shot (detektor sama di gap
  analysis melaporkan 36; selisih dari sensitivitas shot sangat pendek
  0,5–0,6 dtk di segmen mesin — angka shot pasti tergantung threshold,
  arahnya sama: beat visual ±1,6–1,8 dtk). 39 cut: median
  |cut − awal kata terdekat| **0,05 dtk**, mean 0,09, **77% ≤0,15 dtk,
  92% ≤0,30 dtk**. Cut kalimat-awal nyaris persis di awal kalimat
  (6,93; 8,60; 11,63; 22,00; 24,03; 30,27; 32,20; 34,10; 35,50;
  37,37; 42,37; 43,63; 47,43; 49,43; 53,10; 60,53 — delta 0,00–0,05).
  Cut di tengah kalimat jatuh di awal kata kunci (13,27 "dan",
  16,73 "keranjangmu", 24,63 "coklat", 28,53 "kecil", 44,53 "menemukan").
- **Caption ↔ kata**: frame-diff zona caption mendeteksi 197 peristiwa
  ganti (termasuk gerak latar/pop animasi); median delta ke awal kata
  terdekat **+0,01 dtk**, 124/138 kata (90%) punya pergantian caption
  dalam ±0,2 dtk dari awal katanya. Caption 1 kata (kadang frasa
  berhubung "bolak-balik,"), tanda baca+petik dipertahankan
  ("mana?\"", "tahu.\""), dan kata terakhir **ditahan tampil melewati
  jeda** sampai kata berikutnya (terlihat di frame 6,73 "tunai.",
  31,90 "mana?\"", 33,88 "kaku.", 63,83 "tahu.\"").
- **Aksi ↔ onset**: onset residual/stinger jatuh di jeda *sebelum*
  beat visual berikutnya (antisipasi), bukan tepat di kontak aksi —
  kecuali tick pingpong 54,33/54,45/55,57 yang mengikuti pantulan.
  Sinkron mereka adalah sinkron *frasa*, bukan sinkron *kontak*.

## 8. Resep adopsi untuk cerpung (audio)

Prioritas mengikuti bukti, bukan selera. Angka target dari pengukuran
di atas; gate bible yang sudah ada dipertahankan bila lebih aman.

**P0 — tanpa ini tidak setara:**
1. **VO per baris dengan arahan register** (bukan satu take datar):
   setiap baris di beat sheet wajib punya target register (rendah/
   tengah/tinggi), tempo wpm, dan energi relatif. Kontras antarfrasa
   berurutan: beda F0 median ≥3 semitone *atau* beda tempo ≥25%
   *atau* beda RMS ≥2 dB. Dialog dikutip wajib beda register dari
   narator (protagonis +6 s.d. +12 st & +3 s.d. +5 dB; deadpan:
   rentang F0 p10–p90 ≤3 st).
2. **Tempo/jeda**: total 125–135 wpm rentang, artikulasi ≤160 wpm;
   jeda antarkalimat 0,26–0,50 dtk (median ±0,34); kata kunci payoff
   dilambatkan (frasa penamaan/jackpot 80–100 wpm) dan kata kunci
   didurasi 1,8–2,5× median kata. Kata pertama ≤0,1 dtk dari frame 0.
3. **Caption 1 kata** dari word timestamps VO: ganti caption dalam
   ±2 frame (±0,07 dtk) dari awal kata, tahan kata terakhir melewati
   jeda, tanda baca dipertahankan. Gate: ≥90% kata lolos ±0,2 dtk
   (standar mereka), target kita ±0,1.
4. **Cut diturunkan dari VO**: shot list dari word timestamps; median
   |cut − awal kata| ≤0,1 dtk, ≥75% cut ≤0,15 dtk dari awal kata.
5. **Mix**: −14±1 LUFS-I, TP ≤−1,5 dBTP (kita lebih aman dari −0,63
   mereka), LRA 3,5–5, bed musik ±10 dB di bawah VO di jeda, ducking
   sidechain 3–6 dB (bukti mereka ±3 dB di pita rendah), mono-compat:
   korelasi L/R ≥0,9 untuk master ponsel atau width yang disengaja
   dan terukur — jangan stereo lebar yang hilang di speaker ponsel.
6. **Hush sebelum punchline**: jeda sebelum pertanyaan/punchline
   dikosongkan ke RMS ≤−32 dBFS (mereka −35 s.d. −37) selama
   0,26–0,5 dtk; swell/stinger di jeda transisi set (RMS jeda
   −18 s.d. −24). Dinamika jeda adalah punctuation.

**P1 — naik kelas / melampaui mereka:**
7. **Foley diegetik sungguhan** per aksi (mereka hampir nol): kontak
   prop, langkah, kendaraan, burst payoff — onset foley sejajar
   kontak visual ±1 frame, level di bawah VO, jangan menutupi kata.
8. **Ambience per set** tipis −30 s.d. −25 dBFS kontinu lintas cut,
   karakter beda interior/eksterior (mereka: tidak ada).
9. **Musik**: bed pluck/bell+pad tanpa drum adalah pilihan sah untuk
   explainer ringan; bila memakai beat, beat harus benar-benar
   mengikat cut (autokorelasi onset trek solo r≥0,2) — jangan klaim
   BPM dari beat_track atas mix VO. Motif chime 1 nada sebagai
   punctuation transisi (ala E6 mereka) boleh diadopsi sebagai teknik,
   bukan nadanya.
10. **Sumber suara jujur**: episode Indonesia ≠ Kokoro. Tentukan
    mesin suara per bahasa sebelum produksi; uji buta register
    dialog ≥90% pendengar bisa membedakan pembicara (bible).

**Jangan ditiru**: TP −0,63 (terlalu mepet), ambience nol, foley nol,
satu register untuk semua beat, klaim BPM tanpa bukti, fade-out/
end-screen (mereka tidak pakai — pertahankan akhir bergerak+loop).

## 9. Lampiran angka mentah

RMS/peak/centroid/onset per 2 dtk (TERBUKTI): terkeras 20–22 dtk
(−13,7 dBFS, dialog tolong), 16–18 (−15,2, jackpot), 18–20 (−16,4);
terpelan 62–64 (−20,2, callback), 60–62 (−19,5), 32–34 (−19,6, senyum
kaku), 10–12 (−19,2, aerial). Onset per 2 dtk: 6–13 (puncak 38–42 dtk
= 13/2 dtk saat sebab hukum; terendah 10–12 aerial & 62–64 akhir).
Centroid per 2 dtk 1599–2584 Hz (tercerah 4–6 dtk hujan uang,
tergelap 24–26 dtk daftar hadiah). Korelasi L/R per 4 dtk
0,995–0,9997 di semua blok — mono konsisten dari awal sampai akhir,
bukan kerusakan transcode di satu bagian.

Jeda antarkalimat lengkap (dtk): 0,08 · 0,32 · 0,26 · 0,38 · 0,40 ·
0,32 · 0,36 · 0,42 · 0,36 · 0,00 · 0,26 · 0,50 · 0,32 · 0,44 · 0,44 ·
0,32 · 0,34 · 0,44 · 0,40 · 0,46 · 0,40 · 0,26 · 0,00 · 0,30 · 0,28.
Dua sambungan 0,00 adalah enjambment disengaja ("…hadiah aneh. /
Kepingan emas…" dan "…pintu belakang. / Polisi,…") — kalimat
disambung tanpa jeda untuk momentum, bukan kesalahan edit.

*File ini laporan bedah; tidak ada video yang direvisi/dirender dalam
pembuatannya. Commit oleh koordinator.*
