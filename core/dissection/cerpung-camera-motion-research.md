# Cerpung — Riset Kamera, Staging, Motion & Visual Hidup untuk Karakter Kartu 2D di World 3D

> Masalah inti: kamera yang menyorot karakter kartu 2D dari samping membuat kartu terlihat gepeng (edge-on). Dokumen ini mengubah masalah itu menjadi **anggaran sudut (yaw budget) yang terukur**, pilihan billboard, staging, gerak kamera, timing animasi, dan daftar periksa "visual hidup" HD-2D — semuanya dengan angka yang bisa diaudit di frame 1080×1920.
>
> Konvensi label (mengikuti disiplin forensik repo ini):
> - **[FAKTA]** = dinyatakan sumber yang dikutip (URL di §9).
> - **[TURUNAN]** = dihitung dari geometri/matematika di dokumen ini.
> - **[REKOMENDASI]** = titik awal produksi cerpung, wajib dibuktikan dengan proof still/clip, bukan hukum universal.
>
> Asumsi basis: render 1080×1920 (9:16), 30 fps untuk kamera/partikel/post; pose karakter boleh di-step (lihat §6.1). Semua durasi frame di dokumen ini @30 fps kecuali disebut lain.

---

## 0. Ringkasan eksekutif — 12 aturan yang menyelesaikan "gepeng"

1. **Gepeng adalah soal selisih yaw, bukan soal karakter menghadap samping.** Karakter yang *digambar* profil menghadap kanan tetap lebar penuh bila bidang kartunya sejajar layar. Kartu gepeng hanya bila normal kartu menyimpang dari arah pandang kamera sebesar Δ; lebar tampak = cos Δ. **[TURUNAN]**
2. **Yaw budget Δ maksimum:** CU ≤15°, MS ≤20°, WS ≤30°, EWS ≤40°. Di atas 45° (lebar ≤70,7%) kartu tidak lagi terbaca sebagai tubuh; di 60° tinggal 50%. **[TURUNAN+REKOMENDASI]**
3. **Orbit adalah gerak kamera termahal** karena mengubah Δ 1:1. Truck, pedestal, dan push-in hampir tidak mengubah Δ — jadikan mereka gerak default; orbit hanya di dalam budget (total orbit CU ≤24°, MS ≤40°, WS ≤60° bila mulai dari −budget/2). **[TURUNAN]**
4. **Billboard parsial silindris** (kartu ikut berputar sebagian mengikuti kamera, faktor k=0,5–0,7, hanya sumbu Y) memperluas orbit yang aman 2–3× tanpa kartu terasa "menghadap kamera terus". **[REKOMENDASI]**
5. **Sediakan varian gambar** 3/4-depan, profil, 3/4-belakang, belakang (5 gambar, 3 mirror = 8 arah). Ganti varian saat kepala/badan berputar, tertutup occluder, atau pada cut — jangan memutar satu gambar melewati budget. **[FAKTA pola 8-arah + REKOMENDASI]**
6. **Sembunyikan tepi dengan foreground occlusion**: occluder dekat kamera menutup 10–25% bawah/samping kartu, atau karakter lewat di belakang tiang/pohon selama 6–12 frame saat ganti varian. **[REKOMENDASI]**
7. **Staging kedalaman selalu 3 lapis**: foreground (0,3–0,6× jarak subjek), subjek, background (1,5–3×). OTS memakai kartu varian belakang-3/4 yang besar dan blur, bukan kartu depan. **[REKOMENDASI]**
8. **Aturan 180° & eyeline tetap berlaku**; konfliknya dengan aturan 30° diselesaikan dengan mengganti *ukuran shot*, bukan memutar kamera 30° melewati budget. **[FAKTA+REKOMENDASI]**
9. **Karakter di-step, dunia kontinu.** Pose karakter on-twos (≈12–15 pose/detik), kamera/partikel/glow bergerak tiap frame. Kontras inilah tanda HD-2D/Spider-Verse/Guilty Gear. **[FAKTA]**
10. **Pose-to-pose, bukan interpolasi rata**: anticipation → extreme → breakdown → settle → hold. Easing dipilih per aksi (§6.3), bukan satu kurva untuk semua. **[FAKTA prinsip + REKOMENDASI angka]**
11. **Rim + contact shadow adalah "lem" kartu ke lantai**: rim 2–8 px searah key light, contact shadow elips 0,9–1,3× lebar kaki, alpha inti 0,35–0,55. Tanpa keduanya kartu melayang seperti stiker. **[FAKTA+REKOMENDASI]**
12. **Visual hidup berlapis tiga kedalaman** (partikel jauh kecil-banyak-lambat di belakang, tengah di sekitar subjek, dekat besar-jarang-cepat-blur di depan) dan lulus **gate ponsel**: masih terbaca setelah diperkecil ke 360×640. **[FAKTA pola + REKOMENDASI angka]**

---

## 1. Geometri gepeng & yaw budget

### 1.1 Definisi

- **Normal kartu** = arah tegak lurus bidang gambar karakter.
- **Δ (delta yaw)** = sudut antara normal kartu dan arah dari kartu ke kamera, di bidang horizontal.
- Lebar tampak kartu = lebar asli × **cos Δ**; tinggi tidak berubah oleh yaw murni. **[TURUNAN]**

| Δ | Lebar tampak | Pembacaan |
|---:|---:|---|
| 0° | 100% | Kartu sejajar layar. Ideal. |
| 10° | 98,5% | Tak terasa. |
| 15° | 96,6% | Aman untuk close-up. |
| 20° | 94,0% | Aman medium shot. |
| 25° | 90,6% | Mulai terasa "kartu", masih wajar. |
| 30° | 86,6% | Batas wide shot; wajah 3/4 masih terbaca. |
| 35° | 81,9% | Hanya wide/establishing singkat. |
| 40° | 76,6% | Siluet saja; ekspresi hilang. |
| 45° | 70,7% | Transisi/gag saja, jangan ditahan. |
| 60° | 50,0% | Gepeng jelas. Dilarang untuk pose ditahan. |
| 75° | 25,9% | Hampir garis. |
| 90° | 0% | Edge-on total (gag Paper Mario). |

Konsekuensi penting: **karakter profil ≠ kartu gepeng.** Gambar profil (hidung menghadap kanan) yang bidangnya sejajar layar punya Δ=0° dan lebar 100%. Yang membuat gepeng adalah kamera yang *mengorbit ke samping bidang kartu*, atau kartu yang *diputar yaw di world* menjauhi kamera. Jadi solusinya bukan melarang karakter menghadap samping, melainkan menganggarkan Δ.

### 1.2 Yaw budget per ukuran shot **[REKOMENDASI, diturunkan dari tabel cos]**

