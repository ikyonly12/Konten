# Bedah Kereta 4/5 — Karakter Kartu Hidup

> Belajar saja. Referensi: video kereta salju malam 31,19 dtk, 720×1280, 30 fps
> (`b04968f2…84e1.mp4`). Pembanding: `cerpung-train-stills/contact-sheet.jpg`
> + still `s05-longtake.png`, `s09-roof.png` (1080×1920). Bukan produksi,
> bukan instruksi meniru isi/desain persis — yang diambil prinsip rig & ukurannya.

## Metode

- Ekstrak 1 fps penuh (31 frame), strip aksi 4 fps untuk nenek (5–8 dtk),
  chief (12–15 dtk), pencuri (15–18 dtk), frame native t=2,5/5,5/6,5/9,5/
  12,5/13,5/15,5/17,0/21,5/26,5, zoom wajah 3×, scanline piksel gelap untuk
  ketebalan outline. Angka proporsi = ukur mata pada frame native ±5%.
- Riset: HD-2D (sprite billboard + world 3D + point light/shadow/DOF/bloom),
  Paper Mario/paper cutout, 12 prinsip animasi. URL di akhir.

## 1. Bukti terukur — desain kartu

### 1.1 Proporsi: bukan satu template, lima geometri siluet

| Karakter | Tinggi di shot solo | Kepala : total | Torso | Kaki | Geometri siluet |
|---|---|---|---|---|---|
| Nenek (t≈5,5) | ~62% tinggi frame | ~30% (≈3,3 kepala) | cardigan+rok trapesium melebar ke bawah ~45% | stick tipis ~22%, sepatu oval kecil | lingkaran + segitiga rok + syal diagonal |
| Chief (t≈12,5) | ~60–65% | kepala+topi ~20%, wajah saja ~10% | kotak raksasa ~50% lebar ≈ tinggi torso | pendek gemuk ~15%, lutut menekuk | persegi panjang + topi lebar; kepala sengaja tenggelam |
| Pencuri (t≈15,5) | ~34% (shot lebih lebar) | ~26% | kurus bergaris ~37% | panjang ~37%, stance lebar | stick figure + lingkaran balaclava + karung segitiga |
| Anjing (t≈9,5) | ~45% | kepala ~35% panjang badan | badan horizontal profil murni | 4 kaki pendek | profil quadruped, ekor tegak = tanda baca siluet |
| Robot (t≈2,5) | ~45% | lingkaran ~32% | kapsul merah | 2 stick | lingkaran + kapsul, wajah = waveform |

Pelajaran: variasi bukan ganti warna/rambut. Rasio kepala bergerak 20–32%,
lebar torso dari stick (pencuri) sampai kotak selebar bahu penuh (chief),
kaki 15–37%. Siluet terbaca hitam-putih dari jarak wide (t=0: empat figur
kecil di atap tetap terbedakan oleh topi/rok/ekor/karung).

### 1.2 Outline

- Scanline frame native 720 px: outline luar **5–8 px** (0,7–1,1% lebar
  frame; ≈0,8–1,0% tinggi karakter solo), garis dalam (kacamata, lipatan,
  pola) **3–5 px**. Di master 1080: luar 8–12 px, dalam 5–8 px.
- Warna outline bukan hitam murni seragam: hitam keunguan pada nenek,
  hitam kemerahan pada pencuri, hitam kebiruan pada chief — outline
  diwarnai keluarga hue identitas, lalu **rim terang di sisi dalam outline**
  (highlight 2–3 px @720, putih-ungu/cyan/merah muda) + **glow lembut di
  luar** (±8–16 px blur). Jadi ada tiga lapis tepi: glow luar → outline
  gelap → rim dalam. Inilah yang membuat kartu terasa "bercahaya dari
  dalam" tapi tetap terpisah dari latar gelap.
- Outline mengikuti semua sub-bentuk: syal, karung, telinga anjing, kumis.
  Prop yang dipegang (karung $, syal) memakai outline sama persis → satu dunia.

### 1.3 Shading: datar di warna, sferis di gradasi

- Base color datar, tapi hampir tidak ada bidang yang benar-benar flat:
  gradasi radial/linear lembut membuat kepala, pipi, lengan, rok terasa
  membulat (sferis). Sisi menjauhi cahaya lebih gelap 15–30%, ada
  highlight sempit di tepi atas bahu/rambut/topi.
