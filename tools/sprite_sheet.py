"""контактный лист спрайтов игры: отсев мелочи, одноцветных и текстовых картинок, подписи номерами

запуск: python3 tools/sprite_sheet.py <игра> <out.png> [--min 80] [--max 4000] [--colors 12] [--range a-b] [--limit 60]
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

# дамп игр лежит рядом с атласом: fnaf-lore/extract
EXTRACT = Path(__file__).resolve().parents[2] / "extract"


def count_colors(p: Path) -> int:
    # число уникальных цветов на уменьшенной копии: текст и заливки дают единицы
    out = subprocess.run(["magick", str(p), "-resize", "64x64", "-format", "%k", "info:"], capture_output=True, text=True)
    return int(out.stdout.strip() or 0)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("out")
    ap.add_argument("--min", type=int, default=80)
    ap.add_argument("--max", type=int, default=4000)
    ap.add_argument("--colors", type=int, default=12)
    ap.add_argument("--range")
    ap.add_argument("--limit", type=int, default=60)
    a = ap.parse_args()
    g = EXTRACT / a.game
    meta = json.loads((g / "images.json").read_text())
    lo, hi = (int(v) for v in a.range.split("-")) if a.range else (0, 10**9)
    picked: list[Path] = []
    for m in meta:
        h = m["handle"]
        if not (lo <= h <= hi) or not (a.min <= max(m["Width"], m["Height"]) <= a.max):
            continue
        p = g / "images" / f"{h:05d}.png"
        if p.exists() and count_colors(p) >= a.colors:
            picked.append(p)
        if len(picked) >= a.limit:
            break
    if not picked:
        print("пусто")
        return 1
    args = ["magick", "montage", "-label", "%t"] + [str(p) for p in picked]
    args += ["-tile", "8x", "-geometry", "180x150+4+4", "-background", "#2a2a2a", "-fill", "white", "-pointsize", "14", a.out]
    subprocess.run(args, check=True)
    print(a.out, len(picked), picked[0].stem, "...", picked[-1].stem)
    return 0


if __name__ == "__main__":
    sys.exit(main())
