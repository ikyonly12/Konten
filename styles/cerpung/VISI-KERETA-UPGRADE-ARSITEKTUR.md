# Visi + Rencana Upgrade Arsitektur Cerpung — Bedah Referensi Kereta Salju Malam

> Hasil 5 jalur bedah paralel (2026-12-21) atas referensi kereta salju malam
> (karakter kartu 2D, world 3D). Belajar saja, belum produksi.
> Detail per jalur: `bedah-kereta-1-world3d.md`, `bedah-kereta-2-lighting.md`,
> `bedah-kereta-3-material.md`, `bedah-kereta-4-karakter.md`,
> `bedah-kereta-5-visi-pipeline.md` (total 1.750 baris).

## Visi

**Satu panggung kecil yang terasa seperti dunia utuh: kartu 2D hidup di ruang
3D melengkung, basah, bernapas — dingin malam di sekeliling, hangat manusia di
titik lampu — dan mata tidak pernah ragu melihat ke mana.**

Kata pegangan: **panggung, menempel, satu fokus.**

## Diagnosis jujur: kenapa kita condong 2D

Bukan kurang bloom/partikel. Akarnya arsitektur:

1. **Dunia dibangun sebagai fasad per zona menghadap kamera**, bukan satu ruang
   kontinu yang bisa ditelusuri. Terukur dari kode kita: 31 shot kereta,
   azimuth terhadap fasad median 0,0° (maks 8,1°), elevasi median 3,6°,
   karakter sebidang sehingga rasio skala maks 1,08×.
2. **Referensi 3D karena sumbu melengkung S diagonal menembus kedalaman**,
   kamera tinggi-miring berjalan kontinu menyusuri atap, gradien skala ≥3×
   dalam satu frame, wide 8–9 lapis kedalaman berjarak logaritmik, horizon
   32%, objek besar memperlihatkan 3 bidang (atap+dinding+ujung).
3. **Karakter kita melayang**: tanpa rim/halo/pool cahaya/contact shadow/
   gradasi interior. Referensi anatomi tepi 4 lapis: halo glow sewarna
   karakter → outline hitam 5–8px → rim terang di dalam outline (full
   perimeter) → fill bergradasi; pool cahaya berwarna karakter di pijakan
   (+37–51 luma vs salju jauh) = GI semu + penempel kartu.
4. **Material flat, steam nol**: salju referensi streak angin hampir
   horizontal, steam lokomotif 35–45% lebar frame dua temperatur; kita oval
   putih seragam di langit dan nol steam — kereta terasa parkir. Grade kita
   kontras poster (piksel >200 = 7,39%, <30 = 47,8%); referensi gelap tidak
   hitam (median luma 36–71, >200 hanya 0,1–2,5%).
5. **Karakter satu template**: referensi 5 geometri siluet berbeda, outline
   3 lapis berwarna hue identitas, siku selalu menekuk 40–120°, syal panjang
   mesin secondary, solo berani 55–65% tinggi frame. Kita: sendi lingkaran
   terekspos, bidang flat murni, pose simetris, syal mati, karakter kecil.

## Prinsip (ringkas, detail di jalur 5)

Panggung kurva S bukan fasad; atap sebagai lantai; dua suhu pembagian kerja
(±61–85% biru dingin, hangat hanya 2–18% aksen jenuh); rim identitas + pool
cahaya kaki; nilai sebelum warna; tekstur mengarah gerak; 8 lapis kedalaman;
partikel adalah cuaca bukan glitter; tipografi tunduk; koherensi dunia
(wide sisi berlawanan membuktikan bukan backdrop).

## Rencana upgrade bertahap (gate tiap tahap, still dulu)

0. **Instrumentasi/baseline** — ms/frame, draw calls, hash determinisme.
1. **Panggung lengkung + hierarki nilai** — satu kurva sumbu
   (`CatmullRomCurve3`): gerbong ekstrusi profil, viaduk arkade berlubang,
   rel tube + bantalan instanced, lampu instanced; grammar kamera
   koordinat-kurva (azimuth 25–55°, elevasi 12–35°, foreground terpotong
   ≥50% shot); gate uji parallax diferensial (geser kamera 0,6 m, rasio
   geseran lapis dekat:jauh ≥3×).
2. **Material + cahaya termotivasi + rim v2** — emissive HDR >1 agar bloom
   selektif sejati (threshold 1,0), rim kartu via SDF jarak-ke-tepi ter-bake
   (Fresnel tidak bekerja di plane flat), halo sprite siluet, tiga quad
   pool/contact/streak per karakter, tekstur prosedural per material,
   point light menempel sumber (≤2–3), jendela menumpahkan spill.
3. **Kedalaman/atmosfer** — streak salju instanced 3 lapis arah angin,
   steam sprite dua temperatur, FogExp2 biru horizon, refleksi air streak,
   DOF semu berlapis dulu (BokehPass hanya uji CU, gate anti-halo kartu),
   vignette 0,62–0,75, target grade terukur.
4. **Karakter v2** — 3 archetype proporsi + hewan, outline/rim/glow/shading
   sesuai spesifikasi jalur 4, rig berlapis sendi tersembunyi, pose library
   ≥16 × ekspresi 8 × mulut 6 × mata 5, secondary syal 4–6 segmen lag,
   gate siluet hitam + shadow berwarna + oklusi min 1/shot.
5. **Performa** — InstancedMesh/merged, partikel vertex-shader `uFrame`
   nol alokasi CPU, draw calls <150, ms/frame −30%.
6. **Pipeline shard/aset + kit dunia reusable** — cache setup, uji
   12/20/40 shard (40 = langit-langit konkurensi), tekstur CC0 distilisasi
   hanya bila prosedural gagal.

Basis visual yang sudah disetujui user dikunci anti-regresi; tiap tahap
dibuktikan still sebelum lanjut. Tetap Three.js/Remotion deterministik
fungsi frame; tidak pindah engine, tidak ganti composer sebelum ukur.

## Yang jangan ditambah

Glitter sparkle dan bokeh flake besar (referensi nyaris tanpa keduanya —
menambahnya justru menjauh), bloom dari material non-emissive, rim satu sisi
fisik (referensi full perimeter), contact shadow elips hitam (referensi
berwarna hue karakter).

## Catatan user 2026-12-21: kamera satu sisi
Kamera kita hanya dari depan, tidak pernah menjelajahi 180° sisanya,
sehingga separuh world building tidak tereksplorasi. Aturan baru: dunia
dibangun sebagai ruang penuh, kamera berani orbit/reverse/OTS melintasi
sumbu dengan eyeline terjaga, turnaround karakter + set belakang wajib,
gate cakupan sudut kamera per episode.
