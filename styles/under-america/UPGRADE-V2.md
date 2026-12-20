# UPGRADE V2 — Under America

Dokumen upgrade dari v1 (episode 1 "The Invisible River Under Your Street",
60,8 dtk) ke standar v2. Sumber: audit penuh 2026-12-20 (frame tiap 2 dtk,
frame-diff 1823 pasangan frame, luma, loudnorm, energi audio, transkrip vs
naskah, cek fakta EPA) + referensi visual Threads yang dipilih user.
Bible yang berlaku sehari-hari adalah `STYLE.md` (sudah v2); dokumen ini
mencatat **kenapa** standarnya berubah dan angka pastinya, termasuk **48
temuan terukur** riset 2026-12-20 (Visual 6, Kamera 5, Animasi 5, Infografis
5, Subtitle 4, Audio 6, Narasi 5, Fakta 4, Encode/Platform 4, Pipeline 4)
di bagian "48 temuan terukur" di bawah. Gate penegaknya:
`core/gates/gate_v2.py` (dijalankan pada MP4 final; `--strict` untuk sign-off
upload). Voice terkunci tidak berubah: Kokoro-82M lokal, `am_michael`.

## Temuan audit v1

Angka dasar v1: 1080×1920, 30fps, 1824 frame, 60,80 dtk, −14,02 LUFS,
TP −2,14 dBTP, LRA 2,6 LU, bitrate 5,86 Mbps. Gerakan tengah video sehat
(frame-diff 3,4–6,7), tetapi:

### FATAL
1. **Suara robotik, salah dengar di titik penting.** Piper datar; transkrip
   mesin: "But rain"→"Put rain", "drain at your curb"→"drain of your curb",
   CTA "Tell me your city"→"See your city". WER total 3,03% lolos gate lama,
   tetapi kesalahannya semantik di payoff+CTA.
2. **Sepertiga bawah frame kosong.** Bottom-40% luma 40–66 (payoff 40–46 dtk
   ~41, near-black 22%). Subjek hidup di pita tengah; frame berat di bawah.
3. **5 detik terakhir beku.** 55–60 dtk frame-diff mean 0,14, 97% near-static.
   End card statis membunuh loop dan retensi.

### MAJOR
4. **Hook teks + subtitle mengulang kalimat sama** 0–5 dtk (frame-diff 0,99,
   terlambat selain akhir); dua blok teks besar menutup scene.
5. **Label tertutup/terpotong:** SEWER tertutup plate subtitle (0–16 dtk),
   STORM terpotong tepi kanan (~8–12 dtk), ghost label transparan ~28 dtk,
   "TREATMENT PLANT"/"MAPLE CREEK" terpotong tepi.
6. **Loop tidak mulus secara isi:** first-vs-last mean abs diff 16,89; kamera
   kembali, isi frame tidak (teks hook vs "ONLY RAIN", posisi aktor beda).
7. **Manusia kaku/tidak terbaca:** figur blok tanpa aksi berarti; anak
   mancing tidak terbaca sedang mancing.
8. **Audio datar:** LRA 2,6 LU, RMS per 5 dtk hanya −15,7…−18,3 dB; stem
   musik/ambience/foley tidak membentuk arc, tidak ada hening sebelum payoff.
9. **Pace lambat:** ±132 kata/60,8 dtk ≈ 130 wpm; hook baru selesai ~12 dtk.

### MINOR
10. Awan/burung goresan, pohon lollipop low-poly, bayangan palsu — konsisten
    tapi belum memanjakan mata.
11. Subtitle chunk memotong frasa canggung ("exits. Toilet and sink",
    "drain, because that drain"), highlight kata kadang acak.
12. Fakta inti benar (EPA: stormwater umumnya tanpa treatment langsung ke
    water body; combined sewer ±40 jt orang/772 komunitas) tetapi "in most
    American towns" + "nearest creek" menyederhanakan berlebihan.
13. CTA "I'll map what's under it next" menjanjikan riset per kota yang berat
    ditepati tanpa template data kota.
14. Bitrate master 5,86 Mbps rendah untuk 1080×1920; gradasi tanah rawan
    banding setelah kompresi platform.

Yang sudah kuat dan dipertahankan: format & loudness, gerakan tengah video,
subtitle kontras tinggi, dua pipa berlabel sebagai ide visual, struktur naskah
(hook → kontras → payoff personal → kalimat memori → CTA seri).

## Referensi visual (Threads, pilihan user)

- **Satu aksen, satu fokus per frame** — mata langsung tahu harus melihat apa;
  sisanya pendukung yang tenang.
- **Pastel bersih** — palet terang lembut, permukaan rapi, tidak ada area
  cokelat gelap besar yang mati.
- **Infografis hidup** — label, panah, angka, dan jalur adalah bagian dari
  scene yang bergerak, bukan tempelan statis.
- **Subtitle kapsul kata kunci** — kapsul ringkas, kata kunci ter-highlight,
  tidak menutup subjek/label.
- **Kamera menjelaskan** — gerakan kamera adalah kalimat penjelasnya:
  mendekat = "lihat ini", mengikuti aliran = "ke sini perginya", menarik
  mundur = "dan ini gambaran besarnya".

## Standar v2 (wajib; angka = ambang gate)

### Komposisi & warna
- **Permukaan di 55–65% tinggi frame.** Tanah/strata di bawahnya lebih tipis,
  terang, dan berdetail (tekstur, batu, akar, pipa berlabel) — tidak ada
  sepertiga frame yang kosong. Gate: bottom-40% luma median ≥75, p25 ≥65
  (sampel tiap 2 dtk). v1: median 58,5.
- **Satu aksen warna per beat** (mis. biru air) di atas pastel bersih;
  aksen kedua hanya untuk kontras yang memang diceritakan (sewer vs storm),
  dan itu pun satu pasang tetap sepanjang episode.
- **Satu fokus per frame:** subjek kecil yang diikuti (tetes/koin/sinyal)
  selalu yang paling kontras/bergerak; elemen lain tidak bersaing.
- Detail permukaan memanjakan mata: tekstur prosedural tetap, tetapi bentuk
  sederhana harus rapi (awan/burung/pohon distilisasi konsisten, bukan
  goresan asal); bayangan kontak koheren satu arah cahaya per shot.

### Infografis hidup & label
- Label/panah/angka menempel pada objeknya, ikut bergerak bersama kamera,
  muncul dengan animasi singkat (draw-in/pop) saat pertama disebut narasi,
  lalu tenang — tidak berkedip, tidak ghost transparan setengah jalan.
- **Safe-box teks (item 24/42):** semua teks/label/angka hero di kotak kerja
  gabungan Shorts+Reels **x80–900, y300–1240** (hook y300–450, kapsul
  subtitle dasar ≤y1240, band caption y1000–1240); tanah boleh mengisi bawah
  frame, tulisan tidak. Tidak pernah tertutup subtitle/UI platform (rel kanan
  Reels x920–1020, y1130–1870 dihindari). Gate: `--text-boxes` JSON dari
  layout (`text.safe_zone`/`text.contrast`) + still tiap ~5 dtk (`--labels-ok`).
