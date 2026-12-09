#!/usr/bin/env bash
# самотест карты в headless chromium: наложения карточек, заголовков и вылезающий текст
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$(chromium --headless=new --disable-gpu --no-sandbox --window-size=1600,1000 --virtual-time-budget=5000 \
  --dump-dom "file://$root/docs/index.html#selftest" 2>/dev/null \
  | grep -oE 'data-(selftest|err)="[^"]*"' | sed 's/&amp;quot;/"/g;s/&quot;/"/g')"
echo "$out"
# ошибка JS или любое ненулевое наложение валит проверку
if echo "$out" | grep -q 'data-err='; then exit 1; fi
if echo "$out" | grep -qE '"barMismatch":\{'; then exit 1; fi
# версии сюжета: пустой выбор повторяет раскладку сборки, любые комбинации временных развилок влезают в строки
if echo "$out" | grep -qE '"(verBaseDiff|verStretch|verOverlap|barText)":\["'; then exit 1; fi
if echo "$out" | grep -qE '"(overlapN|titleOnCardN)":[1-9]|"(titleSpill|titleOverlap|textSpill)":\["'; then exit 1; fi
echo "ok"
