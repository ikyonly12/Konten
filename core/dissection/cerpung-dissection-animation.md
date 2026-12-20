# Metodologi Membedah Animasi Video Secara Forensik

> Tujuan: mengubah kesan subjektif (“geraknya enak”, “warnanya premium”, “kameranya sinematik”) menjadi bukti terukur yang dapat direproduksi: nomor frame, timestamp, posisi piksel, kurva kecepatan, histogram, palet, loudness, dan offset sinkron.
>
> Prinsip utama: **pisahkan fakta terukur, inferensi, dan penilaian**. Contoh fakta: “centroid objek berpindah 6, 18, 31, 44 px pada frame 101–104”. Inferensi: “spacing itu konsisten dengan ease-in-out kubik”. Penilaian: “gerak terasa berat”. Jangan menulis inferensi seolah-olah parameter asli produksi diketahui, kecuali file proyek/metadata membuktikannya.
>
> Catatan ambang: angka dalam dokumen ini adalah titik awal audit/heuristic dari sumber yang dicatat, bukan hukum universal. Selalu catat fps, resolusi, codec, dan konteks shot karena ambang yang sama berubah makna pada fps/resolusi berbeda.

## 1. Pipeline forensik ringkas

1. **Inventaris file**: codec, resolusi, fps konstan/variabel, durasi, jumlah frame, color space/range, sample rate audio, bitrate, metadata.
2. **Ekstraksi frame lossless** pada fps asli; jangan menganalisis dari pemutar yang melakukan frame blending/dropping.
3. **Shot breakdown**: deteksi cut/transisi, lalu verifikasi manual frame sebelum–sesudah batas.
4. **Pengukuran gerak**: frame diff, optical flow, tracking centroid/bounding box/landmark; turunkan timing, spacing, velocity, acceleration, easing.
5. **Pengukuran gambar**: komposisi, kamera/parallax, histogram/waveform/vectorscope, palet k-means, cahaya, material, partikel.
6. **Pengukuran teks**: bounding box subtitle/label, ukuran relatif, safe area, durasi cue, kecepatan baca, kontras.
7. **Pengukuran audio**: loudness, true peak, LRA, spektrum, onset, jeda, sinkron audio–visual, transkrip kata per kata.
8. **Struktur beat**: petakan hook, setup, eskalasi, turn/payoff, CTA/loop ke timestamp dan frame.
9. **Rekonstruksi**: buat timing chart/spacing chart, kurva posisi–waktu, palet, shot list, dan tabel parameter yang cukup untuk meniru *perilaku*, bukan menyalin aset.
10. **Validasi silang**: minimal dua metode untuk klaim penting, misalnya cut dari PySceneDetect + frame diff; easing dari centroid + optical flow; loudness dari `loudnorm` + `ebur128`.

### 1.1 Inventaris dan ekstraksi

| Teknik | Apa yang diukur | Cara mengukur dengan tool | Ambang/parameter | Bukti yang dicatat |
|---|---|---|---|---|
| Probe container/stream | Durasi, fps (`r_frame_rate` vs `avg_frame_rate`), resolusi, codec, pix_fmt, color primaries/transfer/range, audio rate/channel | `ffprobe -v error -show_streams -show_format -of json input.mp4` | Waspadai VFR: bila `r_frame_rate != avg_frame_rate`, analisis berbasis nomor frame harus memakai PTS tiap frame, bukan asumsi fps tetap | JSON ffprobe, hash file (SHA-256), nama file sumber, tanggal analisis |
| Hitung frame nyata | Jumlah frame video/audio packet, PTS awal/akhir, frame hilang/duplikat | `ffprobe -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,avg_frame_rate,r_frame_rate` | Durasi ≈ frame/fps; selisih >1 frame perlu dijelaskan (edit list, VFR, drop) | `nb_read_frames`, PTS pertama/terakhir, daftar gap PTS |
| Ekstraksi frame | Frame utuh tanpa recompression destruktif | `ffmpeg -i input.mp4 -vsync 0 frames/%06d.png` | PNG untuk audit piksel; JPG hanya untuk contact sheet. Jangan upscale sebelum ukur | Folder frame, pola penamaan, frame count hasil ekstraksi |
| Contact sheet | Gambaran ritme shot/pose | `ffmpeg -i input.mp4 -vf "fps=2,scale=270:-1,tile=6x10" sheet.png` (sesuaikan) | 1–4 fps untuk overview; frame asli untuk klaim timing | Contact sheet berlabel timestamp/frame |
| Freeze/black detection | Frame beku, hitam, flash satu frame | FFmpeg `freezedetect`, `blackdetect`; frame diff mendekati nol | Freeze yang disengaja (hold) vs render macet dibedakan dari konteks/audio; catat durasi dalam frame dan ms | Interval freeze/black: frame awal–akhir, durasi, screenshot batas |

## 2. Shot breakdown