| Shot | Tinggi karakter di frame 1920 | Δ maks ditahan | Δ maks sesaat (<0,5 dtk, saat bergerak) | Alasan |
|---|---:|---:|---:|---|
| ECU/CU (wajah) | >900 px | **12–15°** | 20° | Mata/mulut adalah informasi utama; penyempitan 6%+ sudah mengubah ekspresi. |
| MCU/MS (pinggang–lutut) | 700–1100 px | **18–20°** | 28° | Gestur tangan masih terbaca sampai ~94% lebar. |
| WS (full body + ruang) | 400–800 px | **28–30°** | 38° | Siluet & staging lebih penting dari wajah. |
| EWS/establishing | <450 px | **38–40°** | 48° | Karakter elemen lanskap; tetap jangan ditahan >45°. |
| Insert/detail (tangan, properti kartu) | — | **15°** | 25° | Detail kecil hilang duluan. |

Aturan turunan:

- **Budget adalah untuk Δ akhir setelah billboard parsial**, bukan untuk sudut orbit kamera mentah (lihat §2.2).
- Bila shot butuh Δ lebih besar, urutan perbaikan: (a) ganti varian gambar, (b) naikkan k billboard, (c) perkecil shot (zoom out menaikkan budget), (d) tutup tepi dengan occluder, (e) potong (cut) ke angle baru. Memutar kartu mentah melewati budget adalah pilihan terakhir.
- **Kompensasi scaleX** `1/cos Δ` hanya untuk Δ≤25° dan dikunci ≤1,10×; di Δ=30° kompensasi penuh butuh 1,155× (karakter terlihat gemuk), di 45° butuh 1,414× (absurd). Kompensasi parsial 50% (scaleX = 1/√cos Δ) lebih aman. **[TURUNAN]**

### 1.3 Pitch budget (kamera tinggi ala HD-2D)

HD-2D klasik memakai kamera tinggi 3/4 melihat ke bawah. **[FAKTA: HD-2D = sprite billboard di environment 3D + DOF/tilt-shift/bloom/fog; kamera Octopath I kebanyakan angled top-down.]** Untuk kartu tegak:

- Pitch kamera ke bawah 20–35°: lantai terbaca, kartu tetap tegak (billboard silindris tidak ikut pitch). Tinggi tampak kartu menyusut ~cos(pitch relatif) bila kartu ikut miring — karena itu **jangan** pakai billboard sferis penuh untuk karakter tegak; kartu akan terlihat rebah. **[FAKTA definisi silindris vs sferis + TURUNAN]**
- Billboard pitch parsial maksimum: kartu miring ke belakang 6–12° (k_pitch 0,2–0,35 dari pitch kamera) hanya untuk CU/MS agar wajah tidak "dilihat dari atas" berlebihan. Kaki harus tetap menempel contact shadow; pivot di telapak kaki, bukan di tengah kartu. **[REKOMENDASI]**
- Pitch >40° hanya untuk establishing/peta; wajah tidak lagi jadi pembawa emosi.

### 1.4 Bukti dari Octopath Traveler II — dan cara membacanya yang benar

Tim Acquire/Square Enix menyatakan mereka "memutar kamera hampir 90° di beberapa efek battle dan 180° di beberapa event", sambil mengakui tantangan menentukan sejauh mana kamera bisa diputar tanpa mengorbankan fidelitas grafis, karena karakter pixel-art "menyerupai lembaran kertas pipih" melawan background 3D. **[FAKTA]** Ini **bukan** izin Δ=90° untuk satu kartu: sprite di HD-2D adalah billboard yang menghadap kamera, jadi rotasi kamera dunia dikompensasi rotasi sprite; yang berubah adalah latar dan staging, bukan lebar sprite. Pelajaran untuk cerpung: **orbit besar boleh, asal Δ dijaga oleh billboard/varian** — persis strategi §2. Kamera event mereka digerakkan dengan Unreal Sequencer (keyframe parameter yang bisa di-preview real-time), mendukung pendekatan kamera spline ter-keyframe di §6.6. **[FAKTA]**

Paper Mario adalah kutub sebaliknya: kepipihan *disengaja* sebagai materialitas dan gag — Mario menyamping jadi selembar garis untuk lewat celah, melipat jadi pesawat/perahu, dan di Super Paper Mario kamera diputar 90° untuk mengungkap kedalaman. **[FAKTA]** Cerpung yang mengejar "hidup/3D" tidak menyalin edge-on sebagai pose normal; edge-on hanya dipakai sebagai gag transisi ≤6 frame atau flip ganti arah yang disengaja (lihat §3.3).

---

## 2. Billboard: penuh, parsial, silindris

### 2.1 Jenis **[FAKTA definisi]**

- **Sferis (spherical)**: kartu menghadap kamera tanpa batas sumbu — cocok untuk partikel bulat/asap/sparkle, salah untuk karakter tegak (ikut roll & pitch kamera).
- **Silindris (cylindrical/axial)**: rotasi dibatasi satu sumbu, biasanya Y dunia — kartu tetap tegak, hanya yaw mengikuti kamera. Ini billboard karakter yang benar; pohon/karakter tegak adalah contoh klasiknya, dan ilusinya pecah bila kamera terbang melewati atasnya (kartu menipis) — alasan pitch budget §1.3.
- **Screen-aligned**: sejajar bidang layar persis; untuk glow/decal/UI, bukan karakter (kehilangan semua petunjuk kedalaman).

### 2.2 Billboard parsial — rumus produksi **[REKOMENDASI]**

```
Δ_kamera   = yaw_kamera_relatif_terhadap_arah_hadap_world_karakter (wrapped −180..180)
yaw_kartu  = yaw_world_karakter + k × Δ_kamera
Δ_residual = (1 − k) × Δ_kamera        ← inilah yang harus ≤ yaw budget §1.2
```

| k | Perilaku | Pakai untuk |
|---:|---|---|
| 0 | Kartu terkunci di world (seperti papan nama) | Properti datar yang memang benda pipih; gag kertas. |
| 0,35–0,5 | Kartu "menyadari" kamera sebagian | WS/EWS, karakter berjalan menyusuri jalan (arah jalan harus tetap terbaca). |
| **0,55–0,7** | **Default cerpung** | MS/WS dialog & storytelling. |
| 0,75–0,85 | Hampir selalu menghadap penonton | CU emosi; karakter bicara ke arah kamera/penonton. |
| 1,0 | Billboard penuh | Sprite latar/kerumunan jauh; karakter utama terasa "mengikuti penonton" bila ditahan lama. |

Contoh hitung **[TURUNAN]**: kamera mengorbit 60° mengelilingi karakter MS (budget Δ=20°). Dengan k=0,67 kartu ikut berputar 40°, Δ_residual=20° (lebar 94%) — lolos. Tanpa billboard Δ=60° (lebar 50%) — gepeng. Dengan k=1 Δ=0 tetapi karakter berputar 60° di world: eyeline ke lawan bicara dan arah jalan jadi bohong.

Batasan billboard parsial:

- **Jangan billboard-kan arah hadap naratif.** Bila karakter harus menatap pintu/lawan di world, kunci yaw dunia-nya; billboard hanya mengoreksi selisih kamera, dan koreksi berhenti (clamp) sebelum eyeline terlihat meleset >15° dari target. **[REKOMENDASI]**
- **Lag & batas kecepatan**: yaw kartu mengikuti target dengan lag setara 80–150 ms dan kecepatan sudut maks 60–90°/detik agar tidak terasa menempel magnetik; bake sebagai keyframe/spline deterministik per frame (bukan state runtime), sesuai hukum render deterministik repo. **[REKOMENDASI]**
- **Dua karakter berhadapan**: k yang sama untuk keduanya, atau yang lebih dekat kamera k lebih kecil (ia varian belakang/OTS). k berbeda jauh membuat keduanya terasa di dunia berbeda.
- Glow, sparkle, asap, bokeh: sferis/screen-aligned. Rambut/syal/properti gantung: jangan dibillboard terpisah dari badan (secondary motion §6.5 yang menggerakkannya).

