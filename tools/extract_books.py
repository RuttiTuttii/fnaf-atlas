"""извлекает текст книг постранично: books/pdf/*.pdf -> books/text/<slug>.json и .txt"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def make_slug(name: str) -> str:
    # имя файла в латинский slug без суффикса _text
    base = re.sub(r"_text$", "", Path(name).stem).strip()
    return re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-")


def extract(pdf: Path) -> list[str]:
    # pdftotext разделяет страницы символом \f
    out = subprocess.run(["pdftotext", "-enc", "UTF-8", str(pdf), "-"], capture_output=True, check=True)
    pages = out.stdout.decode("utf-8", "replace").split("\f")
    return [re.sub(r"[ \t]+", " ", p).strip() for p in pages]


def main() -> int:
    src = ROOT / "books" / "pdf"
    dst = ROOT / "books" / "text"
    dst.mkdir(parents=True, exist_ok=True)
    index = []
    for pdf in sorted(src.glob("*.pdf")):
        pages = extract(pdf)
        slug = make_slug(pdf.name)
        (dst / f"{slug}.json").write_text(json.dumps({"file": pdf.name, "pages": pages}, ensure_ascii=False))
        # в txt помечаем начало каждой страницы, чтобы grep давал номер
        body = "\n".join(f"=== p{i + 1} ===\n{p}" for i, p in enumerate(pages))
        (dst / f"{slug}.txt").write_text(body)
        chars = sum(len(p) for p in pages)
        index.append({"slug": slug, "file": pdf.name, "pages": len(pages), "chars": chars})
        print(f"{slug}: {len(pages)} стр, {chars} симв")
    (dst / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