- Tekstur mikro di dalam bidang: zigzag rajut cardigan, garis rambut nenek,
  bunga rok, garis balaclava, medali/kancing chief, garis syal. Tekstur
  kontras rendah (±10% nilai) — terbaca di CU, tidak berisik di wide.
- AO lokal digambar: bayangan di bawah dagu, di bawah syal, lipatan siku,
  bawah rok, sisi dalam lengan. Tanpa AO ini kartu kita terasa stiker.
- Wajah: mata besar (diameter mata nenek ≈18% lebar kepala; pupil hitam
  besar + highlight putih kecil di kanan-atas), alis melengkung abu-abu,
  hidung hanya lengkung kecil 1 garis, **blush oval merah muda** di kedua
  pipi (jelas di zoom t=5,5), mulut terbuka trapesium gelap merah marun
  dengan garis gigi atas + lidah merah muda di dasar. Kacamata lingkaran
  ungu tebal = bagian ekspresi, bukan aksesori tempel.
- Chief kebalikannya: mata ditutup kacamata hitam, ekspresi dipindah ke
  kumis raksasa + mulut kecil di bawahnya; saat reveal (t≈21,5) topi lepas,
  mata melotot putih besar, tangan memegang kepala — ekspresi cadangan
  disimpan untuk payoff.

## 2. Ekspresi & akting (strip aksi)

### Nenek 5–8 dtk (4 fps)
Pose berganti tiap ±0,5–0,75 dtk mengikuti frasa nyanyian, bukan gerak
kontinu halus: tangan di pinggul + syal diangkat → badan miring (roll
±8–12°) mata tertutup lengkung ^ ^ mulut O → tegak mata terbuka mulut
lebar → lengan naik melambai. Kepala ikut miring searah badan tapi
terlambat sedikit; mata berganti buka/tutup/berkedip sebagai aksen beat,
bukan blink acak saja. Siku selalu menekuk: lengan pinggul membentuk
segitiga (siku keluar ±70–90° dari torso), lengan syal menekuk tajam
(±40–60° antar segmen). Tidak ada satu frame pun lengan lurus kaku
horizontal.

### Chief 12–15 dtk
Badan kotak bergoyang roll ±5–8° kiri-kanan seperti metronom, lutut
menekuk bergantian, satu tangan hormat menyentuh topi, tangan lain
melambai dengan siku menekuk ±90° dan pergelangan lemas (telapak
tertinggal). Gestur besar karena wajahnya tertutup kacamata — akting
dipindah ke torso + lengan. Di akhir shot kamera menjauh, chief tetap
melambai kecil di latar: akting tidak berhenti saat bukan fokus.

### Pencuri 15–18 dtk
Akting terikat prop: tangan kanan menggenggam tiang, kiri memegang
karung — lengan hampir lurus karena menahan beban/pegangan (pengecualian
yang termotivasi), tapi badan tetap sway, kepala menoleh, dan saat masuk
terowongan (±17,3 dtk) satu kaki terangkat, badan condong, karung
terayun naik: anticipation + reaksi ruang. Ekspresi berubah dari
menyanyi (mulut O) ke kaget (mata lebar, mulut kecil) ke marah di
t≈26–29 (alis miring ke dalam, gigi terlihat). Syal merah berkibar
horizontal terus-menerus = indikator angin/kecepatan kereta.

### Mulut menyanyi
Minimal 4 bentuk terlihat: tertutup senyum, O kecil, terbuka lebar
(trapesium + lidah), terbuka miring saat kepala miring. Mulut membuka
pada kata beraksen, menutup/mengecil di antara kata — amplitudo mulut
mengikuti energi vokal, bukan buka-tutup metronom. Kepala bob/tilt kecil
pada beat memperkuat kesan menyanyi walau mulut kecil di wide.

## 3. Idle & secondary motion

- **Syal adalah mesin idle utama**: nenek dan pencuri sama-sama bersyal
  panjang berkibar; ujung syal berosilasi dengan fase terlambat dari
  pangkalnya (gelombang berjalan), arah kibar konsisten = arah angin
  dari gerak kereta. Syal kadang dipegang/dimainkan (nenek), kadang
  bebas (pencuri) — secondary + akting sekaligus.