---

## 3. Varian gambar: 3/4, profil, belakang

### 3.1 Set minimum **[FAKTA pola + REKOMENDASI]**

Pola sprite 8-arah yang mapan: gambar 5 arah (depan, depan-diagonal/3/4, samping/profil, belakang-diagonal, belakang), mirror 3 sisanya; tiap arah menempati bin 45°. **[FAKTA]** Untuk storytelling cerpung (bukan game top-down), terjemahannya:

| Varian | Bin arah hadap relatif kamera | Wajib untuk |
|---|---|---|
| 3/4-depan kiri/kanan | ±(0–45°) | Dialog, emosi, hero shot. Ini "wajah" default. |
| Profil kiri/kanan | ±(45–90°) | Berjalan menyamping, menatap jauh, siluet perjalanan. |
| 3/4-belakang kiri/kanan | ±(90–135°) | OTS, menatap objek bersama penonton, masuk ruangan. |
| Belakang | 135–180° | Reveal, POV pendamping, meninggalkan frame. |
| Depan lurus | 0° | Hanya sapaan ke penonton/kejutan; siluet terlemah, jangan jadi default. **[FAKTA: front & side murni siluet terlemah, 3/4 paling berkarakter.]** |

Konsistensi antarvarian: tinggi total, baseline kaki, lebar bahu menyusut wajar (3/4 ≈ 75–85% lebar depan; profil ≈ 45–55%), outline & rim side konsisten, detail asimetris (belahan rambut, tangan dominan) tidak berpindah saat mirror — bila asimetri penting, gambar kedua sisi, jangan mirror. **[FAKTA prinsip turnaround + REKOMENDASI angka]**

### 3.2 Kapan ganti varian **[REKOMENDASI]**

- Bin berubah melewati batas + histeresis 7–10° (agar tidak flicker bolak-balik di batas).
- Pergantian disembunyikan oleh salah satu: putaran kepala/badan yang memang terjadi (anticipation 3–4 frame → swap pada frame gerak tercepat → settle 3–5 frame), kedipan mata, occluder lewat, cut, atau smear/pose antara 1–2 frame.
- **Jangan crossfade dua varian >3 frame**: hasilnya hantu dua wajah. Swap keras pada gerak tercepat terbaca sebagai putaran; crossfade terbaca sebagai kesalahan render.
- Total putaran badan 90° (profil→3/4-belakang dst.) dalam 10–16 frame @30 (0,33–0,53 dtk) dengan easeInOut; putaran kepala saja 6–10 frame.

### 3.3 Flip kertas (gag, bukan default)

Memutar kartu melewati edge-on untuk berbalik arah (scaleX 1→0→−1 dalam 4–6 frame) adalah bahasa Paper Mario. **[FAKTA]** Pakai hanya bila gaya shot memang komedi kertas; untuk drama, berbaliklah dengan varian + putaran badan §3.2. Flip yang tidak disengaja (karena orbit) adalah kegagalan budget, bukan gaya.

---

## 4. Staging kedalaman, OTS, foreground occlusion

### 4.1 Tiga lapis wajib **[REKOMENDASI]**

| Lapis | Jarak relatif ke kamera (subjek=1,0) | Isi | Peran |
|---|---:|---|---|
| Foreground | 0,3–0,6× | Tiang, daun, bahu OTS, bokeh, salju dekat | Parallax besar, menutup tepi kartu, bingkai. |
| Subjek | 1,0× | Karakter kartu + contact shadow | Fokus & emosi. |
| Midground | 1,3–2× | Perabot, karakter kedua, lampu praktis | Konteks & eyeline target. |
| Background | 2–4× | Arsitektur, langit, fog | Kedalaman & mood; blur/fog paling kuat. |

Parallax adalah petunjuk volume utama HD-2D: lapis bergerak dengan laju berbeda saat kamera bergerak. **[FAKTA]** Target gerak layar selama truck 2–4 detik @1080 lebar: foreground bergeser 40–140 px, background 10–50 px berlawanan arah relatif subjek yang ditahan komposisi. Di bawah ~8 px perbedaan, kedalaman tidak terbaca di ponsel. **[REKOMENDASI]**

### 4.2 Over-the-shoulder (OTS) dengan kartu **[FAKTA fungsi OTS + REKOMENDASI]**

OTS menaruh bahu/belakang kepala pendengar di foreground, menciptakan kedalaman foreground–midground–background dan membuat penonton merasa di dalam percakapan; eyeline kedua pihak harus tetap terhubung melintasi cut. **[FAKTA]**

- Foreground OTS = varian **belakang-3/4**, menempati 15–30% lebar frame dan 25–45% tinggi frame, terpotong tepi bawah/samping frame (tepi kartunya tidak pernah terlihat utuh — ini sekaligus menyembunyikan kepipihan).
- OTS foreground blur radius 10–28 px @1080×1920, gelap 0,5–1 stop dari subjek, rim tipis di sisi menghadap cahaya agar tidak jadi blob hitam.
- Subjek OTS pada Δ≤15° (CU/MS), eyeline 5–15° menyamping dari lensa ke arah pendengar, bukan menatap kamera.
- Pasangan reverse-shot: ukuran shot, tinggi kamera, dan sisi bahu foreground harus bercermin; bahu yang berpindah sisi = garis 180° dilanggar. **[FAKTA]**

### 4.3 Foreground occlusion menyembunyikan tepi **[REKOMENDASI]**

- Occluder statis (kusen pintu, pohon, rak, pagar) menutup **10–25%** kartu dari bawah/samping pada shot Δ besar; tepi vertikal kartu tidak boleh terlihat sebagai garis lurus panjang melawan latar polos.
- Occluder bergerak (karakter lewat di belakang tiang/kereta/kerumunan) memberi jendela swap varian 6–12 frame.
- Occluder harus punya ketebalan/tekstur 3D atau blur; occluder pipih tajam hanya memindahkan masalah gepeng ke benda lain.
- Jangan menutup wajah/mata/tangan yang sedang beraksi; occlusion untuk kaki, tepi badan, dan transisi.

### 4.4 Eyeline & aturan 180° **[FAKTA + adaptasi kartu]**

