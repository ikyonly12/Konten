# Bedah Kereta 1/5 — World 3D Sejati

> Jalur 1 dari 5. Belajar saja: geometri, volume, kedalaman, kamera ruang.
> Referensi: video kereta salju malam, game tebak pitch, 31,19 dtk, 720×1280, 30 fps.
> Pembanding: `your_files/cerpung-train-stills/contact-sheet.jpg` (10 still kereta kita),
> `styles/cerpung/stills-v4/contact-sheet.jpg`, dan kode shot
> `src/scenes/cerpungTrainData.ts` + `src/scenes/CerpungTrain.tsx`.
> Metode: frame diekstrak ffmpeg (0,5 / 2 / 4 / 5–8 / 10 / 13 / 16 / 19 / 24–28 / 30,5 dtk),
> dilihat langsung, diukur manual per landmark piksel (toleransi ±10–15%),
> deteksi potongan scene ffmpeg, dan statistik kamera dari data shot kita sendiri.
> Angka piksel referensi dalam koordinat frame 720×1280.

## 0. Vonis satu kalimat

Referensi terasa 3D **bukan karena tekstur atau cahaya**, tapi karena tiga hal yang
semuanya absen di kita: (1) sumbu dunia (rel/kereta/viaduk) berjalan **diagonal menembus
kedalaman** mengikuti kurva S, bukan sejajar bidang gambar; (2) kamera **berada di dalam
ruang itu** — tinggi, miring, dan *berjalan* menyusuri atap dari karakter ke karakter
dalam satu gerakan kontinu; (3) setiap frame memuat **gradien skala ≥3×** antara objek
dekat dan objek sejenis yang jauh. Kita sebaliknya: kamera tegak lurus fasad
(azimuth median **0,0°**, elevasi median **3,6°** dari 31 shot kereta kita), semua
karakter di satu bidang z, dan dunia dibangun sebagai panggung datar berlapis tipis.
Itu sebabnya world kita "condong 2D" walau rendernya Three.js betulan: **geometrinya 3D,
tapi tata ruang dan kameranya 2D.**

## 1. Bukti terukur dari referensi

### 1.1 Wide pembuka (0,5 dtk) dan wide penutup (25 dtk) — komposisi yang sama, dibalik

- **Diagonal kurva S sudut-ke-sudut.** Atap gerbong terdekat masuk dari sudut kanan-bawah,
  kereta melengkung ke kiri-tengah (lokomotif), rel kosong melanjutkan lengkung ke
  kanan-atas dan hilang di titik lenyap sekitar (660, 560). Satu garis dunia mengikat
  foreground ke background; mata dipaksa membaca kedalaman.
- **Tiga bidang per objek besar.** Gerbong terdekat memperlihatkan sekaligus: bidang atap
  (trapesium salju selebar ±720 px di tepi bawah, menyempit ke ±180 px di sambungan
  gerbong berikutnya), bidang dinding samping (jendela menyala, foreshortened), dan
  bidang ujung gerbong di sambungan. Viaduk memperlihatkan bidang atas (dek + rel),
  bidang samping (deretan arkade), dan bidang dalam lengkung (dinding interior arkade
  berwarna oranye, terlihat karena kamera di atas dan menyamping).
- **Gradien skala dalam satu objek berulang.** Tinggi bukaan arkade viaduk: terdekat
  ±260 px → terjauh yang masih terbaca ±80 px (**rasio ±3,2×**). Lampu: bola lampu
  foreground Ø±55 px (terpotong tepi frame) → lampu jauh Ø±16 px (**±3,4×**).
  Karakter di atap yang sama: pencuri (dekat) ±260 px, kondektur ±170 px, anjing ±85 px,
  nenek ±95 px — **rasio dekat:jauh ±2,7–3×** untuk figur yang "seharusnya" seukuran.
- **Horizon rendah-tengah, tanah bukan pita.** Garis air/horizon di y≈410 (**32%** dari
  atas). Di bawahnya bukan bidang kosong: air gelap, lalu viaduk, lalu atap — tiga
  permukaan miring bertumpuk mengisi 68% bawah frame tanpa satu pun pita datar kosong.
