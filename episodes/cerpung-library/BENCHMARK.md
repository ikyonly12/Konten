# Benchmark iterasi 3 — The Library Fine That Bought the Library (48s, naskah BARU)

Hook frame 0: buku overdue hero + slip DUE 1986 + display "FINE DUE —
ONE BOOK $241,460", kata "Two"@0,0 dtk. Payoff deed "we pay you... with
the library"@~37 dtk + kunci, akhir stamp ALL FINES $0.00 + "Who owes
who?" + loop framing insert hook. Render Actions run 50668998842
(40 shard, mezzanine CRF10 PNG BT.709), master 1080x1920 48,0 dtk
**17,70 Mbps** (video 17,49), WA 720x1280 CRF17.

## Audio: ElevenLabs (izin user, API langsung; key tidak ditulis ke mana pun)
- Casting ORTIZ Jessica F0 212 Hz, WALTER Liam 146 Hz, CHAIR Brian 117 Hz.
- Verbatim whisper 97/102 = 95,1% (angka digit whisper dinormalisasi).
  Master -14,01 LUFS-I, TP -2,49 dBTP, **LRA 4,00 LU**. Caption 100 kata.
- Gate: `episodes/cerpung-library/gate.py` PASS, `node
  scripts/cerpung-library-gate.mjs` PASS (data+bbox, CU≥45%).

| Sumbu | Library | Pembanding |
|---|---|---|
| Shot | 36 shot/48dtk (1,33dtk), reframing kontinu | parking 36; pachinko 1,8dtk |
| CU kepala | min 48,1% lebar frame (gate ≥45%) | pachinko ~45% |
| Caption | (540,1620)=84,4%, 1 kata statis, bebas teks insert (bbox) | vending menimpa insert |
| Value | **luma 178,3** meanRGB 173,5 piksel gelap 8,6% | pachinko 176; parking luma 126/mean 160 |
| Frame-diff@0,5dtk | mean 40,7 median 34,6 near-static 0%, 5dtk akhir 37,5 | parking 51,8/37,7/40,0 |
| Oklusi patron | maks 7,4% frame/extra, di belakang | gate ≤8% |
| Reveal | $500/bln@10,8 appraisal@24,4 deed@37,0 $0@43,2 ter-gate | tidak bocor |
| Dunia | 1 interior perpustakaan: rak, jendela, counter RETURNS, meja baca, globe, jam | e6 peta zona |
| Hook visual | buku+slip DUE 1986+display frame 0 | parking mobil polisi lemah |

Sisa jujur: wide shot karakter kecil + jendela mendominasi, signage
PUBLIC LIBRARY terpotong atas di wide; charter menutup mulut Walter
(wajah/mata terlihat); kunci kecil di CU; caption CU menimpa torso;
frame-diff di bawah parking (jendela terang flat); piksel gelap 8,6%
sedikit di atas target 8%.
