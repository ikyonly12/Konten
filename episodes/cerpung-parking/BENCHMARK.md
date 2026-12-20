# Benchmark iterasi 2 — The Town That Sells Parking Tickets to Itself (48s, naskah BARU)

Hook "$40,000 OWED BY TOWN HALL" frame 0, kata "Forty"@0,0 dtk, payoff
display flip $100->$1,000 pada kata "thousand"@31,88, akhir meteran
terakhir $0.00 TOWN BANKRUPT + "Who pays who?" + loop framing insert hook.
Render Actions run 50667121340 (40 shard, mezzanine CRF10 PNG BT.709),
master 1080x1920 48,0 dtk **17,7 Mbps**, WA 720x1280 CRF17.

## Audio: ElevenLabs (izin user, API langsung; key tidak ditulis ke mana pun)
- Casting ROSA Jessica F0 213 Hz, SAM Liam 134 Hz, MAYOR Brian 113 Hz.
- Verbatim whisper 97/100 = 97%. Master -14,04 LUFS-I, TP -2,24 dBTP,
  **LRA 6,10 LU**. Caption 100 kata sinkron whisper + envelope VO asli.
- Gate: `episodes/cerpung-parking/gate.py` PASS, `node
  scripts/cerpung-parking-gate.mjs` PASS (data+bbox).

## Perbaikan audit vending yang terbukti di still/contact sheet
- Caption TIDAK menimpa teks insert: teks memo/ledger/display di zona
  atas frame, band bawah insert kosong; gate cek bbox caption vs bbox
  teks insert (6 insert) = tidak overlap. Terverifikasi mata f405/f750.
- Crop slot benar: kamera slot ditarik mundur+dipusatkan, seluruh slot
  + label COINS + display $1,000 utuh dalam frame (f1310).
- Display insert tidak lagi latar gelap/blown-out: layar terang biru
  muda, teks merah jenuh (perbaikan dari still: multiplier 1,25->0,92).

| Sumbu | Parking | Pembanding |
|---|---|---|
| Shot | 36 shot/48dtk (1,33dtk), reframing kontinu | pachinko 1,8dtk; e6 beat 2,1dtk |
| CU kepala | min 48,1% lebar frame | pachinko ~45% |
| Caption | (540,1620)=84,4%, 1 kata statis, bebas teks insert | vending caption menimpa insert |
| Value | mean 160, luma 126, piksel gelap 12,2% | pachinko 176; vending 172/12,4% |
| Frame-diff@0,5dtk | mean 51,8 median 37,7 near-static 0%, 5dtk akhir 40,0 | vending 46,7/33,0/44,5 |
| Oklusi antrean | maks 7,4% frame/extra, di belakang | gate <=8% |
| Reveal | memo 40%@12,9 ledger $1M@24,4 $1,000@31,88 $0.00@45,4 ter-gate | tidak bocor |
| Dunia | 1 alun-alun koheren: balai kota, kios meteran, mobil polisi/pemadam, toko, pohon | e6 peta zona |

Sisa jujur: value 160 masih di bawah pachinko 176 (seragam navy + fasad
beige; piksel gelap 12,2% > target 8%); mobil polisi hanya sebagian
terlihat di tepi wide (bukti visual hook bertumpu teks display); extras
antrean sederhana; rambut samping wali kota terbaca seperti penutup
telinga; caption di CU menimpa torso/badge (bukan wajah/teks cerita).