- **Foreground terpotong frame (oklusi/cropping).** Lampu kiri dan atap kanan-bawah
  dipotong tepi frame; penonton merasa *berada di* atap sebelah, bukan menonton diorama
  dari luar. Ini penanda kedalaman termurah dan terkuat.

### 1.2 Jumlah lapis kedalaman (wide 0,5/25 dtk): 8–9 lapis

1. Lampu foreground terpotong + tepi atap terdekat (paling dekat, sebagian di luar frame)
2. Atap + pencuri
3. Atap + kondektur
4. Gerbong anjing/nenek + lokomotif + cerobong
5. Viaduk arkade + rel melengkung kosong (ruang yang *akan* ditempuh)
6. Air/danau gelap
7. Kota jauh + kincir ria + neon "V" (landmark, sangat kecil: lebar kota ±190 px)
8. Pegunungan siluet
9. Langit, bulan, awan, asap lokomotif (asap melintasi lapis 4–7, mengikatnya)

Kuncinya bukan jumlahnya saja, tapi **jarak antar lapis membesar secara logaritmik**:
rapat di dekat kamera (antar gerbong), lalu lompatan besar ke kota/pegunungan.
Kota yang mungil di kejauhan adalah "jangkar skala" — tanpa dia, viaduk bisa dibaca
sebagai mainan; dengan dia, viaduk terbaca raksasa.

### 1.3 Kamera bergerak *dalam* ruang, bukan geser bidang

Deteksi potongan scene (ambang 0,18) hanya menemukan potongan keras di ±20,4 / 22,8 /
23,3–23,8 / 25,0 dtk (masuk-keluar terowongan + flash hitung mundur). Artinya
**±0–20 dtk adalah satu gerakan kamera kontinu** menyusuri atap: wide → robot di kabin
(2–4 dtk, kamera di dalam ruang kabin, dinding kanan menempati 40% frame sebagai bidang
miring) → nenek (5–8 dtk) → anjing (10 dtk) → kondektur (13 dtk) → pencuri (16 dtk) →
terowongan (19 dtk, kamera *di dalam* tabung: dinding bata melengkung mengelilingi
frame, cahaya di ujung) → wide lagi (24–25 dtk, dari sisi berlawanan!) → dolly mundur
di sepanjang atap (26–28 dtk) → asap menutup frame (30,5 dtk, wipe oleh partikel 3D).

Bukti parallax antar-lapis selama gerakan itu:

- Segmen nenek 5,0→7,5 dtk: kamera mengorbit/mundur mengelilingi nenek. Bulan
  (lapis terjauh) bergeser hanya puluhan px, cerobong + rel melengkung (lapis tengah)
  bergeser ±100 px lebih dan *berputar relatif* terhadap nenek, bidang atap foreground
  menyapu ratusan px melintasi bawah frame. Tiga kecepatan gerak berbeda dalam satu
  gerakan = parallax sejati, bukan zoom.
- Segmen 26→28 dtk (dolly mundur di sumbu atap): deretan lampu kiri menyusut
  Ø±45→22→14 px dengan jarak antar-lampu yang memampat ke titik lenyap; trapesium atap
  menyempit dari selebar frame (720 px) ke ±180 px di horizon atap. Ini tanda tangan
  kamera yang bergerak **sepanjang sumbu kedalaman**, mustahil ditiru pan/zoom 2D.
- Wide 24 dtk membuktikan dunia konsisten 360° secara logika: kamera kini di sisi lain
  kereta (anjing foreground kanan ±190 px, kondektur tengah, pencuri jauh kiri ±110 px),
  dinding gerbong + tulisan "VOWZER EXPRESS" ter-foreshorten mengikuti lengkung, jendela
  gerbong dekat ±210 px vs gerbong jauh ±70 px (**3×**). Dunia yang sama, dibaca dari
  arah berlawanan, tetap masuk akal — uji definitif "world", bukan "backdrop".

### 1.4 Sudut kamera referensi (estimasi dari geometri frame)

