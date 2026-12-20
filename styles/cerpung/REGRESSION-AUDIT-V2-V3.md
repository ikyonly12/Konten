# Audit regresi v2 → v3 (post-mortem downgrade) + pemulihan v4

User menilai klip motion test (v2) "udah bagus banget", klip v3 long-take
"downgrade / flat". User hanya meminta ganti karakter/kamera/shadow/prop —
bukan menurunkan kualitas visual. Audit ini mengukur apa yang hilang dan
mengapa, supaya tidak terulang.

## Penyebab akar

Scene **ditulis ulang** dari `CerpungMotionTest.tsx` (1234 baris) menjadi
`CerpungV3.tsx` (713 baris) alih-alih menerapkan perbaikan di atas basis
yang disetujui. Lapisan atmosfer/grade yang membuat v2 terasa hidup tidak
ikut terbawa. Encode WhatsApp juga turun tanpa disadari.

## Lapisan yang hilang/dilemahkan (terukur)

| Lapisan | v2 (disetujui) | v3 (downgrade) |
|---|---|---|
| Partikel salju 3 bidang | bg 650 + mid 600 + FG bokeh 120 | 1 sistem points 700, tanpa bokeh FG |
| Debu cahaya emas | 170 | hilang |
| Sparkle dek salju | 240 | hilang |
| Beam mercusuar + shaft lampu | cone fresnel-soft berlapis, menyapu | hilang (halo saja) |
| Mist kedalaman | 7 lembar melayang | hilang |
| String lights + festoon | 32 + 12 bohlam berpendar | hilang |
| Kapal menjawab (blink+refleksi) | ada | hilang |
| Steam/asap cerobong | 3 sumber × 5 sprite | hilang |
| Napas uap karakter | ada | hilang |
| Scarf tail + pompom secondary | ada | hilang |
| Jejak kaki muncul, sled, bucket, icicles | ada | hilang (crate/barrel saja) |
| Refleksi dek basah + grain | streak lampu/lentera + grain | hilang |
| Backdrop pinus + glitter bulan | 26 pinus + streak | 16 pinus, tanpa glitter |
| Grade split cool/warm + vignette DOM | ada | vignette saja |
| Judul THE LAST LIGHT | ada | hilang |
| Frame-diff mean (270×480 gray) | **6,32** | **2,94** (−53%) |
| Near-static | 0,0% | 2,0% |
| Bitrate master 1080×1920 | **17,98 Mbps** | **11,52 Mbps** (−36%) |
| Bitrate WhatsApp 720×1280 | **3,59 Mbps** | **1,53 Mbps** (−57%) |
| Baris scene | 1234 | 713 (−42%) |

Yang v3 perbaiki dengan benar (dipertahankan di v4): rig tangan FK +
layering, fokus tiba bersama aksi, long take nol cut, shadow arah cahaya
menapak, tekstur permukaan, prop dipegang 2D.

## Pemulihan v4

`CerpungV4.tsx` (1277 baris) = salinan basis v2 utuh + 6 perbaikan v3
ditempel di atasnya, tanpa membuang lapisan visual apa pun. Bukti
berdampingan: `stills-v4/compare-v2-v3-v4.png` (baris v2/v3/v4, frame
setara 60/180/335/440).

## Referensi tambahan user (savana/cheetah, 20,1 dtk, 720×1280)

Dibedah dengan protokol cerpung; karakter/IP-nya tidak ditiru.
Diambil yang berguna untuk hidup/immersive:
- **Detail instancing** (klaim on-screen 75.018 points rumput/biji) →
  padanan kita: partikel berlapis terukur (salju/debu/sparkle) + set
  dressing padat; angka instancing jadi gate, bukan klaim.
- **Bounce light** (sky + bounce) → hemisphere + point light praktis
  (lampu/lentera) sudah di basis; dinyatakan wajib di checklist.
- **Shadow map besar** → kita 2048 + contact/cast shadow kartu; 4096
  tidak diambil (biaya render shard, selisih tak terbaca di ponsel).
- **Dust clouds/seeds effects** → debu emas + sparkle + mist wajib.
- **Freeze-frame + narator** ("STOP") → teknik hook/storytelling dicatat
  di bible: freeze ≤1 dtk untuk punchline, dunia tetap bernapas.
- **Morph payoff** (cheetah→kucing) → struktur payoff transformasi
  dicatat untuk niche cerita; tidak diterapkan di klip bukti ini.
- **Karaoke kata-per-kata** → subtitle kapsul kita naik kelas: highlight
  kata aktif mengikuti VO (gate verbatim tetap).
Tidak diambil: badge UI "layer checklist" (gimmick meta, cepat basi),
karakter fotoreal hewan (di luar gaya kartu + risiko IP/aset), orbit
kamera lebar (melanggar yaw budget anti-gepeng), jatuh top-down
(karakter kartu terlihat gepeng dari atas).