- Maksimal dua label besar aktif bersamaan; label lama memudar penuh atau
  mengecil jadi penanda, bukan tertinggal setengah transparan.

### Subtitle kapsul kata kunci
- Kapsul ringkas (pill) di band y1000–1240, chunk **frasa 3–6 kata** di batas
  klausa (item 22), ≤25 karakter/baris, **CPS ≤20 (target ≤17)**,
  ≥0,25 dtk/kata, tinggi baris 75–86 px, plate 70–80% opak, kontras ≥4,5:1.
  Gate: `--srt` (`subtitle.chunk/cps/timing`); SRT yang sama diunggah.
- **Satu kata kunci ter-highlight per kapsul** — kata yang sedang
  "dijelaskan" scene (benda/angka/kontras), bukan acak.
- Hook teks frame pertama **3–5 kata saja** dan tidak mengulang subtitle;
  chunk subtitle pertama boleh ditahan sampai hook teks pergi (±1,5 dtk).
  Tidak ada dua blok teks besar bersamaan menutup scene.

### Kamera menjelaskan
- Setiap gerakan kamera punya maksud naratif yang bisa disebut satu kalimat
  (mendekat/mengikuti/menarik mundur/mengintip ke bawah). Kamera tidak diam
  >2 dtk tanpa gerakan subjek yang jelas; tidak ada pan dekoratif.
- Beat visual baru minimal tiap ~5 dtk (key kamera/scene), subjek tidak
  pernah hilang dari frame saat disebut narasi.

### Akhir bergerak + loop isi
- **Gerakan berlanjut sampai frame terakhir:** hujan/aliran/aktor tetap hidup
  selama CTA; kamera bergerak pulang sambil CTA diucapkan. Tidak ada end
  card statis. Gate: frame-diff 5 dtk terakhir mean ≥1,2 (sampel 10 fps),
  near-static ≤40%. v1: 0,59 / 76%.
- **Loop isi, bukan cuma loop kamera:** fase semua aktor (mobil, orang,
  hewan, partikel, air) terkunci agar frame terakhir = frame pertama;
  teks hook/CTA crossfade terencana ke keadaan awal. Gate: first-vs-last
  mean abs diff ≤8 dan ≥88% piksel mirip (≤10 luma). v1: 16,89 / 79,8%.

### Manusia: terbaca atau dihilangkan
- Manusia hanya muncul bila pose/aksinya terbaca dalam <1 dtk dari still
  (joran melengkung + ikan melompat dekat, menyapu dengan sapu menyentuh
  tanah, dsb) dan ada animasi aksi, bukan figur blok diam.
- Bila tidak bisa terbaca dengan budget scene, **hilangkan manusia** —
  fokus benda/infrastruktur lebih kuat daripada figur kaku.

### Audio: dinamika + hening sebelum payoff
- Voice terkunci **Kokoro-82M `am_michael`** (Apache 2.0), satu narator seri.
- **Dinamika per fase:** musik/ambience/foley membentuk arc (permukaan
  terang → bawah tanah tegang → payoff lega), ducking terasa di bawah suara.
  Gate: LRA ≥4 LU, **target 5–8 LU** (item 28/30; v1: 2,6), integrated
  −14±1 LUFS, TP ≤−1 dBTP (margin encode −1,5), loudnorm **2-pass linear**
  (item 31), ducking offline attack 100–150 ms/release 300–500 ms/4–6 dB,
  bed 14–18 dB di bawah suara. Gate tambahan: `audio.dead_air`, `audio.wer`
  ≤2% (verbatim per kalimat tetap wajib).
- **Hening 0,3 dtk sebelum kalimat memori/payoff** — musik+ambience turun
  nyaris nol, lalu kalimat memori masuk bersih. Momen diam ini disengaja
  dan ditandai di naskah/timing, bukan jeda antar kalimat yang panjang.
- **Verbatim payoff & CTA:** transkrip STT master wajib memuat kalimat
  payoff dan CTA persis kata-per-kata (gate per kalimat kunci, bukan WER
  total). Salah dengar semantik di titik mana pun yang disebut = retake
  baris itu, bukan lolos karena WER kecil.

### Pace & naskah
- **150–170 wpm** keseluruhan, target isi **160–175 wpm** (item 34; gate
  150–170 dari naskah+durasi; v1 ≈130), jeda bermakna 0,15–0,35 dtk, tidak
  ada jeda >0,7 dtk kecuali hening terencana. Perubahan visual terasa tiap
  1,5–2,5 dtk (gate `visual.frame_diff`).
- **Durasi uji default 32–45 dtk** (item 35); 55–65 dtk hanya bila payoff
  memang butuh dan tiap 5 dtk setelah detik 35 dibuktikan menambah payoff
  (gate `format.duration` MANUAL 45–65 dtk). Hook selesai ≤3 dtk, payoff
  personal sebelum 45 dtk (proporsional pada durasi pendek), kalimat memori +
  CTA di 10 dtk terakhir sambil kamera pulang.
- Naskah ±85–120 kata untuk 32–45 dtk, ±140–170 kata untuk 55–65 dtk.

### Fakta berkualifikasi
- Klaim umum wajib berkualifikasi di naskah, bukan hanya deskripsi:
  "in most towns with separate pipes", tujuan air disebut generik yang benar
  ("straight to a creek, river, or lake — untreated") kecuali episode memang
  tentang satu kota. Sumber (EPA dsb) dicantumkan di deskripsi/pin.
- Pisahkan fakta vs dramatisasi di paket episode; janji CTA harus bisa
  ditepati dengan template yang ada — lunakkan janji bila belum ada
  (mis. "tell me your city" tanpa janji peta per kota, sampai template siap).

### Encode master
- 1080×1920, 30fps CFR, H.264 High, yuv420p, **BT.709 limited ditandai
  eksplisit**, GOP 15, B-frame 2, AAC-LC 48 kHz 192–256 kbps, faststart
  (item 41/44); **bitrate ≥8 Mbps, target 10–14, uji A/B 12 vs 16 Mbps**
  agar gradasi pastel/tanah tidak banding setelah kompresi platform.
  Gate: `encode.master` + `encode.platform`. v1: 5,86 Mbps.

## 48 temuan terukur (riset 2026-12-20)

Sumber lengkap: `upgrade-v2-research.md` + `upgrade-v2-findings-40.md` (riset 2026-12-20); URL sumber per item di bawah. Klaim retention bersifat asosiasi observasional, bukan kausal — dipakai sebagai hipotesis A/B dan diukur ulang dari kurva retention episode sendiri. Konteks terkunci: 1080×1920, 30fps, Three.js+Remotion deterministik `f(frame)`, SwiftShader CPU, shard ±40, Kokoro `am_michael`. Tiap item: parameter terukur → gate penegaknya (otomatis di `gate_v2.py` bila feasible, selebihnya cek still/benchmark/checklist paket episode).


