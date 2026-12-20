# AUDIT VISUAL + KODE — Benchmark Cerpung "He Returned the Same TV 47 Times" (60 dtk)

Audit semalam 2026-12-21. Metode: master
`cerpung-tv-return-60s-master-1080x1920.mp4` (1080×1920, 30 fps, 60,000 dtk,
9,44 Mbps) di-scan contact sheet 1 fps (60 frame) + strip aksi 2 fps
(present/shrug 24–28 dtk, manajer 33–40, payoff 50–55, akhir 56–60),
scene-detect ffmpeg (threshold 0,35), metrik piksel 180×320 @2 fps
(luma/value/saturasi/frame-diff), dan baca penuh
`src/scenes/CerpungTvReturn.tsx` (1.096 baris) +
`src/scenes/cerpungTvReturnData.ts` (843 baris) + gate
`scripts/cerpung-tv-return-gate.mjs`. Pembanding: pachinko 64,3 dtk,
36 shot (rata-rata 1,8 dtk), ±8 set, value 176, saturasi 136,
frame-diff mean 13,87/frame @180×320, caption di 83–87% tinggi frame,
CU wajah ±45% lebar frame (PACHINKO-GAP-ANALYSIS.md).

Verdict singkat: **gate data PASS, mata FAIL.** Hampir semua kekurangan
bukan di angka gate, tapi di hal yang gate tidak pernah mengukur:
komposisi di layar, oklusi oleh prop/crowd yang tidak dideklarasikan,
signage yang bocor sejak frame 0, dan akting yang secara data "hidup"
tapi secara visual tertutup konter/kotak/caption. Ini benchmark yang
jujur dicatat belum setara pachinko (BENCHMARK.md) — audit ini merinci
kenapa, dengan resep perbaikan konkret per temuan.

## Angka terukur (master, 180×320 @2 fps kecuali disebut)

