"""собирает кадр clickteam-игры из дампа в одну картинку: фон + объекты на своих местах

запуск: python3 tools/render_frame.py <игра> <номер кадра> <out.png> [--crop x,y,w,h] [--skip regex] [--only-start]
--only-start: не рисовать объекты с флагом DoNotCreateAtStart и скрытые при старте
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

# дамп игр лежит рядом с атласом: fnaf-lore/extract
EXTRACT = Path(__file__).resolve().parents[2] / "extract"


def resolve_image(item: dict) -> int | None:
    # картинка бэкдропа или первый кадр первой анимации
    props = item.get("properties") or {}
    if isinstance(props.get("Image"), int):
        return props["Image"]
    anims = (props.get("Animations") or {}).get("AnimationDict") or {}
    for key in sorted(anims, key=lambda k: int(k)):
        for d in (anims[key].get("DirectionDict") or {}).values():
            if d.get("Frames"):
                return int(d["Frames"][0])
    return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("frame", type=int)
    ap.add_argument("out")
    ap.add_argument("--crop")
    ap.add_argument("--skip", default="^$")
    ap.add_argument("--scale", type=int, default=1)
    ap.add_argument("--only-start", action="store_true")
    a = ap.parse_args()
    g = EXTRACT / a.game
    fr = json.loads((g / f"frame_{a.frame:02d}.json").read_text())
    items = json.loads((g / "frameitems.json").read_text())
    meta = {m["handle"]: m for m in json.loads((g / "images.json").read_text())}
    skip = re.compile(a.skip, re.I)
    bg = fr.get("background") or {}
    color = "#%02x%02x%02x" % tuple((bg.get(k, 0) for k in ("R", "G", "B"))) if isinstance(bg, dict) else "black"
    w, h = fr["width"], fr["height"]
    args = ["magick", "-size", f"{w}x{h}", f"xc:{color}"]
    drawn = 0
    # объекты рисуем по слоям в порядке экземпляров
    for o in sorted(fr["objects"], key=lambda o: o.get("layer", 0)):
        it = items.get(str(o["objectInfo"]))
        if not it or skip.search(it.get("name", "")):
            continue
        flags = (it.get("properties") or {}).get("Flags") or {}
        if a.only_start and "DoNotCreateAtStart" in (flags.get("Keys") or []):
            continue
        img = resolve_image(it)
        if img is None or not (g / "images" / f"{img:05d}.png").exists():
            continue
        m = meta.get(img, {})
        x, y = o["x"] - m.get("HotspotX", 0), o["y"] - m.get("HotspotY", 0)
        args += [str(g / "images" / f"{img:05d}.png"), "-geometry", f"{x:+d}{y:+d}", "-composite"]
        drawn += 1
    if a.crop:
        cx, cy, cw, ch = (int(v) for v in a.crop.split(","))
        args += ["-crop", f"{cw}x{ch}+{cx}+{cy}", "+repage"]
    if a.scale > 1:
        # пиксель-арт увеличиваем без размытия
        args += ["-filter", "point", "-resize", f"{a.scale * 100}%"]
    subprocess.run(args + [a.out], check=True, capture_output=True)
    print(f"{a.out}: {drawn} объектов, {w}x{h}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
