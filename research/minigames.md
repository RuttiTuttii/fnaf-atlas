# каталог сюжетных мини-игр FNAF

> [!NOTE]
> Ограничения и границы сводки: Midnight Motorist (`ffps/frame_08`, `frame_10`) исключён по условию задачи (разбирается отдельно). Мини-игры Follow Me (5 между-ночных сцен) физически находятся в дампе FNAF3 (`frame_16`), а не FNAF2. В `extract/fnaf2`, `extract/ffps`, `extract/ucn` и `extract/world` папка `images/` отсутствует, поэтому там `cover = null`. Достоверность: `A` = прямо в дампе, `B` = официальный внешний источник (слова Scott Cawthon, гайды), `C` = вики/фанатская реконструкция, `D` = теория.

Полные структурированные данные, все дословные строки и перечни `evidence` лежат в [minigames.json](file://research/minigames.json).

## сводная таблица (25 записей)

| игра | id | сцена в дампе | ключевые строки / флаги | обложка |
|---|---|---|---|---|
| FNAF2 | `mg-fnaf2-take-cake` | `frame_23` (`minigame 1`) | `"Take cake to the children."`, `S-A-V-E-H-I-M` | `null` |
| FNAF2 | `mg-fnaf2-give-gifts` | `frame_24` (`minigame 2`) | `"Give Life."`, `H-E-L-P-T-H-E-M` | `null` |
| FNAF2 | `mg-fnaf2-savethem` | `frame_19` (`8bit`) | `S-A-V-E-T-H-E-M`, `[you cant]`, `[man]` -> `JumpToFrame(17)` | `null` |
| FNAF2 | `mg-fnaf2-foxy-gogogo` | `frame_25` (`minigame 3`) | `"Hurray!"`, `[cycles] >= 2` -> 5 мёртвых детей | `null` |
| FNAF3 | `mg-fnaf3-follow-me` | `frame_16` (`cutscenes`) | `"find me"`, `[follow me]`, `[ERR]`, спринглок `[Active 4]` | `00471.png` |
| FNAF3 | `mg-fnaf3-bb-air-adventure` | `frame_19` (`BB`) | `"exit"`, `ini "bb"=1`, `ini "k1"=1` | `00716.png` |
| FNAF3 | `mg-fnaf3-mangles-quest` | `frame_20` (`Mangle`) | `"Mangle's quest"`, `ini "cake"=1` | `00875.png` |
| FNAF3 | `mg-fnaf3-chicas-party` | `frame_21` (`Toy Chica`) | `"Chica's party"`, `ini "k2"=1` | `00907.png` |
| FNAF3 | `mg-fnaf3-stage01` | `frame_22` (`GFreddy`) | `"stage01"`, код `3-9-5-2-4-8`, `ini "k3"=1` | `00931.png` |
| FNAF3 | `mg-fnaf3-rwqfsfasxc` | `frame_23` (`RWQFSFASXC`) | клавиша `S` (`[view]=1..5`), `ini "k4"=1` | `00944.png` |
| FNAF3 | `mg-fnaf3-happiest-day` | `frame_24` (`Marion`) | `"HAPPIEST DAY"`, `k1..k4=1` -> `ini "goodend"=1` | `00969.png` |
| FNAF4 | `mg-fnaf4-cutscenes` | `frame_12` (`Cutscenes`) | сцены 0..5, Укус '83 `sound:bite` `[184]`, RGB-палитра | `01054.png` |
| FNAF4 | `mg-fnaf4-plushtrap` | `frame_07` / `frame_18` | `[reward]=1` (-2 часа), Nightmare BB в Update 1.1 | `00879.png` |
| FNAF4 | `mg-fnaf4-ending` | `frame_13` (`ending`) | `"I will put you back together."` (`255,255,160`), `tone3` | `01172.png` |
| SL | `mg-sl-baby-minigame` | `frame_26` (`8-bit Baby Game`) | `[score]>=3600` -> мороженое -> Elizabeth -> `ini "keycard"=1` | `01497.png` |
| SL | `mg-sl-girl-voice` | `frame_25` (`Girl Voice`) | `line_1..line_6`, шёпот `1/5/7/8` (1% канал 31) | `null` |
| SL | `mg-sl-ennard-private-room` | `frame_27` + `frame_24` + `frame_23` | `keycard=1`, код `1983`, победа 6 AM -> Ennard дома (`Fake Ending`) | `02274.png` |
| SL | `mg-sl-real-ending-and-custom-night` | `frame_22` + `frame_34` + `frame_35` | `puke2`, `youwontdie`, `Michael_Afton_3`, Springtrap (`GFVH`) | `02670.png` |
| FFPS | `mg-ffps-fruity-maze` | `frame_11` (`Fruity Maze`) | `ini "g2"=1..3`, собаки, `sound:horn`, `ini "lo1"=1` | `null` |
| FFPS | `mg-ffps-security-puppet` | `frame_49..51` (`puppet 1..3`) | `"GREEN"`, 4-я попытка (`tries=3`), дождь, `ini "lo3"=1` | `null` |
| UCN | `mg-ucn-omc` | `frame_14` -> `frame_15` (`your own`) | `[point value]=10`, `"Leave the demon..."`, `beatgame4=1` | `null` |
| UCN | `mg-ucn-golden-freddy-final` | `frame_12` (`Final`) / `frame_03` | `ep=14` (`9800` очков) -> `Void`; Death Coin -> `GF scare` | `null` |
| World | `mg-world-clock-ending` | `frame_28` (`clock`) + `frame_29` | 5 игр (`395248`), `g1..g5=1` -> `ending 4`, `beatgame5=1` | `null` |
| World | `mg-world-omc-lake` | `frame_15..17` (`lost world`) | 4-й глитч-слой, озеро ОМС, `beatgame4=1` | `null` |
| World | `mg-world-halloween-update2` | `frame_34` (`halloween land`) -> `frame_47` | 4 спин-офф игры, гибель Desk Man от Baby (`beatgame7=1`) | `null` |

## условия скрытых концовок по дампам (достоверность A)

1. **FNAF3 Good Ending (`frame_10`)**:
   - В `frame_19` (CAM 08 `[bb double]`) выйдите за левую стену и возьмите `[get this]` (`ini "bb"=1`).
   - В `frame_20` (Ночь 2, CAM 07, кнопки `top-left -> bottom-left -> top-right -> bottom-right`) по шарам доберитесь до `[get this]` (`ini "cake"=1`).
   - С активными `bb=1` и `cake=1` передайте торт 4 детям: повторно в `frame_19` (`k1=1`), в `frame_21` (Ночь 3, 4 кекса на CAM 02/03/04/06, `k2=1`), в `frame_22` (Ночь 4, плитки `3-9-5-2-4-8`, `k3=1`) и в `frame_23` (Ночь 5, фигурка `[dark]` на столе, клавиша `S`, `k4=1`).
   - В `frame_24` (CAM 03 `[puppet double]`) при видимых `Active 8, 13, 14, 15` (`k1=k2=k3=k4=1`) дойдите до `[trigger]` (`[25]` -> `ini "goodend"=1`), после чего `frame_17` после ночи 5 выведет `frame_10` вместо `frame_09`.
2. **SL Fake Ending (`frame_27` -> `frame_24` -> `frame_23`)**:
   - Накормите всех детей в `frame_26` (`[score] >= 3600`), возьмите `[powerup 4]` (мороженое) и вернитесь влево до захвата Элизабет (`ini "keycard"=1`, `[80]`).
   - На 5-ю ночь в Funtime Auditorium (`frame_10 [114]`) откройте дверь в Private Room (`frame_27`) и доживите до 6 AM против Эннарда.
   - При прохождении Custom Night Very Hard (`[custom difficulty]=4`, `frame_33 [24],[27]`) открываются 6 сцен `frame_34` (`endsceneno` 1..6) и `frame_35` (после `GFVH mode?=1` при `end scene check >= 7`).
3. **FFPS Lorekeeper / Graves (`frame_35` `image 1808`)**:
   - Нужны `lo1=1` (`frame_11 [142]`, 3-й уровень Fruity Maze), `lo2=1` (`frame_10 [670]`, Midnight Motorist) и `lo3=1` (`frame_51 [53]`, 4-я попытка Security Puppet). См. [ffps_graves_findings.md](file://evidence/ffps_graves_findings.md).
4. **UCN Old Man Consequences (`frame_15`) и Golden Freddy (`frame_12`)**:
   - ОМС: `[point value]=10` (один OMC на AI 1), поймать рыбу клавишей `C` (`frame_02 [335]`).
   - Финал `frame_12`: `>= 9800` очков (`ep=14`, `frame_05 [6]` -> `frame_07 [19]`), т.е. достаточно 49/20; для золотого кубка в `frame_05 [49]` нужно `> 9999`.
5. **FNAF World Clock Ending (`frame_29`)**:
   - Пройти 5 глитч-мини-игр в `frame_28` (`g1..g5=1`), после чего в `frame_05 [1917]-[1918]` откроется портал `[whirlpool 3]` в `ending 4`.

## основные споры и ссылки на прошлые находки

- **Цвет финального монолога FNAF4** (`evidence/fnaf4_fnaf3_findings.md` §1): все 5 реплик в `frame_13` заданы цветом `255, 255, 160` (как у девочки с косичками в `frame_12` ночь 3), а не цветом плюшевого Фредбера (`255, 255, 87`). Разделения последней фразы по цветам в коде нет.
- **Пропавший ребёнок в Stage01** (`evidence/fnaf4_fnaf3_findings.md` §4, `evidence/fnaf3_stage01_layout.png`): в средней правой комнате `frame_22` стоят 2 экземпляра `[Active 9]` (`x=2646`, `x=2858`), слот `x=2752` пуст со сборки в редакторе, событий спавна/удаления нет.
- **Сундук FNAF4** (`evidence/fnaf4_fnaf3_findings.md` §2): в `frame_09` (`lockbox`) нет события открытия крышки, замки уничтожаются и кадр возвращается в меню.
- **Код 1983 в SL** (`evidence/rare_and_codes_findings.md`): в `frame_27` [77]-[87] выводит кадры `1906-1908` дома FNAF4 на `screen 2..4`; в Custom Night кнопки переставлены на код `1-9-8` Лолбита, а зона `3` вынесена за экран `(734,-53)`.
- **Шёпот 1/5/7/8 в SL** (`evidence/sl_findings.md`): случайный выбор `5, 7, 1, 8` каждые 3 с на 1% громкости во всех 36 кадрах, порядок `1578` в коде не задан.
- **Могилы FFPS** (`evidence/ffps_graves_findings.md`): `image 1808` в `frame_35` показывает 4 читаемых имени (`Gabriel`, `Fritz`, `Susie`, `Jeremy`), 5-е закрыто травой того же слоя, 6-е на холме в исходном разрешении нечитаемо.