| Ukuran | TV Return | Pachinko | Catatan |
|---|---|---|---|
| Shot terdeteksi (scene>0,35) | **4 shot / 60 dtk** (cut di 10,13; 27,93; 37,03; + snap kamera 57,23) | 36 shot / 64,3 dtk | Rata-rata 15 dtk/shot vs 1,8 dtk |
| Beat data | 21 beat, rata-rata 2,86 dtk | 19 kalimat ≈ 36 shot | Beat ≠ shot: kamera meluncur antar-beat, bukan cut |
| Framing beat | medium 15/21 (71%), wide 3, insert 2, "cu" 2 | EWS/wide/medium/CU/insert/tracking | "cu" pun bukan CU wajah (lihat P0-3) |
| Set/zona | 4 zona, tapi **2 set visual** (konter dipakai zona 1/2/4; aisle zona 3) | ±8 set | Flashback = set sama + grade hangat |
| Luma mean | **102,4** (median 101,8; p10 96,3; p90 111,0) | — (value 176) | Gelap & datar; rentang antar-detik sempit |
| Value (HSV) mean | **124,2** | **176** | −52 poin: frame tidak "permen", thumbnail kalah |
| Saturasi mean | 123,8 (median 110,5; zona flashback 167 mengangkat mean) | 136 | Di luar flashback ±98–110: pucat |
| Luma per zona | z1 102,0 · z2 96,9 · z3 98,3 · z4 108,4 | — | Flashback justru paling gelap |
| Frame-diff gray @0,5 dtk | mean 18,7, median 8,7, near-static (<1) 0% | mean 13,87/**frame** | Bukan beku — tapi geraknya kamera meluncur + caption + debu, bukan aksi (lihat P1-1) |
| Piksel gelap (luma<30) | **21,4%** frame | — | Vignette 0,32 + sudut hitam memakan seperlima frame |
| Blown highlight (>245) | 1,25% (panel plafon + halo signage) | — | Kecil tapi persis di signage/panel: teks sub hilang |
| Caption anchor | (540,1120) = **58,3% tinggi** | 83–87% | Caption menimpa torso/konter/kotak, bukan zona aman bawah |
| Kepala Dan / Maya | ±26% / ±17% lebar frame di "cu"; ±20% / ±13% di medium | CU ±45% | Wajah tidak pernah jadi subjek |
| Bitrate master | 9,44 Mbps | 2,01 Mbps (transcode) | Di bawah target internal ≥16 (sudah dicatat BENCHMARK.md) |

Luma per detik nyaris konstan 100–106 di luar flashback (84–100) dan
lonjakan payoff 115 di 52 dtk: tidak ada color script per fase, hanya
grade zona. Frame-diff per 2 dtk berosilasi 5–8 (dialog) vs 28–41
(perpindahan kamera/cut): energi visual datang dari kamera, bukan aktor.

---

## P0 — Fatal: merusak cerita / terbaca sebagai bug

### P0-1. Signage kebijakan bocor sejak frame 0 — reveal utama mati
Banner `NO QUESTIONS. NO DEADLINE. EVER.` terbaca penuh di t=0–60,
mendominasi ±20% teratas frame, padahal SCRIPT.md mewajibkan signage
kebijakan **tidak terbaca sebelum baris 5** (±14 dtk) dan beat b05
ditulis "first fully readable". Di kode, `CounterSet` selalu me-render
banner (`CerpungTvReturn.tsx` CounterSet) tanpa state tersembunyi;
gate hanya mengecek `signFitRatio ≤ 0,84` (teks muat di canvas-nya
sendiri), tidak pernah mengecek keterbacaan per beat / kebocoran reveal.
Akibatnya hook kehilangan pertanyaan, b05/b11/b16 kehilangan fungsi
insert, dan banner yang sama menempel 60 dtk jadi wallpaper.
**Resep:** banner punya state per beat: sebelum b05 tertutup kotak TV /
di luar frame / blur fokus (banner di belakang Maya, kamera hook lebih
rendah); reveal b05 = punch-in + glow naik; sesudah itu banner boleh
tetap tapi turunkan emissive 1,2→0,55 agar tidak bersaing dengan wajah.
Gate baru: proyeksi bbox signage per beat + daftar "signage terlarang
terbaca sebelum t=X" (banner <14,25 dtk, price98 <47,9 dtk, $299 tag
<7,0 dtk) — sekarang ketiganya bocor (price98 & tag $299 juga sudah
terpasang sejak zona 1, hanya kebetulan sering di luar frame).

### P0-2. Oklusi nyata tidak terdaftar: kotak TV, crowd hijau, pilar struk
Gate anti-occlusion hanya memproyeksi `FG_OCCLUDERS` yang dideklarasikan
(shelf-edge/ceiling di tepi frame, maks 10,27% — angka yang tidak
berhubungan dengan yang menutupi layar). Tiga penutup terbesar justru
tidak terdaftar:
- **Kotak TV** (`TvBox`): bidang datar ±30–38% lebar × ±22% tinggi di
  kiri-bawah hampir sepanjang video, menutupi kaki/tangan Dan, label
  `85" 4K` terpotong tepi kiri di insert (t=8–9, 41–51 hanya "4K/MAX"
  terlihat). Tangan Dan tidak pernah menyentuhnya — kotak melayang di
  depan perutnya (posisi holder-relative tetap, pose `holdTv` hanya di
  flashback/montase; di zona 1/4 Dan pose receipt/point/idle tapi kotak
  tetap menempel di depannya).
- **Crowd hijau raksasa** di aisle (t≈30–36): satu kartu crowd
  (`spots [0.9,0,3.8]` dsb., tinggi 1,72 di z dekat kamera) berdiri
  membelakangi/menghadap kamera di tengah-bawah, lengan terangkat
  statis, menutupi ±20–25% frame dan jadi subjek terbesar di montase —
  persis bug "objek FG menutupi 70% frame" versi lebih kecil yang
  dilarang user. Crowd lain berupa kepala-kepala kecil melayang di
  kanan konter.
- **Pilar struk** (`receiptGrow`): struk printer tumbuh
  `ease(t,41.2,43.8)` jadi menara putih setinggi ±55% frame di depan
  wajah Maya & signage RETURNS, lalu **tidak pernah menyusut** —
  menutupi Maya di payoff (t=52–54), callback, dan frame akhir.
  Di strip payoff wajah Maya praktis hilang di balik struk.
**Resep:** daftarkan TvBox, crowd, struk-tumbuh, dan counter-display
sebagai occluder terukur (proyeksi bbox per frame, gate ≤15% gabungan,
0% di atas bbox wajah). Kotak: turunkan ke lantai di samping Dan
(kontak lantai + bayangan), atau pegang dua tangan hanya saat beat
holdTv; label ukuran jangan pernah terpotong (gate bbox label di dalam
frame saat anchor). Crowd: z ≤ 1,2 dan tinggi ≤1,1, atau hapus dari
aisle; reaksi crowd cukup swap ekspresi. Struk: tumbuh maks 0,9 unit,
lalu Maya merobek/menyerahkan (menyusut 44,5–45,5 dtk) sebelum payoff.

### P0-3. Tidak ada close-up, tidak ada OTS/turnaround — wajah bukan subjek
Framing "cu" (b01/b17, pos z=6,4) masih menampilkan banner+RETURNS+
konter+kotak; kepala Dan ±26% lebar, Maya ±17% dan terpotong konter
dari pinggang ke bawah **sepanjang 60 dtk** (Maya tidak pernah terlihat
kaki/tangan penuh; Dan juga tertutup kotak/konter). Pachinko CU wajah
±45% dan wajah menembus frame untuk energi. Di sini emosi harus dibaca
dari wajah selebar ±140–280 px di master 1080 — di ponsel ±35–70 px.
Tidak ada OTS, tidak ada turnaround (kartu selalu menghadap kamera,
`rotY` diklem ±0,38 rad), tidak ada reaksi CU pendengar.
**Resep:** tambah katalog shot nyata: CU Dan (kepala ≥40% lebar), CU
Maya, OTS Dan→Maya (bahu/kepala Dan blur di FG kiri, Maya tajam),
insert struk/tag full-frame 0,6–1,0 dtk. Minimal 1 CU reaksi per
re-hook (±0, 17, 27, 40, 48, 52 dtk). Maya sesekali keluar dari
belakang konter (montase aisle sudah begitu — pertahankan dan beri CU
di sana). Gate: lebar kepala pembicara ≥35% pada beat emosi/anchor.

### P0-4. Eyeline secara visual ke kamera, bukan ke lawan/target
Gate eyeline hanya mengecek tanda `pupil.x`/`turn` sama dengan tanda dx
ke target — lulus 3081/3081. Di layar kedua karakter menatap lurus ke
penonton hampir selalu: `turn = clamp(dx*0.42, ±0,85)` tapi yang
digambar hanya geser fitur wajah ±26 px di kartu 840 px, dan pupil
`dx/1.6` jenuh di ±1 untuk hampir semua target lalu digambar
`lookX = pupil.x*13` px — pergeseran ±13 px di mata r=26, tidak
terbaca di ukuran wajah saat ini. Beat sheet SCRIPT menuntut eyeline
berpindah di tengah baris (Maya→struk pada "forty-seventh", kotak pada
"bigger", kembali ke Dan pada "car"); data hanya punya **satu gaze per
beat**, jadi perpindahan itu tidak pernah terjadi. Menunjuk pun lemah:
lengan point tertutup konter/caption, ujung jari tidak mengarah ke
banner/tag yang disebut (banner di atas, lengan horizontal).
**Resep:** gaze jadi daftar keyframe per beat `{target, atWord}` dengan
saccade 4–6 frame tiba sebelum kata; pupil digambar ±0,45×radius mata
dan kepala kartu miring (skew/rotY visual) mengikuti turn; lengan point
diangkat ke arah target sebenarnya (sudut bahu dari vektor target,
bukan pose tetap 1,62 rad). Gate visual: render still anchor dan ukur
arah pupil terhadap target di koordinat layar, bukan tanda dx.

### P0-5. Caption di tengah badan, menimpa aksi & signage cerita
Anchor (540,1120) = 58,3% tinggi: kata caption duduk di atas torso/
konter/kotak dan menimpa `RETURN #47`, tangan, dan struk — tiga hal
yang sedang diceritakan. Pachinko caption di 83–87% (zona lantai
kosong). Di sini lantai bawah justru kosong ±25% frame (ubin) sementara
caption berebut ruang dengan subjek. Timing caption juga bukan
`caption-words.json`: `WORDS` diturunkan proporsional dari panjang kata
di data (VO_ENVELOPE kosong, komentar data mengaku placeholder), jadi
kata tampil meleset dari VO (mis. "ninety-nine." masih tampil di
flashback t=10; "Every" tampil ±18,0 sebelum baris Maya 18,38;
"Maya." ditahan sampai 59,9). Warna per pembicara ada, tapi kata
highlight tidak dibedakan dari kata biasa.
**Resep:** pindah anchor ke (540, 1620) ±84% dengan outline tetap;
lantai bawah yang kosong jadi zona caption (komposisi memang
menyediakan). Isi WORDS dari caption-words.json + VO_ENVELOPE dari stem;
highlight word diberi skala/warna aksen. Gate: selisih onset caption
vs kata VO ≤2 frame; bbox caption tidak beririsan bbox wajah/tangan/
insert aktif.

### P0-6. Payoff 98" tidak punya gambar payoff
Reveal terbesar (47,9–51,2) secara visual identik dengan beat
sebelumnya: framing medium sama, yang berubah hanya label di kotak
yang terpotong kiri ("8\" 4K") dan burst partikel di 51,6. Sign
`98" 4K / SALE $299` (price98) terpasang di x=4,4 — di luar frame di
semua shot payoff; TV dinding terbesar yang ditunjuk Dan tidak pernah
di-insert; banner SALE yang "bergeser" di script tidak ada. Burst
520+240 partikel dari printer struk tertutup pilar struk dan caption.
**Resep:** insert full-frame price-tag 98"/$299 (punch-zoom 0,8 dtk,
sunburst) pada "ninety-eight", lalu CU Maya gasp→luluh, lalu wide
kotak 98" utuh tidak terpotong dengan Dan di sampingnya untuk skala.
Burst dipindah ke kotak 98"/konter depan, bukan printer di belakang
pilar struk. Gate: bbox insert anchor ≥35% lebar frame & utuh di frame.

---

## P1 — Besar: jarak kelas vs pachinko

### P1-1. Kamera: 4 shot, meluncur terus, framing nyaris sama
21 beat tapi hanya 3 cut match-on-action + 1 snap tak disengaja di
57,23 (travel b16→b17 terkompresi ±0,05 dtk karena holdCap =
arrive berikutnya −0,05; pola yang sama membuat beberapa perpindahan
jadi whip pendek). Sisanya kamera smootherstep meluncur antar posisi
yang mirip: 15/21 medium, delta posisi antar-beat kebanyakan
0,2–1,0 unit di z 6,4–8,6, sudut selalu frontal setinggi 2,2–2,9.
Tidak ada tracking samping, high/low angle, whip-pan, punch-zoom,
reframing per pembicara. Tempo terasa lambat bukan karena kamera diam,
tapi karena **gambar yang sama** digeser pelan — keluhan user di v4
("framing antar shot terlalu mirip, kamera jenuh") terulang persis.
Montase eskalasi (28–37) yang seharusnya cut tiap ukuran justru
pull-back pelan: karakter mengecil saat kotak membesar, counter #8→#46
kecil di tepi kanan terpotong, label ukuran di kotak bawah-kiri.
**Resep:** shot list 30–36 shot/60 dtk diturunkan dari beat: cut pada
batas frasa/aksi, bukan luncur; tiap beat dialog = 1 shot pembicara/
two-shot + 1 reaksi/insert. Montase: hard cut tiap ukuran dengan
framing **tetap** (kotak membesar memenuhi frame, counter insert
bergantian), Maya reaksi CU makin lelah tiap cut. Batasi travel kamera
dalam shot ≤0,35 dtk atau jadikan cut; gate: jumlah shot ≥28, maks
4 dtk tanpa beat visual baru, delta framing antar shot berurutan
terukur (skala subjek berubah ≥25% atau sudut ≥15°).

### P1-2. Akting: pose statis per beat, siku tidak terlihat, tanpa antisipasi
`armsFor` mengembalikan pose tetap per beat + wobble sinus ±0,06 rad +
idle-breathing; tidak ada transisi antar pose (pose berganti seketika
di batas beat), tidak ada antisipasi/overshoot/settle, tidak ada
squash-bounce badan per beat (bob hanya saat jalan, squash hanya
walkAmt). Pose `present` = dua lengan horizontal simetris (T-pose
lembut, strip 24–28), `shrug` mirip present, `point` satu lengan
horizontal. Siku memang bervariasi secara data (gate std ≥0,20 rad)
tapi di layar siku tertutup konter/kotak/caption di mayoritas beat —
user tidak bisa melihat perbaikan siku yang sudah dikerjakan. Tangan
sering terpotong tepi frame (Dan kiri) atau hilang di balik konter.
Jalan: travel hanya di lead-in ≤0,38 dtk dengan walkAmt kecil;
karakter praktis tidak pernah berjalan terlihat (hook mulai sudah di
tanda lantai, akhir Dan meluncur keluar kiri terpotong di 59,5).
**Resep:** pose jadi keyframe dengan easing overshoot (anticipation
3–4 frame, overshoot 10–15%, settle) dan lag bahu→siku→pergelangan
2–4 frame antar segmen (bukan sinus bebas); naikkan subjek di atas
konter (konter lebih rendah / kamera lebih tinggi / karakter di depan
konter untuk beat akting) agar siku-tangan terbaca; beri 2–3 aksi
badan penuh (angkat kotak dua tangan dengan beban: lutut menekuk,
siku turun; Maya menggeser TV; Dan mendorong troli). Gate visual:
still per beat, siku & kedua tangan di dalam frame dan tidak tertutup
konter/caption pada beat akting.

### P1-3. Ekspresi: library ada, transisi & keterbacaan tidak
22 ekspresi terdaftar, tapi ekspresi berganti seketika per beat dan
ditahan 2–4 dtk; mulut flap menimpa mulut ekspresi (by design) sehingga
yang tersisa mata+alis kecil. Maya `defeated/zombie/halfLid` = mata
tertutup/separuh berdetik-detik (t=41–44 mata tertutup sepanjang
insert; t=57–59 tertutup lagi) terbaca mengantuk/mati, bukan pasrah.
Dan `patient/deadpan` nyaris identik di semua beat. Blink cycle
71–113 frame (2,4–3,8 dtk) wajar, tapi di wajah sekecil ini blink +
halfLid tidak terbedakan. Tidak ada viseme: mulut = elips flap sinus
terkuantisasi 5 tingkat (`Math.round(...*5)/5`, fase bebas dari fonem),
VO_ENVELOPE kosong jadi flap tidak mengikuti energi suara; mulut
pendengar netral benar, tapi pendengar juga tidak bereaksi di tengah
baris (reaksi hanya ganti ekspresi di beat berikutnya).
**Resep:** ekspresi bertransisi 6–10 frame dengan overshoot alis;
reaksi pendengar di kata anchor (bukan beat berikutnya); viseme
minimal 4 bentuk (tertutup/BMP, lebar/EE, bulat/OO, terbuka/A) dari
timing kata + envelope VO asli; `defeated` jangan mata tertutup penuh
>0,5 dtk. Naikkan ukuran wajah (P0-3) dulu — tanpa itu semua ini tak
terbaca.

### P1-4. Set: densitas ada di data, kosong di frame
CounterSet memasang rak, TV wall, pintu manajer, stanchion, crowd —
tapi framing frontal sempit membuat rak/TV wall/price sign selalu
terpotong di tepi ("LICY", "85\" SAL", "K 99"), tengah frame adalah
dinding datar + tumpukan signage segaris vertikal (banner→RETURNS→
konter→counter display) dan lantai ubin kosong ±25–35% bawah.
Signage redundan: banner, policy board, register, counter display,
struk semuanya mengulang info sama; yang bercerita (price tag $299,
label ukuran, SALE) justru kecil/terpotong/di luar frame. RETURNS
emissive 1,25 + halo membuat sub "service desk" blown tak terbaca.
Flashback tidak mengubah set (rak/kotak sama, Dan/Maya pakaian & usia
sama, counter #1) selain grade cokelat + overlay "YEARS AGO…" yang
**menimpa teks banner** (t=10–27, dua teks bertabrakan di zona atas).
Aisle: dinding TV rata, rak miring di tepi, lantai grid besar kosong,
tidak ada lorong konvergen/produk berulang yang terbaca.
**Resep:** komposisi ulang per shot: signage cerita masuk frame utuh
saat anchor-nya, signage lain turunkan emissive/blur; lantai bawah
diisi FG bermakna (troli, antrean di sisi, kotak bertumpuk) atau
dipotong framing; flashback bedakan kostum/rambut Dan-Maya + set
lebih kosong + TV CRT kecil; "YEARS AGO…" pindah ke zona aman atau
jadikan signage in-world (kalender). Densitas diukur di frame hasil
render (bidang kosong ≤⅓), bukan jumlah objek di scene.

### P1-5. Lighting/shadow: gelap, vignette memakan frame, rim tak terbaca
Value 124 vs pachinko 176; 21,4% piksel nyaris hitam; vignette CSS
0,4 + Post vignette 0,32 + grade gelap bertumpuk. Panel plafon putih
blown di atas frame, shaft kerucut terlihat sebagai kabut, tapi wajah
tidak dapat key yang memodelkan: kartu karakter di-shade datar
(gradasi radial tetap), rim band shader tipis (offset UV 0,0055)
tidak terbaca di ukuran ini dan warnanya sama untuk kedua karakter
(bukan identitas per karakter). Contact shadow ada tapi tertutup
konter/kotak; shadow arah directional praktis tak terlihat di lantai
karena subjek di belakang konter. Dua suhu warna lemah: interior
cokelat-abu, flashback oranye-cokelat, aisle abu-biru — saturasi
non-flashback ±100.
**Resep:** naikkan exposure/grade sampai value mean ≥155 dan piksel
gelap ≤8%; satu vignette saja ≤0,18; panel plafon turunkan ke
toneMapped lembut; rim per karakter (Dan emas, Maya cyan) dengan band
lebih lebar dan glow cap interior tetap 0,12; tambah bounce lantai
(refleksi kartu alpha 0,12) agar konter/aisle terasa glossy seperti
pachinko. Ukur value/saturasi per zona di gate render, bukan hanya
konstanta LIGHTING.

### P1-6. Partikel: debu indoor seperti salju, payoff tertutup
650 dust + 120 bokeh + 300 sparkle per zona dengan alpha sampai 0,95
dan twinkle sinus: di interior toko terbaca salju/kotoran melayang,
terutama di aisle gelap dan flashback. Bokeh FG (z 3,5–8, ukuran
sampai 0,46) sesekali jadi bercak besar tak beralasan. Sparkle lantai
tidak terbaca sebagai refleksi. Burst payoff (P0-6) tertutup struk.
Tidak ada partikel diegetik cerita: struk beterbangan, stempel debu,
beep visual kasir, confetti hanya di payoff.
**Resep:** dust alpha ≤0,35 dan hanya di shaft cahaya; bokeh hanya
saat CU; tambah partikel cerita per beat (stempel, struk flutter saat
refund, kilau price-tag saat reveal). Gate: partikel terukur di still
(tidak menutupi wajah), bukan hanya jumlah per layer ≥1000.

### P1-7. DOF/fokus: blur kartu utuh, bukan optik
Blur diterapkan sebagai `c.filter=blur()` pada seluruh tekstur kartu
termasuk outline — karakter non-fokus terlihat seperti stiker buram,
bukan DOF; latar signage/TV wall tidak pernah blur. `amount` biner
(0/1 dari spread dioptri ≥0,012) tanpa pull bertahap 16 frame yang
dijanjikan konstanta FOCUS_PULL_FRAMES (tidak dipakai di poseAt).
Di insert t=41–44 Maya blur + mata tertutup + tertutup struk:
tiga lapis keterbacaan hilang sekaligus.
**Resep:** DOF sungguhan di post (depth-based) atau blur hanya latar;
pull 12–16 frame tiba sebelum anchor; jangan blur pembicara/pendengar
yang sedang bereaksi. Gate: fokus hanya beda kedalaman (sudah benar
secara data) + still anchor membuktikan subjek anchor tajam.

### P1-8. Transisi & kontinuitas
3 cut match-on-action benar secara data, tapi secara visual: cut ke
flashback (10,13) subjek di posisi sama persis (match terlalu sempurna
= terasa glitch grade), cut ke aisle (27,93) Dan/Maya teleport ke
posisi baru dengan crowd hijau muncul, cut kembali (37,03) manajer
tiba-tiba di konter. Manajer masuk aisle di latar kecil (t=33–36,
kepala di antara TV wall), pose handsUp tidak terbaca, lalu di konter
membaca binder policy yang menutupi badannya dan berjalan keluar
sambil tetap menghadap kamera. Counter display melompat #7→#8→#19→
#31→#40 tanpa insert yang membuatnya terbaca sebagai lelucon hitungan.
TV box berubah ukuran seketika antar beat (32→43→55…) tanpa aksi
angkat/letakkan yang menandai pergantian, kecuali label.
**Resep:** cut di tengah aksi yang terlihat (kotak diletakkan, stempel
turun, langkah) dengan arah gerak konsisten; manajer diberi shot
masuk sendiri (medium, tangan stop terbaca) sebelum reaksi; counter
insert 0,5 dtk tiap lompatan besar; pergantian kotak selalu diawali
aksi angkat/geser.

---

## P2 — Pelengkap / polish

- **Turnaround/OTS/viseme**: belum ada sama sekali (dicatat BENCHMARK);
  kartu selalu frontal. Minimal OTS + viseme 4 bentuk (P0-3/P1-3)
  sebelum turnaround penuh (profil 3/4 dengan hidung/rambut sisi).
- **Karakter**: Dan topi+janggut terbaca, Maya name tag "MAYA" tidak
  pernah terbaca di ukuran ini; manajer kacamata+botak terbaca tapi
  kecil. Proporsi kepala ±30% tinggi kartu — naikkan ke ±38–42% agar
  CU bekerja. Crowd memakai kartu yang sama dengan lengan statis.
- **Teks kecil**: sub-signage ("our promise since 1998", "service
  desk", register "REFUND $299.00") di bawah ambang baca ponsel;
  perbesar atau hapus. Font signage sama semua — hierarki tipografi
  datar.
- **Lantai/refleksi**: ubin grid besar tanpa refleksi subjek/signage;
  tambah refleksi alpha + streak neon per sumber.
- **Hook frame 0**: komposisi sudah "jadi" tanpa gerak masuk; pachinko
  paradoks ≤1 dtk. Beri Dan masuk frame mendorong troli kotak 85"
  (match-on-action ke tanda lantai) atau punch-in cepat ke #47.
- **Frame akhir/loop**: Dan keluar kiri terpotong, Maya mata tertutup,
  pilar struk + kotak 98" terpotong — loop echo ke hook tidak terbaca
  karena hook dan akhir sama-sama berantakan oklusi. Samakan komposisi
  bersih hook↔akhir setelah P0-2 beres.
- **Encode**: 9,44 Mbps di bawah target ≥16; grain/debu partikel
  memakan bitrate — kurangi dust (P1-6) membantu dua hal sekaligus.
- **Nama cast di kode** (`hank/clerk`, komentar "clerk Dana") vs naskah
  Dan/Maya: membingungkan agent berikutnya; samakan nama atau beri
  peta nama di kepala data (sudah ada sebagian, lengkapi).

## Yang sudah benar — jangan mundur
Beat sheet tunggal sebagai sumber kebenaran, velocity dialog 0,
caption 1 kata statis (posisinya yang salah, bukan konsepnya),
counter/TV escalation sebagai data, signage canvas auto-fit,
3-segmen lengan + lag di data, contact shadow 2 lapis, satu lighting
truth per zona, cut match-on-action terdaftar, gate interaksi 25 cek.
Masalahnya gate mengukur data, bukan gambar: **tambah gate visual**
(still anchor per beat + proyeksi bbox wajah/tangan/signage/occluder
di koordinat layar + value/saturasi/bidang kosong per zona) sebelum
render penuh berikutnya.

## Urutan perbaikan yang disarankan
1. P0-2 oklusi (kotak/crowd/struk) + P0-5 caption turun + P0-1 banner
   bocor — tiga ini mengubah keterbacaan tanpa shot baru.
2. P0-3/P1-1 shot list baru (CU/OTS/insert, 30+ shot, montase cut).
3. P0-4 eyeline keyframe + P1-2 akting overshoot + P1-3 reaksi/viseme.
4. P0-6 payoff insert + P1-5 grade value ≥155 + P1-6 partikel cerita.
5. Gate visual still-anchor; render still dulu, baru render penuh.