- Rambut nenek (sanggul) rigid mengikuti kepala, tidak ada helai lepas;
  yang bergerak adalah seluruh kepala (tilt/bob). Anjing: telinga flop +
  ekor tegak bergoyang, kepala menoleh. Chief: kumis/topi rigid, badan
  yang bergoyang.
- Bounce: seluruh kartu naik-turun ±1–2% tinggi karakter mengikuti beat,
  dengan squash ringan saat mendarat (skala Y 0,97–1,03, X berlawanan).
  Kaki tetap menempel permukaan — bounce di lutut/badan, bukan melayang.
- Tidak ada karakter yang benar-benar diam di latar: di t=15,5 nenek +
  anjing kecil di gerbong belakang tetap berpose/bergerak; di t=24–29
  chief di kejauhan tetap dengan tangan di kepala.

## 4. Integrasi ke ruang

- **Skala berani tidak realistis, tapi konsisten per shot**: di solo,
  karakter 55–65% tinggi frame berdiri di atap melengkung yang memenuhi
  lebar frame; tinggi nenek ≈2× tinggi dinding gerbong yang terlihat di
  belakangnya. Di wide t=0/t=24 karakter kecil tapi siluet+rim menjaga
  keterbacaan. Kuncinya bukan skala dunia nyata, tapi skala relatif
  stabil dalam satu shot dan lompatan skala hanya lewat cut.
- **Contact shadow besar dan berwarna**: bayangan di salju atap bukan
  elips hitam kecil — bentuknya memanjang mengikuti arah cahaya, berwarna
  ungu/merah muda/cyan sesuai rim karakter (pencuri: bayangan merah muda
  lebar di salju; chief: pendaran cyan di kaki; anjing: bayangan hangat
  memanjang ke kanan-bawah). Bayangan + glow kaki menempelkan kartu ke
  permukaan melengkung.
- **Permukaan melengkung dipakai**: atap gerbong cembung, karakter berdiri
  di puncak lengkung, kaki mengikuti kemiringan, foreground atap
  mengoklusi bagian bawah frame — kartu terasa di atas benda 3D, bukan
  di depan backdrop.
- **Oklusi foreground**: tiang lampu di depan pencuri (tangan menggenggam
  dari belakang tiang), tepi terowongan menelan karakter (t=17–19 gelap,
  hanya rim yang tersisa), atap foreground, asap menyapu frame akhir.
  Kartu masuk-keluar oklusi = bukti kedalaman.
- **Tidak terlihat gepeng** karena: (a) kartu hampir selalu frontal/¾
  menghadap kamera walau kereta bergerak miring — cheat yaw, dunia yang
  berputar, bukan kartu; (b) torso digambar trapesium (bahu ≠ pinggul),
  rok melebar, lengan menimpa torso (far-arm di belakang, near-arm di
  depan), syal melintasi badan diagonal; (c) roll badan ±5–12° dan
  skew ringan memberi kesan volume; (d) anjing digambar profil murni
  sebagai varian sudut, bukan kartu frontal diputar. Tidak pernah ada
  kartu terlihat edge-on.
- Rim konsisten hue per karakter di semua shot (ungu/cyan/merah/emas),
  intensitas naik saat latar gelap (terowongan) — identitas + keterbacaan.

## 5. Gap vs still kita

Dibandingkan `s09-roof.png` / `s05-longtake.png` / contact sheet:

1. **Sendi terlihat sebagai mesin**: bahu/siku Wren berupa lingkaran
   konsentris terekspos; referensi menyembunyikan sendi — lengan tabung
   kontinu, lipatan siku hanya garis AO. Lingkaran sendi = robot boneka,
   membunuh kesan kartu hidup.
2. **Bidang warna flat murni**: mantel kuning, wajah krem, gerbong biru
   tanpa gradasi sferis/AO/tekstur mikro. Referensi: tidak ada bidang
   besar yang flat; selalu gradasi + pola kontras rendah.
3. **Wajah kecil & kosong**: mata Wren kecil relatif kepala, hidung O
   menonjol, mulut senyum garis tipis, tanpa blush. Referensi: mata
   ±18% lebar kepala, blush, mulut terbuka bervolume untuk nyanyi/dialog.
4. **Pose simetris kaku**: lengan Wren horizontal dua sisi, badan tegak
   frontal, kaki sejajar. Referensi: asimetri wajib — satu tangan
   pinggul/pegangan, satu gestur, roll badan, stance kaki beda.