### A. VISUAL (1–6)

1. Bloom selektif threshold HDR resolusi turun, bukan darken-materials. emitter luminansi >1 + threshold ~1 = selektif 1 pass; darken-materials render scene 2× (18,8→38,5ms GPU, hukum sama CPU).
   - Parameter: bloom 540×960 (¼ piksel), strength 0,35–0,7, radius 0,4–0,7, threshold 0,9–1,0; threshold <0,6 = kabut seluruh scene.
   - Terapkan: RenderPass→UnrealBloomPass(540×960)→grade gabungan→OutputPass; hanya air/jendela/lampu `emissiveIntensity 1,2–2,0`, permukaan lain <1.
   - Gate: benchmark 90 frame shard: bloom menambah ≤25% detik/frame vs tanpa; still hook tidak wash-out pastel.
   - Sumber: https://www.3d-asset.com/guides/threejs-selective-bloom-glowing-windows/
2. Grade satu pass gabungan + dither, bukan 5 ShaderPass berantai. 1 pass fullscreen = 2,07 jt piksel; 5 pass = ±10 jt invokasi fragmen sebelum scene.
   - Parameter: gabung exposure/WB linear→split-tone tipis→saturasi aksen→vignette→dither 8-bit dalam 1 shader; grain hanya hash(frame,piksel) sangat tipis atau dither saja.
   - Terapkan: shader kustom deterministik, uniform dari frame; grade hanya lapisan 3D, bukan teks Remotion.
   - Gate: hitung pass ≤3 total (scene+bloom+grade/output); gradien pastel tanpa banding di still 100%.
   - Sumber: https://www.mysimulator.uk/content/tutorials/post-processing-threejs.html dan https://gamecrew.ai/techniques/three/night-color-grading-film-grain
3. Tone mapping Neutral/AgX diuji lawan ACES, bukan default ACES. ACES kontras filmik tapi geser hue jenuh (merah→oranye); Neutral jaga warna dasar; AgX untuk emissive/bloom berat.
   - Parameter: A/B 3 frame hero (hook/tengah/reveal) × 3 operator; tekstur albedo `SRGBColorSpace`, OutputPass terakhir sekali.
   - Terapkan: kunci 1 operator per seri di config; aksen biru air harus identik antar-episode (sample piksel).
   - Gate: Δ warna aksen antar-episode kecil (catat hex sampel); tidak ada double tone-map (cek urutan pass).
   - Sumber: https://threejsresources.com/guides/color-management
4. Material/tekstur prosedural baked 512, anti triplanar per-fragmen. triplanar = 3 proyeksi sampel/tekstur, pilihan terakhir; tanah datar cukup UV planar 2 skala noise.
   - Parameter: DataTexture 512×512 (maks 1024 tanah hero): albedo bercak+roughnessMap+bump dari height, seed tetap; terrain segmen 96×96, bukan 512×512.
   - Terapkan: bake sekali per shard di init (canvas/noise seeded), vertex-colors strata, flatShading selektif batu, roughness basah<kering.
   - Gate: tidak ada `Math.random()` jalur render (grep); tekstur identik hash antar-shard.
   - Sumber: https://threejs-skills.com/skills/threejs-procedural-materials.html
5. Rig cahaya key+rim+fill, shadow frustum ketat 1024, contact shadow palsu. back/rim light melakukan sebagian besar pemisahan siluet; SSAO/SSR mahal+artefak, ganti baked AO.
   - Parameter: shadow map 1024 default (2048 hanya bila bayangan subjek), frustum seketat area aksi, hemisphere sangat rendah, rim point/spot tanpa shadow.
   - Terapkan: castShadow hanya hero/manusia/pohon besar; blob gradient di kaki/benda; AO gradien pertemuan dinding-tanah.
   - Gate: 1 arah cahaya koheren/shot (still); benchmark shadow on/off tercatat; bottom-40% luma median ≥75 (gate v2).
   - Sumber: https://mkscreatives.com/tutorials/threejs-cinematic-website-intro/ dan https://www.nassar-apps.com/articles/post-processing-pipelines-bloom-dof-ssao-ssr
6. FogExp2 tipis + kerucut cahaya aditif + debu, bukan volumetrik raymarch. raymarch = banyak langkah/piksel; kartu aditif inti+halo biayanya mendekati nol.
   - Parameter: FogExp2 densitas tipis menyatu pastel; cone aditif `depthWrite:false` maks 6–12, alpha falloff sumbu+tepi; debu instanced di cone.
   - Terapkan: fog sembunyikan tepi dunia saat pull-back; glow-card sprite radial bila episode tanpa bloom (jangan dua-duanya kuat).
   - Gate: tidak ada pass volumetrik; still pull-back tepi dunia tidak terlihat, label tetap kontras ≥4,5:1.
   - Sumber: https://www.masterallarts.com/learn/threejs-from-zero/s4-05-volumetric-fog/ dan https://mkscreatives.com/tutorials/threejs-cinematic-website-intro/

### B. KAMERA (7–11)

7. FOV/lensa: 50–85mm ekuivalen subjek, 24–35mm reveal lingkungan. focal panjang memampatkan/menyanjung label; lebar melebihkan kedalaman; jangan ubah focal tengah shot kecuali dolly-zoom disengaja maks 1×.
   - Parameter: kunci FOV vertikal per beat di storyboard; uji framing terhadap safe-box, bukan estetika saja.
   - Terapkan: `camera.fov=f(frame)` hanya transisi beat terencana; permukaan di 55–65% tinggi frame (gate v2).
   - Gate: still tiap beat: subjek+label dalam x80–900/y300–1240; tidak ada distorsi label tepi.
   - Sumber: https://app.paraplex.ai/skills/camera-language
8. Dolly fisik melengkung, bukan zoom digital. dolly ubah parallax fg/bg, zoom hanya focal dari posisi tetap; jalur melengkung drift 5–10% perjalanan utama terasa tidak mekanis.
   - Parameter: drift lateral/vertikal 5–10%; punch-in aksen 8–12% hanya pattern-interrupt hook 0,3–0,8 dtk.
   - Terapkan: posisi kamera spline `f(frame)` ease-in-out; zoom hanya punch singkat.
   - Gate: parallax fg vs bg terukur beda laju di klip uji; kamera tidak diam >2 dtk tanpa gerak subjek.
   - Sumber: http://yiha.ai/blogs/video-camera-focus-techniques-for-cinematic-ai-video-shots dan https://app.paraplex.ai/skills/camera-language
9. Tiga bidang kedalaman selalu (obat tanah kosong). fg/subjek/bg beda laju = isyarat kedalaman utama layar datar.
   - Parameter: fg bawah frame terpotong (pipa/akar/batu/rumput siluet gelap), subjek tengah, latar berkabut; informasi tidak di bawah y1240.
   - Terapkan: properti instanced fg besar-gelap, bg kecil-fog; leading lines retakan/pipa/aliran ke subjek.
   - Gate: bottom-40% luma median ≥75, p25 ≥65; still bawah frame berisi dunia, bukan tulisan.
   - Sumber: https://app.paraplex.ai/skills/camera-language
