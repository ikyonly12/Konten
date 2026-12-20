# The Town That Sells Parking Tickets to Itself — benchmark cerpung iterasi 2 (naskah BARU)

Aturan user: tiap uji naskah baru. 48 dtk, hook angka paradoks <1,5 dtk
tanpa sapaan, payoff denda flip $100->$1,000 + ledger "town owes itself
$1,000,000", akhir meteran terakhir $0.00 BANKRUPT + "Who pays who?" +
loop framing insert hook ($40,000 di kaca mobil polisi).

## Logline
Kota kecil, target 100 tilang/hari, cuma 12 mobil — semuanya mobil dinas.
Petugas menilang mobil polisi, truk pemadam, mobil wali kota. Wali kota
membayar denda ke kotanya sendiri; uang berputar, tapi prosesor pembayaran
mengambil 40% tiap transaksi, jadi tiap putaran kota makin miskin. Solusi
wali kota: denda naik jadi $1,000. Kota bangkrut oleh tilangnya sendiri.

## Naskah (17 baris, ~102 kata)
1. ROSA (petugas): "Forty thousand dollars. From our own police car." [insert tilang pink $40,000 di kaca mobil polisi]
2. SAM (clerk): "You ticketed... the police?"
3. ROSA: "Quota is quota. Watch." [tilang ditempel, printer bunyi]
4. SAM: "Why is every windshield pink?" [wide: antrean warga + mobil dinas bertilang]
5. ROSA: "One hundred tickets a day. Twelve cars in town."
6. SAM: "The processor takes forty percent of every payment." [insert memo: QUOTA 100/DAY + PROCESSOR TAKES 40%]
7. ROSA: "So paying ourselves still costs us money?"
8. MAYOR: "Stop! I just paid us a million dollars!"
9. SAM: "A million? To ourselves?"
10. MAYOR: "Ten thousand tickets. One month." [insert ledger: 10,000 TICKETS / TOWN OWES ITSELF $1,000,000]
11. ROSA: "So we stop writing tickets?"
12. MAYOR: "No. Every fine now costs one thousand dollars." [payoff: display meter flip $100->$1,000 + burst]
13. SAM: "One thousand? For parking?"
14. MAYOR: "Until the town pays itself back."
15. ROSA: "Then every ticket makes us poorer."
16. SAM: "Good thing one meter still works." [koin terakhir di telapak]
17. ROSA: "Who pays who?" [koin masuk meter, display $0.00 BANKRUPT, loop ke insert hook]

Sebab-akibat ditunjukkan: tilang ditempel, kaca pink menyebar, memo kuota,
ledger berputar, display flip, koin terakhir vs $0.00.

## Perbaikan audit yang diterapkan (gate bbox, bukan janji)
- Caption vs insert (audit vending P0): teks insert dirancang di zona atas
  frame (bbox teks insert terdeklarasi di data, gate cek tidak overlap
  bbox caption (540,1620)); insert paper/ledger diposisikan lebih tinggi
  + lebih kecil dari vending, band bawah insert kosong untuk caption.
- Crop insert slot (audit vending): kamera slot ditarik mundur, seluruh
  slot + koin + label PARKING terlihat, tidak ada crop "000".
- Oklusi: warga antre di belakang (z<=-2.2), kecil, tidak di CU.
- Reveal ter-gate: memo 40%@12,9 ledger $1M@24,4 denda $1,000@32,15
  $0.00 BANKRUPT@45,4 — tidak bocor sebelum beat.
- Dunia koheren zona (e6): satu alun-alun — balai kota landmark, meteran
  hero, mobil polisi, truk pemadam mini, toko, pohon, rambu; kamera
  reframing kontinu tiap shot, cut match-on-action.
- Value terang siang (pachinko 176): langit biru + fasad pastel, target
  mean >=160, piksel gelap <=8% (display insert tidak lagi latar gelap
  besar: layar meter terang).
- CU kepala >=40%, caption 1 kata statis (540,1620), siku 3-segmen lag,
  viseme, eyeline keyframe — warisan vending yang lulus.
- Audio: ElevenLabs (izin user), -14 LUFS, LRA>=3,5, verbatim>=95%.