5. **Syal mati**: syal Wren kotak merah kecil menempel dada. Referensi:
   syal panjang = secondary motion + indikator angin + alat akting.
6. **Tidak ada contact shadow**: kaki Wren di atas slab atap datar tanpa
   bayangan/glow; kucing melayang tanpa bayangan. Referensi: bayangan
   berwarna memanjang adalah penempel utama.
7. **Rim tipis & tidak konsisten**: rim kuning tipis di sebagian tepi,
   hilang di shot lain. Referensi: tiga lapis tepi (glow+outline+rim
   dalam) selalu ada, hue = identitas.
8. **Variasi karakter lemah**: Wren/kondektur/penumpang berbagi template
   kepala lingkaran + torso kotak, beda warna saja. Referensi: lima
   geometri siluet berbeda (segitiga/kotak/stick/quadruped/kapsul).
9. **Tangan**: jari Wren gumpalan garis; referensi tangan sederhana
   (sarung tangan/mitten dengan 1 garis ibu jari) tapi siluet bersih dan
   genggaman membungkus prop.
10. **Skala/framing**: karakter kita kecil di wide dan tetap kecil di
    medium; referensi berani solo 55–65% tinggi frame. Kucing frontal
    simetris vs anjing profil — hewan butuh varian sudut sendiri.

Yang sudah sejalan: outline gelap ada, rim per karakter sudah
direncanakan di STYLE.md, prop kartu (peta) sudah se-outline, cheat
angle & layering tangan sudah tertulis — gap-nya di eksekusi gambar,
bukan di aturan.

## 6. Resep konkret rig & desain kartu

### 6.1 Template proporsi (satuan: tinggi karakter = 100)
- Archetype A "segitiga" (anak/nenek): kepala 28–32, torso+rok 42–46
  (lebar bawah 1,4× lebar bahu), kaki 22–26 stick/legging, sepatu oval.
- Archetype B "kotak" (otoritas/besar): kepala+topi 18–22, torso 48–52
  (lebar 0,85–1,0× tinggi torso), kaki 14–18 gemuk lutut menekuk.
- Archetype C "stick" (kurus/licik): kepala 24–28, torso 34–38 sempit,
  kaki 34–38 stance lebar.
- Hewan: profil/¾ saja, kepala 30–35% panjang badan, ekor/telinga =
  secondary. Dilarang hewan frontal simetris kecuali beat komedi.
- Mata: diameter 16–20% lebar kepala, pupil 45–55% mata, highlight
  putih 12% pupil di kanan-atas. Blush oval 14×8% lebar kepala, alpha
  0,35. Hidung 1 lengkung. Mulut: lebar 22–30% lebar kepala saat terbuka.

### 6.2 Outline & shading (shader/layer)
- Outline luar = 0,9% tinggi karakter di layar (clamp 6–12 px @1080),
  warna = hue identitas digelapkan 70%. Garis dalam 55% ketebalan luar.
  Implementasi: SDF outline atau duplikasi siluet di-scale dari pivot
  kaki — jangan stroke vektor yang ikut menipis saat kartu mengecil;
  ketebalan relatif layar dijaga per shot size.
- Rim dalam: pita 25–35% ketebalan outline di sisi cahaya, warna
  identitas diterangkan; glow luar: blur siluet alpha 0,35 radius
  1,5% tinggi karakter. Tiga lapis selalu bersama.
- Shading per bidang: gradasi linear arah cahaya (gelap 20% di sisi
  lawan), highlight tepi atas, AO digambar di bawah dagu/syal/lengan/
  rok, tekstur mikro kontras ≤12% (rajut/garis/bunga/medali sesuai peran).
- Dilarang bidang flat >15% luas karakter tanpa gradasi/tekstur/AO.

### 6.3 Rig berlapis (pivot, urutan gambar)
```
shadowWarna (di permukaan, memanjang arah cahaya)
< farArm (bahu→siku→pergelangan) < farLeg
< torso (trapesium, pivot pinggul) < syalBelakang
< kepala (pivot leher: tilt/bob) < wajah (alis/mata/mulut/blush swap)
< nearLeg < nearArm < prop2D < jariDepan < syalDepan (segmen)
```
- Lengan tabung kontinu 3 segmen, sendi TIDAK digambar; cap bahu
  menutup pivot. Siku residual menekuk 15–35° minimum, rentang akting
  40–120°; lurus penuh hanya saat menahan beban/pegangan (termotivasi).
  Pergelangan lag 2–3 frame dari siku, siku lag 1–2 frame dari bahu
  (overlapping action). Tangan mitten + ibu jari, grip membungkus prop.
