# OVERNIGHT RESEARCH — Upgrade Cerpung (2026-12-21)

Riset internet untuk lima upgrade: turnaround karakter kartu 2D ≥5 arah,
OTS coverage, viseme lip-sync dari envelope/fonem, densitas shot/set ala
pachinko tanpa mengorbankan long-take rule, dan ekspresi morph.
Semua resep ditulis supaya bisa diterapkan **malam ini juga di scene
TV Return** (`src/scenes/CerpungTvReturn.tsx` +
`src/scenes/cerpungTvReturnData.ts`), deterministik fungsi murni frame,
tanpa menulis ulang basis visual yang sudah disetujui (anti-regresi STYLE.md).

## Baseline TV Return saat riset ini ditulis (terukur dari kode)

- 24 beat / 60 dtk = beat dialog rata-rata 2,5 dtk; hanya **3 cut**
  (`cutAtStart`), 4 zona. Framing yang ada: `wide | medium | cu | insert`
  — **belum ada OTS**.
- Karakter digambar prosedural di canvas (`CARD_W=840, CARD_H=960`),
  bukan sprite sheet. Arah hadap saat ini satu skalar `turn` (−1..1)
  yang menggeser fitur wajah (mata `+turn*16`, mulut `+turn*24` px).
  Belum ada varian profil / belakang-3/4 / belakang.
- Mulut: `mouthAt()` = envelope VO bila `VO_ENVELOPE` terisi, selain itu
  flap sinus di dalam jendela kata. Satu skalar buka-tutup; tidak ada
  bentuk bibir (bulat/rapat/gigi), tidak ada closure M/B/P.
- Ekspresi: 22 nama (`EXPRESSIONS`) dipetakan ke `FACES` diskret
  (eyes × brows × mouth × blush). Ganti ekspresi = swap seketika antar
  beat, tanpa transisi morph.
- Sudah kuat dan jangan disentuh: caption 1 kata statis (540,1120),
  kamera tiba −0,15 dtk sebelum kata clue, sumbu Dan-kiri/Maya-kanan,
  rim per karakter, gate fokus beda-kedalaman, anti-occlusion.

## Prioritas dampak/biaya (urutan kerja malam ini)

| # | Upgrade | Dampak | Biaya | Alasan urutan |
|---|---|---|---|---|
| P0-1 | Viseme parametrik + envelope attack/release + closure M/B/P dari teks | Tinggi — CU payoff langsung terbaca "ngomong beneran" | Rendah — ubah `mouthAt` + gambar mulut, tanpa aset baru | Mulut sekarang flap sinus/envelope polos; ini cacat paling terlihat di CU |
| P0-2 | Ekspresi morph (vektor parameter, transisi 4–8 frame) | Tinggi — menghilangkan pop swap ekspresi | Rendah — `FACES` diskret jadi tabel vektor, interpolasi di data | 22 ekspresi sudah ada; tinggal dibuat kontinu |
| P0-3 | OTS sebagai reframing long-take (2 beat) + varian belakang-3/4 minimal | Tinggi — coverage dialog naik kelas, kedalaman vertikal | Sedang — 1 varian gambar baru + 2 keyframe kamera | Bergantung subset turnaround (belakang-3/4 saja) |
| P1-4 | Turnaround parametrik penuh ≥5 arah (8 dengan mirror terkendali) | Sedang-tinggi — membuka profil/belakang untuk episode berikut | Sedang — tabel parameter per arah + interpolasi | TV Return malam ini cukup 3/4 + belakang-3/4; sisanya investasi |
| P1-5 | Densitas: sub-beat visual + instancing set | Sedang — rasa pachinko tanpa cut tambahan | Sedang — gate baru + InstancedMesh rak/TV/box | Beat sekarang 2,5 dtk sudah dekat target; yang kurang variasi skala & kepadatan latar |
| P2-6 | Pipeline fonem sejati: Rhubarb / MFA / durasi Kokoro | Tinggi jangka panjang | Tinggi — tool eksternal + stem per pembicara | Jangan blokir malam ini; Tier-1 di §3 sudah menangkap closure |

Aturan main semua resep di bawah: angka yang berasal dari sumber diberi
tautan di §6; angka tanpa tautan adalah **resep usulan terukur** (ambang
gate kita), bukan klaim literatur.

---