- Gambar garis aksi melalui dua subjek; semua kamera tetap di satu sisi garis itu (busur 180°) agar hubungan kiri–kanan dan arah pandang tidak terbalik antarcut. **[FAKTA]**
- Eyeline match: A menatap kanan-frame, B menatap kiri-frame; tinggi mata antarshot pasangan dijaga dalam ±5% tinggi frame. **[REKOMENDASI angka]**
- Look room: ruang kosong di arah pandang 55–70% lebar frame di sisi tatapan untuk CU/MS. **[REKOMENDASI]**
- **Konflik aturan 30°**: sinematografi menyarankan pindah angle ≥30° antarshot subjek sama agar tidak jump-cut. **[FAKTA]** Pada kartu, pindah 30° mentah melanggar budget CU/MS. Penyelesaian cerpung: ubah ukuran shot jelas (MS→CU), atau pindah 30° dengan billboard parsial k≥0,5 + varian sesuai, atau sisipkan cutaway/reaksi. Jangan mengorbit 30° dalam satu shot dialog hanya demi "dinamis".
- Melintasi garis hanya dengan: kamera bergerak melintas di dalam shot (penonton ikut), cut ke shot netral di garis (frontal/belakang), atau motivasi dramatis yang disengaja. **[FAKTA cara melintas]**
- Screen direction perjalanan konsisten antarshot; karakter keluar kanan masuk dari kiri pada shot berikut bila arah jalan sama. **[FAKTA]**

---

## 5. Gerak kamera: truck/pedestal/push vs orbit; rack focus/DOF

### 5.1 Hierarki gerak **[TURUNAN+REKOMENDASI]**

| Gerak | Efek ke Δ | Parallax | Pakai untuk | Anggaran @1080×1920 |
|---|---|---|---|---|
| **Truck** (geser lateral) | ~0 bila lookAt mengompensasi; Δ berubah hanya sebesar sudut pandang baru | **Terbesar** | Mengungkap lapis, mengikuti jalan menyamping, reveal occluder | Geser 10–30% jarak subjek selama 2–5 dtk; kecepatan layar subjek dijaga komposisi |
| **Pedestal** (naik/turun) | Pitch berubah, Δ yaw tetap | Sedang (lantai/langit) | Reveal skala, turun ke level mata anak, naik ke establishing | 5–20% tinggi subjek; jangan melewati pitch budget §1.3 |
| **Push-in/pull-out** (dolly) | 0 | Kecil–sedang (foreground membesar) | Emosi mendekat, keputusan, reveal ruang | Skala subjek berubah 6–15% per shot dialog; 20–40% hanya reveal |
| **Pan/tilt** (rotasi di tempat) | Δ berubah sebesar pan bila subjek ikut berputar relatif | Kecil | Mengikuti aksi, memindahkan perhatian | Pan mengikuti subjek ≤15°/dtk dialog |
| **Orbit/arc** | **1:1 mengubah Δ** | Besar | Reveal 3D dunia, momen hero, transisi ruang | Total ≤2× budget shot (§0.3); kecepatan 2–5°/dtk dialog, 6–12°/dtk reveal, 15–30°/dtk hanya aksi <1,5 dtk |

Zoom (focal) bukan pengganti dolly: zoom tidak menghasilkan parallax dan memperpipih ruang — justru menonjolkan kepipihan kartu. Bila butuh mendekat, dolly/push. **[REKOMENDASI]**

### 5.2 Rack focus & DOF **[FAKTA + REKOMENDASI]**

- Shallow DOF mengisolasi subjek; rack focus memindahkan perhatian antarlapis tanpa cut; foreground soft (tanaman, kusen, bahu) menambah kedalaman dan membingkai subjek. **[FAKTA]**
- HD-2D memakai tilt-shift/DOF untuk rasa diorama miniatur: band tajam sempit, atas–bawah blur. **[FAKTA]** **Adaptasi vertikal**: pada 9:16 karakter tinggi memenuhi frame, band horizontal tilt-shift akan memotong wajah/kaki. Gunakan **DOF berbasis kedalaman** (jarak dari kamera), bukan band layar; tilt-shift layar hanya untuk establishing lebar dengan karakter kecil.
- Anggaran blur @1080×1920 **[REKOMENDASI]**: wajah subjek blur 0–2 px (selalu tajam); background blur 6–18 px; foreground occluder/OTS blur 12–30 px; bokeh foreground 30–120 px diameter (§8).
- Rack focus: durasi 12–24 frame (0,4–0,8 dtk), easeInOut, mulai 4–8 frame sebelum dialog/aksi target agar mata tiba bersamaan dengan informasi. Jangan rack saat wajah sedang menyampaikan emosi puncak.
- Spider-Verse sengaja menghindari lens blur DOF tradisional demi ketajaman grafis dan memakai misregistrasi warna/halftone sebagai pengganti blur. **[FAKTA]** Pelajaran: blur adalah pilihan bahasa; bila cerpung mengejar ketajaman kartu, ganti sebagian DOF dengan fog + penurunan kontras latar (§8), bukan blur wajah.

### 5.3 Rim light & contact shadow **[FAKTA + REKOMENDASI]**

Klaus memecahkan "karakter pipih tertempel di latar" dengan volumetric lighting berlapis yang dilukis artis: key, bounce, ambient, occlusion, rim (5 komponen bernama; sampai 8 layer cahaya per shot), sehingga cahaya latar jatuh ke karakter dengan cara yang sama. **[FAKTA]** Guilty Gear Xrd menambahkan rim/point/environment light per stage untuk mengendalikan jumlah informasi gambar dan membedakan close-up vs jauh. **[FAKTA]** Terjemahan cerpung:

- **Rim**: garis cahaya di tepi kartu sisi berlawanan key/arah sumber praktis; lebar 2–4 px (WS), 3–6 px (MS), 4–8 px (CU) @1080 lebar; warna = warna sumber (hangat untuk lampu, dingin untuk bulan/salju), bukan putih generik. Intensitas rim malam 0,5–0,9× luminance wajah; siang terang rim turun ke 0,15–0,35× (glow di siang bolong terlihat salah — matriks adaptasi cahaya berlaku).
- **Glow halo** di sekitar siluet (bila dipakai) radius 6–18 px, alpha puncak 0,12–0,30, hanya di sisi rim; halo simetris penuh = stiker bercahaya.
- **Contact shadow**: elips gelap tepat di titik sentuh kaki, lebar 0,9–1,3× lebar tapak kaki/badan bawah, alpha inti 0,35–0,55, feather 30–50% radius, offset searah menjauhi key light. Contoh implementasi blob shadow memakai elips ~1,2× footprint caster dan alpha default ~0,38–0,48. **[FAKTA contoh + REKOMENDASI rentang]** Tanpa contact shadow objek terbaca melayang/stiker. **[FAKTA]**
- **Cast shadow** terpisah: bentuk memanjang menjauhi sumber, lebih terang & lembut dari contact (alpha 0,15–0,35), arah konsisten semua karakter/benda dalam shot. Sprite HD-2D memang dibuat meng-cast shadow nyata dari point light untuk mengikatnya ke environment. **[FAKTA]**
- Saat karakter melompat: contact shadow menyusut 20–45% dan alpha turun 30–60% mengikuti tinggi; ini petunjuk ketinggian utama kartu. **[FAKTA perilaku blob + REKOMENDASI angka]**

---

## 6. Motion direction

### 6.1 Stepped pose, dunia kontinu **[FAKTA]**

