"""сборка атласа: data/*.json + data/articles/*.md -> docs/data.js (+ миниатюры в docs/media)

запуск: python3 tools/build.py [--public]
--public: сборка для github.io, без фан-арта с public=false и без локальных копий книг
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DOCS = ROOT / "docs"
MEDIA_OUT = DOCS / "media"

GRADES = {
    "A": {"label": "первоисточник", "desc": "текст, файл или кадр самой игры, текст книги, подтверждённый пост Скотта"},
    "B": {"label": "проверяемый пересказ", "desc": "вики-транскрипт или датамайн с точным местом, которое можно открыть и сверить"},
    "C": {"label": "разбор с аргументами", "desc": "видео или пост теоретика: мнение автора, сверяется с A и B"},
    "D": {"label": "слух или мем", "desc": "пересказ без источника, комментарий, форумная байка"},
}

# размеры карточек по типу
WIDTH = {"character": 380, "event": 420, "source": 320, "theory": 460, "myth": 620, "note": 400, "place": 380,
         "object": 360, "concept": 400, "minigame": 440, "hole": 520}
GAP = 46


class BuildError(Exception):
    pass


def load_json(path: Path):
    try:
        return json.loads(path.read_text())
    except json.JSONDecodeError as exc:
        raise BuildError(f"{path.relative_to(ROOT)}: битый json: {exc}") from exc


@dataclass
class Atlas:
    layout: dict
    threads: list[dict]
    sources: dict[str, dict]
    media: dict[str, dict]
    nodes: list[dict] = field(default_factory=list)
    articles: list[dict] = field(default_factory=list)
    forks: list[dict] = field(default_factory=list)


def load() -> Atlas:
    # реестр: раскладка, нити, источники, картинки, узлы по зонам, статьи
    at = Atlas(
        layout=load_json(DATA / "layout.json"),
        threads=load_json(DATA / "threads.json"),
        sources=load_json(DATA / "sources.json"),
        media=load_json(DATA / "media.json") if (DATA / "media.json").exists() else {},
    )
    for f in sorted((DATA / "nodes").glob("*.json")):
        for n in load_json(f):
            n.setdefault("_file", f.name)
            at.nodes.append(n)
    if (DATA / "forks.json").exists():
        at.forks = load_json(DATA / "forks.json")
    idx = load_json(DATA / "articles.json") if (DATA / "articles.json").exists() else []
    for a in idx:
        a["md"] = (DATA / "articles" / a["file"]).read_text()
        at.articles.append(a)
    return at


def estimate_height(n: dict, media: dict) -> int:
    # грубая оценка высоты карточки, чтобы стопки не наезжали
    w = n["w"]
    h = 58
    m = media.get(n.get("img", ""))
    if m:
        ratio = m.get("ratio_num", 4 / 3)
        h += int(w / ratio)
    title_chars = max(1, int((w - 28) / 10.5))
    h += 24 * math.ceil(len(n["title"]) / title_chars)
    if n.get("sub"):
        h += 19 * math.ceil(len(n["sub"]) / max(1, int((w - 28) / 7.2)))
    if n.get("short"):
        h += 6 + 19 * math.ceil(len(n["short"]) / max(1, int((w - 28) / 7.0)))
    # запас 10%: шрифты на карточках шире, чем грубая оценка по символам
    return int(h * 1.1) + 72


def layout_nodes(at: Atlas) -> tuple[list[dict], list[dict]]:
    """раскладывает узлы по зонам; возвращает регионы и засечки шкалы"""
    L = at.layout
    regions: list[dict] = []
    ticks: list[dict] = []
    by_zone: dict[str, list[dict]] = {}
    for n in at.nodes:
        n["w"] = n.get("w", WIDTH.get(n["kind"], 400))
        n["h"] = estimate_height(n, at.media)
        by_zone.setdefault(n.get("zone", "misc"), []).append(n)

    zone_box: dict[str, tuple[int, int, int, int]] = {}
    for z in L["zones"]:
        zid = z["id"]
        ox, oy = _zone_origin(z, zone_box)
        items = by_zone.pop(zid, [])
        kind = z["layout"]
        if kind == "grid2d":
            # колонки (эпохи/годы) x строки (линии); в ячейке стопка
            cols, rows = z["cols"], z["rows"]
            cw, pad = z["col_w"], 70
            col_ix = {c["id"]: i for i, c in enumerate(cols)}
            row_ix = {r["id"]: i for i, r in enumerate(rows)}
            cells: dict[tuple[int, int], list[dict]] = {}
            for n in items:
                c, r = n.get(z["col_key"]), n.get(z["row_key"])
                if c not in col_ix or r not in row_ix:
                    raise BuildError(f"{n['id']}: нет колонки {c!r} или строки {r!r} в зоне {zid}")
                cells.setdefault((col_ix[c], row_ix[r]), []).append(n)
            # версии сюжета переносят карточки между колонками: строка берёт высоту с запасом под любой выбор
            extra: dict[tuple[int, int], list[dict]] = {}
            here = {n["id"]: n for n in items}
            for f in at.forks:
                for o in f.get("options", []):
                    for nid, mv in o.get("move", {}).items():
                        era = mv["era"] if isinstance(mv, dict) else mv
                        if nid in here and era in col_ix:
                            extra.setdefault((col_ix[era], row_ix[here[nid][z["row_key"]]]), []).append(here[nid])
            # высота строки = максимум стопок по колонкам
            row_h = []
            for ri in range(len(rows)):
                hs = [0]
                for ci in range(len(cols)):
                    stack = cells.get((ci, ri), [])
                    ids_in = {n["id"] for n in stack}
                    more = list({n["id"]: n for n in extra.get((ci, ri), []) if n["id"] not in ids_in}.values())
                    hs.append(sum(_stack_h(_ordered(stack + more), cw - pad * 2)))
                row_h.append(max(max(hs), z.get("min_row_h", 300)) + 230)
            y = oy + 200
            row_y = []
            for ri, r in enumerate(rows):
                row_y.append(y)
                y += row_h[ri]
            total_h = y - oy + 60
            # параметры сетки уходят во вьюер: версии сюжета перекладывают её в браузере
            z["_box"] = {"ox": ox, "oy": oy, "total_h": total_h, "pad": pad, "row_y": row_y, "row_h": row_h}
            for (ci, ri), stack in cells.items():
                x0 = ox + ci * cw + pad
                yy = row_y[ri] + 150
                for n in _pack(_ordered(stack), cw - pad * 2):
                    n["x"], n["y"] = x0 + n["_dx"], yy + n["_dy"]
            regions.append({"id": zid, "title": z["title"], "sub": z.get("sub"), "x": ox, "y": oy,
                            "w": cw * len(cols), "h": total_h, "color": z.get("color")})
            for ci, c in enumerate(cols):
                ticks.append({"x": ox + ci * cw, "y": oy + 150, "h": total_h - 150, "label": c["title"],
                              "grid": zid, "col": c["id"]})
            for ri, r in enumerate(rows):
                regions.append({"id": f"{zid}-{r['id']}", "title": r["title"], "sub": r.get("sub"), "x": ox + 20,
                                "y": row_y[ri] - 10, "w": cw * len(cols) - 40, "h": row_h[ri] - 30,
                                "color": r.get("color"), "lane": True})
        elif kind == "clusters":
            # кластеры-острова, внутри сетка карточек
            per_row = z.get("per_row", 3)
            clusters = z["clusters"]
            x, y, row_max = ox, oy + 200, 0
            for i, cl in enumerate(clusters):
                members = [n for n in items if n.get("cluster") == cl["id"]]
                members.sort(key=lambda n: (n.get("order", 50), n["id"]))
                cols_n = cl.get("cols", 3)
                cw = max((n["w"] for n in members), default=460) + GAP
                col_h = [0] * cols_n
                for j, n in enumerate(members):
                    c = col_h.index(min(col_h))
                    n["x"] = x + 60 + c * cw
                    n["y"] = y + 150 + col_h[c]
                    col_h[c] += n["h"] + GAP
                w = cols_n * cw + 120
                h = max(col_h + [200]) + 220
                regions.append({"id": f"{zid}-{cl['id']}", "title": cl["title"], "sub": cl.get("sub"),
                                "x": x, "y": y, "w": w, "h": h, "color": cl.get("color"), "cluster": True})
                row_max = max(row_max, h)
                x += w + 260
                if (i + 1) % per_row == 0:
                    x, y, row_max = ox, y + row_max + 300, 0
            items = [n for n in items if n.get("cluster") not in {c["id"] for c in clusters}]
            if items:
                raise BuildError(f"зона {zid}: узлы без кластера: {[n['id'] for n in items]}")
            xs = [r for r in regions if r["id"].startswith(zid + "-")]
            regions.append({"id": zid, "title": z["title"], "sub": z.get("sub"), "x": ox - 100, "y": oy,
                            "w": max(r["x"] + r["w"] for r in xs) - ox + 200,
                            "h": max(r["y"] + r["h"] for r in xs) - oy + 120, "color": z.get("color")})
        else:
            raise BuildError(f"зона {zid}: неизвестная раскладка {kind}")
        top = next(r for r in regions if r["id"] == zid)
        zone_box[zid] = (top["x"], top["y"], top["x"] + top["w"], top["y"] + top["h"])
    if by_zone:
        raise BuildError(f"узлы в неизвестных зонах: { {k: [n['id'] for n in v] for k, v in by_zone.items()} }")
    return regions, ticks


def resolve_forks(at: Atlas) -> tuple[list[dict], list[dict]]:
    """проверяет развилки версий и раскрывает lane:<id> в списки узлов"""
    ids = {n["id"] for n in at.nodes}
    by_lane: dict[str, list[str]] = {}
    for n in at.nodes:
        if n.get("lane"):
            by_lane.setdefault(n["lane"], []).append(n["id"])
    grids = [z for z in at.layout["zones"] if z["layout"] == "grid2d"]
    cols = {c["id"] for z in grids for c in z["cols"]}
    timeline = {n["id"] for n in at.nodes if n.get("zone") in {z["id"] for z in grids}}

    def expand(fid: str, refs: list[str]) -> list[str]:
        out: list[str] = []
        for r in refs:
            if r.startswith("lane:"):
                if r[5:] not in by_lane:
                    raise BuildError(f"развилка {fid}: нет строки {r[5:]}")
                out += by_lane[r[5:]]
            elif r not in ids:
                raise BuildError(f"развилка {fid}: нет узла {r}")
            else:
                out.append(r)
        return out

    seen: set[str] = set()
    for f in at.forks:
        fid = f["id"]
        if fid in seen:
            raise BuildError(f"развилка {fid} повторяется")
        seen.add(fid)
        if f.get("hole") and f["hole"] not in ids:
            raise BuildError(f"развилка {fid}: нет карточки-доказательства {f['hole']}")
        opts = {o["id"] for o in f["options"]}
        if f.get("kind") == "time" and f.get("default") not in opts:
            raise BuildError(f"развилка {fid}: default {f.get('default')!r} не среди вариантов")
        for o in f["options"]:
            o["on"], o["off"] = expand(fid, o.get("on", [])), expand(fid, o.get("off", []))
            if f.get("kind") == "time" and o["id"] == f["default"] and (o.get("move") or o.get("cols")):
                raise BuildError(f"развилка {fid}: вариант по умолчанию {o['id']} ничего не должен двигать")
            if f.get("kind") != "time" and (o.get("move") or o.get("cols")):
                raise BuildError(f"развилка {fid}: перенос карточек только у развилок kind=time")
            if set(o["on"]) & set(o["off"]):
                raise BuildError(f"развилка {fid}/{o['id']}: карточка и в on, и в off: {sorted(set(o['on']) & set(o['off']))}")
            for nid, mv in o.get("move", {}).items():
                era = mv["era"] if isinstance(mv, dict) else mv
                if nid not in timeline or era not in cols:
                    raise BuildError(f"развилка {fid}/{o['id']}: перенос {nid} в {era} невозможен")
            for c in o.get("cols", []):
                if c["col"] not in cols or c["after"] not in cols:
                    raise BuildError(f"развилка {fid}/{o['id']}: нет колонки {c}")
            for nid in o.get("relabel", {}):
                if nid not in ids:
                    raise BuildError(f"развилка {fid}/{o['id']}: подпись для несуществующего {nid}")
            for c in o.get("coltitle", {}):
                if c not in cols:
                    raise BuildError(f"развилка {fid}/{o['id']}: нет колонки {c}")
    out_grids = [{"id": z["id"], "cw": z["col_w"], "min_row_h": z.get("min_row_h", 300),
                  "col_key": z["col_key"], "row_key": z["row_key"], **z["_box"],
                  "cols": [{"id": c["id"], "title": c["title"]} for c in z["cols"]],
                  "rows": [r["id"] for r in z["rows"]]} for z in grids]
    return at.forks, out_grids


def _zone_origin(z: dict, boxes: dict[str, tuple[int, int, int, int]]) -> tuple[int, int]:
    # зона ставится явно (x, y) или относительно уже разложенной: below / right
    if "after" not in z:
        return z["x"], z["y"]
    ref, how, gap = z["after"]["zone"], z["after"]["dir"], z["after"].get("gap", 700)
    if ref not in boxes:
        raise BuildError(f"зона {z['id']}: опорная зона {ref} ещё не разложена")
    x0, y0, x1, y1 = boxes[ref]
    if how == "below":
        return z.get("x", x0), y1 + gap
    if how == "right":
        return x1 + gap, z.get("y", y0)
    raise BuildError(f"зона {z['id']}: непонятное направление {how}")


def _ordered(stack: list[dict]) -> list[dict]:
    # порядок в ячейке: поле order, при равенстве id; вьюер сортирует так же
    return sorted(stack, key=lambda n: (n.get("order", 50), n["id"]))


def _stack_h(stack: list[dict], width: int) -> list[int]:
    packed = _pack(stack, width)
    if not packed:
        return [0]
    return [max(n["_dy"] + n["h"] for n in packed) + GAP]


def _pack(stack: list[dict], width: int) -> list[dict]:
    # стопка в ячейке: если влезают две колонки, раскладываем каменной кладкой
    if not stack:
        return []
    ncol = max(1, (width + GAP) // (max(n["w"] for n in stack) + GAP))
    col_h = [0] * ncol
    cw = max(n["w"] for n in stack) + GAP
    for n in stack:
        c = col_h.index(min(col_h))
        n["_dx"], n["_dy"] = c * cw, col_h[c]
        col_h[c] += n["h"] + GAP
    return stack


def make_edges(at: Atlas) -> list[dict]:
    ids = {n["id"] for n in at.nodes}
    edges: list[dict] = []
    seen: set[tuple] = set()

    def add(a: str, b: str, **kw) -> None:
        if b not in ids:
            raise BuildError(f"{a}: ссылка на несуществующий узел {b!r}")
        key = (min(a, b), max(a, b), kw.get("kind", "see"))
        if key in seen:
            return
        seen.add(key)
        edges.append({"a": a, "b": b, **kw})

    # нити: упорядоченные цепочки узлов
    for t in at.threads:
        chain = t.get("chain", [])
        for a, b in zip(chain, chain[1:]):
            if a not in ids:
                raise BuildError(f"нить {t['id']}: нет узла {a!r}")
            add(a, b, kind="thread", thread=t["id"])
    for n in at.nodes:
        for l in n.get("links", []):
            if isinstance(l, str):
                add(n["id"], l, kind="see")
            else:
                add(n["id"], l["to"], kind=l.get("kind", "see"), label=l.get("label"), thread=l.get("thread"))
        for b in n.get("supports", []):
            add(n["id"], b, kind="supports")
        for b in n.get("contradicts", []):
            add(n["id"], b, kind="contradicts")
    return edges


def check_sources(at: Atlas) -> None:
    for n in at.nodes:
        for e in n.get("ev", []):
            if e["s"] not in at.sources:
                raise BuildError(f"{n['id']}: неизвестный источник {e['s']!r}")
            g = e.get("g") or at.sources[e["s"]].get("grade")
            if g not in GRADES:
                raise BuildError(f"{n['id']}: источник {e['s']} без оценки достоверности")
        if n.get("img") and n["img"] not in at.media:
            raise BuildError(f"{n['id']}: нет картинки {n['img']!r} в media.json")
        for g in n.get("gallery", []):
            if g not in at.media:
                raise BuildError(f"{n['id']}: нет картинки {g!r} в галерее")


def resolve_media(at: Atlas, public: bool) -> dict:
    """готовит миниатюры и копии; возвращает media для фронта"""
    out = {}
    (MEDIA_OUT / "thumb").mkdir(parents=True, exist_ok=True)
    (MEDIA_OUT / "full").mkdir(parents=True, exist_ok=True)
    for mid, m in at.media.items():
        if public and not m.get("public", m.get("kind") != "fanart"):
            # фан-арт без разрешения: в публичной сборке только ссылка на автора
            continue
        src = (ROOT / m["path"]).resolve() if m.get("path") else None
        if not src or not src.exists():
            raise BuildError(f"media {mid}: нет файла {m.get('path')}")
        digest = hashlib.sha1(src.read_bytes()).hexdigest()[:10]
        pixel = bool(m.get("pixel"))
        ext = ".png" if pixel or src.suffix.lower() == ".png" else ".jpg"
        full = MEDIA_OUT / "full" / f"{mid}-{digest}{ext}"
        # миниатюры для карты в webp: фото с потерями, пиксель-арт без потерь
        thumb = MEDIA_OUT / "thumb" / f"{mid}-{digest}.webp"
        if not full.exists():
            _magick(src, full, m.get("max", 1800), pixel)
        # маленькая копия для обзорных масштабов: 228 декодированных картинок по 560 px не влезают в память телефона
        small = MEDIA_OUT / "thumb" / f"{mid}-{digest}-s.webp"
        if not thumb.exists():
            _magick(src, thumb, 560, pixel)
        if not small.exists():
            _magick(src, small, 200, pixel)
        w, h = _size(full)
        out[mid] = {k: v for k, v in m.items() if k not in {"path"}}
        out[mid].update({"file": f"media/full/{full.name}", "thumb": f"media/thumb/{thumb.name}",
                         "small": f"media/thumb/{small.name}", "w": w, "h": h,
                         "ratio": f"{w}/{h}", "pixel": pixel})
        m["ratio_num"] = w / h
    # устаревшие миниатюры (старый формат, удалённые картинки) не должны попадать в docs
    keep_thumbs = {Path(v[k]).name for v in out.values() for k in ("thumb", "small")}
    for f in (MEDIA_OUT / "thumb").iterdir():
        if f.name not in keep_thumbs:
            f.unlink()
    return out


def _magick(src: Path, dst: Path, size: int, pixel: bool) -> None:
    args = ["magick", str(src) + "[0]", "-auto-orient"]
    if pixel:
        args += ["-filter", "point", "-resize", f"{size}x{size}"]
    else:
        args += ["-resize", f"{size}x{size}>", "-strip", "-quality", "86"]
    if dst.suffix == ".webp":
        args += ["-define", "webp:lossless=true"] if pixel else ["-quality", "80"]
    subprocess.run(args + [str(dst)], check=True)


def write_cache_version(data_js: Path) -> str:
    """версия сборки: хэш данных и фронта; проставляется в ссылки index.html и в service worker"""
    files = [data_js] + [DOCS / f for f in ("app.js", "style.css", "theme.css", "fonts.css")]
    version = hashlib.sha1(b"".join(f.read_bytes() for f in files)).hexdigest()[:10]
    index = DOCS / "index.html"
    html = re.sub(r'(href|src)="((?:fonts|style|theme)\.css|data\.js|app\.js)(?:\?v=[0-9a-f]+)?"',
                  lambda m: f'{m.group(1)}="{m.group(2)}?v={version}"', index.read_text())
    index.write_text(html)
    core = ["./", f"style.css?v={version}", f"theme.css?v={version}", f"fonts.css?v={version}",
            f"data.js?v={version}", f"app.js?v={version}"]
    core += [f"fonts/{f.name}" for f in sorted((DOCS / "fonts").glob("*.woff2"))]
    core += [f"assets/{f.name}" for f in sorted((DOCS / "assets").glob("*.png"))]
    sw = (ROOT / "tools" / "sw.js").read_text()
    sw = sw.replace("__VERSION__", version).replace("__CORE__", json.dumps(core, ensure_ascii=False))
    (DOCS / "sw.js").write_text(sw)
    return version


def _size(p: Path) -> tuple[int, int]:
    out = subprocess.run(["magick", "identify", "-format", "%w %h", str(p)], capture_output=True, text=True, check=True)
    w, h = out.stdout.split()
    return int(w), int(h)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--public", action="store_true")
    args = ap.parse_args()
    try:
        at = load()
        ids = [n["id"] for n in at.nodes]
        dup = {i for i in ids if ids.count(i) > 1}
        if dup:
            raise BuildError(f"повторяются id: {sorted(dup)}")
        media = resolve_media(at, args.public)
        check_sources(at)
        regions, ticks = layout_nodes(at)
        edges = make_edges(at)
        forks, grids = resolve_forks(at)
    except BuildError as exc:
        print(f"ошибка сборки: {exc}", file=sys.stderr)
        return 1
    keep = ("id", "kind", "title", "sub", "short", "body", "verdict", "x", "y", "w", "h", "img", "gallery", "year",
            "threads", "ev", "status", "aliases", "article", "sure", "when", "era", "lane", "order")
    nodes = []
    for n in at.nodes:
        o = {k: n[k] for k in keep if k in n}
        if o.get("img") not in media:
            o.pop("img", None)
        if "gallery" in o:
            o["gallery"] = [g for g in o["gallery"] if g in media]
        nodes.append(o)
    # метка «твёрдо» у события держится только на улике уровня A
    weak = [n["id"] for n in nodes if n.get("sure") == "твёрдо"
            and not any((e.get("g") or at.sources.get(e.get("s"), {}).get("grade")) == "A" for e in n.get("ev", []))]
    if weak:
        sys.exit(f"метка «твёрдо» без улики A: {', '.join(weak)}")
    payload = {
        "meta": {"title": "атлас сюжета fnaf", "public": args.public},
        "grades": GRADES,
        "threads": [{k: t[k] for k in ("id", "title", "color", "desc") if k in t} for t in at.threads],
        "regions": regions, "ticks": ticks, "nodes": nodes, "edges": edges,
        "sources": at.sources, "media": media,
        "articles": [{k: a[k] for k in ("id", "title", "group", "md")} for a in at.articles],
        "sourcesIntro": (DATA / "sources_intro.md").read_text() if (DATA / "sources_intro.md").exists() else "",
        "start": at.layout.get("start"),
        "forks": forks, "grids": grids, "gap": GAP,
    }
    for r in regions:
        # один кегль на уровень: зона, кластер, дорожка; длинный заголовок переносится, а не ужимается
        r["fs"] = 90 if r.get("lane") else 92 if r.get("cluster") else 150
    (DOCS / "data.js").write_text("window.ATLAS = " + json.dumps(payload, ensure_ascii=False) + ";\n")
    version = write_cache_version(DOCS / "data.js")
    print(f"узлов {len(nodes)}, связей {len(edges)}, регионов {len(regions)}, картинок {len(media)}, "
          f"статей {len(at.articles)}, источников {len(at.sources)}, версия кэша {version}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