10. Fake DOF / rack focus, BokehPass bukan default. DOF asli butuh depth+blur multi-pass mahal CPU; fake backdrop-blur tak terbedakan dalam gerak, biaya sepersekian.
   - Parameter: label non-fokus turun opacity ke 35%, kontras/saturasi objek luar fokus turun, fg pra-blur opacity naik; DOF asli hanya shot hero ½ resolusi bila benchmark lolos.
   - Terapkan: `focus(frame)` animasi parameter material/opacity, tanpa pass baru.
   - Gate: rack-focus terbaca di klip bisu; tidak ada pop on/off pass; benchmark tidak naik >5%.
   - Sumber: https://www.nassar-apps.com/articles/post-processing-pipelines-bloom-dof-ssao-ssr dan https://bakery3.com/articles/three-js-depth-of-field/
11. Occlusion wipe + scale dive sebagai transisi hemat. fg lewat dekat kamera menutupi frame 4–8 frame sembunyikan cut; scale dive aspal→tanah→pipa jelaskan "di bawah" 1 gerakan.
   - Parameter: wipe 4–8 frame; FOV menyempit sedikit saat dive; momentum arah warisan antar-beat, kecepatan tidak reset nol di cut.
   - Terapkan: tiang/pipa fg terjadwal per beat; spline kamera tembus permukaan dengan clipping terencana.
   - Gate: tidak ada frame hitam/pop di transisi (frame-diff spike terjelaskan); beat baru tiap ±1,5–2,5 dtk perubahan terasa.
   - Sumber: https://www.linkedin.com/pulse/intersection-design-motion-professional-guide-graphics-gulled-hassan-xga9f

### C. ANIMASI (12–16)

12. Kurva easing baku per fungsi gerak. entrance ease-out overshoot, exit ease-in lebih cepat, pindah ease-in-out skala jarak.
   - Parameter: masuk 8–14 frame overshoot skala 1,06–1,10 settle 4–6 frame; keluar 6–10 frame; kecil ±150ms, layar penuh s.d. ±500ms.
   - Terapkan: pustaka easing murni `f(frame)` bersama Remotion+Three; larang tween wall-clock/rAF.
   - Gate: grep `Date.now|performance.now|Math.random` jalur render = 0; seek frame sama 2× hash identik.
   - Sumber: https://verified-skill.com/skills/2boysfromtown/2bft-video-editor/motion-graphics-for-video/versions/1.0.0 dan https://cameronsjo.github.io/field-guide/cheat-sheets/motion.pdf
13. Anticipation + follow-through + stagger. gerak lawan kecil sebelum aksi besar; elemen pendukung berhenti setelah subjek; anak elemen berjeda.
   - Parameter: antisipasi 3–5 frame turun 1–2% skala; follow-through bayangan/label/aksen lag 2–5 frame; stagger ikon→label→garis→angka 2–4 frame.
   - Terapkan: offset fase eksplisit di timeline beat; tanah/beton lambat squash kecil, air/ikon snappy (berat).
   - Gate: klip beat hero: urutan gerak terbaca; tidak ada blok bergerak serentak.
   - Sumber: https://www.linkedin.com/pulse/intersection-design-motion-professional-guide-graphics-gulled-hassan-xga9f
14. Manusia idle berlapis atau dihilangkan. figur primitif hidup bila idle berfase; v1 manusia kaku/tidak terbaca <1 dtk.
   - Parameter: napas skala dada 1–1,5%, kepala tilt 1–2° lag, geser berat 1–2cm, siku lag bahu 2–3 frame, kedip 3–4 frame seeded, tatapan mendahului kepala 3–5 frame.
   - Terapkan: hanya transform node; pose asimetris, rim light pisahkan siluet; bila tak terbaca still <1 dtk → hapus manusia.
   - Gate: still test orang awam sebut aksi <1 dtk; frame-diff akhir tidak beku.
   - Sumber: https://verified-skill.com/skills/2boysfromtown/2bft-video-editor/motion-graphics-for-video/versions/1.0.0 (prinsip) + audit v1 di UPGRADE-V2.md
15. Satu gerak hero per beat, hierarki temporal. yang bergerak pertama = terpenting; semua bergerak = tak ada yang menjelaskan.
   - Parameter: elemen non-hero redup/desaturasi 10–20% atau berhenti; maks 1 hero + pendukung tenang.
   - Terapkan: tabel beat: hero, pendukung, yang diam; aksen warna tunggal mengikuti hero.
   - Gate: still tiap beat mata langsung ke fokus (uji 1 dtk); tidak ada 2 aksen bersaing.
   - Sumber: https://spacereact.github.io/knowledge/mograph-keywords.html
16. Partikel periodik wrap untuk loop + idle life dunia. loop mulus = state periodik, bukan trik kalimat; fase osilasi harus wrap durasi total.
   - Parameter: `phase=2π·((frame mod total)/total)·k`, k bulat; hujan/aliran/napas/kedip lampu semua periodik; crossfade state 12–18 frame bila perlu.
   - Terapkan: partikel instanced posisi `f(frame)` seeded; air offset tekstur `f(frame)`.
   - Gate: first-vs-last mean abs diff ≤8, ≥88% piksel mirip (gate v2); klip last1s+first1s tanpa lompatan.
   - Sumber: https://www.writepanda.ai/blog/how-to-create-youtube-shorts-viral/

### D. INFOGRAFIS (17–21)

17. Angka hero count-up tabular, berhenti tepat kata kunci. angka besar = karakter; count-up ease-out, digit tabular anti-getar lebar.
   - Parameter: count-up tidak lebih lama dari frasa penyebut; satuan lebih kecil dari angka; thump pelan saat landing.
   - Terapkan: font tabular (Inter OFL), nilai `f(frame)` sinkron timestamp VO; 1 angka hero/beat.
   - Gate: lebar angka stabil (tidak jitter still berurutan); landing ±2 frame kata VO.
   - Sumber: https://verified-skill.com/skills/2boysfromtown/2bft-video-editor/motion-graphics-for-video/versions/1.0.0
18. Rute/jalur draw-in mengikuti aliran, bukan panah statis. infografis hidup: jalur bagian scene bergerak; kamera mengikuti aliran = "ke sini perginya".
   - Parameter: garis rute draw-in seiring subjek bergerak; kepala rute = aksen tunggal; label muncul saat pertama disebut narasi.
   - Terapkan: TubeGeometry/line dengan drawRange `f(frame)`, titik cahaya berjalan di pipa; dashed flow offset `f(frame)`.
   - Gate: rute tidak menimpa label/subtitle; arah aliran terbaca bisu.
   - Sumber: https://spacereact.github.io/knowledge/mograph-keywords.html