## 1. Turnaround karakter kartu ≥5 arah

### Bukti dari luar

- Standar sprite 8 arah = langkah 45° (depan, 3/4, profil, belakang-3/4,
  belakang, + mirror 3). Gambar **5 arah unik** (S, SE, E, NE, N) lalu
  mirror 3 sisanya menghemat ±37,5% aset; mirror membalik semua detail
  asimetris (tangan dominan, bekas luka, name tag), jadi karakter hero
  dengan asimetri penting digambar eksplisit [S1][S2][S3].
- Pivot harus di **titik kontak tanah** (bottom-center di antara kaki),
  bukan pusat bounding box; cell size, baris kaki, tinggi, lebar bahu,
  ukuran kepala, dan palet dikunci sama di semua arah, kalau tidak
  karakter "bobbing" saat berputar [S2][S3].
- Memutar gambar 2D secara algoritmik merusak outline; arah baru =
  **digambar ulang** pada sudut itu dengan volume/tinggi/palet sama
  [S3]. Untuk kartu prosedural canvas kita, padanannya: parameter
  gambar per arah, bukan rotasi bitmap.
- Sprite di world 3D selalu menghadapi kamera (billboard yaw) dan
  **pilihan gambar** yang menyatakan arah hadap karakter; dua hal ini
  terpisah [S4]. Ini persis arsitektur cerpung: bidang kartu sejajar
  layar (yaw budget anti-gepeng), arah hadap digambar.

### Resep cerpung: turnaround parametrik, bukan sprite sheet

Karena karakter kita digambar kode, turnaround = tabel parameter kunci
per arah + interpolasi kontinu antar kunci. Tidak ada swap diskret,
tidak ada pop; `turn` skalar yang ada digeneralisasi jadi
`facingDeg` (−180..180, 0 = menghadap kamera, + = menoleh ke kanan
layar). Kunci arah (≥5 unik, 8 total):

| Arah | facingDeg | Jarak mata | Mata jauh | Hidung offset | Lebar bahu | Telinga | Name tag / kancing | Rambut |
|---|---|---|---|---|---|---|---|---|
| Depan | 0 | 1,00× | 1,00× | 0 | 1,00× | dua-duanya | terbaca penuh | simetris |
| 3/4 | ±40 | 0,82× | 0,78× lebar | ±14 px | 0,92× | sisi jauh hilang | terbaca, miring | belahan bergeser |
| Profil | ±85 | — (satu mata) | hilang | di tepi siluet | 0,55× | satu, di tengah kepala | tidak terbaca (tepi) | siluet belakang penuh |
| Belakang-3/4 | ±140 | — | — | — | 0,92× | satu sisi | hilang (punggung) | menutup 70% kepala |
| Belakang | 180 | — | — | — | 1,00× | dua-duanya kecil | hilang | menutup penuh, kerah terlihat |

Angka px pada kartu 840×960; skala relatif terhadap lebar wajah depan.
Interpolasi piecewise-linear (smootherstep) antar kunci terdekat untuk
semua parameter kontinu (jarak mata, offset, lebar bahu). Fitur diskret
(mata jauh, name tag, telinga) fade/scale pada jendela ±10° di sekitar
titik hilang — jangan pop 1 frame.

Aturan mirror: arah negatif = mirror parameter arah positif, **kecuali**
detail asimetris yang dideklarasikan per karakter (name tag MAYA,
belahan rambut, tangan pegang struk). Detail itu digambar dari data
karakter, bukan ikut ter-mirror membabi buta — pelajaran langsung dari
peringatan handedness sprite 8 arah [S2][S3].

Gate turnaround (data, per frame):
- Tinggi kartu antar arah selisih ≤1%, baris kaki/pivot tanah tetap
  (contact shadow tidak bergeser saat `facingDeg` berubah).
- `facingDeg` berubah maks 60–90°/dtk (sudah di STYLE.md), putaran
  90° selesai 10–16 frame, dengan anticipation kepala 2–3 frame
  mendahului badan (eye-lead: pupil tiba duluan, lalu kepala, lalu bahu).
- Yaw bidang kartu tetap dalam budget anti-gepeng yang ada; yang
  berubah hanya gambar, bukan bidang.
- Histeresis tidak diperlukan lagi karena interpolasi kontinu; bila
  suatu saat memakai varian diskret, histeresis swap 7–10° (STYLE.md).

