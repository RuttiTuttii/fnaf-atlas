<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/banner-dark.png">
  <img src="assets/brand/banner-light.png" alt="fazbear archive" width="860">
</picture>

**a map of the Five Nights at Freddy's story where every claim points to a place in the game files, a book page or Scott's own words**

[open the map](https://ruttituttii.github.io/fnaf-atlas/) · [русский](README.ru.md)

</div>

> **unofficial fan project.** I am not affiliated with Scott Cawthon, Steel Wool Studios, Scholastic or Clickteam and make no money from it: no ads, no donations, no paid access. this is research for fun.

> **stage:** first public version. the map itself is in Russian. some conclusions are reconstructions, each one is labeled, and the honest gaps live in the plot holes zone. found a mistake? open an issue with a link to the place in the game or book.

---

## <img src="assets/icons/map.svg" width="20" height="20" valign="middle" /> what is inside

* **299 cards on one map:** 104 timeline events, 72 theories, 26 minigames, 25 plot holes, 21 characters, 5 myths
* **1108 graded pieces of evidence:** A primary source: game file, frame or text, book text, a verified Scott post (802); B checkable retelling: wiki transcript or datamine with an exact place (259); C a theorist's analysis (42); D rumor or meme (5)
* **378 sources:** games, books, Scott's interviews and posts, videos with timestamps
* **268 cards with art:** sprites and scenes built straight from the game files, official wiki stills for the 3D games

## <img src="assets/icons/clock.svg" width="20" height="20" valign="middle" /> timeline by person

lanes follow people: William, Henry, Michael, the Crying Child, Elizabeth, the victims, the guards, the Murrays, Vanessa and the company. every event has a year, a place and two labels: how firm the event itself is and how firm its place in time is, each **firm**, **reconstruction** or **disputed**. the build only lets an event be firm when it has a grade A piece of evidence.

## <img src="assets/icons/puzzle.svg" width="20" height="20" valign="middle" /> plot holes

25 places where the story does not add up. each one lists firm facts, versions ranked by the number of assumptions with a falsifier for each, the best conclusion with a confidence label, and Scott's quotes when there are any.

## <img src="assets/icons/terminal.svg" width="20" height="20" valign="middle" /> run it locally

```bash
# build the data and thumbnails
python3 tools/build.py
# serve the page on localhost:8000
python3 -m http.server -d docs 8000
# layout checks in headless chromium
bash tools/selftest.sh
```

## <img src="assets/icons/triangle-alert.svg" width="20" height="20" valign="middle" /> limitations

* **dates:** only 1979, 1983 and 1987 are hard in-game years, the rest are labeled reconstructions
* **voice lines:** some lines from the Clickteam games come from wiki transcripts (grade B)
* **books:** full texts are never committed
* **fan art:** not in the public build, only links and credits
* **AI helpers:** some drafts were written by agents. their quotes were checked against the files, mistakes are still possible, so every claim names its source

## <img src="assets/icons/scale.svg" width="20" height="20" valign="middle" /> rights

Five Nights at Freddy's, its characters, sprites and stills belong to Scott Cawthon and Steel Wool Studios, the books to Scholastic. game material is shown only as far as the analysis needs. if you are a rights holder and want something removed, open an issue.

atlas code is [MIT](LICENSE).