19. Label plate kontras + leader-line + anti-tabrakan otomatis. plate jamin kontras di footage bergerak; label digeser ke ruang kosong, bukan tempel proyeksi mentah.
   - Parameter: plate gelap 70–80% opak atau outline 3–5px, kontras ≥4,5:1, maks 2 label besar+1 angka hero/beat, 1 kata aksen/label.
   - Terapkan: proyeksi 3D→2D per frame, smoothing easing deterministik, leader-line ke titik objek; label lama fade penuh/mengecil, bukan ghost.
   - Gate: QA otomatis kotak label dalam safe-box + tidak overlap >ambang tiap frame sampel; still tiap 5 dtk `--labels-ok`.
   - Sumber: https://mcpfield.com/en/skills/caption-styling
20. Ikon/diagram strata sebagai isi tanah, bukan dekorasi. lapisan geologi berlabel mengubah tanah kosong jadi informasi; ikon masuk stagger sebelum label.
   - Parameter: strata beda warna/tekstur tepi noise bergelombang; ikon sederhana siluet terbaca di 1080 lebar, stroke konsisten.
   - Terapkan: vertex-color strata + tekstur baked; diagram potongan (cross-section) sejajar kamera saat beat penjelasan.
   - Gate: penonton bisu bisa sebut urutan lapisan; tidak ada area cokelat gelap besar mati (luma gate).
   - Sumber: https://threejs-skills.com/skills/threejs-procedural-materials.html
21. Tipografi kinetik mask-reveal sinkron kata. teks meluncur dari balik mask easing tegas; kata mendarat tepat kata diucapkan.
   - Parameter: stagger 2–4 frame, hook teks 60–80px konteks (bukan subtitle) masuk 4–6 frame, tahan baris kunci cukup dibaca 2× tenang.
   - Terapkan: Remotion mask/clip `f(frame)` dari alignment VO; maks 2 keluarga font OFL self-host (Inter+Archivo).
   - Gate: font ter-embed lokal shard (tanpa jaringan); tidak ada FOUT/beda metrik antar-shard (hash still).
   - Sumber: https://verified-skill.com/skills/2boysfromtown/2bft-video-editor/motion-graphics-for-video/versions/1.0.0

### E. SUBTITLE (22–25)

22. Chunking frasa 3–6 kata di batas klausa, CPS terkendali. chunk potong tengah frasa = canggung (v1); kecepatan baca nyaman 160–180 wpm, batas kerja ±17 cps, maks 20 cps dewasa.
   - Parameter: frasa 3–6 kata, ≤2 baris, durasi cue ≥0,3 dtk/kata, ganti tiap 0,6–1,2 dtk untuk burst pendek; jangan lewati jeda >0,6 dtk dalam 1 cue.
   - Terapkan: chunk dari alignment kata Kokoro, mulai di batas klausa/koma; hook subtitle ditahan ±1,5 dtk bila hook teks tampil.
   - Gate: script hitung cps tiap cue ≤20 (target ≤17); tidak ada chunk memotong frasa (cek daftar manual).
   - Sumber: https://rhinehartstudio.com/guides/captions-short-form-video/ dan https://subtools.cc/blog/subtitle-readability-optimization
23. Highlight 1 kata kunci per kapsul, sentence-case. all-caps lambat dibaca kecuali 1–2 kata; highlight kata yang dijelaskan scene, bukan acak.
   - Parameter: 1 kata aksen/kapsul, warna aksen lolos 4,5:1 di atas plate; bobot font 700–900.
   - Terapkan: kata kunci ditandai di naskah/timing, bukan dipilih algoritme acak; sinkron highlight ke timestamp kata.
   - Gate: tiap kapsul tepat ≤1 highlight; kata highlight = benda/angka/kontras beat itu.
   - Sumber: https://www.noupload.tools/guides/captions-for-short-video/ dan https://mcpfield.com/en/skills/caption-styling
24. Posisi kapsul safe-zone gabungan Shorts+Reels. Shorts (Google ad safe-zone): atas 288, bawah 672, kiri 48, kanan 192 → aman 840×960 x48–888 y288–1248; Reels: atas 14%/bawah 35%/sisi 6%.
   - Parameter: kotak kerja v2 x80–900, y300–1240; kapsul dasar ≤y1240, band caption y1000–1240; rel kanan Reels x920–1020 y1130–1870 dihindari.
   - Terapkan: layout Remotion pakai kotak kerja sama 2 platform; tanah boleh isi bawah, teks tidak.
   - Gate: QA kotak subtitle/label dalam kotak kerja semua frame; overlay mock UI Shorts+Reels di still.
   - Sumber: https://quickveed.com/blogs/youtube-shorts-safe-zone dan https://alcashlabs.com/facebook-reels-size/
25. Ukuran/kontras kapsul BBC vertikal + uji bisu + caption file. BBC 9:16 tinggi baris 3,9–4,5% tinggi video, lebar s.d. 90%, kontras tinggi; burned-in paling andal, tetap unggah SRT/VTT.
   - Parameter: baris 75–86px pada 1920, ±25 karakter/baris panduan vertikal, kontras ≥4,5:1 (WCAG AA), plate 70–80%.
   - Terapkan: kapsul pill off-white di plate gelap; ekspor SRT dari timing sama untuk upload.
   - Gate: tonton bisu ponsel ukuran nyata bisa ceritakan ulang 1 ide; kontras terukur sampel frame terang.
   - Sumber: https://rhinehartstudio.com/guides/captions-short-form-video/ dan https://www.mediastrategylab.com/guides/subtitle-accessibility

### F. AUDIO (26–31)

26. Voice direction Kokoro am_michael: speed per baris, sintesis per frasa. Kokoro-82M Apache 2.0, `am_michael` American male; speed 1,0 normal, natural ±0,7–1,5; terukur ±157 wpm default am_michael pada explainer uji.
   - Parameter: target isi 150–170 wpm (gate v2) s.d. 160–175; speed hook 1,05–1,12, reveal 0,95–1,0, sesuaikan ukur wpm hasil, bukan tebak; sintesis per baris/frasa.
   - Terapkan: naskah klausa pendek 7–14 kata, tanda baca = partitur, angka ditulis sebagaimana diucapkan di VO, jeda manual 0,12/0,25/0,45 dtk fungsi.
   - Gate: wpm terukur naskah+durasi 150–170; STT verbatim payoff+CTA kata-per-kata (gate v2), salah dengar semantik = retake baris.
   - Sumber: https://aivoicer.org/blog/kokoro-tts dan https://console.runpod.io/hub/listing/prilojject/runpod-kokoro-tts
27. Rantai suara ponsel: EQ/de-ess/kompresi ringan. kejelasan bicara 1–4kHz; bed/SFX jangan tutupi pita itu.
   - Parameter: HPF 80–100Hz, potong boxiness 300–500Hz seperlunya, de-ess 5–8kHz, kompresor 3:1 attack ±10ms release ±80ms GR 3–6dB, limiter −1,0 s.d. −1,5 dBTP.
   - Terapkan: rantai offline FFmpeg/DAW script terkunci versi; uji mono speaker ponsel.
   - Gate: konsonan payoff/CTA jelas di speaker ponsel; TP ≤−1 dBTP.
   - Sumber: https://theloz33-bot.github.io/omong-studio-journal/posts/faceless-podcast-audio-mastering-lufs/ dan https://www.getloopmaker.com/blog/lufs-for-youtube-audio-guide/