- **Elevasi:** kamera di atas atap, menunduk ±25–40° pada wide (bidang atap terlihat
  lebar), ±10–20° pada medium karakter (atap tetap jadi lantai trapesium di bawah kaki),
  dan mendongak sedikit pada CU kondektur 13 dtk (kamera di permukaan atap, karakter
  menjulang, latar kota/viaduk mengintip di bawah ketiaknya — tetap ada lapis jauh).
- **Azimuth:** sumbu kereta terhadap bidang gambar ±30–55° pada wide/medium; hampir
  0° (sejajar sumbu, menatap sepanjang atap) pada dolly 26–28 dtk. **Tidak pernah**
  90° tegak lurus sisi kereta seperti elevasi arsitek.
- **FOV:** terasa ±40–50° vertikal (perspektif kuat tapi tidak distorsi fisheye);
  kedalaman datang dari posisi, bukan lensa ekstrem.

### 1.5 Kartu karakter vs world (kenapa kartu tetap terbaca)

Karakter tetap kartu 2D frontal (billboard tegak, selalu menghadap kamera), dan itu
*tidak* merusak 3D karena: kaki mereka menapak di bidang atap yang miring terhadap
kamera dengan bayangan kontak yang memanjang mengikuti bidang itu; mereka **dioklusi
dan mengoklusi** benda 3D (tiang di depan pencuri, cerobong di belakang nenek, gerbong
memotong kaki anjing di CU); dan skala mereka berubah kontinu saat kamera mendekat/
menjauh. Pelajaran: kartu boleh datar, **dunia di sekelilingnya yang wajib bervolume**,
dan kartu wajib *ditanam* di volume itu (kontak, oklusi, skala), bukan ditempel di depan
lukisan latar.

Catatan jujur batas referensi: interior kabin robot (2–4 dtk) adalah shot terlemah —
kotak merah datar, nyaris tanpa lapis. Kota jauh juga pada dasarnya backdrop datar,
tapi ditaruh sangat jauh + kecil + berkabut sehingga terbaca sebagai jarak, bukan
lukisan. Kita boleh meniru trik itu; yang tidak boleh adalah backdrop datar di jarak
dekat seperti pohon kerucut kita.

## 2. Gap vs kita (terukur, bukan kesan)

### 2.1 Statistik kamera kereta kita (31 shot, dari `cerpungTrainData.ts`)

- **Azimuth terhadap fasad: median 0,0°, maksimum 8,1°.** Praktis semua shot menatap
  tegak lurus bidang dunia (kamera x≈0, z positif; target z negatif).
- **Elevasi menunduk: median 3,6°**, maksimum 19,4° (satu aerial s23), minimum −0,7°.
  Referensi hidup di 10–40°.
- **Gerak kamera bawaan:** `camTo` default hanya push-in 7% + geser lateral ±0,14 unit.
  Itu zoom/pan bidang, bukan perjalanan dalam ruang; parallax antar-lapis yang
  dihasilkan nyaris nol karena semua lapis hampir sebidang.
- **Karakter sebidang:** posisi z karakter berkumpul di −0,45…−0,9 (dari 57 penempatan);
  pada jarak kamera ±7,5 unit, rasio skala antar karakter maksimum ±1,08×.
  Referensi: ±3× dalam satu frame.

### 2.2 Still kereta kita vs referensi

| Aspek | Referensi | Kita (still kereta) |
|---|---|---|
| Sumbu kereta | Diagonal kurva S, menembus kedalaman | Horizontal sejajar frame, elevasi samping |
| Bidang gerbong terlihat | Atap + dinding + ujung (3 bidang) | Dinding saja; atap garis tipis ±3% tinggi frame |
| Gradien skala sejenis | 2,7–3,4× (arkade, lampu, jendela, karakter) | ±1,0× (jendela/papan/pohon sama besar sepanjang frame) |
| Lapis kedalaman | 8–9, jarak logaritmik | 4–5, rapat (tanah–karakter–kereta–pohon–langit) |
| Foreground terpotong | Selalu ada (lampu/atap) | Tidak ada; semua objek utuh di dalam frame |
| Tanah | Trapesium miring bertekstur, terisi | Pita datar kosong 25–35% bawah frame |
| Horizon | 32% dari atas, ada air+kota+gunung | Pohon kerucut sebaris sama tinggi = pagar datar |
| Papan tanda | Tulisan di dinding gerbong, foreshortened | Papan frontal persegi panjang, terbaca seperti stiker UI |
| Kamera | Berjalan/orbit kontinu, ganti sisi dunia | Potongan antar fasad frontal; gerak 7% push |
| Oklusi | Tiang/cerobong/gerbong saling memotong | Karakter tidak pernah dioklusi benda dunia |