- Spider-Verse: dianimasikan terutama **on twos** (12 gambar/detik dari 24), sebagian on ones/threes; ones dipakai saat dibutuhkan (rambut/kain perlu simulasi kontinu), dan stepped memberi kejelasan pose seperti panel komik. **[FAKTA]**
- Guilty Gear Xrd: basis ~15 fps pose, tanpa interpolasi keyframe sama sekali — tiap pose ditentukan berapa frame ditahan; sekadar menurunkan framerate interpolasi tidak menghasilkan rasa 2D. **[FAKTA]**
- **Cerpung @30 fps render** **[REKOMENDASI]**: pose badan ditahan 2 frame (=15 pose/detik) sebagai default; hold 3 frame (=10/detik) untuk pose emosi/komedi yang disengaja; hold 1 frame (30/detik) hanya untuk aksi sangat cepat, kamera, partikel, glow, dan secondary halus. Jangan men-step kamera/partikel bersama karakter — semua yang melompat serempak terbaca dropped frame, bukan gaya. **[FAKTA prinsip per-element clock]**

### 6.2 Pose-to-pose: struktur & durasi **[FAKTA prinsip + REKOMENDASI angka]**

Dua belas prinsip Disney (Thomas & Johnston) tetap kerangka: squash & stretch, anticipation, staging, pose-to-pose, follow-through/overlap, slow-in/out, arcs, secondary action, timing, exaggeration, solid drawing, appeal. **[FAKTA]** Timing = jumlah frame antarpose; spacing = jarak antarframe (kecepatan tampak). **[FAKTA]**

Struktur wajib tiap aksi terbaca: **anticipation → extreme (pose kunci) → breakdown → settle/overshoot → hold**. Hold bukan kekosongan: hold emosi 8–20 frame dengan idle life (§6.5) adalah tempat penonton membaca perasaan.

| Aksi | Total @30fps | Rincian |
|---|---:|---|
| Kedip | 6–8 f | Tutup 2 f, tahan 1–2 f, buka 3–4 f. Interval antar kedip 2–5 dtk, tidak periodik persis. |
| Lirik/saccade mata | 3–5 f | Geser pupil 4–12 px @CU; kepala menyusul 4–8 f kemudian bila menoleh. |
| Angguk/geleng kecil | 10–16 f | Anticipation berlawanan 3 f, extreme, settle 4 f. |
| Menoleh kepala | 8–14 f | +swap varian pada frame tercepat bila bin berubah (§3.2). |
| Gestur tangan (menunjuk/mengangkat) | 10–18 f | Snap ke extreme 5–8 f, hold gestur 6–14 f selama kata kunci. |
| Langkah jalan (per langkah) | 12–16 f | Kontak–turun–lewat–angkat; bob badan 4–10 px @MS; jangan meluncur (kaki kontak diam relatif tanah). |
| Lompat kecil | 22–34 f | Jongkok anticipation 6–8 f, udara 10–14 f, squash mendarat 3–5 f, pulih 6–10 f. |
| Terkejut (startle) | 8–14 f | Snap 3–5 f (easeOut kuat), tahan pose 6–12 f, turun perlahan. |
| Berbalik badan 90° | 12–18 f | Lihat §3.2; kaki melangkah, bukan kartu berputar di tempat. |
| Duduk/berdiri | 18–30 f | Anticipation condong berlawanan arah 5–8 f. |

### 6.3 Easing per aksi **[FAKTA nilai kurva + REKOMENDASI pemetaan]**

Nilai cubic-bezier baku (Penner/CSS): easeOutCubic (0,33,1,0,68,1), easeInOutCubic (0,65,0,0,35,1), easeOutBack (0,34,1,56,0,64,1) overshoot, easeInBack (0,36,0,0,66,−0,56) anticipation mundur, easeInOutBack (0,68,−0,6,0,32,1,6). **[FAKTA]**

| Aksi | Kurva | Alasan |
|---|---|---|
| Masuk frame / muncul / settle pose | easeOutCubic / easeOutQuart (0,25,1,0,5,1) | Cepat datang, mendarat lembut. |
| Keluar frame / menghilang | easeInCubic (0,32,0,0,67,0) | Perlahan pergi lalu melesat; jangan easeOut untuk exit. |
| Pindah posisi di layar (jalan berhenti, geser duduk) | easeInOutCubic | Simetris, berat. |
| Pop komedi, benda muncul, kepala menoleh kaget | easeOutBack, overshoot dibatasi (§6.4) | Energi kartun terukur. |
| Anticipation sebelum lompat/lempar | easeInBack versi lemah (y negatif −0,2 s.d. −0,4) | Mundur dulu sebelum maju. |
| Kamera push/truck | easeInOutCubic atau smootherstep; **tanpa** Back | Overshoot kamera = mabuk. |
| Partikel salju/debu | linear + sinus drift | Easing pada partikel terbaca mekanis. |
| Glow/flicker lampu | noise halus/sinus tak beraturan, amplitudo §8 | Bukan kurva keyframe. |

Aturan: satu aksi satu kurva utama; mencampur easeInOut pada semua hal adalah penyebab utama gerak "kaku tapi licin" (semua mulai & berhenti bersamaan). Offset mulai antar bagian tubuh 2–5 frame (§6.5).

### 6.4 Anticipation, squash, bounce — terukur **[REKOMENDASI]**

- **Anticipation**: gerak berlawanan 3–8% tinggi karakter (atau condong 4–10°) selama 20–35% durasi aksi. Di bawah 2% tidak terbaca di ponsel; di atas 12% jadi komedi.
- **Squash**: scaleY 0,94–0,97 (napas/dialog halus), 0,88–0,94 (mendarat biasa), 0,78–0,88 (impact komedi). Jaga volume: scaleX ≈ 1/√scaleY (scaleY 0,85 → scaleX 1,085). Pivot di telapak kaki. **[TURUNAN volume]**
- **Stretch**: scaleY 1,04–1,08 (meraih/berjinjit), 1,08–1,16 (melompat/melesat); scaleX menyusut kebalikannya.
- **Bounce/overshoot settle**: lewati target 4–10% jarak gerak, kembali dengan 1–2 osilasi teredam (amplitudo berikutnya ≤45% sebelumnya), total settle 8–16 frame. Bounce tanpa redaman = jelly; tanpa overshoot sama sekali = robot.
- Kartu tidak boleh squash melewati outline terbaca: outline menebal/menipis mengikuti scale adalah wajar ≤15%; lebih dari itu gambar pose squash terpisah.

### 6.5 Secondary motion & idle life **[FAKTA prinsip + REKOMENDASI]**

Follow-through: bagian longgar (rambut, syal, ujung baju, tas, telinga) terus bergerak dan berhenti pada waktu berbeda setelah badan berhenti; secondary action mendukung aksi utama, bukan menyainginya. **[FAKTA]**

- Delay secondary 2–5 frame di belakang badan; amplitudo 30–60% gerak badan; redaman lebih lama 1,5–2,5× durasi settle badan.
- **Idle life** (karakter "diam" tidak pernah beku): napas periode 2,4–4,0 dtk, bahu/dada naik-turun 2–6 px @MS (scaleY 0,995–1,010); sway berat badan periode 3–6 dtk, 0,3–1,0°; kedip §6.2; lirik kecil tiap 1,5–4 dtk; jari/ujung baju micro-motion. Fase tiap karakter digeser acak (seeded) — idle serempak terbaca pasukan robot.
- Idle harus kalah oleh aksi: saat gestur/dialog penting, amplitudo idle turun 50% agar staging satu ide tetap jelas. **[FAKTA staging: satu ide terbaca dalam satu frame beku.]**