Shot adalah rentang gambar kontinu dari satu kamera/virtual camera tanpa cut. Detektor menilai perubahan antarframe dan menandai batas bila skor melewati threshold; hard cut mudah ditemukan, dissolve/fade menyebar perubahan ke banyak frame sehingga lebih sulit. PySceneDetect ContentDetector memakai perubahan hue/saturation/brightness skala 0–255 dengan threshold default 27; AdaptiveDetector membandingkan skor dengan rata-rata tetangga (ratio default 3,0, minimum score 15); FFmpeg `select` memakai skor `scene` 0–1 (0,3–0,4 umum), sedangkan `scdet` memakai skala 0–100 (default 10). Minimum scene length default 15 frame dapat menghapus shot sangat pendek, jadi untuk audit short-form turunkan dan verifikasi manual. [Sumber: shot detection](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Hard cut | Frame terakhir shot A, frame pertama shot B, skor perubahan | PySceneDetect `detect-content --threshold 27`; FFmpeg `select='gt(scene,0.35)',showinfo`; frame diff HSV | Mulai 27 (Content) / 0,3–0,4 (FFmpeg scene); turunkan bila cut antarshot mirip terlewat, naikkan bila gerak kamera memicu false positive | Tabel shot: ID, frame in/out, timecode, durasi frame/detik, skor, thumbnail in/out |
| Adaptive cut | Lonjakan relatif terhadap gerak sekitar | PySceneDetect `detect-adaptive --threshold 3.0` | Cocok untuk pan/tracking cepat; tetap cek false negative pada cut lembut | Skor absolut + rasio adaptif |
| Fade/dissolve | Awal, tengah, akhir transisi; kurva luma/alpha | ThresholdDetector (brightness, default 12) untuk fade ke hitam; plot YAVG dan histogram correlation per frame untuk dissolve | Dissolve 1 detik @30fps hanya berubah ~3% per pasangan frame, sehingga detektor antarframe dapat melewatkannya | Grafik YAVG/histogram, frame awal–akhir, estimasi kurva blend |
| Shot scale & angle | ECU/CU/MS/WS, high/eye/low angle, subjek memenuhi berapa % frame | Ukur bounding box subjek utama / luas frame; posisi horizon; perspektif vertikal | Catat rasio, bukan hanya label: mis. subjek 42% lebar, 68% tinggi frame | BBox ternormalisasi (x,y,w,h 0–1), label shot, frame representatif |
| Durasi shot/ritme edit | Distribusi durasi shot, cuts per menit, shot terpanjang/terpendek | Dari shot list; statistik median, p10/p90 | Tidak ada target tunggal; bandingkan hook vs body vs payoff. Shot <83 ms sulit dibaca sebagai pose (lihat §3) | Histogram durasi shot, median, daftar outlier |
| Kontinuitas | Arah gerak, screen direction, posisi subjek sebelum/sesudah cut, eyeline | Tracking centroid + anotasi panah arah pada frame batas | Reversal arah tanpa motivasi dicatat sebagai temuan, bukan otomatis kesalahan | Pasangan frame batas beranotasi, vektor arah |

Perintah contoh:

```bash
scenedetect -i input.mp4 detect-content --threshold 27 list-scenes
scenedetect -i input.mp4 detect-adaptive --threshold 3.0 list-scenes
ffmpeg -i input.mp4 -vf "select='gt(scene,0.35)',showinfo" -f null -
```

## 3. Frame-by-frame: timing, spacing, easing

Definisi operasional yang konsisten di literatur: **timing** = berapa frame suatu aksi berlangsung; **spacing** = seberapa jauh posisi berubah dari frame ke frame. Spacing adalah kecepatan yang terlihat; secara matematis spacing per satuan waktu adalah turunan kurva posisi F-curve, `x'(t)`. Timing sama dapat terasa mekanis atau hidup hanya karena spacing berbeda. [Sumber: timing/spacing](#sumber)

Contoh pembanding: objek bergerak 100 px dalam 1 detik @24fps. Linear bergerak 4,17 px tiap frame; ease-in kuadratik mulai 0,17 px dan langkah terbesar 8,16 px; ease-out mulai 8,16 px; ease-in-out kubik mulai 0,03 px dengan langkah tengah 11,49 px. Angka seperti ini membuat klaim “easing-nya lembut/keras” dapat diuji. [Sumber: motion design calculation](#sumber)

### 3.1 Cara memperoleh data gerak

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Frame differencing | Di mana piksel berubah; luas area gerak per frame | OpenCV: grayscale, `cv2.absdiff(prev,gray)`, threshold; atau FFmpeg `signalstats` YDIF/UDIF/VDIF | Threshold awal 25/255 pada contoh OpenCV; sesuaikan terhadap noise/compression. Area diff kecil bukan berarti tidak ada gerak subpiksel | Mask diff per frame terpilih, % piksel berubah, YDIF time series |
| Background subtraction | Foreground terpisah dari latar statis | OpenCV MOG2 (`createBackgroundSubtractorMOG2`) | Berguna bila kamera diam; gagal/rancu bila kamera bergerak atau latar berubah | Mask foreground, bbox/centroid per frame |
| Sparse optical flow | Vektor gerak titik fitur/landmark tertentu | `cv2.goodFeaturesToTrack` + `cv2.calcOpticalFlowPyrLK` (window contoh 15×15) | Asumsi brightness constancy dan gerak kecil; pyramid membantu gerak besar. Validasi titik yang hilang/tertukar | Track titik (x,y per frame), status/error LK, overlay panah |
| Dense optical flow | Medan vektor (u,v) tiap piksel; gerak kamera vs objek | `cv2.calcOpticalFlowFarneback(prev,next,None,0.5,3,15,3,5,1.2,0)` sebagai titik awal | Median flow latar ≈ gerak kamera; residual setelah kompensasi median ≈ gerak objek. Area datar tanpa tekstur tidak andal (aperture problem) | Peta flow, median/p90 magnitudo, histogram arah, CSV per ROI |
| Tracking objek | Centroid, bbox, sudut, skala objek utama | Template matching, color segmentation, SAM/detector, atau anotasi manual pada key pose | Laporkan metode dan kegagalan oklusi; jangan menghaluskan data mentah tanpa menyimpan versi mentah | CSV: frame, t, cx, cy, w, h, angle, confidence |
| Motion blur/smear | Panjang blur searah gerak, jumlah ghost | Ukur profil intensitas sepanjang vektor gerak pada frame cepat; bandingkan frame diam | Blur ≈ kecepatan × waktu exposure; shutter 180° @24fps ≈ 1/48 detik. Smear frame 42–50 ms dapat dipakai untuk impact/snap pada konteks tertentu | Crop frame cepat, panjang blur px, rasio blur/langkah antarframe |

### 3.2 Turunan yang wajib dihitung

Untuk setiap aksi (bukan hanya seluruh video), potong rentang frame dari pose ekstrem awal sampai ekstrem akhir, lalu hitung:

- **Timing**: `N frame`, durasi `N/fps` detik; pola hold: ones (gambar baru tiap frame), twos (ditahan 2 frame), threes.
- **Spacing**: `Δx_i = x_i - x_{i-1}`, `Δy_i`, magnitudo `sqrt(Δx²+Δy²)` dalam px/frame dan px/detik; normalisasi terhadap lebar frame (`%W/frame`) agar dapat dibandingkan antarresolusi.
- **Velocity/acceleration/jerk**: turunan pertama, kedua, ketiga dari posisi; lonjakan jerk menandai snap, impact, atau tracking error.
- **Kurva ternormalisasi**: `u = (t-t0)/(t1-t0)`, `p = (x-x0)/(x1-x0)`; cocokkan ke linear, quadratic, cubic, sine, exponential, back/overshoot, elastic, bounce. Laporkan residual/RMSE fit, bukan hanya nama easing.
- **Rasio spacing**: langkah pertama/langkah maksimum, langkah terakhir/langkah maksimum, posisi langkah maksimum (u saat kecepatan puncak). Ease-in-out simetris: puncak di sekitar u=0,5; ease-out: puncak dekat awal.
- **Overshoot/settle**: seberapa jauh melewati target (% jarak total), jumlah osilasi, frame sampai amplitudo <2% jarak.
- **Hold**: frame berurutan dengan perpindahan <0,5 px (atau <0,05%W) dan perubahan bbox minimal.

| Pola | Apa yang diukur | Parameter pembeda | Bukti |
|---|---|---|---|
| Linear/mekanis | Spacing hampir konstan | Koefisien variasi spacing rendah; langkah awal ≈ langkah tengah | Tabel Δ per frame, grafik velocity datar |
| Slow-in/slow-out | Spacing rapat di ekstrem, renggang di tengah | Langkah awal & akhir jauh lebih kecil dari puncak; contoh 200 px/8 frame: 6,25; 18,75; 31,25; 43,75; 43,75; 31,25; 18,75; 6,25 px | Spacing chart + F-curve |
| Ease-out (masuk cepat, mendarat lembut) | Langkah pertama besar, menurun | Puncak velocity di u kecil; rasio langkah terakhir/puncak kecil | Kurva p(u), fit residual |
| Ease-in (berangkat lembut, menghantam) | Langkah membesar sampai akhir | Puncak velocity di u besar | Kurva p(u), frame impact |
| Anticipation | Gerak berlawanan sebelum aksi utama | Amplitudo berlawanan (% jarak utama), durasi frame/ms | Posisi minimum sebelum aksi, panah arah |
| Overshoot/follow-through | Melewati target lalu kembali | Overshoot %, waktu settle, damping antarosilasi | Grafik posisi melewati garis target |
| Impact/snap | In-between hilang, displacement melonjak, pose hasil ditahan | Langkah impact vs langkah median; hold hasil 2–3 frame pada contoh pixel-art | Frame sebelum/saat/sesudah impact |
| Moving hold | Pose “diam” tetap hidup | Drift 1 px/subpiksel, napas skala, gerak sekunder; hold >~1 detik tanpa drift terasa beku pada heuristic sprite | Δ centroid/bbox selama hold |

Ambang baca pose dari riset timing pixel (konteks sprite, gunakan sebagai heuristic awal): pose yang harus dibaca sebaiknya ≥83 ms; aksen ≥2 frame film (83 ms @24fps), read-hold ≥4 frame (≈170 ms); 2 frame @60Hz (33 ms) praktis tidak terbaca. In-between 0–1 terasa snap keras, 2–4 tajam, 5–8 kasual, 9+ lambat/berat — selalu relatif terhadap jarak dan ukuran objek. [Sumber: timing and spacing rules](#sumber)

### 3.3 Timing chart / spacing chart / X-sheet

Bukti minimum untuk satu aksi penting:

```text
Aksi: [nama]  Shot: [id]  Frame: [awal–akhir]  fps: [..]
Frame | t(ms) | cx | cy | Δpx | Δ%W | w | h | catatan pose
...
Timing: N frame = ... ms | Hold: ones/twos/... | Spacing ratio awal:puncak:akhir = ...
Fit easing terbaik: ... RMSE=... | Overshoot: ...% | Settle: ... frame
```

Buat juga **spacing chart visual**: titik posisi tiap frame di sepanjang lintasan, diberi nomor frame. Ini bukti paling cepat dibaca manusia: titik rapat = lambat, renggang = cepat.

## 4. Dua belas prinsip animasi yang terukur

Dua belas prinsip Thomas & Johnston (squash & stretch, anticipation, staging, straight-ahead vs pose-to-pose, follow-through & overlapping action, slow-in/slow-out, arcs, secondary action, timing, exaggeration, solid drawing, appeal) tidak semuanya sama-sama kuantitatif. Tabel berikut memaksa tiap prinsip menjadi proksi terukur + batas inferensinya. [Sumber: 12 principles](#sumber)

| # | Prinsip | Apa yang diukur (proksi) | Cara mengukur | Ambang/parameter awal | Bukti & batas |
|---|---|---|---|---|---|
| 1 | Squash & stretch | Rasio aspek bbox (w/h), luas bbox/mask, deformasi searah velocity/impact | Segmentasi mask; ukur w,h,area tiap frame; bandingkan pose netral | Volume/area tampak dijaga: melebar diimbangi memendek. Heuristic sprite: area ±5%; objek ≤16 px berubah 1–2 px, 32 px: 2–3 px, 64 px: 2–4 px. Untuk 3D laporkan % perubahan, bukan px mentah | Grafik w,h,area; frame netral vs squash maksimum. Benda rigid yang ikut squash dicatat |
| 2 | Anticipation | Gerak/pose berlawanan sebelum aksi: amplitudo, durasi, jeda ke aksi | Tracking centroid/sudut; cari ekstrem berlawanan sebelum velocity utama | Laporkan amplitudo sebagai % jarak aksi dan ms. Aksi yang dikontrol pemain: 0–1 frame ≤50 ms pada heuristic game; naratif boleh lebih lama | Frame anticipation, frame aksi, panah berlawanan |
| 3 | Staging | Satu fokus terbaca: ukuran, kontras, isolasi, posisi subjek; jumlah elemen bersaing | BBox subjek, kontras lokal, saliency/edge density, hitung label/elemen aktif per beat | Satu ide/fokus utama per beat; elemen sekunder tidak lebih kontras/besar dari fokus tanpa alasan | Frame beranotasi grid + ranking elemen; uji thumbnail 10% |
| 4 | Straight-ahead vs pose-to-pose | Keteraturan spacing, kualitas pose ekstrem vs in-between, drift volume/bentuk | Bandingkan pose ekstrem (siluet, volume) dan keteraturan kurva antarpose | Ini metode produksi: dari video jadi hanya dapat diinferensikan. Pose-to-pose cenderung ekstrem kuat + spacing terkontrol; straight-ahead cenderung energi spontan + risiko drift | Label “inferensi”, bukan fakta; bukti pose ekstrem dan kurva |
| 5 | Follow-through & overlapping | Keterlambatan bagian lunak/appendage terhadap tubuh utama; waktu settle berbeda | Tracking beberapa landmark (ujung kain/rambut/ekor/antena); cross-correlation kurva velocity | Follower tertinggal 1–2 frame pada heuristic sprite, amplitudo meluruh (mis. 3→2→1→0 px). Di 3D laporkan lag ms dan damping | Kurva multi-landmark, lag hasil cross-correlation |
| 6 | Slow-in & slow-out | Spacing rapat di ekstrem, renggang di tengah | §3.2: rasio langkah awal/akhir terhadap puncak, fit easing | Linear untuk mesin/robotik; organik umumnya non-linear kecuali gerak memang konstan (conveyor, kamera mekanis) | Spacing chart, F-curve, fit RMSE |
| 7 | Arcs | Kelengkungan lintasan centroid/landmark; deviasi dari garis lurus | Fit garis vs busur/parabola; hitung sagitta/jarak maksimum ke chord, radius kelengkungan | Gerak biologis/proyektil melengkung; gerak lurus dicurigai mekanis kecuali disengaja. Proyektil: y mengikuti parabola, spacing vertikal membesar saat jatuh | Plot lintasan XY berlabel frame, deviasi dari chord |
| 8 | Secondary action | Gerak pendukung yang memperkuat aksi utama tanpa mencuri fokus | Inventaris gerak sekunder per beat: amplitudo, durasi, sinkron dengan aksi utama | Amplitudo/kontras di bawah aksi utama; mulai/berhenti tidak persis bersamaan bila ingin terasa organik | Daftar sekunder + timestamp; frame dengan/ tanpa |
| 9 | Timing | Frame antarpose ekstrem; durasi hold; pola ones/twos | Hitung frame; statistik durasi aksi sejenis | Contoh: putaran kepala 4 frame @24fps terasa terkejut, 16 frame kontemplatif. Gravitasi: jatuh 1 m ≈0,45 dtk ≈11 frame @24fps (`d=½gt²`) | Timing chart; perbandingan aksi sejenis |
| 10 | Exaggeration | Seberapa jauh pose/spacing/deformasi melewati fisika/anatomi referensi | Bandingkan overshoot, squash, antisipasi, arc terhadap baseline realistis | Laporkan faktor pengali (mis. squash 1,4× baseline), bukan sekadar “dilebihkan” | Baseline yang dipakai + rasio; frame ekstrem |
| 11 | Solid drawing / solid form | Konsistensi volume, siluet terbaca, perspektif, tidak “melting” antarframe | Area mask, rasio aspek, landmark anatomi, siluet hitam-putih; cek tangency dan garis yang menyatu | Volume berubah tanpa sebab (selain squash terencana) = temuan. Siluet harus terbaca pada thumbnail | Siluet strip, grafik area, crop tangency |
| 12 | Appeal | Proksi terbatas: kejelasan siluet, proporsi, kontras fokus, konsistensi desain | Uji thumbnail, hitung elemen desain, palet terbatas, konsistensi model antarshot | Appeal tidak dapat dibuktikan angka tunggal; jangan mengklaim skor appeal objektif | Penilaian terpisah berlabel subjektif + bukti pendukung visual |


## 5. Kamera: gerakan, FOV, parallax, fokus

Kamera virtual tetap mematuhi geometri pinhole. Dengan focal length `f` (mm), lebar sensor/filmback `S` (36 mm full-frame), lebar output `Wpx`: faktor proyeksi `k = f/S × Wpx`, posisi layar `x_px = Wpx/2 + (X-camX)·k/(Z-camZ)`, dan FOV horizontal `2·atan(S/(2f))`. Contoh: 24 mm ≈74°, 35 mm ≈54°, 50 mm ≈40°, 85 mm ≈24°. Parallax muncul karena lapisan dekat bergeser lebih jauh daripada lapisan jauh saat kamera bertranslasi; pada model ideal displacement berbanding terbalik dengan kedalaman (jarak 1, 3, 9 m memberi rasio 9:3:1). Pan murni (rotasi di pusat optik) dan zoom (ubah focal length) tidak menciptakan parallax kedalaman yang sama seperti dolly/truck. [Sumber: camera/parallax](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Klasifikasi move | Pan/tilt/roll (rotasi), dolly/truck/pedestal/crane/orbit (translasi), zoom (FOV berubah), handheld (jitter) | Dense flow latar + tracking landmark di ≥3 lapisan kedalaman; estimasi homography antarframe; pisahkan komponen translasi, skala, rotasi | Pan: flow latar hampir seragam tanpa rasio kedalaman. Dolly: skala subjek berubah + parallax radial. Zoom: skala semua lapisan berubah proporsional tanpa parallax baru | Vektor flow per lapisan, kurva skala subjek, label move + keyakinan |
| Kecepatan & easing kamera | px/frame median flow latar, %W/detik, akselerasi awal/akhir move | Median dense flow ROI latar tiap frame; fit kurva posisi kamera proksi | Move sinematik umumnya ease-in/out (smootherstep); linear terasa robotik kecuali disengaja. Push-in contoh: 0,3–1,0 m (wide) selama shot 4–8 dtk pada panduan cinematic camera | Grafik velocity kamera, durasi move, fit easing |
| FOV / focal length ekivalen | Sudut pandang, kompresi perspektif, distorsi tepi | Dari rasio ukuran objek pada kedalaman berbeda, garis perspektif/vanishing point, atau metadata bila ada; laporkan sebagai estimasi | 24–35 mm establishing, 35–50 mm medium natural, 85–100 mm close-up terkompresi (panduan, bukan aturan). Satu lens per shot; perubahan focal di tengah shot = zoom | Estimasi FOV° + metode + rentang ketidakpastian; frame bukti perspektif |
| Parallax | Displacement lapisan foreground/midground/background selama move | Tracking fitur per lapisan; rasio displacement ternormalisasi | Minimal 3 pita kedalaman agar parallax terbaca pada panduan cinematic. Rasio mendekati invers kedalaman pada translasi lateral murni | Tabel displacement FG/MG/BG px dan rasio; overlay titik awal–akhir |
| Depth of field / rack focus | Ketajaman per lapisan (edge energy/Laplacian variance), perpindahan bidang fokus | Ukur Laplacian variance/gradient magnitude pada ROI tiap lapisan per frame | Rack focus contoh 0,8–1,5 dtk ease-in-out, mulai 0,3–0,5 dtk setelah beat pemicu. Blur disc besar = aperture lebar/focal panjang | Kurva ketajaman FG vs BG, frame sebelum/saat/sesudah rack |
| Shutter/motion blur kamera | Panjang blur latar searah move | Profil intensitas sepanjang arah flow | Shutter 180° adalah referensi film; blur jauh lebih panjang = shutter lambat/smear disengaja; tanpa blur pada move cepat terasa stroboskopik | Crop + panjang blur px vs langkah/frame |
| Stabilitas/jitter | Deviasi frekuensi tinggi dari lintasan kamera halus | Residual median flow setelah smoothing kurva move | Handheld disengaja memiliki pola; jitter acak 1-frame pada shot yang seharusnya terkunci = temuan render/tracking | Grafik residual, amplitudo jitter px |
| Framing/headroom/look room | Posisi subjek terhadap grid, ruang arah pandang/gerak | BBox subjek ternormalisasi; jarak ke tepi | Lihat §6; catat perubahan framing selama move, bukan hanya frame tengah | BBox awal/tengah/akhir shot |

Peringatan inferensi: dari video 2D saja, focal length dan jarak kamera tidak teridentifikasi unik (dolly-zoom adalah contoh ekstrem). Laporkan kombinasi yang konsisten dengan bukti, misalnya “FOV sempit + parallax lemah, konsisten dengan focal panjang dari jauh”, bukan “pasti 85 mm”.

## 6. Komposisi dan staging visual

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Grid thirds/golden ratio | Posisi fokus terhadap garis 1/3, 1/2, 0,382/0,618 | Overlay grid pada frame kunci; koordinat centroid fokus ternormalisasi | Thirds adalah heuristic; simetri tengah sah bila memang pesan visualnya. Catat deviasi dari titik grid terdekat (%W/%H) | Frame bergrid, koordinat fokus |
| Hierarki visual | Ranking elemen menurut ukuran, kontras, saturasi, ketajaman, isolasi, gerak | Ukur luas bbox, kontras lokal (ΔL), saturasi rata-rata ROI, edge density; uji thumbnail 10% dan blur | Satu hero/fokus utama; working memory ~3–4 chunk — batasi focal point utama sekitar 3 per beat pada panduan komposisi | Tabel ranking elemen + thumbnail test |
| Negative space | % frame yang “tenang” (varians/edge rendah), jarak fokus ke elemen terdekat | Segmentasi/edge density map; ukur area kosong di sekitar fokus | Ruang kosong mengisolasi fokus; frame penuh detail tanpa area istirahat dicatat sebagai risiko beban kognitif | Peta edge density, % area tenang |
| Leading lines/framing | Garis dominan menuju/menjauhi fokus, bingkai dalam bingkai | Deteksi garis (Hough) + anotasi manual; sudut garis terhadap fokus | Garis yang menunjuk keluar frame tanpa alasan melemahkan staging | Overlay garis, frame anotasi |
| Keseimbangan | Momen visual kiri–kanan/atas–bawah (luas × kontras × jarak dari pusat) | Hitung visual weight proksi per kuadran | Asimetri sah bila seimbang momen; catat kuadran dominan | Tabel bobot kuadran, centroid massa visual |
| Kedalaman lapisan | Jumlah pita FG/MG/BG, oklusi, skala relatif, atmosfer | Inventaris lapisan + parallax §5 + blur/kontras per lapisan | ≥3 pita kedalaman membantu parallax; satu bidang datar terasa seperti layout, bukan ruang | Diagram lapisan, frame berlabel FG/MG/BG |
| Safe area & UI platform | Elemen penting yang tertutup UI Shorts/Reels/TikTok | Overlay template safe zone 9:16 (lihat §11) pada frame kunci | Jangan menilai komposisi dari frame mentah saja; nilai juga versi dengan UI overlay | Frame + overlay UI |
| Konsistensi antarshot | Posisi/ukuran subjek, horizon, arah cahaya, palet antarcut | Bandingkan bbox, horizon y, palet, arah bayangan shot berurutan | Lompatan tanpa motivasi (jump cut tak disengaja) dicatat dengan besar lompatan px/% | Pasangan frame antarcut + delta terukur |

## 7. Warna dan grading

Grading dibedah sebagai distribusi, bukan selera: histogram luma/RGB, waveform, vectorscope, palet dominan + cakupan, saturasi, black/white point, dan pergeseran antarshot. FFmpeg `histogram` menyediakan mode levels, color/vectorscope (hue = posisi sudut, saturasi = jarak dari pusat), dan waveform; `signalstats` memberi metadata per frame YMIN/YLOW/YAVG/YHIGH/YMAX, UAVG/VAVG, SATAVG/SATMAX, HUEMED/HUEAVG, serta YDIF/UDIF/VDIF antarframe. [Sumber: FFmpeg histogram/signalstats](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Histogram luma | Distribusi gelap–terang, clipping hitam/putih, kontras | `signalstats` YMIN/YLOW(10%)/YAVG/YHIGH(90%)/YMAX per frame; histogram PNG frame kunci | YMAX menempel 255 / YMIN menempel 0 pada area luas = clipping; laporkan % piksel ≤16 dan ≥240, bukan hanya min/max | CSV signalstats, histogram frame kunci, % clipping |
| Waveform | Luma menurut posisi horizontal; subjek vs latar | FFmpeg `waveform` / `histogram=mode=waveform` | Bandingkan level subjek terhadap latar; subjek tenggelam bila rentang luma sama dengan latar di belakangnya | Gambar waveform frame kunci |
| Vectorscope | Hue dominan, saturasi, cast warna, skin-tone line bila ada kulit | FFmpeg `vectorscope` atau `histogram=mode=color` | Titik jauh dari pusat = saturasi tinggi; gumpalan bergeser satu arah = color cast. BT.709 untuk delivery web; catat color space sumber | Vectorscope frame kunci + bacaan hue dominan |
| Palet k-means | Warna dominan nyata + % cakupan frame | K-means seeded pada piksel subsample tetap (deterministik), k=5–8 per frame kunci; roll-up seluruh video | Contoh format bukti: `#232c28` 37% coverage. Satu aksen jenuh di atas substrat tenang = pola yang dapat ditiru; catat hex + coverage, bukan nama warna saja | Tabel hex/RGB/HSV + coverage % per shot dan keseluruhan |
| Saturasi | SATAVG, fraksi vivid, saturasi aksen vs substrat | `signalstats` SATAVG/SATHIGH; hitung % piksel S≥0,50 (HSV) | Fraksi vivid kecil + aksen kuat berbeda dari saturasi merata tinggi; laporkan keduanya | Time series SATAVG, vivid fraction per shot |
| Black/white point & kurva tonal | Titik hitam, putih, gamma/kurva S, lift/gain per channel | Persentil luma 0,1%/1%/50%/99%/99,9%; rata-rata RGB di shadow/mid/highlight | Shadow berwarna (mis. biru) vs netral menunjukkan split-toning; catat cast per zona tonal | Tabel persentil + cast shadow/mid/highlight |
| White balance / temperatur | Cast global, pergeseran hangat–dingin antarshot | Rata-rata U/V (Cb/Cr), estimasi illuminant dari area netral | Perubahan temperatur antarshot tanpa motivasi waktu/lokasi = temuan kontinuitas | UAVG/VAVG per shot, frame netral |
| Konsistensi grade antarshot | Delta palet/luma/saturasi antarshot berurutan | Bandingkan YAVG, SATAVG, palet k-means antarshot | Lonjakan besar pada cut yang seharusnya kontinu dicatat; perubahan besar pada bab baru dapat disengaja | Tabel delta antarshot |
| Warna sebagai narasi | Aksen muncul/hilang mengikuti beat; warna subjek vs dunia | Tracking coverage hue aksen per frame (mask HSV) | Catat frame aksen pertama muncul, puncak coverage, dan hubungannya dengan beat | Grafik coverage aksen vs waktu |

Perintah contoh:

```bash
ffmpeg -i input.mp4 -vf "signalstats,metadata=mode=print:file=stats.txt" -f null -
ffmpeg -i input.mp4 -vf "histogram=mode=color" -frames:v 1 vectorscope.png
ffmpeg -ss 00:00:05 -i input.mp4 -frames:v 1 -vf waveform waveform.png
```

## 8. Cahaya

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Arah key light | Azimuth/elevasi proksi dari highlight, bayangan, terminator | Anotasi posisi highlight & arah bayangan pada objek/subjek; bandingkan antarshot | Konsistensi arah antarshot; perubahan arah = motivasi waktu/sumber baru atau inkonsistensi | Frame berpanah arah cahaya |
| Rasio key:fill | Kontras sisi terang vs bayangan subjek | Rata-rata luma ROI sisi terang vs sisi bayangan (hindari specular) | Rasio rendah = flat/soft; tinggi = dramatis. Laporkan rasio stop: `log2(L_terang/L_bayangan)` | ROI + nilai luma + rasio stop |
| Rim/back light | Garis terang tepi subjek, pemisahan dari latar | Profil luma melintasi tepi subjek; lebar & intensitas rim | Rim membantu separasi terutama latar gelap; rim lebih terang dari key dicatat | Crop tepi + profil intensitas |
| Kekerasan bayangan | Lebar penumbra, ketajaman tepi bayangan | Profil intensitas melintasi tepi bayangan; ukur jarak transisi 10–90% | Penumbra sempit = sumber kecil/keras; lebar = sumber besar/soft | Profil bayangan, lebar penumbra px |
| Temperatur & warna cahaya | Cast highlight vs shadow, campuran sumber | Sampel warna area netral di highlight/shadow; vectorscope | Campuran hangat key + dingin fill adalah pola umum; catat hue tiap zona | Swatch highlight/shadow + hue |
| Falloff & vignette | Penurunan terang ke tepi/jarak | Rata-rata luma cincin konsentris / grid 3×3 | Vignette disengaja memusatkan mata; falloff tak merata tanpa sebab dicatat | Peta luma grid |
| Bloom/glow/emissive | Area piksel sangat terang, halo di sekitar sumber | % piksel luma ≥200; profil radial dari sumber emissive | Bright-mark density tinggi = banyak titik glow; bloom berlebihan membakar detail (putih datar) | % luma≥200, crop sumber glow |
| Flicker/strobe | Osilasi YAVG frekuensi tinggi | Time series YAVG; FFT/deteksi puncak | Flicker tidak disengaja vs strobe beat: cek sinkron dengan audio/beat | Grafik YAVG, frekuensi flicker |
| Ambient occlusion kontak | Penggelapan celah/kontak objek–lantai | Luma area kontak vs sekitarnya; ada/tidaknya shadow kontak | Tanpa bayangan kontak objek terasa melayang; catat kehadiran + kelembutan | Crop kontak objek |

## 9. Material dan tekstur

Dalam PBR metalness–roughness (glTF/Three.js/Blender Principled): base color adalah albedo tanpa cahaya/bayangan terpanggang, metallic praktis 0 atau 1 (di antara hanya untuk campuran seperti karat/tepi aus), roughness 0 = cermin sampai 1 = matte penuh, normal map membelokkan normal shading untuk detail kecil, AO menggelapkan celah dari cahaya tak langsung, emission adalah cahaya yang dikeluarkan permukaan, IOR ~1,5 untuk dielektrik umum (air 1,33). Albedo non-metal realistis berada kira-kira 0,02–0,85 linear; hitam/putih murni tidak realistis. [Sumber: PBR](#sumber)

Dari video jadi, parameter PBR asli tidak dapat dibaca persis; yang dibedah adalah **tanda visualnya**:

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter inferensi | Bukti |
|---|---|---|---|---|
| Roughness proksi | Ukuran & ketajaman highlight specular; kejelasan refleksi | Ukur diameter highlight relatif objek, gradien tepi highlight, kontras refleksi | Highlight kecil/tajam = roughness rendah (glossy/metal poles); highlight lebar/lembut = roughness tinggi (matte). Referensi kasar: plastik glossy specular kuat, karet lemah, kertas/plaster hampir nol | Crop highlight + ukuran relatif; label rentang roughness inferensi (mis. 0,1–0,3) |
| Metallic proksi | Refleksi berwarna mengikuti base color, diffuse lemah, kontras refleksi tinggi | Bandingkan warna highlight/refleksi vs warna diffuse; metal menintai refleksi, dielektrik highlight cenderung warna cahaya | Metallic inferensi biner 0/1; jangan melaporkan 0,5 tanpa bukti campuran | Swatch diffuse vs refleksi |
| Albedo/base color | Warna dasar setelah mengoreksi cahaya | Sampel area diffuse yang diterangi merata, hindari specular/shadow; catat hex | Hindari menyimpulkan albedo dari piksel berbayang/specular | Swatch + lokasi sampel |
| Normal/bump detail | Frekuensi & amplitudo detail permukaan, arah cahaya mengubah relief | Edge density ROI permukaan; perubahan relief saat cahaya/kamera bergerak | Detail yang ikut bergerak seperti cat = albedo; relief yang berubah dengan sudut = normal/bump | Crop permukaan 100%, edge density |
| Tekstur & skala | Ukuran motif relatif objek, pengulangan/tiling, arah serat | Ukur periode motif px, deteksi pengulangan (autokorelasi), arah dominan (FFT) | Tiling terlihat = periode berulang kuat; skala tekstur tidak masuk akal terhadap objek dicatat | Crop + periode motif + spektrum FFT bila perlu |
| Transparansi/refraksi | Opacity, distorsi latar di belakang objek, Fresnel tepi | Bandingkan latar melalui objek vs di luar; terang tepi saat sudut grazing | Kaca/air: roughness 0–0,1, transmission tinggi, IOR 1,33–1,52 sebagai referensi; Fresnel menguat di tepi | Crop tepi + perbandingan latar |
| Emission | Permukaan memancarkan cahaya, bloom, pengaruh ke sekitar | Luma permukaan vs sekitar, halo, perubahan cahaya sekitar saat emissive berubah | Emission tanpa pengaruh ke sekitar terasa tempelan; catat ada/tidaknya spill | Crop + % piksel terang |
| Subsurface/skin/lilin | Cahaya menembus tepi tipis, glow kemerahan | Warna tepi backlit vs area tebal | Kehadiran/ketiadaan dicatat kualitatif dengan crop | Crop backlit |
| Wear/dirt/edge wear | Kotoran di celah, tepi aus lebih terang/metalik | Peta variasi albedo/roughness proksi pada permukaan | Variasi terarah (celah gelap, tepi terang) terasa “hidup”; permukaan seragam sempurna terasa CG mentah | Crop detail permukaan |
| Resolusi tekstur efektif | Ketajaman tekstur relatif frame, mip/blur saat menjauh | Gradient magnitude ROI pada jarak berbeda | Tekstur pecah/blur saat close-up dicatat dengan ukuran subjek % frame | Crop 100% tanpa upscale |

## 10. Partikel dan efek

Partikel dibedah dalam satuan layar dan waktu: jumlah hidup di layar, diameter px, kecepatan px/detik, lifetime, laju emisi, gaya (gravitasi/drag/turbulensi), kurva ukuran/opacity/warna selama hidup. Hubungan dasar: partikel hidup ≈ laju emisi × lifetime; untuk burst, catat jumlah burst dan waktu sebar. [Sumber: particle parameters](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Count & density | Jumlah partikel hidup per frame, kepadatan per area | Segmentasi titik terang/warna khas; hitung connected components per frame | Laporkan count puncak & rata-rata, bukan “banyak”. Density menutupi subjek = risiko staging | Grafik count vs waktu, frame puncak |
| Ukuran | Diameter px (median, p10/p90), perubahan ukuran selama hidup | Ukur bbox komponen; tracking partikel contoh | Partikel <2 px pada 1080p mudah hilang oleh kompresi; catat ukuran relatif %W | Histogram diameter |
| Kecepatan & arah | px/detik, sebaran arah (cone angle), akselerasi | Optical flow ROI partikel / tracking titik | Cone sempit = jet; sebaran lebar = ledakan/debu. Catat kecepatan awal vs akhir (drag/gravitasi) | Histogram kecepatan/arah |
| Lifetime & emisi | Umur partikel contoh, rate/burst, fade in/out | Tracking dari lahir sampai hilang; count turunan | `alive ≈ rate × lifetime`; fade mendadak (pop) vs fade halus dicatat per frame | Kurva opacity partikel contoh |
| Gaya | Gravitasi (lengkungan lintasan), drag (pelambatan), turbulensi (wander) | Fit lintasan partikel contoh: parabola vs linear; residual | Gravitasi layar yang tidak konsisten dengan objek utama dicatat | Lintasan XY partikel contoh |
| Warna/opacity/blending | Warna lahir→mati, additive vs normal, bloom | Sampel warna partikel terhadap latar; cek penjumlahan terang saat tumpang tindih | Additive cepat membakar putih bila density tinggi; catat % piksel clipping di area efek | Swatch awal/akhir, % clipping |
| Interaksi | Tabrakan lantai, oklusi oleh subjek, bayangan/refleksi partikel | Amati frame kontak/okulusi | Partikel menembus subjek/lantai tanpa sebab = temuan | Frame kontak |
| Sinkron efek | Burst tepat pada impact/beat audio | Bandingkan frame burst pertama dengan frame impact & onset audio | Selisih dicatat dalam frame/ms (lihat toleransi sinkron §12) | Frame impact vs burst vs onset |

## 11. Transisi

Transisi adalah tanda baca: hard cut = kontinuitas (mayoritas edit sehat adalah hard cut), dissolve = waktu berlalu/mimpi, whip/match cut = relokasi/energi. Durasi mengendalikan pesan. [Sumber: transitions](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter awal | Bukti |
|---|---|---|---|---|
| Hard cut | 0 frame transisi; kontinuitas gerak/arah/posisi | Frame batas §2; vektor gerak sebelum/sesudah | Default; cut pada gerak menyembunyikan sambungan | Pasangan frame batas |
| J-cut / L-cut | Audio shot berikut masuk lebih awal (J) atau audio lama bertahan (L) | Bandingkan onset audio adegan baru dengan frame cut visual | Selisih lazim beberapa frame; catat frame/ms dan arah | Timeline audio vs cut |
| Dissolve/fade | Durasi blend, kurva opacity, titik tengah | Plot histogram correlation/YAVG; estimasi alpha per frame | 6–10 frame: pelembut halus; 12–24: mood/montage; 1–3 dtk: bab besar. Panduan lain: dissolve pendek 4–8 frame @24–25fps | Grafik alpha, frame awal/tengah/akhir |
| Dip to black/white | Durasi masuk, tahan, keluar | YAVG time series | Contoh 12–20 frame masuk + 12–20 keluar | Grafik YAVG |
| Whip pan/tilt | Durasi blur, arah, kecepatan puncak, kesesuaian arah kedua sisi | Flow latar + panjang blur per frame di sekitar cut | Total 6–14 frame termasuk blur; arah & kecepatan kedua sisi harus cocok, blur nyata di kedua sisi | Strip frame whip, kurva flow |
| Zoom punch/push blend | Ramp skala, durasi | Tracking skala subjek/frame | Push 100%→250–400% dalam 6–10 frame pada panduan transisi; catat faktor & frame | Kurva skala |
| Match cut / graphic match | Kesamaan bentuk/siluet/warna/komposisi frame keluar–masuk | Overlay siluet kedua frame; jarak centroid & rasio skala elemen yang dicocokkan | Posisi/skala elemen bersama harus cukup dekat agar mata menerima substitusi | Overlay dua frame + delta posisi/skala |
| Mask/wipe/shape reveal | Geometri mask, arah, easing tepi mask | Segmentasi area shot baru per frame; % area terungkap vs waktu | Catat kurva reveal (linear/eased) dan durasi; reveal simetris kaku terasa template | Kurva % area, strip frame |
| Morph/optical-flow blend | Warping wajah/tangan/struktur tipis di frame tengah | Inspeksi frame tengah 100%; artefak ghosting | Sesingkat mungkin (2–6 frame menyembunyikan warping pada panduan); frame tengah cacat dicatat | Crop frame tengah |
| Flash/bloom/light leak | Durasi & intensitas lonjakan terang | YAVG & % clipping per frame | 2–6 frame untuk beat hit; lebih lama meratakan warna | Grafik YAVG sekitar transisi |
| Speed ramp | Kurva kecepatan playback masuk/keluar cut | Spacing subjek/kamera sebelum–sesudah; duplikasi frame | Catat faktor ramp dan frame; ghosting interpolasi dicatat | Kurva spacing |
| Loop seam | Kesamaan frame terakhir vs pertama: komposisi, posisi, warna, audio | SSIM/histogram frame akhir vs awal; delta centroid subjek; kontinuitas audio | Frame akhir “berima” dengan frame pertama menaikkan replay; seam terlihat dicatat besar deltasnya | Pasangan frame loop + skor kemiripan |
| Cacat transisi | Black frame 1 frame, flash frame salah, audio pop | Frame diff ekstrem 1 frame, YAVG anjlok, waveform audio | Periksa tiap transisi frame-by-frame resolusi penuh | Daftar cacat + frame |

## 12. Tipografi, label, dan subtitle

Sumber berbeda memberi angka berbeda karena membedakan subtitle kalimat vs caption punchy 1–3 kata. Laporkan jenisnya, jangan mencampur ambang. Untuk 1080×1920: subtitle kalimat sekitar 56–72 px (satu panduan) sampai 64–72 px; caption punchy dapat 65–85 px (6–8% lebar) bahkan 140–150 px untuk 1–3 kata sebagai elemen grafis. Safe area: hindari kira-kira 250 px teratas, 400–420 px terbawah, 150 px kanan, 60 px kiri pada satu template; panduan lain memakai margin atas 12%, bawah 22%, kanan 13%, kiri 6%. Kecepatan baca subtitle ≤17 karakter/detik, maks 2 baris, durasi cue minimum ~0,8–1 detik. [Sumber: captions vertical](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Jenis teks | Hook text, label infografis, subtitle kalimat, caption kata-per-kata, CTA | Inventaris semua elemen teks per shot/beat | Tiap jenis dinilai dengan ambang berbeda | Daftar elemen teks + frame contoh |
| Ukuran relatif | Tinggi font px, cap-height, % lebar/tinggi frame | Ukur bbox glyph pada frame 100%; laporkan px @1080×1920 dan %W | Subtitle kalimat 56–72 px; di bawah ~48 px legibilitas ponsel turun. Caption 1–3 kata 6–8% lebar | BBox teks, ukuran terukur |
| Safe area | Jarak teks/elemen penting ke tepi & zona UI | Overlay safe zone; ukur margin px/% | Atas ~12–15%, bawah ~22–25%, kanan ~13%, kiri ~6% sebagai zona hati-hati; verifikasi dengan screenshot aplikasi terkini | Frame + overlay safe zone |
| Baris & panjang | Karakter/baris, kata/cue, jumlah baris | Transkrip cue + hitung | Vertikal: 20–26 karakter/baris (subtitle) atau 1–3 kata (caption punchy); maks 2 baris | Tabel cue |
| Durasi & kecepatan baca | Durasi cue, karakter/detik, gap antar-cue | Timestamp cue dari OCR/transkrip + frame muncul/hilang | ≤17 cps; cue ≥0,8–1 dtk; gap 0 atau ≥2 frame (gap 1 frame terasa flash) | Tabel cue: in/out frame, cps |
| Kontras & plate/outline | Rasio kontras teks vs latar terburuk, ketebalan outline, opacity plate | Sampel warna teks & latar di belakang glyph; hitung rasio WCAG | Target ≥4,5:1 teks normal; outline gelap 3–6 px atau plate 60–80% opacity pada panduan caption | Sampel warna + rasio terburuk |
| Animasi teks | Cara masuk/keluar (pop, slide, karaoke highlight), durasi, easing, overshoot | Tracking bbox/opacity teks per frame; §3 untuk spacing | Highlight kata aktif satu aksen; teks bergerak terlalu lama mengganggu baca. Catat frame masuk sampai stabil | Strip frame animasi teks |
| Sinkron teks–ucapan | Selisih cue muncul vs kata terucap; highlight vs kata | Forced alignment transkrip (WhisperX dsb.) vs frame cue | Catat offset ms per cue; teks mendahului ucapan jauh terasa spoiler, terlambat terasa lag | Tabel offset cue |
| Hierarki label | Ukuran/berat/warna label vs judul vs subtitle; jumlah font | Inventaris gaya teks | Maks ~2 keluarga font; satu aksen warna; label tidak mengalahkan subjek | Tabel gaya teks |
| Keterbacaan thumbnail | Teks hook terbaca pada ukuran feed | Kecilkan frame ke 10–25%, uji baca | Hook harus terbaca tanpa zoom; bila tidak, catat | Thumbnail test |
| Tabrakan teks–subjek | Teks menutupi wajah/subjek/label lain; label terpotong tepi | BBox teks vs bbox subjek; cek clipping | Teks di atas subjek utama atau terpotong = temuan dengan luas tumpang tindih % | Frame ber-BBox |

## 13. Audio: loudness, spektrum, sinkron

Target praktik short-form yang berulang di sumber: integrated loudness sekitar −14 LUFS untuk YouTube/Shorts, true peak ≤−1,0 sampai −1,5 dBTP, sample rate 48 kHz. Loudness range (LRA) yang disarankan bervariasi menurut sumber/jenis: sekitar 5–7 LU untuk TikTok/Reels/Shorts, 7–9 LU YouTube, sampai ≤11 LU pada panduan lain — laporkan nilai terukur dan konteksnya, jangan memaksakan satu angka. Platform menormalisasi: mix terlalu keras diturunkan (distorsi tetap), mix terlalu pelan dapat tetap pelan. [Sumber: loudness](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter | Bukti |
|---|---|---|---|---|
| Integrated loudness | LUFS seluruh file (gated, K-weighted) | FFmpeg `loudnorm=I=-14:TP=-1:LRA=11:print_format=json` (pass ukur) dan/atau `ebur128` | Target ≈−14 LUFS Shorts/YouTube; ukur file ekspor akhir, bukan sesi. Selisih ≤0,5 LU dari target umumnya cukup pada workflow two-pass | JSON loudnorm: input_i, input_tp, input_lra, input_thresh |
| True peak | dBTP termasuk inter-sample peak | `loudnorm`/`ebur128` true peak; bukan sample peak meter biasa | ≤−1,0 dBTP; −1,5 dBTP memberi headroom codec lebih aman | Nilai dBTP + timestamp peak |
| Loudness range & momentary | LRA, short-term loudness per beat, bagian terpelan/terkeras | `ebur128` time series; loudness per segmen narasi | LRA besar berisiko baris pelan hilang di speaker ponsel; cek segmen, bukan hanya total | Grafik short-term LUFS, LRA |
| Voice vs bed | Level narasi vs musik/SFX, ducking | Ukur stem bila tersedia; bila tidak, bandingkan segmen bicara vs jeda, spektrum masking | Bed di bawah suara: panduan berkisar musik −24 s.d. −32 dB di bawah narasi / voice 4–8 dB di atas bed tergantung definisi; ducking sidechain contoh attack 25–40 ms, release 300–500 ms, depth 6–10 dB | Estimasi selisih level + metode; spectrogram |
| Spektrum suara | Energi pita: rumble <100 Hz, boxy 300–500 Hz, presence 1–4/3–5 kHz, sibilance 5–8 kHz | FFT/spectrogram (FFmpeg `showspectrumpic`, librosa, Audacity); rata-rata spektrum segmen bicara | High-pass suara 75–100 Hz umum; kejelasan kata hidup di 1–4 kHz; sibilance berlebih di 5–8 kHz dicatat | Spectrogram + energi per pita (dB relatif) |
| Spektrum musik/SFX | Masking pita vokal, sub-bass tak terdengar di ponsel, whoosh/pop | Spectrogram segmen musik; bandingkan pita 250 Hz–2,5/3 kHz terhadap suara | Carve EQ musik 2–4 dB di sekitar 1–3 kHz adalah praktik yang dicatat sumber; SFX peak jauh di atas suara memicu normalisasi | Spectrogram + catatan masking |
| Dinamika & kompresi | Crest factor, konsistensi antarbaris, pumping | Peak vs RMS/LUFS per baris narasi; dengar + ukur gain reduction proksi | Baris TTS terpisah sering beda level; normalisasi per baris. Kompresor suara contoh 3:1, attack 10 ms, release 80 ms, reduksi 3–6 dB | Tabel LUFS per baris |
| Jeda & napas | Durasi silence antarfrasa, dead air awal/akhir | FFmpeg `silencedetect=noise=-40dB:d=0.1` (sesuaikan), transkrip timestamp | Potong jeda >~0,3 dtk pada konteks retention tertentu; hook: bicara mulai frame pertama, tanpa napas pembuka | Daftar interval silence |
| Tempo bicara | Kata/menit, suku kata/detik, akselerasi | Transkrip + timestamp kata | Laporkan wpm total dan per beat; tempo berubah mengikuti beat atau monoton dicatat | Tabel wpm per beat |
| Onset & beat musik | Timestamp onset SFX/beat, BPM, downbeat | librosa onset/beat tracking; verifikasi manual waveform | Cut/impact yang menempel beat dicatat selisih ms-nya | Daftar onset + BPM |
| Sinkron audio–visual | Offset suara terhadap gambar untuk impact, bibir, caption, cut | Cari cue bersama (impact, konsonan bibir tertutup, clap); ukur frame visual vs onset audio; cross-correlation envelope bila relevan | Detektabilitas ITU-R BT.1359-1: suara mendahului +45 ms / terlambat −125 ms; acceptability +90/−185 ms. Target produksi ucapan ±40 ms; audio mendahului lebih cepat terasa salah daripada terlambat | Tabel offset per cue (ms + frame), arah tanda dijelaskan |
| Drift sinkron | Offset berubah dari awal ke akhir | Ukur cue di awal, tengah, akhir | Offset konstan ≠ drift; perbaiki berbeda. Satu koreksi global tidak menyelesaikan drift | Offset vs waktu |
| Artefak | Clipping, pop klik, noise floor, reverb ruang, artefak TTS | Waveform zoom, `astats`, dengar headphone + speaker ponsel | Noise floor, pop pada cut, dan sibilance dicatat dengan timestamp | Daftar artefak + timestamp |
| Loop audio | Kontinuitas akhir→awal, klik seam | Waveform/spektrum frame akhir vs awal | Seam klik atau level melonjak dicatat | Crop waveform seam |

Perintah contoh:

```bash
ffmpeg -i input.mp4 -map 0:a -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null -
ffmpeg -i input.mp4 -map 0:a -af ebur128=peak=true -f null -
ffmpeg -i input.mp4 -map 0:a -af silencedetect=noise=-40dB:d=0.1 -f null -
ffmpeg -i input.mp4 -lavfi showspectrumpic=s=1920x540 spectrogram.png
```

## 14. Narasi dan struktur beat

Short-form dibedah sebagai kontrak retensi: hook membuka loop, body menjaga celah, payoff menutup loop, loop/CTA mengembalikan ke awal. Angka antar-sumber bervariasi (pattern interrupt tiap 3–5 detik pada satu panduan, 6–10 detik pada panduan lain; cut awal tiap 1,2–2,5 detik pada panduan lain) — yang dicatat adalah pola video yang dibedah, lalu dibandingkan, bukan dipaksa ke satu resep. [Sumber: short-form structure](#sumber)

| Teknik | Apa yang diukur | Cara mengukur | Ambang/parameter pembanding | Bukti |
|---|---|---|---|---|
| Hook 0–1 / 0–3 dtk | Frame pertama: subjek, gerak, teks; kalimat pertama; loop yang dibuka | Inspeksi frame 0, 0,5, 1, 3 dtk; transkrip kalimat pertama; uji mute + thumbnail | Hook visual + verbal bersamaan; teks hook tampil sejak frame awal; tanpa logo/intro. Penonton memutuskan ~1,7–3 dtk menurut sumber | Strip frame hook + transkrip + janji payoff yang dibuka |
| Open loop & payoff | Pertanyaan/celah yang dibuka, kapan dijawab, apakah dijawab terlalu awal | Beat sheet manual dari transkrip + shot list | Satu ide/payoff per video; payoff tidak dibocorkan di setup | Beat sheet dengan timestamp buka/tutup loop |
| Beat sheet | Hook, setup, eskalasi, turn, payoff, CTA/loop; durasi tiap beat | Gabungkan transkrip, shot list, perubahan visual | Contoh 30 dtk: hook 0–2, konteks 2–6, eskalasi 6–16, turn 16–24, resolusi 24–30. Contoh 60 dtk: hook 0–3, tension 3–15, payoff 15–50, CTA 50–60 | Tabel beat: waktu, frame, isi, fungsi, visual, audio |
| Informasi baru per beat | Tiap beat menambah fakta/emosi/obstacle atau hanya mengulang | Anotasi beat: informasi baru apa | Beat tanpa informasi baru dan tanpa reset atensi = kandidat dead air | Kolom “informasi baru” per beat |
| Pattern interrupt | Perubahan skala, cut, speed ramp, teks slam, sting, silence mendadak | Daftar interrupt + interval antar-interrupt | Pembanding 3–5 dtk (agresif) s.d. 6–10 dtk (longgar); catat pola aktual | Timeline interrupt |
| Cut rhythm | Interval cut, terutama 5 detik pertama vs sesudahnya | Shot list §2 | Pembanding: cut tiap 1,2–2,5 dtk di awal pada satu panduan; 30 dtk ≈8–14 shot pada panduan lain | Grafik interval cut |
| Kurva ketegangan | Skala shot, kecepatan gerak, loudness, saturasi, tempo bicara per beat | Gabungkan metrik §3/§7/§13 per beat | Eskalasi harus terlihat di metrik, bukan hanya klaim; payoff adalah puncak atau pelepasan yang jelas | Grafik multi-metrik per beat |
| Payoff frame | Frame resolusi yang layak screenshot: kejelasan, komposisi, teks | Inspeksi frame payoff + thumbnail test | Payoff terbaca mute dan kecil | Frame payoff beranotasi |
| CTA | Satu ajakan jelas, posisi safe zone, durasi | Transkrip + bbox teks CTA | Satu CTA; tidak tertutup UI bawah | Frame CTA + safe overlay |
| Loop | Frame/kalimat akhir menyambung ke awal | §11 loop seam + transkrip akhir/awal | Kalimat akhir dapat mengalir ke kalimat pertama; visual akhir berima dengan awal | Pasangan frame + transkrip seam |
| Rewatch detail | Detail latar/callback yang baru terlihat putaran kedua | Inspeksi frame padat; daftar callback | Dicatat sebagai mekanisme rewatch, bukan hiasan | Daftar detail + timestamp |
| Klaim & bukti visual | Klaim narasi ditunjukkan visual atau hanya dikatakan | Petakan tiap klaim ke shot/bukti visualnya | Klaim tanpa bukti visual pada explainer = temuan staging | Tabel klaim → bukti visual → timestamp |

## 15. Format laporan bedah (template bukti)

Setiap laporan bedah satu video minimal memuat:

```markdown
# Bedah: [judul/ID] — [durasi]s, [W×H], [fps]fps
Sumber file: ... | SHA-256: ... | Tanggal bedah: ... | Tool & versi: ...

## Ringkasan temuan (fakta dulu, inferensi ditandai)
1. ...

## Shot list
| Shot | Frame in–out | Waktu | Durasi | Skala/angle | Kamera | Isi | Transisi keluar |

## Beat sheet
| Beat | Waktu | Narasi | Visual | Audio | Fungsi | Informasi baru |

## Aksi kunci (timing/spacing)
[tabel frame per aksi + spacing chart + fit easing]

## Warna/cahaya/material/partikel
[palet hex+coverage, YAVG/SATAVG, arah cahaya, inferensi material, count partikel]

## Teks
[tabel cue: teks, frame in/out, ukuran, posisi, cps, kontras]

## Audio
[LUFS, dBTP, LRA, spektrum, silence, offset sinkron per cue]

## Yang dapat ditiru (parameter, bukan aset)
[daftar parameter terukur]

## Ketidakpastian
[hal yang tidak dapat disimpulkan dari video jadi]
```

### Skema CSV yang disarankan

- `shots.csv`: `shot_id,frame_in,frame_out,t_in,t_out,duration_frames,shot_scale,camera_move,transition_out,score`
- `tracks.csv`: `frame,t,object_id,cx,cy,w,h,angle,confidence`
- `spacing.csv`: `action_id,frame,t,dx,dy,dist_px,dist_pct_w,velocity,acceleration`
- `color.csv`: `frame,t,yavg,ylow,yhigh,satavg,huemed,ydif,palette_hex,palette_coverage`
- `cues.csv`: `cue_id,text,frame_in,frame_out,t_in,t_out,cps,font_px,x,y,w,h,contrast`
- `audio_events.csv`: `event_id,type,t_audio,t_visual,offset_ms,note`
- `beats.csv`: `beat,t_in,t_out,narration,visual,audio,function,new_information`

## 16. Gerbang mutu bedah (quality gates)

Bedah dianggap selesai hanya bila:

- [ ] Jumlah frame hasil ekstraksi cocok dengan probe; VFR ditangani dengan PTS.
- [ ] Setiap cut terdeteksi otomatis diverifikasi manual pada frame batas; dissolve/fade dicari dengan metode jendela, bukan hanya antarframe.
- [ ] Setiap klaim easing didukung tabel spacing + fit residual, bukan kesan.
- [ ] Setiap klaim kamera didukung flow/parallax ≥2 lapisan (idealnya 3) dan ketidakpastian FOV dinyatakan.
- [ ] Palet dilaporkan sebagai hex + coverage; histogram/saturasi dari data per frame.
- [ ] Inferensi material diberi rentang dan label inferensi.
- [ ] Teks diukur terhadap safe area dengan overlay UI, bukan frame mentah saja.
- [ ] Loudness diukur pada file akhir; sinkron diukur per cue dengan tanda arah yang jelas.
- [ ] Beat sheet menghubungkan narasi, visual, dan audio pada timestamp yang sama.
- [ ] Fakta, inferensi, dan penilaian terpisah; tidak ada parameter produksi yang diklaim pasti dari video jadi saja.
- [ ] Semua angka dapat direproduksi: perintah tool, threshold, dan versi dicatat.

## 17. Batasan forensik dari video jadi

- Parameter asli (keyframe, kurva editor, roughness persis, focal length persis, stem audio) umumnya **tidak teridentifikasi unik** dari render akhir. Yang dapat direkonstruksi adalah perilaku yang setara secara visual.
- Kompresi platform mengubah detail halus: partikel kecil, grain, teks tipis, dan warna gelap. Bedah file sumber bila tersedia; bila hanya unduhan platform, catat bitrate/resolusi unduhan sebagai batas bukti.
- Optical flow gagal pada area tanpa tekstur, oklusi, perubahan cahaya besar, dan gerak sangat cepat; validasi dengan tracking manual pada pose kunci.
- Saliency/eye-tracking proksi bukan data mata penonton sungguhan.
- Ambang retention/loudness/caption adalah praktik yang berubah mengikuti platform; periksa ulang berkala dan catat tanggal sumber.

## Sumber

### Timing, spacing, 12 prinsip
- Timing, Spacing and Easing — https://interactiveprimer.com/concepts/computer-science/computer-animation/principles/timing-spacing-and-easing
- The Twelve Principles — https://interactiveprimer.com/concepts/computer-science/computer-animation/principles/the-twelve-principles
- Timing and spacing (pixel rules, ambang ms/frame) — https://pixeli.pebbly.space/knowledge/rules/40-timing-and-spacing
- How motion design works: timing, spacing and easing (perhitungan px/frame) — https://semenklenov.com/journal/how-motion-design-works/
- Principles of Animation: a practical CGI guide — https://semenklenov.com/journal/principles-of-animation/
- Timing and spacing in animation, explained — https://www.star-beast.com/guides/timing-and-spacing-explained.html
- Understanding 12 Principles of Animation — https://www.pluralsight.com/resources/blog/software-development/understanding-12-principles-animation
- 12 Principles of Animation Reference Guide — https://animationreference.org/resources/12-principles-of-animation-reference

### Optical flow dan frame differencing
- Detecting Moving Objects in Videos with Python and OpenCV — https://xbe.at/python/detecting-moving-objects-in-videos-with-python-and-opencv
- Motion Detection, Optical Flow and Object Tracking — https://tutorialscenter.com/computer-vision/motion-and-tracking
- OpenCV 5 Farneback Optical Flow — https://www.funvisiontutorials.com/blog/opencv-5-farneback-optical-flow-cpp/

### Shot detection
- What Is Shot Detection? (threshold PySceneDetect/FFmpeg) — https://valmera.io/glossary/shot-detection
- How to Build a Video Shot Boundary Detection Pipeline with PySceneDetect — https://agentbus.sh/posts/how-to-build-a-video-shot-boundary-detection-pipeline-with-pyscenedetect/
- Scene Segmentation and Temporal Boundary Detection — https://app.skillstechtalk.com/lessons/mmai-video-02/read

### Kamera, parallax, komposisi
- Cinematic Camera (FOV, lens, move, rack focus) — https://skillmd.com/skills/axeldiaza2g/cinematic-camera
- Camera Animation, Scene Composition and Visual Presentation Technologies — https://eduhakimov.github.io/animatsiya/en/1_Maruza_darslari/12_Kamera_animatsiyasi_sahna_kompozitsiyasi_va_vizual_tasvirlas.html
- Parallax In Cinematography — https://aeliavision.com/parallax-guide/
- Composition & Focal Point (Rule of Thirds, F/Z patterns) — https://www.uiuxatlas.com/lessons/visual-design/composition-and-focal-point/
- Layout And Composition (hierarki, kontras WCAG) — https://skillmd.com/skills/jpoindexter/layout-and-composition
- Composition and visual hierarchy — https://learnspace.io/courses/airgallery-art-fundamentals/lessons/composition-and-visual-hierarchy

### Warna, histogram, palet
- FFmpeg histogram filter (levels/vectorscope/waveform) — https://ffmpeg.org/pipermail/ffmpeg-cvslog/2013-February/060494.html
- signalstats FFmpeg filter docs — https://ayosec.github.io/ffmpeg-filters-docs/8.1/Filters/Video/signalstats.html
- Analyze Video Signal Statistics with the signalstats Filter — https://www.ffmpeg-cookbook.com/en/articles/signalstats/
- jaimenbell-video-digest (k-means palette, luma, vivid fraction) — https://pypi.org/project/jaimenbell-video-digest/0.1.0/
- Introduction to Audiovisual Transcoding, Editing, and Color Analysis with FFmpeg — https://bmschmidt.github.io/en/lessons/introduction-to-ffmpeg/

### Cahaya, material, tekstur, partikel
- The role of material, texture and lighting in an animated scene — https://eduhakimov.github.io/animatsiya/en/1_Maruza_darslari/06_Material_tekstura_va_yoruglikning_animatsion_sahnadagi_ahami.html
- Giving objects materials and textures (tabel material referensi) — https://eduhakimov.github.io/animatsiya/en/2_Laboratoriya_ishlari/09_Obyektlarga_material_va_tekstura_berish_hamda_ularni_animats.html
- PBR materials (metallic/roughness) — https://pixijs.com/3d/guides/components/materials/pbr
- Materials, textures & lighting (nilai PBR tipikal) — https://www.zachsimms.com/3d/fundamentals/materials-lighting/
- After Effects Effects with Built-in Tools (partikel dalam px/count) — https://www.agskills.dev/scenario-labs/skills/scenario-after-effects-vfx
- Effects / particle emitters (rate, lifetime, speed) — https://feather-engine.com/docs/presentation/effects/
- Particles (count ÷ lifetime) — https://docs.arclip.design/creators-engine/authoring/particles/

### Transisi
- Mastering Video Transitions: A Practical Editing Guide — https://domer.io/blog/mastering-video-transitions-practical-guide
- How to Set Up Video Transitions: A Practical Editing Guide — https://domer.io/blog/video-transitions-editing-guide
- Complex Video Transitions: From Hard Cuts to AI Morphs — https://domer.io/blog/complex-video-transitions-workflow-guide
- Smooth Video Transitions: A Practical AI Editing Workflow — http://orelon.ai/blog/smooth-video-transitions-ai-workflow-guide

### Tipografi dan subtitle vertikal
- Captions for Vertical Video That Stay Readable on Phones — https://annodex.org/captions-for-vertical-video
- TikTok and Reels captions: size and safe zones — https://kreade.app/en/blog/tiktok-reels-captions
- caption-styling skill (cue, cps, safe area) — https://mcpfield.com/en/skills/caption-styling
- Subtitle Font Size for Reels, Shorts and TikTok (px) — https://capsai.co/blogs/subtitle-font-size-for-reels-shorts-and-tiktok

### Audio: loudness, spektrum, sinkron
- Loudness for Shorts — https://www.rotreel.com/blog/shorts-audio-loudness
- Mastering Audio for Faceless YouTube and AI Podcasts (LUFS targets) — https://theloz33-bot.github.io/omong-studio-journal/posts/faceless-podcast-audio-mastering-lufs/
- EBU R128 (-14.0 LUFS) Loudness Mastering for YouTube Shorts, TikTok & Reels — https://clippr.studio/guides/ebu-r128-lufs-audio-mastering-for-shorts.html
- LUFS for YouTube — https://www.getloopmaker.com/blog/lufs-for-youtube-audio-guide/
- Two-pass EBU R128 in ffmpeg — https://dev.to/linkguardtools/two-pass-ebu-r128-in-ffmpeg-hit-14-lufs-and-know-the-true-peak-you-actually-got-435n
- What "In Sync" Means: ITU-R BT.1359 lip-sync windows — https://www.forasoft.com/learn/audio-for-video/articles-audio/lip-sync-itu-r-bt-1359-tolerance-windows
- Matching Audio to Video: Beat Timing and Sync Checks — https://blog.clipnova.io/blog/matching-audio-to-video

### Narasi dan struktur beat short-form
- Iart Short Form Video (retention arc, open loop) — https://skillmd.com/skills/jefflin0811/iart-short-form-video
- Short-Form Video That Holds Attention — https://orelon.ai/blog/short-form-video-engagement-playbook
- Video Storytelling Techniques That Hook Social Audiences — https://domer.io/blog/video-storytelling-techniques-social-audience
- The Anatomy of a 60-Second Video — https://brandexvideo.com/blog/anatomy-of-a-60-second-video-hook
