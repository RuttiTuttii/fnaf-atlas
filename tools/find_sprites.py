"""ищет картинки объектов clickteam-игры по имени: extract/<игра>/frameitems.json -> номера картинок"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# дамп игр лежит рядом с атласом: fnaf-lore/extract
EXTRACT = Path(__file__).resolve().parents[2] / "extract"


def frames_of(item: dict) -> list[int]:
    # первая анимация, первое направление; если пусто, любые кадры
    anims = (item.get("properties") or {}).get("Animations") or {}
    out: list[int] = []
    for anim in (anims.get("AnimationDict") or anims.get("Items") or {}).values() if isinstance(anims, dict) else []:
        dirs = anim.get("DirectionDict") or anim.get("Directions") or {}
        for d in (dirs.values() if isinstance(dirs, dict) else dirs):
            out += [int(f) for f in (d.get("Frames") or [])]
            if out:
                return out
    return out


def main() -> int:
    game, pattern = sys.argv[1], re.compile(sys.argv[2], re.I)
    items = json.loads((EXTRACT / game / "frameitems.json").read_text())
    for it in items.values():
        if pattern.search(it.get("name", "")):
            print(it["name"], frames_of(it)[:12])
    return 0


if __name__ == "__main__":
    sys.exit(main())