### 6.6 Kamera spline & spring **[REKOMENDASI]**

- Jalur kamera = spline posisi + target lookAt terpisah, keduanya di-keyframe pose-to-pose (seperti Sequencer Octopath II **[FAKTA]**), easing easeInOutCubic per segmen, kecepatan tidak pernah nol di tengah shot kecuali shot memang statis disengaja.
- **Spring lookAt**: target kamera mengejar subjek dengan damping ratio ζ=0,85–1,0 (dialog, tanpa overshoot) atau 0,65–0,8 (playful, overshoot kecil), waktu settle 0,4–0,9 dtk. Bake hasil spring menjadi keyframe per frame agar render deterministik.
- Micro-drift hidup: geser kamera sinus gabungan amplitudo total 2–6 px @1080, periode dominan 4–9 dtk — cukup agar frame tidak mati, jauh di bawah guncangan handheld. Frekuensi tinggi (>2 Hz) dilarang untuk dialog.
- Kamera berhenti *setelah* subjek berhenti (lag 4–10 frame) terasa sinematik; kamera berhenti bersamaan persis terasa game.

### 6.7 Cut on action, J-cut, L-cut **[FAKTA + REKOMENDASI]**

- **Cut on action / match on action**: potong di tengah gerakan agar gerak berlanjut melintasi cut dan cut tidak terasa; mata mengikuti gerakan. **[FAKTA]** Praktik cerpung: potong pada 60–80% lintasan gerak, arah & kecepatan layar pose sesudah cut searah, posisi subjek melompat ≤15% lebar frame kecuali ganti ukuran shot.
- **J-cut**: audio shot berikut mulai sebelum gambarnya (audio lead); **L-cut**: audio shot kini berlanjut di atas gambar berikut (reaksi pendengar). Keduanya split edit untuk menghaluskan dialog. **[FAKTA]**
- Offset terukur dari literatur editing: kisaran berguna 6–18 frame @24 fps (0,25–0,75 dtk) untuk dialog; di bawah ~6 frame terbaca kesalahan sinkron, di atas ~24 frame suara terlepas dari gambar; pre-lap pergantian scene boleh 0,5–2 dtk. **[FAKTA kisaran]**
- **Cerpung @30 fps** **[REKOMENDASI]**: J/L dialog 6–14 frame, jangkar pada napas/suku kata pertama pembicara berikut (J) atau akhir frasa (L); J-cut scene baru (suara tempat/lonceng/kereta mendahului gambar) 15–45 frame. Narasi kontinu di atas montage pada dasarnya L-cut panjang — gambar boleh berganti tiap beat selama narasi tidak putus di tengah kata.
- Reaksi adalah shot, bukan sisa: setelah kalimat penting, tahan wajah pendengar 12–30 frame dengan idle life sebelum cut; memotong reaksi <8 frame membuang emosi yang baru dibangun.

---

## 7. Pelajaran per referensi (apa yang diambil, apa yang tidak)

| Referensi | Diambil | Tidak diambil |
|---|---|---|
| **HD-2D Octopath** **[FAKTA]** | Sprite billboard + world 3D + point light cast shadow + DOF/tilt-shift/bloom/fog/partikel/parallax = diorama; kamera Sequencer; keberanian orbit dunia 90–180° *dengan* kompensasi billboard. | Kamera top-down jauh sebagai default storytelling emosi; pixel chunky bila kartu cerpung beroutline halus. |
| **Paper Mario** **[FAKTA]** | Kejujuran material kertas sebagai gag; staging panggung/teater (tirai, penonton, set terlihat dibangun); flip & lipat sebagai transisi komedi. | Edge-on sebagai pose normal; kepipihan sebagai identitas bila targetnya "hidup". |
| **Guilty Gear Xrd** **[FAKTA]** | Pose ditahan tanpa interpolasi (~15 fps basis), light vector per karakter, rim per stage, deformasi pose per frame demi siluet gambar, background 360° untuk kamera sinematik sesekali. | Model 3D penuh; kamera orbit bebas gameplay. |
| **Klaus** **[FAKTA]** | Cahaya berlapis dilukis (key/bounce/ambient/occlusion/rim, s.d. 8 layer) agar karakter pipih menerima cahaya dunia yang sama; tekstur grain mengikuti karakter. | Pipeline hand-drawn frame-by-frame penuh; otomatisasi cahaya 3D mentah tanpa arahan artis. |
| **Spider-Verse** **[FAKTA]** | On-twos vs on-ones sebagai bahasa karakter; pose panel komik; smear/echo pengganti motion blur; menolak blur lensa demi grafis. | Halftone/misregistrasi sebagai default semua scene (hanya bila bahasa visualnya memang komik). |
| **Cutout (Gilliam/South Park)** **[FAKTA]** | Siluet jointed terbaca, gerak snap, bayangan antarlapis kertas, keberanian staging frontal panggung; Gilliam menghindari walk cycle dengan melayang/roda — solusi jujur atas keterbatasan. | Jerky sebagai kemalasan; frontal datar tanpa kedalaman untuk semua shot. |

---

## 8. Visual hidup HD-2D — daftar periksa terukur

Prinsip: post & atmosfer bukan dekorasi akhir; merekalah yang menentukan apakah komposisi terbaca diorama utuh atau sprite tertempel di set model. **[FAKTA]** HD-2D mengandalkan dynamic lighting, DOF, tilt-shift, bloom, fog, partikel, parallax. **[FAKTA]** Semua angka px di bawah untuk **1080×1920**; label [R]=rekomendasi cerpung, [F]=jangkar fakta dari sumber.

### 8.1 Partikel atmosfer — tiga lapis kedalaman

Pola yang terbukti: satu lapis = filter layar; tiga lapis = cuaca. Lapis dekat besar-cepat-jarang, lapis jauh kecil-lambat-banyak. **[F]** Angka jangkar salju/hujan dari implementasi partikel 2D terukur: salju dekat rate 1,6/dtk life 5,4 dtk speed 150 px/dtk size 58 px; tengah 4,2/dtk, 8,6 dtk, 96 px/dtk, 18 px; jauh 7/dtk, 9 dtk, 60 px/dtk, 7 px. Hujan: dekat 30/dtk life 0,41 dtk 2000 px/dtk panjang 60 px; tengah 55/dtk 0,7 dtk 1450 px/dtk 34 px; jauh 65/dtk 1 dtk 950 px/dtk 18 px. Jumlah hidup ≈ rate×life (salju ≈9+36+63≈108; hujan ≈12+39+65≈116). **[F]** Kunang-kunang: rate 3,2/dtk life 4,5 dtk drift 30 px/dtk + halo glow 70 px, total ≈35 partikel. **[F]**

Adaptasi cerpung 1080×1920 **[R]**:

| Elemen | Lapis jauh (di belakang karakter) | Lapis tengah (sekitar karakter) | Lapis dekat (di depan karakter) |
|---|---|---|---|
| **Salju** | 5–9 px, alpha 0,35–0,65, hidup 45–80, jatuh 45–80 px/dtk | 12–22 px, alpha 0,5–0,85, hidup 25–45, 80–130 px/dtk, sway sinus ±10–25 px | 35–70 px blur, alpha 0,15–0,40, hidup 5–12, 130–200 px/dtk |
| **Debu/motes cahaya** | 3–6 px, alpha 0,25–0,5, hidup 30–60, drift 8–20 px/dtk | 6–12 px, alpha 0,35–0,7, hidup 15–30, hanya di dalam shaft/cahaya praktis | 18–45 px bokeh, alpha 0,06–0,20, hidup 3–8 |
| **Hujan** | streak 14–22 px, alpha 0,25–0,45, hidup 45–70 | streak 26–40 px, alpha 0,35–0,6, hidup 30–45 | streak 50–80 px, alpha 0,15–0,35, hidup 8–16 |
| **Daun/kelopak/abu** | 8–16 px, alpha 0,4–0,7, hidup 10–25, tumble lambat | 16–30 px, alpha 0,55–0,85, hidup 6–14 | 40–80 px blur, alpha 0,2–0,45, hidup 2–6 |
| **Sparkle salju di tanah** | inti 3–6 px + cross 10–18 px, alpha puncak 0,7–1,0, twinkle 0,3–0,8 dtk, hanya 10–20% dari 20–60 titik menyala bersamaan | — | jangan di depan wajah |
| **Steam/uap napas/kopi** | — | puff lahir 30–60 px tumbuh 2–3× selama 1,2–2,5 dtk, alpha 0,35→0, hidup 6–14 puff; asap membesar & memudar, tidak pernah hilang mendadak **[F perilaku]** | alpha ≤0,25 bila melintasi wajah; lebih baik di samping/bawah wajah |

Aturan partikel:

- **Di depan wajah**: hanya lapis dekat blur alpha ≤0,40 dan tidak pernah menutup kedua mata >6 frame berturut-turut. Partikel tajam di depan wajah = kotoran lensa.
- **Keterbacaan minimum**: partikel tajam <4 px @1080 hilang setelah kompresi & pengecilan ponsel; bila elemen harus terbaca, inti ≥4–6 px dengan kontras luminance ≥25% terhadap latar setempat. **[R]**
- **Sentuh tanah**: hujan punya splash/ring di tanah (jangkar: 28/dtk, hilang 0,32 dtk) dan mist rendah; salju punya drift menumpuk + sparkle sesekali; tanpa kontak tanah cuaca terasa overlay. **[F]**
- Variasi life ±20% agar burst menipis, tidak hilang serempak satu frame. **[F]**
- Semua partikel seeded & fungsi murni frame (deterministik), bergerak kontinu tiap frame walau pose karakter di-step (§6.1).

### 8.2 Light shaft / god ray

- Teknik: screen-space radial blur dari sumber terlihat (Mitchell, GPU Gems 3) murah tapi runtuh bila sumber tertutup/keluar frame; poligon transparan aditif berbentuk kerucut/jendela adalah fake klasik yang stabil untuk set tetap; ray-marching volumetrik untuk yang hero. **[F]**
- Cerpung **[R]**: shaft = 1–3 bidang kerucut aditif dari jendela/celah, lebar di ujung 12–35% lebar frame, alpha inti 0,05–0,13, tepi feather ≥40 px (tanpa garis tepi terlihat), arah persis sejajar key light & cast shadow. Debu di dalam shaft 1,5–2× lebih terang dari debu di luar. Shaft tidak pernah menutupi wajah dengan alpha >0,10; lewatkan di belakang/di samping karakter atau turunkan alpha saat melintasi wajah.
- Flicker shaft sangat lambat (awan lewat): amplitudo ±10–20% alpha, periode 6–15 dtk.

### 8.3 Glow praktis & bloom

- Tiap sumber praktis (lampu, lilin, jendela, layar): inti terang 8–24 px + halo aditif diameter 3–6× inti (60–180 px), alpha puncak halo 0,18–0,45 meluruh halus; glow sprite aditif di tiap sumber memberi bloom sesuatu untuk digigit. **[F pola + R angka]**
- Bloom hanya dari highlight: threshold di atas luminance wajah, sehingga wajah/outline tidak ikut mekar. Bloom yang menelan outline kartu = kegagalan.
- Flicker api/lampu: amplitudo intensitas ±3–8%, komponen 5–11 Hz teredam + drift lambat; lampu listrik stabil ±1–2% saja.

### 8.4 Fog & kedalaman udara

- Fog warna = warna langit/ambient scene (satu warna fog + satu key per set agar cut tempat terbaca instan **[F pola]**).
- Campuran fog **[R]**: subjek ≤8% ke warna fog; midground 10–25%; background 25–50%; horizon boleh 60–80%. Fog yang menyentuh subjek >15% membunuh rim & outline.
- Fog berlapis (kartu fog horizontal di lembah/jalan) alpha 0,08–0,20 per lapis, bergerak 5–15 px/dtk, di belakang karakter; fog di depan karakter hanya lapis dekat sangat tipis alpha ≤0,08.

### 8.5 Vignette & grade

- Vignette yang bekerja adalah yang tidak disadari: mulai gelap dari radius ~0,32 frame, mask naik halus; preset terdesain memakai kekuatan setara menggelapkan sudut ~12–29% (nilai 5–16 untuk palet terang, 22–34 untuk frame padat/gelap); −0,3 stop di sudut membimbing mata, −1 stop berteriak filter. **[F]**
- Cerpung **[R]**: sudut turun 12–25% luminance, pusat (wajah) 0%; naikkan sampai terasa, lalu turunkan sampai batas oval tak bisa ditelusuri. Uji toggle on/off di ukuran ponsel, bukan zoom 200%. **[F cara uji]**
- Grade **[R berjangkar F]**: black point terangkat sedikit (tidak hitam pekat digital), highlight roll-off lembut, split-tone dingin di shadow / hangat di highlight saturasi rendah, saturasi global −5 s.d. +10% dengan vibrance melindungi kulit; aturan sepertiga: setelah terasa pas, turunkan kekuatan look ke ~30–40% dari kesan pertama. **[F]**
- Grain: 1–3% kekuatan, ukuran butir 2–3 px @1080, atau tanpa grain untuk platform kompresi berat — grain halus 1 px berubah jadi mush/nyamuk setelah encode ponsel. **[R]**

### 8.6 Bokeh foreground

- Cakram bokeh dari lampu/daun/salju dekat: diameter 30–120 px, alpha 0,08–0,30, jumlah 3–9, terpotong tepi frame, blur tepi halus; bokeh adalah kualitas area out-of-focus (cakram apertur), bukan sekadar blur. **[F definisi + R angka]**
- Bokeh tidak menimpa wajah/teks; bokeh terbesar di sudut yang berlawanan arah pandang karakter agar tidak menyaingi mata.

### 8.7 Tekstur & set dressing