28. Musik bed arc + ducking offline deterministik. bed konstan = LRA datar; ducking sidechain dari envelope suara dihitung offline.
   - Parameter: bed 14–18dB di bawah suara, naik ±+6dB di jeda, attack duck 100–150ms release 300–500ms kedalaman 4–6dB, carve bed dip 2–4dB di 1–3kHz.
   - Terapkan: envelope VO → gain bed per sampel di script; arc permukaan terang→bawah tegang→payoff lega; progresi akor kembali tonika awal untuk loop.
   - Gate: LRA ≥4 LU (target 5–8), ducking terasa tapi tidak memompa (dengar A/B).
   - Sumber: https://theloz33-bot.github.io/omong-studio-journal/posts/faceless-podcast-audio-mastering-lufs/
29. Ambience + foley bermakna hemat, room tone anti hening digital. sound design > musik generik untuk retention; SFX hanya momen bermakna.
   - Parameter: room tone −55 s.d. −50 dBFS, SFX aksen 10–14dB di bawah suara; whoosh hanya perubahan skala/sudut besar, thump angka/reveal, tetes air motif seri, rumble rendah momen "di bawah".
   - Terapkan: stem terpisah musik/ambience/foley/VO, lisensi CC0 tercatat per file (Kenney/Freesound CC0 saja).
   - Gate: daftar SFX per beat ≤2; tidak ada hening digital kecuali hening terencana item 30.
   - Sumber: https://www.writepanda.ai/blog/how-to-create-youtube-shorts-viral/ dan https://theloz33-bot.github.io/omong-studio-journal/posts/faceless-podcast-audio-mastering-lufs/
30. Hening mikro sebelum payoff + dinamika aransemen LRA. v1 LRA 2,6 tanpa hening; hening 0,3 dtk sebelum kalimat memori adalah standar v2.
   - Parameter: hening 0,2–0,4 dtk (target 0,3) musik+ambience nyaris nol, lalu payoff bersih; LRA target 5–8 LU lewat aransemen, bukan kompresor memompa.
   - Terapkan: tandai di naskah/timing; intro tipis→perkusi/sub reveal→hening→thump→bed penuh 1–2 dtk→turun kalimat loop.
   - Gate: waveform/energi menunjukkan dip sebelum payoff; LRA terukur ≥4.
   - Sumber: https://clippr.studio/guides/ebu-r128-lufs-audio-mastering-for-shorts.html
31. Loudness loudnorm 2-pass linear, dialog terpisah. YouTube normalisasi ±−14 LUFS, umumnya hanya turunkan yang keras; integrated −14 bisa tetap tenggelamkan dialog.
   - Parameter: program −14±1 LUFS, TP ≤−1,0 (margin −1,5 encode), pass1 ukur JSON, pass2 `measured_*+linear=true`, pin `-ar 48000`, LRA target longgar (mis. 11) agar tidak jatuh dynamic.
   - Terapkan: cek `normalization_type` JSON pass2 = linear; ukur dialog stem terpisah.
   - Gate: LUFS/TP/LRA laporan gate; bila dynamic diam-diam → gagal, perbaiki aransemen.
   - Sumber: https://www.getloopmaker.com/blog/lufs-for-youtube-audio-guide/ dan https://dev.to/masonwritescode/two-pass-loudness-normalization-with-ffmpeg-loudnorm-the-right-way-1nm3

### G. NARASI (32–36)

32. Hook tunggal 3 dtk: akibat terlihat dulu, teks ≤6 kata. swipe diputuskan 1,5–3 dtk; frame 0 objek/hasil/kontradiksi bergerak, bukan logo/hening; hook dobel v1 fatal.
   - Parameter: hook selesai ≤3 dtk, teks hook 3–5 kata (gate v2) terbaca <1 dtk, pattern interrupt tunggal 0,3–0,8 dtk, audio mulai tengah energi.
   - Terapkan: 1 janji+1 gambar bukti+1 kalimat; janji kedua jadi open-loop detik 8–12; hook teks tidak mengulang subtitle.
   - Gate: frame 0 still: 1 fokus+teks ≤5 kata; tidak ada 2 blok teks besar 0–5 dtk.
   - Sumber: https://www.youssefvisuals.net/blog/edit-youtube-shorts-first-3-seconds-retention
33. Struktur open-loop berjenjang + payoff personal dini. sub-pertanyaan dibuka sebelum jawaban dingin, lalu dibayar; loop tak dibayar = terasa menipu.
   - Parameter: open-loop baru ±40% dan ±70% durasi; payoff personal sebelum 45 dtk (episode ±60 dtk) atau proporsional; kalimat memori+CTA 10 dtk terakhir sambil kamera pulang.
   - Terapkan: peta beat janji→bukti→kontras→payoff→memori→CTA; tiap loop tercatat dibayar di beat mana.
   - Gate: checklist loop semua terbayar; 5 dtk terakhir ≥2 dari fakta baru/skala baru/konsekuensi personal/jembatan loop.
   - Sumber: https://shortsdna.com/guides/how-to-get-more-views-on-youtube-shorts
34. Pace 160–175 wpm isi, dead-air dipotong, visual berubah 1,5–2,5 dtk. Shorts animasi teratas ±186 vs 167 wpm, jeda >0,7 dtk 1,2× vs 2,6×/10 dtk, gerak visual +80% (asosiasi).
   - Parameter: jangan kejar 186 (subtitle nyaman 160–180); jeda bermakna 0,15–0,35 dtk; perubahan visual terasa tiap 1,5–2,5 dtk (sudut/lapisan/label/skala/aksen).
   - Terapkan: potong setup, kalimat lisan 7–14 kata; gerak kamera lambat saja tidak dihitung perubahan.
   - Gate: wpm 150–170 gate, jeda >0,7 dtk terhitung dari waveform ≤1–2 per 10 dtk kecuali hening terencana.
   - Sumber: https://shortsdna.com/guides/how-to-get-more-views-on-youtube-shorts
35. Durasi uji 32–45 dtk default, buktikan tiap 5 dtk setelah 35. persentase ditonton sama penting durasi absolut; median sains/edukasi teratas ±32 vs 48 dtk (asosiasi).
   - Parameter: default uji 32–45 dtk; episode 55–65 dtk hanya bila payoff butuh, naskah 140–170 kata pada 150–170 wpm.
   - Terapkan: potong akhir beku dulu; A/B durasi antar-episode sejenis, baca kurva retention sendiri.
   - Gate: tidak ada end-card statis >0,4 dtk; frame-diff 5 dtk terakhir mean ≥1,2 near-static ≤40%.
   - Sumber: https://shortsdna.com/guides/how-to-get-more-views-on-youtube-shorts