- Kepala: roll ±12°, bob beat ±1,5% tinggi; badan roll ±8° berlawanan
  fase sebagian. Squash Y 0,96–1,04 area terjaga (X = 1/Y).
- Pose library min 16: idle, tangan-pinggul, melambai, hormat/tunjuk,
  pegang prop 1/2 tangan, kaget (tangan kepala), marah, menyanyi lebar,
  berjalan, berlari, duduk, jatuh/tergelincir, mengintip, berteriak,
  sedih, merayakan. Ekspresi min 8 × mulut min 6 (tutup, senyum, O,
  terbuka, lebar+gigi, miring/teriak) × mata min 5 (buka, tutup ^ ^,
  setengah, melotot, melirik arah target).

### 6.4 Secondary & idle deterministik
- Syal/rambut panjang/ekor/telinga: rantai 4–6 segmen, tiap segmen
  spring menuju target angin + lag fase 2 frame/segmen; fungsi murni
  frame (seed tetap), arah angin = lawan arah gerak dunia, amplitudo
  naik dengan kecepatan. Panjang syal 60–90% tinggi karakter.
- Idle: breathing 2,4–3,2 dtk amplitudo 1,2%, bounce beat musik bila
  menyanyi, blink 120–180 ms interval 2,2–4,5 dtk + blink aksen pada
  kata kunci. Karakter latar tetap idle/pose, tidak freeze.
- Anticipation 3–6 frame sebelum gestur besar; follow-through syal/
  tangan 6–10 frame setelah badan berhenti. Pose berganti pada beat
  kata (±0,4–0,75 dtk saat menyanyi), interpolasi arc bukan linear.

### 6.5 Integrasi ruang (gate)
- Cheat yaw: kartu menghadap kamera 55–85% (k=0,55–0,7 terhadap yaw
  dunia); dilarang edge-on; profil hanya dari gambar profil. Dunia
  berputar, kartu tidak.
- Solo/hero shot: karakter 50–65% tinggi frame. Wide: siluet+rim harus
  terbaca pada 8% tinggi frame (uji hitam-putih).
- Contact shadow: bentuk memanjang arah cahaya, panjang 0,8–1,6× lebar
  tapak, warna = campuran hue identitas + warna permukaan (bukan hitam
  murni di salju/lantai terang), alpha inti 0,35–0,55 + glow kaki tipis.
  Kaki mengikuti kemiringan permukaan; bounce tidak mengangkat kaki.
- Oklusi: tiap shot eksterior min 1 occluder foreground (tiang, tepi
  atap, asap, rangka jendela) menutup 5–25% kartu di suatu momen;
  genggaman pada prop 3D harus menunjukkan jari depan/belakang.
- Skala: ppm konsisten dalam shot; perubahan skala antar shot hanya
  lewat cut; karakter vs gerbong boleh tidak realistis asal stabil.
- Variasi: cast min 3 archetype geometri berbeda; uji siluet hitam
  100% — tiap karakter terbedakan tanpa warna/wajah.

## Sumber riset

- HD-2D: sprite billboard + world 3D + dynamic lighting/DOF/tilt-shift;
  point light membuat sprite cast shadow — https://en.wikipedia.org/wiki/HD-2D
- Octopath: "karakter 2D seperti kertas, background 3D — tantangan
  membuatnya natural bersama"; point light untuk shadow karakter —
  https://www.unrealengine.com/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true
- Paper Mario: kartu flat outline tebal, warna datar, squash-stretch,
  ekspresi besar di diorama 3D — https://easyinfohub.com/what-is-the-art-style-of-paper-mario/
- Sprite/polygon mix: billboarding, batasi rotasi kamera atau sediakan
  varian sudut — https://tvtropes.org/pmwiki/pmwiki.php/Main/SpritePolygonMix
- 12 prinsip: squash-stretch area terjaga, anticipation, follow-through/
  overlapping (rambut/pakaian/ekor terlambat), secondary action, arcs —
  https://www.openculture.com/2014/05/disneys-12-timeless-principles-of-animation.html
  dan https://interactiveprimer.com/concepts/computer-science/computer-animation/principles/squash-stretch-and-anticipation