Still v4 (mercusuar) lebih baik — ada bidang dek kayu miring dan mercusuar silindris —
tapi penyakitnya sama: kamera frontal rendah, latar pohon segitiga sebaris, tidak ada
foreground terpotong, tidak ada landmark jauh mungil, karakter sebidang. Jadi ini
penyakit **arsitektur world + tata kamera**, bukan penyakit satu episode.

### 2.3 Akar masalah di kode

Dunia kita dibangun sebagai **panggung fasad**: zona-zona (dining/baggage/switch/station)
adalah set-set terpisah yang masing-masing menghadap +z, karakter di z≈−0,5, dekor di
z≈−1,5…−4,4, kamera di +z menatap −z. Tidak ada satu sumbu dunia kontinu yang bisa
ditelusuri kamera; "pindah zona" = potong ke fasad lain. Selama arsitekturnya begitu,
menambah tekstur/cahaya/partikel tidak akan membuatnya 3D — sama seperti mengecat
backdrop teater lebih detail.

## 3. Resep: arsitektur world 3D untuk stack Three.js kita

Prinsip: **satu dunia kontinu yang bisa ditelusuri, dibangun di sekitar satu kurva sumbu,
difilmkan dari dalam.** Deterministik tetap: semua fungsi murni dari frame.

### 3.1 Tata ruang (world graph)

1. **Sumbu dunia = kurva.** Definisikan `THREE.CatmullRomCurve3` sebagai jalur rel/
   jalan/sungai utama (mis. titik kontrol membentuk S landai, radius lengkung 25–60 unit).
   Semua yang "sepanjang dunia" ditempatkan dengan parameter `u` di kurva + offset
   lateral/vertikal, orientasi dari tangen kurva. Kereta, viaduk, lampu, tiang, papan,
   stasiun: semua anak kurva. Ini satu keputusan yang otomatis menghasilkan diagonal,
   titik lenyap, foreshortening, dan gradien skala.
2. **Skala dunia nyata-ish.** 1 unit = 1 m. Gerbong 20×2,9×3,8 m, viaduk tinggi 12–18 m,
   jarak antar gerbong/karakter di atap 8–20 m, kota landmark di 250–400 m, gunung
   600 m+, langit kubah. Kamera far 1000, fog eksponensial tipis untuk memisahkan lapis
   jauh. Jarak antar lapis **logaritmik** (2 / 6 / 15 / 40 / 120 / 350 m), bukan linear.
3. **Lantai dunia bukan pita.** Tanah/air = bidang besar (≥800×800) dengan
   displacement/tekstur prosedural + variasi warna per-vertex; permukaan yang difilmkan
   dekat (atap, dek, peron) adalah geometri bervolume sendiri. Aturan: tidak ada
   permukaan datar polos >15% frame (sudah ada di bible; sekarang ada cara mencapainya:
   miringkan kamera dan isi bidangnya dengan benda sepanjang kurva).
4. **Landmark jauh wajib.** Satu siluet mungil yang konsisten terlihat dari banyak zona
   (kota+kincir, mercusuar, menara) di jarak 250 m+ — jangkar skala dan orientasi.
   Boleh billboard/ekstrusi tipis asal jauh + berkabut; yang haram adalah backdrop
   dekat. Pohon: instanced cone/cylinder **tersebar dalam volume** (x,z acak terseed,
   skala bervariasi, mengecil ke horizon), bukan sebaris di satu z.

### 3.2 Geometri bervolume (resep per benda)