### Penerapan malam ini (TV Return)

Jangan gambar 8 arah sekaligus. Yang dibutuhkan episode ini hanya:
1. **3/4 kiri/kanan** (sudah implisit dari `turn`, tinggal diformalkan
   ke tabel di atas supaya Dan↔Maya konsisten).
2. **Belakang-3/4** untuk bahu foreground OTS (§2) — satu arah per
   karakter, blur, tanpa wajah: paling murah, dampak terbesar.
3. **Profil-lembut (±65–75°, bukan 85° penuh)** saat menunjuk banner /
   price wall (beat b05, b13, b16): wajah masih terbaca, arah tunjuk
   jelas. Profil penuh 85° simpan untuk episode berikut.

---

## 2. OTS coverage di frame vertikal, di dalam long take

### Bukti dari luar

- OTS klasik: bahu/kepala belakang pendengar di foreground soft,
  wajah pembicara tajam di sepertiga berlawanan, mata pembicara
  menatap **ke arah bahu itu**, tidak pernah ke lensa; reverse OTS
  tetap di sisi sumbu 180° yang sama supaya arah layar tidak berbalik
  [S5][S6][S7]. Bahu foreground lazimnya mengisi **¼–⅓ frame**
  (landscape) [S7]; sudut kamera 30–45° dari sumbu, setinggi mata,
  push-in kecil 2–4% [S6].
- Di 9:16, two-shot berdampingan memepetkan kedua wajah ke tepi;
  solusi natif vertikal = **tumpuk kedalaman**: satu karakter dekat &
  rendah, satu jauh & tinggi; OTS vertikal = bahu di sudut bawah,
  wajah jauh tinggi dan tajam. Mata di sepertiga atas, jauh dari
  caption bawah dan rail tombol kanan [S8][S9][S10].

### Resep cerpung: OTS = reframing, bukan cut reverse

Long-take rule melarang cut ganti pembicara. Maka OTS cerpung bukan
shot-reverse-shot potong, melainkan **gerakan kamera kontinu**:
dari two-shot, kamera truck/push melewati samping bahu karakter dekat
sehingga dia menjadi foreground blur di sudut bawah, wajah lawan
menjadi CU di atas — lalu pull-back kembali ke two-shot untuk baris
berikutnya. Satu gerakan, nol cut, sumbu tidak pernah dilanggar karena
kamera tidak menyeberang garis Dan–Maya.

Spesifikasi terukur (adaptasi ¼–⅓ landscape ke vertikal + caption kita):
- Bahu/kepala belakang foreground: **18–28% lebar frame**, menempati
  sudut bawah kiri (OTS atas bahu Dan → Maya tajam) atau bawah kanan
  (sebaliknya), blur 10–28 px (aturan STYLE.md yang ada), rim tetap
  hue identitas tapi diredupkan 20–30% (pendengar).
- Wajah tajam: mata di **y 28–42% dari atas** frame 1080×1920,
  kepala ≥30% lebar frame, eyeline mengarah ke bahu foreground
  (pupil offset ke sisi bahu, bukan ke kamera).
- Caption anchor (540,1120) tidak boleh tertutup bahu foreground:
  proyeksi bahu di gate harus di luar kotak caption ±(320×90) px.
  Ini alasan bahu vertikal lebih kecil dari ¼–⅓ landscape.
- Fokus: rack hanya karena beda kedalaman nyata (Dan z=0,35,
  Maya z=−1,75 — spread dioptri besar, lulus gate fokus yang ada);
  tiba di actionFrame−2 seperti aturan v2.
- Durasi tahan OTS: satu baris dialog penuh (2–4 dtk), masuk/keluar
  0,6–1,0 dtk gerakan kamera tanpa ease-to-stop di tengah beat.

Gate OTS (data): framing `ots` baru di `Framing` union +
`otsNear: Who`; proyeksi bahu 18–28% lebar, wajah jauh mata
y 28–42%, caption box bebas, sumbu: Dan tetap kiri / Maya tetap kanan
di semua frame OTS, blur foreground ≥10 px, wajah tajam ≤2 px.

### Penerapan malam ini (2 beat saja, jangan semua baris)

