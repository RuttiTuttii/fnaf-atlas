"""вливает research/holes.json в карту: зона «дыры в сюжете», по кластеру на тип дыры

запуск: python3 tools/import_holes.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TYPES = [
    ("h-files", "files", "закрывается файлами", "ответ лежит в играх, его просто не замечали", "#5fb86a"),
    ("h-logic", "logic", "закрывается логикой", "фактов хватает на сборку без новых сущностей", "#e0b54a"),
    ("h-contra", "contradiction", "противоречия", "два канонных факта не сходятся: реткон или ошибка", "#d4473f"),
    ("h-dropped", "abandoned", "брошено автором", "Скотт сам сказал, что нить не дотянута или переписана", "#9a93a6"),
]
STATUS = {"твёрдо": "confirmed", "реконструкция": "likely", "спорно": "open", "брошено": "abandoned"}


def cut(s: str, n: int = 200) -> str:
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"


def main() -> int:
    holes = json.loads((ROOT / "research/holes.json").read_text())
    sources = json.loads((DATA / "sources.json").read_text())
    all_ids = {n["id"] for f in (DATA / "nodes").glob("*.json") for n in json.loads(f.read_text())}
    cluster_of = {t: cid for cid, t, *_ in TYPES}
    nodes = []
    for i, h in enumerate(holes):
        if h.get("type") not in cluster_of:
            print(f"пропуск {h.get('id')}: тип {h.get('type')!r}", file=sys.stderr)
            continue
        ev, firm = [], []
        for f in h.get("firm", []):
            firm.append(f"* {f['text']}")
            e = f.get("ev") or {}
            if e.get("s") in sources:
                ev.append({k: e[k] for k in ("s", "loc", "q", "note", "g") if e.get(k)})
        vers = sorted(h.get("versions", []), key=lambda v: v.get("assumptions", 99))
        table = ["| версия | допущений | за | против | что её опровергнет |", "|---|---|---|---|---|"]
        table += [f"| {v['text']} | {v.get('assumptions', '?')} | {v.get('for', '')} | {v.get('against', '')} | {v.get('falsifier', '')} |".replace("\n", " ")
                  for v in vers]
        body = "### что твёрдо\n" + "\n".join(firm) + "\n\n### версии (по числу допущений)\n" + "\n".join(table)
        body += f"\n\n### лучший вывод: {h.get('best_grade', '')}\n{h.get('best', '')}"
        if h.get("scott"):
            body += f"\n\n### что говорил Скотт\n{h['scott']}"
        nodes.append({"id": h["id"], "kind": "hole", "zone": "z-holes", "cluster": cluster_of[h["type"]], "order": i,
                      "status": STATUS.get(h.get("best_grade", ""), "open"), "title": h["title"],
                      "short": cut(h.get("best", "")), "body": body, "ev": ev,
                      "links": [l for l in h.get("links", []) if l in all_ids]})
    (DATA / "nodes/holes.json").write_text(json.dumps(nodes, ensure_ascii=False, indent=1))
    layout = json.loads((DATA / "layout.json").read_text())
    if not any(z["id"] == "z-holes" for z in layout["zones"]):
        i = next(k for k, z in enumerate(layout["zones"]) if z["id"] == "z-theories")
        layout["zones"].insert(i, {"id": "z-holes", "after": {"zone": "z-games", "dir": "below", "gap": 1000},
                                   "title": "дыры в сюжете", "sub": "что не сходится и как это закрыть без фанфика",
                                   "layout": "clusters", "per_row": 2,
                                   "clusters": [{"id": cid, "title": t, "sub": s, "cols": 2, "color": c} for cid, _, t, s, c in TYPES]})
        layout["zones"][i + 1]["after"]["zone"] = "z-holes"
    (DATA / "layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=1))
    print(f"дыр {len(nodes)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