- **Gerbong:** profil penampang (dinding + atap melengkung) di-`ExtrudeGeometry`
  sepanjang panjang gerbong, atau `RoundedBoxGeometry` + silinder segmen untuk atap
  salju; jendela = bidang emissive *menempel di dinding* (ikut foreshorten) + bingkai
  tipis bervolume; ujung gerbong + pintu sambungan + belows; bogie/roda silinder;
  tulisan di dinding sebagai tekstur canvas pada bidang dinding (otomatis miring).
  Setiap gerbong = grup yang ditempatkan di kurva dengan tangennya; rangkaian gerbong
  mengikuti lengkung seperti referensi.
- **Viaduk/jembatan:** dek = ekstrusi profil mengikuti kurva (atau segmen-segmen box
  terorientasi tangen, instanced); pilar + arkade = `Shape` dengan lubang lengkung
  di-ekstrusi, diulang sepanjang kurva; dinding dalam arkade dapat material lebih
  hangat (pantulan cahaya) — bidang ketiga yang menjual volume.
- **Rel:** dua `TubeGeometry` mengikuti kurva offset ±0,75 m (atau segmen instanced),
  bantalan `InstancedMesh` terorientasi tangen tiap 0,7 m. Rel kosong yang melengkung
  menjauh adalah garis penuntun kedalaman termurah.
- **Lampu/tiang/papan:** instanced sepanjang kurva tiap 12–18 m, skala dunia tetap —
  gradien skala muncul sendiri dari perspektif. Papan tanda dipasang **menyudut**
  terhadap kamera (menghadap sumbu dunia), bukan menghadap kamera.
- **Terowongan/interior:** tabung (`CylinderGeometry` open-ended, material sisi dalam,
  tekstur bata) mengelilingi kurva; kamera di dalam sumbu = shot ruang sejati.
  Interior gerbong: kotak ruang dengan jendela di dinding samping yang memperlihatkan
  dunia berlalu (parallax lewat jendela), bukan dinding lukisan.
- **Karakter kartu:** billboard silindris (rotasi Y saja menghadap kamera, dibatasi
  ±35° agar tidak terasa berputar), ditanam di permukaan dunia (y dari permukaan),
  bayangan kontak = bidang gradien yang **menempel mengikuti kemiringan permukaan**
  + shadow map asli bila memungkinkan; skala murni dari jarak (jangan di-normalisasi
  per shot!). Karakter di gerbong jauh memang harus kecil — itu fitur, bukan bug.

### 3.3 Kamera ruang (grammar baru)

1. **Posisi kamera dinyatakan dalam koordinat dunia/kurva**, bukan "depan fasad":
   `camAt(u, lateral, height)` + target titik dunia. Shot = perjalanan: `u` berubah
   (dolly sepanjang sumbu), lateral berubah (orbit/track menyamping), height berubah
   (crane). Push-in murni (ubah jarak saja) dibatasi ≤20% shot.
2. **Sudut wajib:** azimuth terhadap sumbu dunia 25–55° untuk wide/medium (atau ±0°
   menatap sepanjang sumbu untuk dolly atap/jalan); elevasi 12–35° wide, 5–20° medium,
   boleh negatif (mendongak) untuk CU heroik asal lapis jauh tetap terlihat.
   **Azimuth 90° tegak lurus fasad dilarang** kecuali insert yang disengaja.
3. **Satu dunia, gerakan kontinu antar beat** bila memungkinkan: kamera berjalan dari
   karakter ke karakter (seperti referensi 0–20 dtk) menggantikan potongan antar fasad.
   Potongan tetap boleh, tapi ke posisi ruang yang benar-benar berbeda (sisi lain
   kurva, dalam terowongan, di atas viaduk) — selaras hukum cut ≥2 delta yang sudah ada.
4. **Foreground terpotong di ≥50% shot:** benda dekat (lampu, tepi atap, tiang, bahu
   karakter lain) masuk 5–20% frame dari tepi, sedikit blur. Jaga aturan lama:
   tidak boleh menutup subjek/aksi (anti-oklusi subjek tetap berlaku; yang dicari
   oklusi *tepi*, bukan oklusi tengah).