36. CTA jujur + loop sintaksis + akhir bergerak. CTA menjanjikan riset per kota berat ditepati (v1); kalimat akhir anak kalimat dilengkapi kalimat pertama = loop isi.
   - Parameter: CTA 1 aksi spesifik ("tell me your city" tanpa janji peta sampai template siap); komposisi 0,5 dtk akhir mendekati 0,5 dtk awal.
   - Terapkan: CTA diucapkan sambil kamera pulang+ dunia hidup, brand kecil safe-zone; SFX akhir = SFX awal lebih pelan.
   - Gate: verbatim CTA STT; loop diff ≤8; janji CTA bisa ditepati template ada (ceklist paket).
   - Sumber: https://www.writepanda.ai/blog/how-to-create-youtube-shorts-viral/ + audit UPGRADE-V2.md

### H. FAKTA/RISET (37–40)

37. Klaim berkualifikasi di naskah, sumber primer EPA. EPA: kebanyakan komunitas AS sistem sanitary terpisah; stormwater ke waterway lokal via MS4; combined ±700 komunitas, CSO buang untreated/partially treated saat wet weather.
   - Parameter: sebut "in most towns with separate pipes", tujuan generik benar "straight to a creek, river, or lake — untreated"; angka komunitas pakai rentang/sumber tanggal, bukan angka mutlak basi.
   - Terapkan: tabel klaim→sumber primer→kalimat naskah; dramatisasi dipisah di paket episode.
   - Gate: tiap klaim umum ada kualifikasi di VO + sumber di deskripsi/pin; tidak ada "in most American towns" tanpa kualifikasi pipa.
   - Sumber: https://www.epa.gov/npdes/combined-sewer-overflow-basics
38. Angka fakta diberi konteks skala manusia, bukan angka telanjang. CSO ±850 miliar galon/tahun (estimasi EPA 2004) — angka besar tanpa pembanding tidak menempel; tanggal estimasi wajib disebut agar tidak menyesatkan.
   - Parameter: 1 angka hero/episode + pembanding konkret (kolam/bak/kota) yang terverifikasi; sebut tahun sumber untuk estimasi lama.
   - Terapkan: visual skala: tetes→pipa→sungai→kota; count-up item 17 hanya angka yang sumbernya di paket.
   - Gate: angka hero cocok sumber primer + tahun; pembanding hitung ulang manual tercatat.
   - Sumber: https://theplumbingbrief.com/storm-drain-vs-sanitary-sewer/
39. Riset visual anti-slop: referensi dicatat, bukan ditiru mentah. tekstur foto CC0 harus distilisasi agar menyatu pastel; "gratis" tanpa lisensi tertulis = tidak dipakai.
   - Parameter: aset CC0 (Poly Haven/ambientCG/Kenney) turun resolusi/posterize; maks 2 font OFL; lisensi tiap file disimpan.
   - Terapkan: folder LICENSES per episode: URL file, lisensi, tanggal unduh; gaya orisinal satu aksen/pastel dipertahankan.
   - Gate: tidak ada aset tanpa baris lisensi; still tidak terlihat tempelan foto mentah.
   - Sumber: https://polyhaven.com/license
40. Verifikasi fakta 2 sumber + STT verbatim titik kritis. WER total kecil bisa sembunyikan salah dengar semantik payoff/CTA (v1 WER 3,03% lolos, CTA salah).
   - Parameter: klaim inti ≥2 sumber (1 primer); gate per kalimat kunci, bukan WER total.
   - Terapkan: transkrip STT master dicek payoff+CTA+angka persis; retake baris, bukan lolos rata-rata.
   - Gate: `audio.verbatim.*` PASS `--strict`; daftar klaim bertanda tangan pemeriksa.
   - Sumber: audit UPGRADE-V2.md; prinsip caption akurat https://cutlia.com/en/guides/captions-people-actually-read/

### I. ENCODE/PLATFORM (41–44)

41. Master encode 10–14 Mbps uji 12 vs 16, BT.709 eksplisit. rekomendasi YouTube 1080p SDR H.264 High VBR ±8 Mbps@30fps; gradien+teks kecil butuh master lebih bersih, hasil jenuh di atas ±16.
   - Parameter: 1080×1920 30fps CFR, yuv420p, BT.709 limited ditandai, GOP 15 (setengah fps), B-frame 2, AAC-LC 48kHz 192–256kbps, moov depan/faststart; gate ≥8 Mbps target 10–14.
   - Terapkan: A/B 12 vs 16 Mbps unggahan uji privat, periksa re-encode gradien pastel+subtitle; arsip master CRF rendah terpisah.
   - Gate: `encode.master` PASS; tidak encode ulang dari file upload.
   - Sumber: https://www.creatorssuite.ai/blog/youtube-shorts-size-and-dimensions dan https://www.ffmpeg-micro.com/blog/youtube-shorts-video-settings-that-survive-the-re-encode
42. Safe-zone platform sebagai batas keras layout (bukan saran). lihat item 24; rel tombol kanan mulai di atas garis 35% Reels.
   - Parameter: kotak kerja x80–900 y300–1240; hook y300–450; caption y1000–1240.
   - Terapkan: overlay mock UI di preview Remotion; semua teks/label/angka hero di kotak kerja.
   - Gate: still overlay 2 platform bersih; label margin ≥48px tepi.
   - Sumber: https://www.markstudios.com/tools/facebook-reels-safe-zone dan https://quickveed.com/blogs/youtube-shorts-safe-zone
43. Thumbnail/cover = frame hook, bukan poster terpisah. caption/frame pertama adalah permukaan hook utama, desain seperti thumbnail; keputusan <2 dtk.
   - Parameter: frame 0: 1 subjek aksen besar, teks 3–5 kata bobot 700–900, terbaca ukuran grid ponsel; cover Reels pilih frame sama.
   - Terapkan: render still frame 0 + frame payoff sebagai kandidat cover; cek crop grid 1:1/4:5 tidak potong subjek.
   - Gate: uji kecil 270px lebar teks hook terbaca; cover tidak menjanjikan isi yang tidak ada.
   - Sumber: https://kaptionly.com/blog/captions-for-youtube-shorts
44. Loudness+bitrate platform satu master Shorts+Reels. Reels terima master sama 1080×1920 H.264 AAC; beda utama safe-zone UI, bukan encode.
   - Parameter: audio s.d. 384kbps stereo acuan, pakai 192–256; −14±1 LUFS TP≤−1.
   - Terapkan: 1 master upload 2 platform + SRT sama; jangan sharpen berlebih (halo makan bitrate), hindari hitam pekat besar/saturasi clip.
   - Gate: file sama lolos gate v2; cek hasil platform setelah proses (gradien/teks).
   - Sumber: https://publishclip.com/blog/facebook-reels-size-and-specs dan https://marxx.ai/guides/export-settings-for-youtube-shorts

### J. PIPELINE (45–48)

