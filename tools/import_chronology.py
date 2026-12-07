"""вливает research/chronology.json в карту: гранулярные события по полосам персонажей, нити по путям героев, статья-таблица

запуск: python3 tools/import_chronology.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

# полосы хронологии по людям: id полосы, подпись, цвет, кто в неё попадает
LANES = [
    ("l-william", "Уильям Афтон", "#d4473f", {"william-afton", "springtrap", "glitchtrap", "burntrap", "scraptrap"}),
    ("l-henry", "Генри и Чарли", "#5a9bd8", {"henry-emily", "charlie-emily", "puppet", "lefty"}),
    ("l-michael", "Майкл Афтон", "#a173d6", {"michael-afton", "ennard"}),
    ("l-cc", "плачущий ребёнок", "#e0b54a", {"crying-child", "fredbear-plush"}),
    ("l-elizabeth", "Элизабет", "#f09ab8", {"elizabeth-afton", "circus-baby"}),
    ("l-victims", "жертвы и души", "#9a93a6", {"golden-freddy", "cassidy", "susie", "gabriel", "fritz", "jeremy", "missing-children"}),
    ("l-guards", "охранники", "#7f8c9a", {"mike-schmidt", "jeremy-fitzgerald", "phone-guy", "fritz-smith"}),
    ("l-murray", "Мюрреи и Мимик", "#5fb86a", {"edwin-murray", "david-murray", "mimic", "fiona-murray"}),
    ("l-plex", "Пиццаплекс", "#3fb8b0", {"vanessa", "vanny", "gregory", "cassie"}),
    ("l-company", "Fazbear Entertainment и здания", "#c08a4a", set()),
]
OLD_LANE = {"l-afton": "l-william", "l-emily": "l-henry", "l-company": "l-company", "l-victims": "l-victims",
            "l-murray": "l-murray", "l-plex": "l-plex"}
THREAD_OF = {"william-afton": "th-william", "michael-afton": "th-michael", "crying-child": "th-cc",
             "elizabeth-afton": "th-elizabeth", "henry-emily": "th-henry", "mimic": "th-mimic",
             "mike-schmidt": "th-guards", "vanessa": "th-plex"}
MARK = {"твёрдо": "[твёрдо]", "реконструкция": "[реконструкция]", "спорно": "[спорно]"}


def resolve_lane(actors: list[dict], fallback: str | None) -> str:
    # полоса по первому, кто действует; иначе по любому участнику; иначе старая полоса
    for role_first in (True, False):
        for a in actors:
            if role_first and a.get("role") != "делает":
                continue
            for lid, _, _, who in LANES:
                if a.get("id") in who:
                    return lid
    return OLD_LANE.get(fallback or "", "l-company")


def cut(s: str, n: int = 180) -> str:
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"


def main() -> int:
    src = json.loads((ROOT / "research/chronology.json").read_text())
    sources = json.loads((DATA / "sources.json").read_text())
    for s in src.get("new_sources", []):
        sid = s.pop("id", None)
        if sid:
            sources.setdefault(sid, s)
    (DATA / "sources.json").write_text(json.dumps(sources, ensure_ascii=False, indent=1))
    all_ids = {n["id"] for f in (DATA / "nodes").glob("*.json") for n in json.loads(f.read_text())}
    tl_path = DATA / "nodes/timeline.json"
    timeline = json.loads(tl_path.read_text())
    by_id = {n["id"]: n for n in timeline}
    layout = json.loads((DATA / "layout.json").read_text())
    zt = next(z for z in layout["zones"] if z["id"] == "z-time")
    eras = {c["id"] for c in zt["cols"]}
    zt["rows"] = [{"id": lid, "title": t, "color": c} for lid, t, c, _ in LANES]
    zt["sub"] = "время слева направо, по полосе на героя: кто что делает и когда; нити ведут каждого через его события"
    for n in timeline:
        n["lane"] = OLD_LANE.get(n.get("lane", ""), n.get("lane", "l-company"))
    idmap: dict[str, str] = {}
    events = sorted(src["events"], key=lambda e: e.get("order", 0))
    added = merged = 0
    for e in events:
        if e.get("era") not in eras:
            print(f"пропуск {e['id']}: нет эпохи {e.get('era')!r}", file=sys.stderr)
            continue
        ev = [x for x in e.get("ev", []) if x.get("s") in sources]
        links = list(dict.fromkeys(l for l in e.get("links", []) if l in all_ids or l in by_id))
        lane = resolve_lane(e.get("actors", []), None)
        mark = MARK.get(e.get("certainty", ""), "")
        who = ", ".join(a.get("id", "") for a in e.get("actors", []))
        body = f"**{mark}** {e['what']}\n\n**кто:** {who}\n\n**почему здесь:** {e.get('why_here', '')}"
        ex = e.get("existing")
        if ex and ex in by_id:
            n = by_id[ex]
            have = {(x["s"], x.get("loc")) for x in n.get("ev", [])}
            n.setdefault("ev", []).extend(x for x in ev if (x["s"], x.get("loc")) not in have)
            n["lane"], n["order"], n["w"] = lane, e.get("order", n.get("order", 50)), 360
            have_l = {l if isinstance(l, str) else l.get("to") for l in n.get("links", [])}
            n["links"] = n.get("links", []) + [l for l in links if l not in have_l and l != ex]
            idmap[e["id"]] = ex
            merged += 1
            continue
        n = {"id": e["id"], "kind": "event", "zone": "z-time", "era": e["era"], "lane": lane,
             "order": e.get("order", 50), "title": e["title"],
             "sub": " · ".join(x for x in (e.get("year") or "", e.get("where") or "", e.get("certainty") or "") if x),
             "short": cut(e["what"]), "body": body, "ev": ev, "links": links, "w": 360}
        if e.get("year"):
            n["year"] = str(e["year"])
        timeline.append(n)
        by_id[n["id"]] = n
        idmap[e["id"]] = e["id"]
        added += 1
    tl_path.write_text(json.dumps(timeline, ensure_ascii=False, indent=1))
    (DATA / "layout.json").write_text(json.dumps(layout, ensure_ascii=False, indent=1))

    # нити: путь героя по его событиям в сквозном порядке
    threads = json.loads((DATA / "threads.json").read_text())
    th_by = {t["id"]: t for t in threads}
    for who, path in src.get("paths", {}).items():
        tid = THREAD_OF.get(who)
        if not tid or tid not in th_by:
            continue
        chain = [who] if who in all_ids else []
        chain += [idmap[p] for p in path if p in idmap]
        th_by[tid]["chain"] = list(dict.fromkeys(chain))
    (DATA / "threads.json").write_text(json.dumps(threads, ensure_ascii=False, indent=1))

    # статья: таблица по эпохам и пути героев
    era_title = {c["id"]: c["title"] for c in zt["cols"]}
    lines = ["> вся история по шагам: кто, что и когда. Метки как везде: **[твёрдо]** файлы и тексты игр, "
             "**[реконструкция]** сборка из нескольких фактов, **[спорно]** открытый вопрос. Номер это сквозной порядок, "
             "ссылка ведёт на карточку с доказательствами", ""]
    for era in [c["id"] for c in zt["cols"]]:
        rows = [e for e in events if e.get("era") == era and e["id"] in idmap]
        if not rows:
            continue
        lines += [f"## {era_title[era]}", "", "| № | когда | кто | что | метка |", "|---|---|---|---|---|"]
        for i, e in enumerate(rows, 1):
            who = ", ".join(f"[[{a['id']}]]" if a.get("id") in all_ids else a.get("id", "") for a in e.get("actors", [])
                            if a.get("role") in ("делает", "помогает")) or "без героя"
            title = e["title"].replace("|", "/")
            lines.append(f"| {int(e.get('order', 0))} | {e.get('year') or ''} | {who} | {title} [[{idmap[e['id']]}]] | {e.get('certainty', '')} |")
        lines.append("")
    lines += ["## пути героев", ""]
    names = {n["id"]: n["title"] for f in (DATA / "nodes").glob("*.json") for n in json.loads(f.read_text())}
    for who, path in src.get("paths", {}).items():
        steps = [p for p in path if p in idmap]
        if not steps:
            continue
        ttl = names.get(who, who)
        evtitle = {e["id"]: e["title"] for e in events}
        lines.append(f"### {ttl}")
        lines += [f"{k}. {evtitle[p]} [[{idmap[p]}]]" for k, p in enumerate(steps, 1)]
        lines.append("")
    (DATA / "articles/a-who-when.md").write_text("\n".join(lines))
    arts = json.loads((DATA / "articles.json").read_text())
    if not any(a["id"] == "a-who-when" for a in arts):
        arts.insert(1, {"id": "a-who-when", "title": "кто что делает и когда", "group": "обзор", "file": "a-who-when.md"})
        (DATA / "articles.json").write_text(json.dumps(arts, ensure_ascii=False, indent=1))
    print(f"новых событий {added}, слито с имеющимися {merged}, всего в хронологии {len(timeline)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