1. **b02** (Maya: "that screen is bigger than my car") — kamera
   meluncur ke belakang bahu Dan (kiri bawah, blur), Maya CU reaksi
   tak percaya; kotak TV 85" tetap terlihat di belakangnya.
2. **b14** (Maya payoff 98") — OTS atas bahu Dan lagi, Maya + price
   tag $299 tajam; pengulangan komposisi b02 = callback visual,
   payoff terasa "kembali ke sudut yang sama, taruhan lebih besar".
   Alternatif b16 bila b14 terlalu padat insert.

Reverse OTS atas bahu Maya (Dan tajam) **tidak** dilakukan malam ini:
kamera harus masuk ke belakang konter, berisiko melanggar sumbu dan
menabrak geometri konter (anti-occlusion). Dan sudah dapat CU hook
b01 dan echo b17.

---

## 3. Viseme lip-sync: envelope → fonem → pipeline sejati

### Bukti dari luar

- Set bentuk mulut standar 2D: **Rhubarb A–H + X** (9 bentuk; 6 inti
  A–F + opsional G/H/X), setara Preston Blair. A = rapat (P/B/M),
  B = gigi rapat (konsonan + EE), C = terbuka (EH/AE), D = terbuka
  lebar (AA), E = agak bulat (AO/ER), F = monyong (UW/OW/W),
  G = gigi atas di bibir bawah (F/V), H = lidah naik (L),
  X = rileks/idle saat jeda [S11][S12][S13]. Enam bentuk inti adalah
  minimum; closure A untuk M/B/P adalah yang paling tidak boleh hilang.
- Envelope/RMS saja hanya menggerakkan buka-tutup; ia **tidak bisa**
  memulihkan timing fonem atau closure (bibir bertemu sebelum "m").
  Resep RMS yang benar: normalisasi floor→reference, akar kuadrat
  supaya suara kecil tetap terlihat, smoothing follow; attack ±50 ms,
  release ±100 ms adalah angka kerja yang umum [S14][S15][S16].
- Rhubarb Lip Sync: CLI open-source (MIT), menganalisis rekaman +
  file dialog opsional, mengeluarkan cue JSON/TSV bentuk mulut per
  waktu; recognizer PocketSphinx untuk Inggris [S17][S18].
- Forced alignment fonem: MFA bekerja di grid 10 ms; dalam perbandingan
  Interspeech 2024, 72,8% batas kata MFA dalam 25 ms vs WhisperX
  52,7% [S19][S20]. Whisper word-timestamp mentah tidak cukup presisi
  untuk fonem.
- Kokoro sendiri memprediksi **durasi per fonem** dalam frame 25 ms
  (40 frame/dtk) dari fonem misaki/espeak-ng [S21][S22] — timing fonem
  sebenarnya sudah ada di dalam pipeline TTS kita, hanya belum diekspor.

### Resep: mulut parametrik 6 sumbu, tiga tingkat sumber timing

Ganti skalar `mouth` jadi vektor bentuk (semua 0..1), digambar
prosedural di canvas yang sama:

`{open, width, round, teeth, tongue, press}`

| Viseme | open | width | round | teeth | tongue | press | Bunyi |
|---|---|---|---|---|---|---|---|
| X rest | 0,05 | 0,55 | 0,1 | 0 | 0 | 0,1 | jeda/pendengar |
| A rapat | 0 | 0,5 | 0 | 0 | 0 | 1 | P B M |
| B gigi | 0,18 | 0,85 | 0 | 1 | 0 | 0,3 | K S T D N, EE |
| C terbuka | 0,55 | 0,7 | 0,1 | 0,3 | 0 | 0 | EH AE |
| D lebar | 0,95 | 0,75 | 0,2 | 0,2 | 0,2 | 0 | AA |
| E bulat | 0,5 | 0,45 | 0,7 | 0 | 0 | 0 | AO ER |
| F monyong | 0,3 | 0,25 | 1 | 0 | 0 | 0,2 | UW OW W |
| G F/V | 0,12 | 0,7 | 0 | 1 (atas) | 0 | 0,4 | F V |
| H L | 0,5 | 0,65 | 0,1 | 0,4 | 1 | 0 | L panjang |

Koartikulasi: interpolasi antar viseme 40–70 ms (1–2 frame @30fps),
bukan swap keras; closure A harus **tiba 1 frame sebelum** bunyi
M/B/P dan ditahan min 2 frame; viseme lain dwell min 2 frame supaya
tidak flicker. Sudut mulut ekspresi (§5, lipCorner) ditambahkan di
atas viseme, tetapi `press=1` (closure) mengalahkan semuanya.
Mulut pendengar = X + sudut ekspresi, tidak pernah ikut flap.

**Tier 0 — envelope diperbaiki (malam ini, 30 menit).** `mouthAt`
sekarang melompat `0,3 + v*0,85` tanpa smoothing. Ganti: RMS jendela
20–30 ms dari stem VO per pembicara, floor = persentil-10, reference =
persentil-95 per pembicara, target = sqrt(normalisasi), attack
30–50 ms / release 80–120 ms (smoothing asimetris fungsi frame dari
array envelope yang sudah dibake — tetap deterministik), hysteresis
on 0,04 / off 0,02 RMS supaya tidak flicker antar suku kata [S15][S16].
Envelope menggerakkan `open` saja; `width/round` dari Tier 1.

**Tier 1 — fonem dari teks + timing kata (malam ini).** Kita sudah
punya `caption-words.json` (timing kata) dan naskah persis. Di dalam
jendela tiap kata, distribusikan viseme dari ejaan/fonem kata:
- Kata diawali/diakhiri M/B/P → A di posisi itu ("Morning", "bigger"
  tidak, "Perfect", "promised", "ninety-eight" tidak; "time" akhir M).
- F/V → G ("forty-seventh", "Friday", "Ever" V di tengah).
- W/OO/OW → F ("two", "walked" W, "ninety" tidak).
- Vokal terbuka tertekan (kata highlight) → D; EE → B lebar;
  sisanya C/B bergantian mengikuti envelope.
Sumber fonem yang lebih benar tanpa tool baru: misaki (G2P Kokoro)
mengeluarkan string fonem per frasa saat generate VO [S21] — simpan
string itu di `phrases.json`, lalu bagi durasi kata ke fonem dengan
bobot kelas (vokal 1,0; frikatif 0,8; plosif 0,5; closure 0,6) dan
skalakan ke jendela kata whisper. Ini menangkap ±90% closure/rounding
yang terlihat penonton, nol dependensi baru.

**Tier 2 — pipeline sejati (P2, bukan malam ini).** Urutan pilihan:
1. Ekspor durasi fonem Kokoro (25 ms/frame) saat generate — paling
   akurat untuk VO kita karena tidak ada ASR yang bisa salah dengar;
   perlu memetakan ulang bila tempo post per chunk diubah.
2. Rhubarb per stem pembicara + `--dialogFile` naskah → cue JSON
   [S17][S18]; cepat dicoba, tapi recognizer bisa meleset di TTS.
3. MFA phone alignment [S19] bila butuh batas fonem terukur untuk
   gate; paling berat instalasinya.

Gate viseme (data): ≥90% fonem M/B/P naskah tertutup A ±1 frame;
F/V bergigi G ≥80%; mulut tertutup (open ≤0,1) pada ≥95% frame jeda
>0,2 dtk dan 100% frame pendengar; dwell viseme <2 frame = 0 kejadian
selain transisi koartikulasi; korelasi `open` vs envelope ≥0,8 pada
frame bicara.

---

## 4. Densitas shot/set ala pachinko tanpa mengorbankan long take

### Bukti dari luar + angka kita

- Pachinko terukur (PACHINKO-GAP-ANALYSIS.md): 36 shot/64 dtk =
  beat visual 1,8 dtk, ±8 set, tidak ada 3 dtk tanpa gambar baru.
- Literatur pacing short-form tidak mendukung "cut tiap 1,4 dtk"
  sebagai hukum: pattern interrupt tiap ±4 dtk mengalahkan talking
  head statis (58% vs 41% retensi dalam analisis OpusClip yang
  dikutip [S23]); pengukuran 59 TikTok: median shot 1,03 dtk secara
  umum, tetapi **video bicara median ±2,8 dtk** [S24]; 10 Shorts
  retensi tinggi: median shot 2,0–6,0 dtk, cut mengikuti kepadatan
  narasi, bukan metronom [S25]. Kesimpulan: yang wajib rapat adalah
  **beat visual**, bukan cut. Ini melegitimasi long-take rule kita.
- Densitas set murah di Three.js: `InstancedMesh` merender ribuan
  kopi geometri+material sama dalam 1 draw call; di atas ±100 kopi
  instancing adalah pilihan baku [S26][S27].

### Resep: pisahkan "beat visual" dari "cut", gate keduanya

Definisikan **beat visual** = salah satu dari: skala shot berubah
rasio jarak kamera ≥1,25×, pusat framing bergeser ≥12% lebar frame,
insert/signage baru terbaca, prop berubah ukuran/nilai (counter,
label inci), ekspresi apex baru, burst partikel, atau aksi latar baru
(manajer masuk, antrean bergerak). Cut hanya salah satu cara membuat
beat visual — dan cara yang dilarang di dalam zona yang sama.

Target TV Return (60 dtk): beat visual median **1,6–2,4 dtk**,
gap maksimum **3,0 dtk** tanpa beat visual (pengecualian tunggal:
hening pra-payoff 0,95 dtk yang memang disengaja), cut tetap hanya
antar zona (sekarang 3 — sudah benar, jangan ditambah). Dengan 24
beat dialog yang ada, cukup tambah **sub-beat** di kata highlight
tiap baris: push-in tiba di kata clue (sudah ada), insert menyala,
counter naik, reaksi pendengar apex (§5) — empat sumber sub-beat
tanpa mengubah naskah atau menambah cut.

Variasi skala wajib: dalam tiap zona, urutan framing tidak boleh
medium-medium-medium. Pola kerja per zona 4–5 beat:
wide/medium (geografi) → OTS atau CU (reaksi) → insert (bukti:
struk/tag) → medium (dialog) → CU/OTS (punchline). Gate: simpangan
jarak kamera antar beat berurutan, tidak ada 3 beat berurutan dengan
rasio skala <1,15× semuanya.

Densitas set per zona (gate hitung, bukan rasa):
- Tiga lapis kedalaman selalu: FG parallax (rak/box tepi, blur),
  subjek, BG berulang menjauh (deretan TV, rak, panel langit-langit).
- Instancing: deretan TV dinding 5×3, box aisle receding ≥12,
  price tag ≥15, produk rak ≥100 instance satu draw call, panel
  lampu langit-langit ≥8 — semua `InstancedMesh`/merged, warna
  per-instance bervariasi terseed [S26].
- Bidang kosong ≤⅓ frame; signage terbaca ≤5/frame (aturan ada);
  sumber gerak latar ≥3 per zona (layar TV berubah, lampu flicker
  halus terseed, antrean/siluet, partikel debu) — densitas yang
  bergerak, bukan clutter diam.
- Hierarki tetap: densitas di BG dibuat lebih gelap/blur dari subjek;
  kontras nilai karakter vs latar dicek per color key (gap pachinko
  #37). Padat tapi subjek tetap menang.

Kamera long-take yang terasa "cut": spline keyframe per beat dengan
kecepatan ujung dipertahankan antar beat dalam satu zona (tanpa
ease-to-stop), kombinasi truck+pedestal+push bersamaan, foreground
parallax pass yang menutup ≤25% frame sesaat (anti-occlusion tetap
berlaku — pass yang menutup subjek = bug, bukan gaya).

### Penerapan malam ini

1. Tambah gate beat-visual (hitung dari data beat + sub-beat highlight)
   sebelum render; perbaiki gap >3,0 dtk dengan sub-beat, bukan cut.
2. Instancing deretan TV + box aisle + price tag di zona 1/3/4;
   hitung instance di gate.
3. Dua reframing OTS §2 sekaligus menaikkan variasi skala zona 1 & 4.

---

## 5. Ekspresi morph: dari 22 swap diskret ke vektor kontinu

### Bukti dari luar

- FACS menguraikan ekspresi jadi Action Unit berintensitas (AU1 alis
  dalam naik, AU2 alis luar naik, AU4 alis turun/mengkerut, AU6 pipi
  naik, AU12 sudut bibir naik, AU15 sudut bibir turun, dst.);
  emosi = kombinasi AU bernama: senyum tulus AU6+AU12, sedih
  AU1+AU4+AU15, terkejut AU1+AU2+AU5+AU26 [S28][S29][S30].
- Live2D Cubism: ekspresi adalah **delta aditif** parameter terhadap
  nilai dasar, ditambahkan di atas motion; parameter yang dimiliki
  sistem lain (buka mulut untuk lip-sync, bola mata untuk gaze)
  sengaja tidak disentuh ekspresi supaya tidak merusak lip-sync
  (mulut setengah terbuka permanen = tidak pernah menutup) [S31][S32].
- Ekspresi punya fase onset–apex–offset; gerakan wajah alami naik ke
  apex dalam orde 100–200 ms untuk ekspresi singkat, makro-ekspresi
  bertahan 0,5–4 dtk [S33][S34]. Swap 1 frame tidak punya onset —
  itulah yang terasa "kaku/patung berganti topeng".

### Resep: vektor AU-lite 12 sumbu, aditif, berfase

Ganti `FACES: Record<Expr, {eyes,brows,mouth,blush}>` diskret jadi
tabel vektor kontinu (semua −1..1 atau 0..1), nama 22 ekspresi tetap
sama supaya beat sheet tidak berubah:

`{browInner, browOuter, browLower, lidOpen, cheek, noseWrinkle,
lipCorner, lipPress, jaw, asym, blush, sweat}`

Contoh pemetaan (FACS → sumbu kita):
- `gasp/surprised` = browInner+0,8 browOuter+0,9 lidOpen+0,4 jaw+0,7
  (AU1+2+5+26)
- `worried/surrender` = browInner+0,9 browLower+0,5 lipCorner−0,7
  (AU1+4+15) + sweat
- `grinClosed/laugh` = cheek+0,9 lipCorner+1 lidOpen−0,5 (AU6+12,
  mata menyipit senyum) — bedakan dari senyum sopan `softSmile`
  cheek+0,3 lipCorner+0,6 (AU12 saja) [S29]
- `determined` = browLower+0,9 lidOpen−0,2 lipPress+0,6 (AU4+7+23)
- `deadpan/sideeye` = asym ±0,7, lidOpen−0,4, lipCorner+0,2 sebelah
- `zombie/defeated` = lidOpen−0,7 browInner+0,3 lipCorner−0,4

Kepemilikan sumbu (pelajaran Live2D [S31]): ekspresi **tidak**
menggerakkan `open` mulut (milik viseme §3) dan tidak menggerakkan
pupil (milik gaze). Ekspresi hanya memberi `lipCorner/lipPress/jaw`
sebagai offset di sekitar viseme; closure viseme menang.
Blink mengalikan `lidOpen` (0 selama 120–180 ms, terseed — aturan ada).

Fase transisi per pergantian ekspresi (fungsi frame):
- Onset 4–8 frame (130–270 ms) smootherstep menuju apex, overshoot
  1,05–1,10× lalu settle 3–4 frame untuk ekspresi besar
  (gasp/pointShock/laugh), tanpa overshoot untuk deadpan/zombie.
- Apex ditahan selama beat; offset menyatu ke onset ekspresi berikut
  (tidak kembali ke netral di tengah dialog).
- Reaksi pendengar: onset mulai **150–350 ms setelah kata clue**
  pembicara (bukan bersamaan dengan awal baris) — reaksi yang tiba
  sebelum penyebabnya terbaca palsu. Apex reaksi sebelum baris
  pendengar berikutnya dimulai.
- Asimetri kecil selalu: sisi kiri/kanan sumbu alis/sudut bibir beda
  5–15% terseed per karakter; wajah simetris sempurna = topeng.
- Kopling badan: jaw/cheek besar ikut squash kartu 0,98–1,03 dan
  lean 1–3° searah ekspresi (volume terjaga, aturan squash ada).

Fitur diskret yang tersisa (gigi grin, lidah, tetes keringat, air
mata `pleading`): muncul dengan scale/fade mengikuti sumbu pemicunya
(mis. gigi opacity = clamp(cheek+lipCorner−0,8)), bukan pop.

Gate morph (data): tidak ada delta parameter >0,35/frame (pop);
transisi 4–10 frame; apex ekspresi pembicara tercapai ≤ kata clue;
apex reaksi pendengar dalam jendela [clue+0,15 dtk, baris berikut);
jarak vektor ekspresi pembicara vs pendengar ≥0,5 (tidak meniru —
aturan ada, sekarang terukur); keterbacaan ponsel: delta sumbu utama
ekspresi ≥0,5 dari netral pada apex (di bawah itu tidak terbaca di
360×640).

### Penerapan malam ini

Konversi 22 `FACES` ke vektor (satu tabel), interpolasi di
`cerpungTvReturnData.ts` saat menurunkan CharState, gambar canvas
membaca vektor. Beat sheet, nama ekspresi, dan timing dialog tidak
berubah sama sekali — risiko regresi paling kecil, dampak langsung
di semua beat.

---

## 6. Sumber

Turnaround / sprite:
- [S1] https://ludo.ai/docs/sprite-generator/8-direction-sprites
- [S2] https://dev.to/member_ecae9f8e/8-direction-top-down-rpg-sprite-sheets-pivot-anchoring-foot-alignment-and-frame-budgets-in-unity-2bgd
- [S3] https://pixeli.pebbly.space/knowledge/rules/75-rotation-and-turnarounds
- [S4] https://tvtropes.org/pmwiki/pmwiki.php/Main/SpritePolygonMix

OTS / vertikal:
- [S5] https://melies.co/cinematic-techniques/framing/over-the-shoulder-frame
- [S6] https://frankhoubre.com/en/blog/plan-over-epaule-continuite-regard-ia
- [S7] https://cv.cm/en/reference/over-the-shoulder-shot/
- [S8] https://openmicrodrama.com/guides/vertical-framing-and-shot-language
- [S9] https://duanju.dev/blog/vertical-ai-video-short-drama-framing
- [S10] https://www.minionarts.com/blogs/9-16-shot-design-safe-zones-stacking-hook-frame

Viseme / lip-sync / fonem:
- [S11] https://animperia.com/learn/lip-sync-animation
- [S12] https://www.kasradesign.com/how-lip-sync-works-in-2d-animation-and-the-tools/
- [S13] https://www.numberanalytics.com/blog/art-lip-syncing-techniques-best-practices
- [S14] https://dev.to/orca_forge/vrm-lip-sync-with-rms-minimal-implementation-with-aa-and-conditions-for-a-natural-look-2g68
- [S15] https://www.itechguides.com/vrm-lip-sync-with-rms-minimal-aa-implementation-and-how-to-make-it-look-natural/
- [S16] https://charmotion.app/guides/lip-sync-vs-amplitude-talking-avatar
- [S17] https://talking-avatar.dev/compare/rhubarb-lip-sync
- [S18] https://hotrepo.ai/DanielSWolf/rhubarb-lip-sync
- [S19] https://www.speechdata.ai/blog/forced-alignment-speech-data
- [S20] https://aiunderstanding.org/learn/forced-alignment
- [S21] https://ashishtanwer.github.io/audio/kokoro/
- [S22] https://vidyal.ai/blog/text-to-speech/

Pacing / densitas:
- [S23] https://libi.nagellabs.com/blog/cut-every-1-4-seconds-pacing-science-folklore
- [S24] https://www.rawcutapp.com/how-long-should-each-clip-be
- [S25] https://viewmade.com/blog/shorts-cut-rhythm-measured
- [S26] https://www.mysimulator.uk/content/tutorials/threejs-performance.html
- [S27] https://skillzs.dev/skills/impertio-studio/three.js-claude-skill-package/threejs-errors-performance

Ekspresi morph:
- [S28] https://interactiveprimer.com/concepts/computer-science/computer-animation/facial-and-learning/facial-animation-and-facs
- [S29] https://www.digitalrealitylab.com/blog/facs-expressions-explained/
- [S30] https://noldus.com/facereader/facs
- [S31] https://docs.live2d.com/4.2/en/cubism-editor-manual/facial-expression-system/
- [S32] https://docs.live2d.com/en/cubism-editor-tutorials/expression/
- [S33] https://ar5iv.labs.arxiv.org/html/1806.05781
- [S34] https://arxiv.org/pdf/1606.01721

Catatan kejujuran sumber: sebagian sumber pacing/OTS adalah blog
praktisi, bukan studi peer-review; angka retensi [S23] adalah kutipan
analisis pihak ketiga. Angka-angka itu dipakai sebagai arah
(beat visual rapat, cut tidak wajib rapat), bukan sebagai hukum.
Ambang gate di dokumen ini adalah usulan kita yang harus dibuktikan
di still/render uji sebelum jadi aturan STYLE.md.