45. Instancing + draw-call budget SwiftShader. 1 InstancedMesh = 1 draw call berapa pun N; terukur 19.365→2 draw call, render CPU p95 28,5→0,5ms (software WebGL).
   - Parameter: budget perencanaan draw call scene <150, segitiga tercatat `renderer.info`; properti/batu/rumput/debu/hujan masing-masing 1 InstancedMesh/jenis.
   - Terapkan: variasi skala/rotasi seeded di instanceMatrix sekali; `mesh.count` untuk jumlah tanpa realokasi; bounding sphere instanced dihitung manual bila matriks berubah.
   - Gate: log draw call+triangles frame padat; benchmark shard detik/frame tercatat per episode.
   - Sumber: https://www.skillopedia.ai/skills/threejs-perf dan https://iodiot.github.io/3d-tutorial/part-7-performance/
46. Determinisme seek: hash frame sama antar-shard. efek clock/random internal (noise/godrays/DOF) risiko beda antar-shard; composer delta eksplisit/nol.
   - Parameter: pin versi persis lockfile semua shard; PRNG seeded (simplex-noise MIT + seed eksplisit); uji frame sama 2 proses hash piksel identik.
   - Terapkan: semua uniform/offset/fase `f(frame)`; library `postprocessing` (Zlib) hanya bila uji seek lolos, else addons bawaan.
   - Gate: determinism test 3 frame (hook/tengah/akhir) hash sama; grep random/wall-clock nol.
   - Sumber: https://skillmd.com/skills/conorluddy/postprocessing dan https://pmndrs.github.io/postprocessing/public/docs/
47. Cache aset + shard seimbang + benchmark sebelum kunci look. shard paralelkan wall-clock, total CPU-menit naik linear pass×piksel; biaya pass tidak tersembunyi shard.
   - Parameter: benchmark 90 frame tersebar: baseline→+P0→+grade→+bloom540→bloom720→shadow1024/2048→MSAA0/4; shard ±40 seimbang frame padat tidak menumpuk 1 shard.
   - Terapkan: cache tekstur baked/font/aset di repo (biner .b64 sesuai aturan repo), tanpa unduh jaringan per shard; llvmpipe hanya uji terpisah determinisme sebelum adopsi.
   - Gate: tabel benchmark terlampir paket episode; timeout shard margin ≥30%.
   - Sumber: https://continualai.dev/guide/rendering-webgl-image-in-headless-chrome-without-a-gpu/ dan https://microlink.io/blog/webgl-without-a-gpu
48. Gate otomatis berlapis: visual/audio/teks/loop sebelum upload. gate v2 v1 FAIL 7 titik persis audit — gate bekerja bila ambang angka, bukan rasa.
   - Parameter: bottom luma, last5 motion, loop diff, wpm, verbatim, LUFS/TP/LRA, bitrate, label safe-box, cps subtitle, draw-call, hash determinisme; `--strict` sign-off.
   - Terapkan: gate jalan di MP4 final + script+transcript+payoff+cta; ubah ambang via env wajib catat alasan laporan episode.
   - Gate: episode v2 pertama PASS `--strict` sebelum upload; still tiap 5 dtk dicek manusia `--labels-ok`.
   - Sumber: UPGRADE-V2.md (`core/gates/gate_v2.py`) + https://rhinehartstudio.com/guides/captions-short-form-video/

## Gate v2

`core/gates/gate_v2.py <mp4> --script naskah.txt --transcript stt.txt
--payoff "..." --cta "..." --srt captions.srt --text-boxes boxes.json`
memeriksa (22 cek): durasi (`format.duration`: PASS ≤45 dtk, MANUAL 45–65,
FAIL di luar 20–65), area kosong bawah (luma bottom-40%), near-black
(luma<16 median ≤5% frame / ≤10% bottom-40%), pangsa piksel sangat jenuh
(median ≤25%, pastel+satu aksen), frame hook tidak kosong, frame-diff global
5 fps (near-static ≤15%, run terpanjang ≤1,0 dtk, tidak ada jendela mati
2,5 dtk), gerakan 5 dtk terakhir, loop isi (diff frame pertama vs terakhir),
pace wpm 150–170, verbatim payoff/CTA per kalimat + WER total ≤2%, dead-air
(silence >0,7 dtk maks 1 hening terencana, tidak ada trailing silence, suara
pertama ≤0,5 dtk), dinamika audio (LUFS/TP/LRA≥4 target 5–8), subtitle dari
SRT (chunk ≤6 kata/≤25 karakter per baris/mid-phrase cut ≤5%, CPS ≤20,
timing cue pertama/overlap/CTA), safe-zone teks + kontras WCAG ≥4,5:1 dari
`--text-boxes` JSON (kotak x80–900/y300–1240, hook y300–450, overlap ≤10%),
encode master (≥8 Mbps) + platform (30fps High yuv420p BT.709 AAC 48 kHz),
dan still tiap ~5 dtk untuk cek manual label (`--labels-ok` setelah dilihat;
`--strict` membuat MANUAL/SKIP ikut menggagalkan — pakai untuk sign-off
upload). Tanpa `--srt`/`--text-boxes` cek terkait SKIP, jadi `--strict`
memaksa keduanya ada. Ambang bisa dioverride via env `GATE2_*`, tetapi
mengubah ambang untuk meloloskan episode harus dicatat alasannya di laporan
episode. Cek yang belum feasible otomatis (draw call, hash determinisme,
benchmark shard, lisensi aset, uji bisu/ponsel) tetap checklist paket episode
sesuai item 45–48.

Hasil gate diperluas pada v1 (2026-12-20, MP4 1080×1920 episode 1 +
script/transkrip STT/SRT episode 1): **FAIL 11, PASS 7, MANUAL 2, SKIP 2**.
FAIL: `visual.bottom_empty` (median 57,2 / p25 53,8),
`visual.frame_diff` (run near-static 1,4 dtk; jendela mati 55 dtk & 58 dtk),
`visual.last5_motion` (diff 0,60, near-static 76%),
`visual.loop_content` (diff 14,76, mirip 80,9%), `pace.wpm` (130 wpm),
`audio.verbatim.cta` ("Tell me your city" tidak verbatim; payoff PASS),
`audio.wer` (3,03%), `audio.dead_air` (trailing silence 59,9+0,9 dtk),
`audio.dynamics` (LRA 2,5 LU; LUFS/TP lolos), `subtitle.chunk`
(mid-phrase cut 8/37=22%, 1 baris >25 karakter), `encode.master`
(5,93 Mbps). PASS: `visual.near_black` (3,5%/2,0%), `visual.accent_share`
(21,8%), `visual.hook_frame`, `audio.verbatim.payoff`, `subtitle.cps`
(maks 13,7), `subtitle.timing`, `encode.platform` (30fps High yuv420p
bt709 AAC 48 kHz). MANUAL: `format.duration` (60,8 dtk), `labels.safe_margin`
(12 still). SKIP: `text.safe_zone`, `text.contrast` (v1 tidak punya ekspor
kotak teks; logika cek teruji PASS/FAIL pada JSON sintetis). Episode v2
pertama wajib PASS `--strict` sebelum upload.