- [ ] Densitas tekstur konsisten antarlapis (jangan latar foto-real melawan kartu datar tanpa jembatan cahaya/fog); grain/tekstur permukaan mengikuti arah cahaya yang sama.
- [ ] Tiap shot: ≥1 elemen foreground, ≥2 midground, ≥1 background yang terbaca; ≥1 sumber praktis atau jendela yang memotivasi key/rim; ≥1 elemen bergerak ambient (partikel, kain, tanaman, air, bayangan awan).
- [ ] Properti bercerita di midground (tanda, koper, cangkir mengepul, jejak kaki di salju) — set dressing adalah narasi diam; 2–5 properti terbaca per shot, bukan keramaian acak.
- [ ] Lantai punya tekstur & refleksi/jejak yang menerima contact shadow; lantai polos gradien = kartu melayang di void.
- [ ] Siluet background bervariasi tinggi; garis horizon tidak memotong leher/kepala karakter.

### 8.8 Gate keterbacaan ponsel **[R]**

Uji wajib sebelum shot dinyatakan lolos; semua pada salinan ter-encode (bukan master mentah):

1. **Perkecil ke 360×640** (⅓) dan **270×480** (¼). Di 360×640: kedua mata & arah pandang terbaca; gestur tangan terbaca; outline karakter utuh (outline sumber ≥3 px @1080 → ≥1 px di 360); teks/karaoke terbaca tanpa zoom.
2. **Partikel**: lapis tengah masih terasa hidup di 360×640; lapis jauh boleh jadi tekstur halus tapi tidak boleh jadi noise berkedip; tidak ada partikel yang terbaca sebagai artefak kompresi.
3. **Glow/rim**: rim masih memisahkan siluet dari latar di 270×480; glow tidak menelan wajah.
4. **Kontras**: siluet karakter vs latar setempat berbeda luminance ≥20% atau berbeda hue jelas di sepanjang ≥80% keliling siluet.
5. **Gerak**: putar tanpa suara di ukuran ponsel — aksi & emosi terbaca hanya dari pose (staging satu ide); putar dengan suara tanpa melihat — beat narasi tetap jelas (J/L & reaksi tidak memotong kata).
6. **Freeze test**: frame acak mana pun terlihat seperti ilustrasi yang disengaja (pose, komposisi, cahaya), bukan frame transisi rusak — kecuali ≤3 frame smear/swap yang disengaja.
7. **Yaw audit**: Δ_residual tiap karakter utama ≤ budget §1.2 pada semua frame ditahan >0,5 dtk; pelanggaran hanya pada transisi/gag yang tercatat.

---

## 9. Sumber

HD-2D / Octopath:
- https://www.unrealengine.com/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style
- https://en.wikipedia.org/wiki/HD-2D
- https://vgkami.com/what-is-hd-2d-how-pixel-art-and-3d-build-a-modern-rpg-style/
- https://pcnmobile.com/hd-2d-explained-pixel-sprites-in-cinematic-3d-worlds/
- https://montagist.app/en/library/style-hd-2d

Paper Mario / cutout:
- https://ojs.kinephanos.ca/index.php/revue/fr_CA/article/download/119/75/250
- https://www.cihantoraman.com/post/the-playable-multiplane-leila-and-paper-mario
- https://en.wikipedia.org/wiki/Cutout_animation
- https://www.awn.com/animationworld/dig-using-computers-simulate-cut-out-animation-techniques-south-park-and-blues-clues

Guilty Gear Xrd:
- https://www.polygon.com/2015/5/26/8663003/guilty-gear-xrd-cel-shading-making-of
- https://polycount.com/discussion/comment/2099538
- https://archive.org/stream/GGXrd-design-docs/CGWORLD%23215%20GGXrd%20-REVELATOR-_djvu.txt

Klaus:
- https://www.awn.com/animationworld/how-klaus-uniquely-combines-cg-lighting-techniques-traditional-2d-animation
- https://www.cartoonbrew.com/feature-film/how-klaus-draws-on-centuries-old-artistic-principles-to-push-2d-animation-forward-182325.html
- https://animatorsguild.com/2020/01/02/klausinnovation/

Spider-Verse:
- https://www.imageworks.com/node/1371
- https://www.cgspectrum.com/blog/spider-man-into-the-spider-verse-how-they-got-that-mind-blowing-look
- https://andrewdetwiler.com/sdf/notes/stepping-on-twos

Billboard, varian arah, shadow:
- https://www.lighthouse3d.com/opengl/billboarding/index.php?billCheat1
- http://www.lighthouse3d.com/opengl/billboarding/billboardingtut.pdf
- https://spritefy.com/blog/eight-direction-character-sprite
- https://pixeli.pebbly.space/knowledge/rules/37-views-and-directions
- https://phaser.io/packs/blob-shadows-3d
- https://threejsresources.com/blog/three-js-shadows-mobile
- https://www.pixel-monkey.com/posts/shadow-creation-composited-objects/

Staging, 180°, DOF:
- https://toneproduction.net/180-degree-rule-video-production/
- https://www.skyroketproductions.com/articles/180-degree-rule-dialogue-cuts
- https://highstandards.co.nz/subjects/media-studies/2/complete-a-media-product/filming/continuity-and-the-180-degree-rule
- https://infinitecreation.io/tutorial-depth-of-field
- https://frameandfocal.com/photography-glossary/diorama-blur-effect

Motion, easing, editing:
- https://www.pluralsight.com/resources/blog/software-development/understanding-12-principles-animation
- https://interactiveprimer.com/concepts/computer-science/computer-animation/principles/the-twelve-principles
- https://capturemotion.dev/blog/css-easing-functions-explained/
- https://www.agskills.dev/iart-ai/motion-design-skills/animation-principles?file=references%2Feasing-curves.md
- https://genvidatlas.com/j-l-cut/
- https://valmera.io/glossary/j-cut-and-l-cut
- https://sharpy.live/blog/j-cut-and-l-cut

Visual hidup:
- https://slotvfx.com/blog/weather-and-ambience-particles/
- https://aigamedev.ai/tutorials/game-particle-effects/
- https://moonjump.com/game-dev-mechanics-volumetric-lighting-god-rays-how-it-works/
- https://thequickstories.com/articles/how-game-engines-fake-volumetric-light-beams
- https://halation.page/blog/subtle-vignette
- https://seemerce.com/en/learn/motion-video/video-production/colour/grading/

---

## 10. Yang masih harus dibuktikan dengan proof (bukan dari riset)

1. Yaw budget §1.2 pada kartu cerpung asli (outline tebal + rim): render strip Δ=0/10/15/20/25/30/40° untuk CU/MS/WS, nilai di 360×640.
2. Faktor k billboard parsial 0,55–0,7 vs eyeline lawan bicara dalam dialog dua karakter.
3. Kepadatan partikel salju/debu §8.1 setelah encode platform (H.264/H.265 bitrate short-form) — angka hidup mungkin perlu diturunkan bila jadi noise.
4. Rim siang vs malam (matriks adaptasi cahaya) pada kartu yang sama.
5. Hold 2 frame @30 untuk dialog emosi vs hold 3 frame komedi — uji rasa, bukan teori.