5. **FOV 42–50° vertikal** (kita sudah 46° — pertahankan). Kedalaman dari posisi dan
   jarak lapis, bukan lensa.

### 3.4 Gate terukur baru (cek di still, sebelum render)

Tambahkan ke scanner/gate cerpung; semua bisa dihitung dari data shot + proyeksi titik
dunia, tanpa render:

1. **Histogram sudut:** median azimuth shot non-insert 20–60° (atau ≤10° mode sumbu);
   median elevasi ≥10°; shot azimuth 80–100° ≤10%.
2. **Gradien skala:** di setiap wide/medium ada pasangan objek sejenis/karakter dengan
   rasio tinggi layar ≥2,2× (target 3×). Hitung dari proyeksi bounding box dunia.
3. **Lapis kedalaman:** ≥6 lapis terisi dengan jarak logaritmik; ada lapis <6 m
   (foreground terpotong) dan lapis >150 m (landmark) di wide.
4. **Tiga bidang:** objek hero (gerbong/bangunan) memperlihatkan ≥2 bidang permukaan
   (atas + samping, atau samping + ujung) di ≥70% shot yang memuatnya.
5. **Parallax diferensial:** render still yang sama dari kamera digeser 0,6 m lateral;
   ukur geseran piksel lapis dekat vs jauh — rasio harus ≥3×. Ini uji langsung
   "kamera di dalam ruang vs geser bidang" dan tidak bisa dipalsukan backdrop.
6. **Tanah terisi:** permukaan datar polos ≤15% frame (sudah ada) + horizon di
   25–45% tinggi frame pada wide eksterior.

### 3.5 Urutan bangun yang disarankan (bukti sebelum produksi)

1. **Proof-of-world still** (bukan episode): satu kurva S + viaduk arkade + 3 gerbong
   bervolume + lampu instanced + kota jauh + 3 kartu karakter di gerbong berbeda.
   Render 4 still: wide diagonal, medium orbit, dolly sumbu atap, sisi berlawanan.
   Loloskan gate 3.4 di still ini dulu — ini padanan "stills persetujuan" untuk world.
2. Refaktor data shot: ganti `cam/look` absolut fasad menjadi koordinat kurva
   (`u, lateral, height, targetU/targetPoint`), zone menjadi rentang `u`.
3. Baru setelah still disetujui: pindahkan episode kereta ke world baru; zona lama
   (dining/baggage/station) menjadi lokasi di sepanjang kurva yang sama, sehingga
   perjalanan antar zona adalah perjalanan kamera/karakter betulan.

## 4. Ringkasan gap → resep

| Gap terukur | Resep |
|---|---|
| Azimuth median 0° (tegak lurus fasad) | Kamera di koordinat kurva; azimuth 25–55° / mode sumbu 0° |
| Elevasi median 3,6° | Elevasi 12–35° wide; bidang atas objek selalu terlihat |
| Karakter sebidang, rasio skala 1,08× | Karakter tersebar sepanjang kurva 8–20 m; target rasio ≥2,2–3× |
| Dunia = fasad per zona | Satu kurva sumbu kontinu; semua benda anak kurva |
| Atap garis tipis, 1 bidang gerbong | Ekstrusi profil gerbong; ≥2–3 bidang terlihat |
| Tanah pita kosong 25–35% | Bidang dunia besar + permukaan miring terisi benda kurva |
| Pohon sebaris = pagar datar | Instanced tersebar volume + landmark jauh 250 m+ |
| Gerak kamera push 7% | Dolly/orbit/crane sepanjang sumbu; gerakan kontinu antar beat |
| Tanpa foreground terpotong | Benda dekat terpotong tepi di ≥50% shot |
| Tidak ada uji kedalaman | Gate parallax diferensial + gradien skala + histogram sudut |

Sumber teknik umum: HD-2D (sprite 2D di lingkungan 3D penuh + dynamic lighting +
depth of field/tilt-shift) — https://en.wikipedia.org/wiki/HD-2D . Referensi kita
memakai keluarga teknik yang sama, dengan penekanan ekstra pada kurva sumbu dan
kamera yang berjalan di dalam ruang.
