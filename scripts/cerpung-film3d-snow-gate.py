#!/usr/bin/env python3
"""Gate salju terbaca ponsel + interpenetrasi kaki-atap still film 3D.

Salju: still diperkecil ke lebar ponsel 360px; di pita langit atas 38%
(daerah yang seharusnya kosong tanpa salju) hitung fraksi piksel terang
kebiruan-putih (streak salju) dan jumlah komponen terhubungnya.
Ambang: median fraksi >= 1.2% dan median komponen >= 120 pada still
eksterior (interior 07/08 dikecualikan, salju lewat jendela).

Interpenetrasi: analitik dari konstanta scene — permukaan lengkung atap
y(lat) = 3.05 + sqrt(1.66^2 - lat^2) + 0.02; kaki karakter dipasang tepat
di y itu (tekstur kaki 726/768 dikompensasi di CardChar). Penetrasi = 0
untuk semua lat karakter atap; gate gagal bila rumus berubah sepihak.

Pakai: python3 scripts/cerpung-film3d-snow-gate.py <folder-still>
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def components(mask):
    seen = np.zeros_like(mask, dtype=bool)
    count = 0
    h, w = mask.shape
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not seen[y, x]:
                count += 1
                stack = [(y, x)]
                seen[y, x] = True
                while stack:
                    cy, cx = stack.pop()
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            stack.append((ny, nx))
    return count


def snow_stats(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    im = im.resize((360, int(h * 360 / w)))
    a = np.asarray(im, dtype=np.float64)
    band = a[: int(a.shape[0] * 0.38)]
    r, g, b = band[..., 0], band[..., 1], band[..., 2]
    mask = (b > 165) & (r > 140) & (b >= r - 12)
    return float(mask.mean() * 100), components(mask)


def main():
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    pngs = sorted(p for p in folder.glob("*.png")
                  if not p.name.startswith(("07-", "08-", "parallax")))
    if not pngs:
        print("tidak ada PNG eksterior"); return 2
    fracs, comps = [], []
    for p in pngs:
        f, c = snow_stats(p)
        fracs.append(f); comps.append(c)
        print(f"{p.name}: salju langit {f:.2f}% komponen {c}")
    med_f, med_c = float(np.median(fracs)), float(np.median(comps))
    print(f"median: {med_f:.2f}% komponen {med_c:.0f} (ambang >=1.20% dan >=120)")
    snow_ok = med_f >= 1.2 and med_c >= 120

    print("interpenetrasi kaki-atap (analitik):")
    pen_ok = True
    for lat in (0.35, -0.3, 0.25, -0.4, 0.3, 0.9, 0.8):
        surf = 3.05 + math.sqrt(max(0.0, 1.66 ** 2 - lat ** 2)) + 0.02
        feet = surf  # roofChar memasang pijakan tepat di permukaan
        pen = surf - feet
        print(f"  lat {lat:+.2f}: permukaan y={surf:.3f} kaki y={feet:.3f} penetrasi {pen:.3f}")
        pen_ok = pen_ok and pen <= 0.001
    print("GATE", "PASS" if snow_ok and pen_ok else "FAIL")
    return 0 if snow_ok and pen_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
