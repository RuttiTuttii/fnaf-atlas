from __future__ import annotations
import json, re, sys
from pathlib import Path
# сверка цитат из json агентов с английскими текстами книг
FR = Path(sys.argv[1]); BOOKS = Path(sys.argv[2])
norm = lambda s: re.sub(r"\s+", " ", s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')).strip()
out = {}
for f in sorted(FR.glob("[0-9][0-9].json")):
    d = json.loads(f.read_text())
    lines = (BOOKS / Path(d["file"]).name).read_text(errors="replace").split("\n")
    full = norm(" ".join(lines))
    ok = bad = near = 0; bads = []
    for st in d["stories"]:
        for key in ("time_clues", "game_links", "lore_facts"):
            for e in st.get(key, []):
                q = norm(e.get("quote", ""))
                if not q: continue
                if q in full:
                    ok += 1
                    ln = e.get("line") or 0
                    win = norm(" ".join(lines[max(0, ln - 3): ln + 6]))
                    if q[:40] not in win: near += 1
                else:
                    bad += 1; bads.append(q[:90])
    out[f.stem] = {"stories": [(s["title_en"], s.get("kind")) for s in d["stories"]], "ok": ok, "bad": bad, "wrong_line": near, "bad_samples": bads[:4]}
print(json.dumps(out, ensure_ascii=False, indent=1))
