# Скотт Коутон о сюжете FNaF: планирование, ретконы, каноничность книг, фильм, уход

Дата сборки: 2026-12-07. Файл: ~/fnaf-lore/atlas/research/scott.md

## Шкала достоверности источников

- A: первоисточник. Текст поста/ответа Скотта, который я сам открыл по ссылке или архиву, либо расшифровка его собственной речи в интервью.
- B: вики или датамайн с указанием места, но я первоисточник не открыл (или он удалён).
- C: разбор блогера/теоретика с аргументами.
- D: слух, мем, пересказ без источника.

Как собирал: Steam-анонсы Скотта через Steam News API (app 388090 FNaF4, 506610 SL, 738060 FFPS, 871720 UCN, 747660 SB); удалённые форумные посты и Reddit через web.archive.org (Reddit напрямую отдаёт Blocked); субтитры двух интервью Dawko через yt-dlp (автосубтитры, поэтому в цитатах возможны мелкие огрехи распознавания, смысл сверял по соседним строкам); fandom API; WebSearch.

Ограничения (честно): X/Twitter Скотта заблокирован. Его анонсы на Steam до 2015-07-27 удалены им самим (пост «All is well!», 2015-07-27, сказано «I removed my announcements»). Полный текст объявления об уходе 2021 с scottgames.com я не получил (страница в архиве без текста), есть только отрывки через Game World Observer. Книги (послесловия, эпилоги Fazbear Frights, Fourth Closet) я не читал, прямых заявлений Скотта оттуда у меня нет.

Базовая ссылка для всех Steam-анонсов ниже: https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=APPID&count=500&maxlength=0&feeds=steam_community_announcements (поле title и date совпадает с названием поста; зеркало поста, например, https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/405677787264067400).

## 1. Сюжет: «задуман заранее» или «по ходу»

Сказано дословно (A):

- Интервью Dawko, видео «An Interview with Scott Cawthon - The Creator of Five Nights at Freddy's», https://www.youtube.com/watch?v=03E_hZdXqBE (опубликовано 2018-08-08 по вики), таймкод 00:13:27-00:13:58: "I did not have the entire story planned out" (про FNaF 1), но он знал, что рассказанное в первой игре это "a small snippet of a larger story". Тот же интервью, 00:26:04-00:26:16: FNaF 3 в его голове был концом трилогии ("the end of a trilogy"), "the original story was going to be three games".
- Там же 00:26:16-00:26:50: после FNaF 3 он "started paying attention to criticism" (пример: недовольство джампскейром Springtrap), поэтому серия продолжилась. То есть продолжение после FNaF 3 мотивировано реакцией, а не заранее записанным планом.
- Reddit, пост «The retcon issue», 2017-09-04, u/animdude (Скотт), архив: https://web.archive.org/web/2019/https://old.reddit.com/r/fivenightsatfreddys/comments/6y0qb1/the_retcon_issue/ . Дословно: the story "has developed new details over time that may not have been planned from the beginning", но "that doesn't mean that the pieces don't fit together as a whole".
- Интервью Dawko 2.0, https://www.youtube.com/watch?v=lrgSbteWMC8 (2024-08-04), 00:53:08-00:54:55: объясняет метод. Он закладывает "the first half of something", "like a string or rope", а другая половина "reappears" и встаёт на место, когда сюжет доходит туда; но "the roads aren't always the same roads", и тогда "those strings never got pulled". Это прямое признание гибрида: часть замыслов заложена заранее, часть остаётся неосуществлённой, маршрут меняется.
- Steam-анонс «Halloween Content Update» (FNaF4 app), 2015-08-24: про FNaF4 он пишет, что не набивал игру случайными пасхалками ("I didn't"), а в коробке "the pieces put together".

Вывод: «всё было спланировано» и «плана никогда не было» оба не подтверждаются. Сам Скотт говорит: ядро истории и отдельные «верёвки» заложены заранее, итоговая сборка менялась под реакцию и обстоятельства.

Блогерское утверждение (C/D), проверка: видео N-time «МИМИК ПЕРЕВЕРНУЛ СЮЖЕТ FNAF (опять)», https://www.youtube.com/watch?v=WosdSVW3bZU (2025-09-07), таймкод около 00:53-00:54: «скорее всего, никакого плана у Скотта никогда и не было». Расходится с первоисточником: Скотт сам говорит, что у FNaF 1 был «больший рассказ» и что часть деталей закладывалась заранее (A выше); автор видео своё мнение подаёт как вывод, а не как цитату. Там же цитата «Нет дыр в сюжете, есть дыры в вашем понимании» приписана Скотту: источника я не нашёл (только твит 2023-11-07 и анонимный Tumblr без ссылки), оценка D.

## 2. «История закончена» после FNaF 4 и продолжение

Хронология дословно (A, Steam-анонсы):

- 2015-04-27: тизер на scottgames.com с названием «Five Nights at Freddy's 4: The Final Chapter» (B: вики FNaF 4 и пресса; сам тизер не открывал).
- 2015-07-26, «Halloween Update News»: правки к посту: "Whatever I release on Halloween will most likely NOT expand upon FNaF4; I'm happy with it as it is." и "It won't be FNaF 5."
- 2015-09-15, «FNAF WORLD»: "there will NOT be a Five Nights at Freddy's 5. The story is complete, and the Halloween update and new game will not add to it."
- 2015-10-20, «Halloween Content Update #2»: обновление 1.1 "is canon, as it always has been", Halloween Edition "is not canon".
- 2016-01-01, «FNaF World UPDATE!»: "I'm still planning on this being the last FNaF game".
- 2016-05-21: Steam-пост с трейлером Sister Location; игра вышла 2016-10-07 (дата релиза из вики, B). То есть «последняя игра» (январь) превратилась в SL через 4-5 месяцев.
- Почему SL: Reddit 2017-09-04 (A, ссылка выше): "I used SL to clear up a misconception from FNaF 4." Интервью Dawko 2018 (A), 00:34:50-00:36:08: FNaF 4 "went a little too broad", "too broad for interpretation", поэтому "I need to ground it in kind of storytelling again". Там же 00:35:13: игра "had strayed too far from an actual story".
- 2017-06-30, «An Update on the Project» (SL app): он работал над игрой, которую называет "call it FNaF 6 if you'd like", и отменил её ("I'm going to stop working on it"); обещает "I will return!".
- FFPS: 2017-12-04 Steam-пост (SL app) подаёт игру как "just a game for the community, something lite and without much consequence". Но 2018-02-16 (FFPS app, «Future of FNaF Games and Update Ideas»): "I wanted to finish the story", "I wanted to finish the series myself", а в интервью Dawko 2018 (00:54:10-00:54:47): игра нужна была, чтобы "resolve a lot of issues with the story". Прямое противоречие в подаче: перед релизом он преуменьшал значение, после признал сюжетную роль.
- UCN: вики (B) утверждает, что Скотт писал на Steam, что UCN будет последней игрой серии, пост удалён. Я его не нашёл, оценка B/D.

Вывод: тезис «после FNaF 4 сюжет закончен» существовал как публичная позиция Скотта в 2015, а затем он возобновил сюжет (SL, FFPS) и объяснил это сам ("clear up a misconception", "ground it"). Это не ретконы как таковые, это публичный разворот решения; формальная причина названа самим Скоттом.

## 3. FNaF 4: «what's in the box»

- Точной фразы "will remain a secret" я не нашёл. Ближайший дословный текст: Steam-анонс 2015-08-24 «Halloween Content Update»: "What's in the box? It's the pieces put together." и "maybe some things are best left forgotten, forever." Он также пишет, что собирался выпустить открытие коробки, но передумал, потому что никто не нашёл «кусков» сюжета FNaF 4 (A). Формулировку «will remain a secret» в пересказах (например, GamesRadar) стоит считать парафразом (B).
- Интервью Dawko 2018, 00:36:30-00:37:12 (A): он согласился с теорией MatPat, что содержимое коробки менялось: "the contents of that box have changed over the years", потому что игра менялась под реакцию, и это "indirectly does change the contents of the box".
- Интервью Dawko 2.0, 2024, 00:53:08-00:54:55 (A): "there is something in the box but I never pursued it and I don't know if I can find it again". Начало ответа: рассказывает про «верёвку» (см. раздел 1).

Вывод: заявление трёх эпох сходится в одном. Коробка не раскрыта, концепт эволюционировал, Скотт сам признаёт, что мог потерять замысел. Теории про содержимое остаются выводами фанатов.

## 4. Каноничность книг

Silver Eyes (A):
- Steam, тема «Is the book canon? AU?» (FNaF 4 General Discussions), пост Скотта (отмечен [developer]) 2015-12-17 21:06. Архив: https://web.archive.org/web/2016/https://steamcommunity.com/app/388090/discussions/0/494632506578092413/ . Дословно: "after a while lore can become so dense that there isn't room for a story anymore", и "Sometimes a timeline gets so full that the only way to tell a real story is have the story set in a different timeline, an alternate universe, a different location, or perhaps from a vantage point that isn't entirely what it appears to be."
- Вики (B) приводит и другую цитату Скотта: "The games and books should be considered separate continuities... So yes, the book is canon, just as the games are. That doesn't mean that they are intended to fit together like two puzzle pieces." Источник на вики: страница Continuities, https://freddy-fazbears-pizza.fandom.com/wiki/Continuities , ссылка на комментарий в Steam, который я не нашёл в архиве. Оценка B, не подтверждено мной.
- Вики (B) со ссылкой на удалённый пост Scott Steam «FNaF: Novel», 2015-12-12: книга писалась 10 месяцев, Кира Бридж-Врисли писала в основном сцены вне пиццерии, он внутри (цитата в статье The Silver Eyes).

Fazbear Frights / Tales from the Pizzaplex:
- Steam, «Upcoming Projects Mega-Thread!», тема в UCN, пост Скотта от 2018-08-19, обновлён 2018-11-12 (A, архив https://web.archive.org/web/20181114095349/https://steamcommunity.com/app/871720/discussions/0/1733210552660120120/ ): новая серия Scholastic "will be very different from the original book series", коллекция коротких историй "that takes place in the FNAF universe" с "unique characters and plot lines, some connected directly to the games, and some not".
- Reddit, «Just a note about the story.», u/animdude (Скотт), 2020-01-29 (A, архив https://web.archive.org/web/2023/https://old.reddit.com/r/fivenightsatfreddys/comments/evttcv/just_a_note_about_the_story/ ). Дословно: "Lots of the later stories will answer some of the biggest questions from the fan base over this past year, in my opinion." и "future games will look forward; but look to the novels to fill in some of blanks to the past!"
- Интервью Dawko 2.0 (A): Frights он придумывает как 10-15-страничные истории, писатели их разворачивают (00:24:30-00:25:30 примерно); часть историй основана на реальных случаях, например Bunny Call. Прямо о каноне Frights в нём нет.
- Эпилоги Fazbear Frights (Stitchwraith Stingers) и Fourth Closet: прямых заявлений Скотта о каноне эпилогов/Fourth Closet я не нашёл. Вики (B): серии формально не объявлены общей континуальностью с играми.
- Tales from the Pizzaplex: вики (B) пишет, что серия "takes place in it's own self contained continuity", а 2025-06-13 релиз Secret of the Mimic "put the debate to rest" (эпилоги TftP связывают Mimic с играми). Сам тезис я как вывод вики пересказываю, в первоисточнике (игра) не проверял.
- Заявление Скотта о каноничности книг на Reddit в начале 2024: твит JonnyBlox, https://twitter.com/JonnyBlox/status/1743667956830097563 (по ID ~2024-01-06); вики Fazbear Frights называет это "non-answer". Текст самого комментария я не нашёл. Оценка D/C. Вирусное «письмо Скотта о каноне Frights/TftP» в результатах поиска названо поддельным (D).

Дополнительно (A): Reddit 2019-09-29, «A lore question about Help Wanted, and an answer!», https://web.archive.org/web/2023/https://old.reddit.com/r/fivenightsatfreddys/comments/daxx9z/a_lore_question_about_help_wanted_and_an_answer/ : он не часть лора ("So no, I'm not canon... YOU aren't canon"); канон только "the existence of a game developer that supposedly made video games based on actual events".

## 5. Help Wanted и игры Steel Wool: кто пишет сюжет

- 2018-11-12 (A, мега-тред выше): "FNAF VR (40% complete)... I'm working with a company called Steel Wool". Reddit 2019-03-13 «Update on the VR situation», https://old.reddit.com/r/fivenightsatfreddys/comments/b0p7ad/update_on_the_vr_situation (читал в архиве): он сам тестировал, вернулся с «NOPE» после секции Funtime Foxy; игра описана как "an excellent addition to the series".
- Reddit 2019-09-29 (A, ссылка выше): "I wanted it to be canon, and that meant that I needed to solve the substantial puzzle of how", то есть Help Wanted задумана как канонная игра, где собраны персонажи «из каждой точки таймлайна».
- Security Breach (A): Интервью Dawko 2.0, https://www.youtube.com/watch?v=lrgSbteWMC8 , 00:19:28-00:22:30: "I had a very specific story in mind" для SB, "very different than the one that got in the game"; он давал Steel Wool конкретные предметы и действия, "meanwhile not telling them what the story plot was", и "I blame myself". Burntrap: "originally... never supposed to move", задумывался как «разлагающийся реквизит из кино». RUIN назван попыткой исправить ("I hope that redeemed the game"). Этим же интервью подтверждены имена Glitchtrap и Burntrap: временные имена попали в исходный код, и теперь они "Canon name".
- Вики (B): Скотт придумал названия Curse of Dreadbear, Security Breach и RUIN (по интервью FuhNaff со Steel Wool, https://www.youtube.com/watch?v=YbEyTsel7g0&t=3542s ). Должность Head Writer Security Breach вики приписывает сотруднику Steel Wool (см. страницу Steel Wool Studios, https://freddy-fazbears-pizza.fandom.com/wiki/Steel_Wool_Studios ); Wikipedia указывает как сценаристов Jason Topolski и Madison Petrick (B, вторичный источник).
- 2024 (A): "another game planned with steel wool"; "anything that we do going forward that continues that story has those same themes".

Блогерское утверждение (C), проверка: тот же N-time, 00:53:05: Скотт не говорил разработчикам прямо сюжет SB. Совпадает с A (интервью 2024). Его экстраполяция «то же было с книгами» (00:53:17) первоисточниками не подтверждена: Скотт говорит про 10-15-страничные истории, которые писатели разворачивают, это не то же самое. Утверждение, что «Secret of the Mimic опроверг книги», подаётся блогером как вывод (C); вики B говорит обратное по TftP (книги подтверждены Mimic).

## 6. Фильм

- Steam-анонс 2017-01-31 «Movie News!» (A): фильм "back at square one", он будет вовлечён "from day one". 2017-06-30 (A): фильм "in amazing hands with Blumhouse". 2018-02-12 (A): Chris Columbus, ссылка Deadline.
- Мега-тред 2018-11-12 (A): сценарий был написан, Columbus и Jason Blum его одобрили, но Скотт его "tossed"; "the movie (and sequels I hope) will take place in the universe of FNAF 1-3 only. The games after Five Nights at Freddy's 3 will not exist in the movie universe."
- Интервью Dawko 2.0 (A), 00:05:23-00:11:30, 00:37:20-00:40:40: пик 10 лет это поход на фильм; для второго фильма "same formula", план: фильмы, игры, книги. Метрика успеха: реакция фанатов, не критиков.
- Сценарий: Скотт в титрах как соавтор (Variety/Wikipedia через поиск, B); директор Emma Tammi говорит, что Скотт чётко указывал, какой лор включать (Script Magazine через поиск, B). Matthew Lillard (ScreenRant, цитата в вики Continuities, B): задача фильма "deliver lore".
- Вики Continuities (B): фильмы живут в собственной континуальности.

## 7. Уход 2021 и возврат к сюжету

- 2017-06-30 (A): первый «шаг назад» ("this is where I step back", про игры; "I will return!"). 2018-02-16 (A): будущие игры "won't come directly from me anymore", потому что "I wanted to finish the series myself, and I didn't trust anyone else to do it".
- 2021-06-12, Reddit «My response and maybe last post» (A, https://web.archive.org/web/2023/https://old.reddit.com/r/fivenightsatfreddys/comments/nybyo1/my_response_and_maybe_last_post/ ): "maybe it's better that I get cancelled and retire. I would accept that."
- 2021-06-17: объявление об уходе на scottgames.com. Через Game World Observer (B+): "All of this is to say that I am retiring" и намерение найти того, кто будет "running the show", серия не закончится. Полный текст не получен.
- Возврат (A+B): Tales from the Pizzaplex анонсирован 2021-10-14 (B, вики); интервью 2024 (A): продолжает писать Frights/истории, соавторствует во втором фильме, подтверждает следующую игру Steel Wool. Скотт 2024 сам называет, что хотел бы лучшую структуру общения с фанатами (вики Interviews, B).

## Против тезиса «после FNaF 4 всё ретконы»

Что нашёл в пользу «не всё реткон» (с оценкой):

1. Скотт A (2017-09-04): за всю серию был "one actual retcon", остальное «clarifications», причём "the one retcon mentioned was integrated pretty seamlessly". Место он не назвал. Прямое опровержение «всё реткон».
2. Скотт A (2017-09-04): "adult theory" он погасил отдельным тизером, SL использовал, чтобы поправить непонимание FNaF 4. То есть SL это по его словам разъяснение, не переписывание.
3. Заложенное в ранних играх (B, вики Fredbear's Family Diner): пятый тизер FNaF 4 содержит надпись «Property of Fr - er» на шляпе/бантике Nightmare Fredbear, намёк на заведение; номер 1-800-083 связан с 1983. Игра вышла 2015-07-23, до SL, книг Frights, SB. Это раннее зерно, но датированных файловых зерен, прямо связывающих FNaF 1-4 с SB/Mimic, я не нашёл. Утверждение «у Mimic были зерна в 2014-2015» ничем не подтверждено.
4. Скотт A (2024): "the first half of something... string or rope", вторая половина появляется позже. Свидетельство намеренной закладки, но он же признаёт, что не всё дотянул.
5. Вики B (Glitchtrap): hidden-тизер Help Wanted «0rGN» (вероятно "Origin"), интерпретируется фанатами как намёк на Mimic. Это вывод фанатов (C), Скотт этого не подтверждал; вики сама пишет, что часть картинок ушла из-за ложных связей.
6. Вики Continuities (B): элементы из Silver Eyes вошли в основную серию (Elizabeth, Circus Baby's Pizza в книгах и SL). Хронология: Silver Eyes 2015-12-17, SL 2016-10-07. Но кто у кого заимствовал, первоисточником не проверено.

Что подтверждает ретконы и неплановость:

1. Прямые признанные: one retcon (A, без места). Fan-теории о его месте (C): WillImprisoned, «convicted» из газет FNaF 1 против «nothing was ever proven» (fnaftheories.fandom.com/wiki/Retcon_Issue), Charlie как "him" в FNaF 2 «Take Cake to the Children» (B, вики Charlie Emily). Подтвердить, что именно это Скоттова единственная правка, нельзя.
2. Bite of 87 / Bite of 83: вики (B) со ссылкой на Reddit-комментарий Скотта (https://www.reddit.com/r/fivenightsatfreddys/comments/7b27bf/comment/dpf8b3p/ , архива нет, я не открыл), что укус FNaF 4 был в 1983, и на комментарий к видео Game Theory. Строка телефонного звонка про '87 в тексте игры мной не проверялась. Тезис «изменили 87 на 83» остаётся B, подтверждение «это и есть тот единственный реткон» не найдено.
3. Golden Freddy: заявлений Скотта о ретконе не нашёл. Cassidy через Survival Logbook (B), "Golden Freddy" в UCN и Frights остаются теориями.
4. FNaF World: Скотт A (интервью Dawko 2018, 00:37:30-00:38:30): хотел сделать «лёгкую» игру и пытался привязать её к канону, называет ошибкой. Ultimate Guide (B): "ruled out of canon".
5. Burntrap/SB: расхождение замысла и результата признано самим Скоттом (A, 2024).
6. FNaF 4 Halloween Edition: специально неканонична (A, 2015-10-20).
7. FNaF 3 как «конец трилогии», продолжено под влиянием критики (A, Dawko 2018).
8. Фильм использует только вселенную FNaF 1-3 (A, 2018-11-12): отдельная континуальность, не реткон, но отказ от материала после FNaF 3.

Итог по тезису: заявление «после FNaF 4 всё реткон» не подтверждается Скоттом (он говорит об одном ретконе и о «пояснениях»), но и тезис «всё заранее» опровергается им же (не всё было спланировано, детали развивались, SB пошёл другим путём, коробка изменилась). Честная формулировка: смесь заложенных ранее нитей, разъяснений и нескольких признанных отклонений.

## Реестр источников с оценкой

| Источник | Оценка | Заметка |
|---|---|---|
| Steam-анонсы 2015-2019 (API Steam) | A | тексты открыты целиком |
| Steam-форум «Is the book canon?» 2015-12-17 (Wayback) | A | один пост Скотта |
| Мега-тред UCN 2018-08-19/2018-11-12/2019-12-08 (Wayback) | A | цитаты про книги и фильм |
| Reddit u/animdude: 2017-09-04, 2019-09-29, 2020-01-29, 2021-06-12, 2019-03-13 (Wayback) | A | прямой доступ закрыт |
| Dawko 2018 и 2024 (автосубтитры) | A | сам Скотт, возможны огрехи распознавания |
| Game World Observer 2021-06-17 | B+ | отрывки объявления об уходе |
| Fandom вики (Continuities, Interviews, Steel Wool, Silver Eyes и др.) | B | указано, что именно взято |
| fnaftheories.fandom.com (Retcon Issue) | C | теоретики, но ссылается на A-пост |
| N-time 2025-09-07 (WosdSVW3bZU), 2022-12-11 (OZavUnu9fjU) | C | см. проверки выше |
| «Нет дыр в сюжете» | D | источник не найден |
| UCN «последняя игра» пост Скотта | B/D | в вики упомянут, сам пост не найден |

В папке субтитров лежат и другие ролики N-time (hkEkLM7HvW4, 8ei1Eig8hws, T0R95ZKC894, qqvQgnPkptc, nxz_jW5iP-A, CbcJA2VEX4A, gZnDt1RcRiA): по ним я проверил только ключевые слова про Скотта, строки с цитатами не нашёл, детального разбора нет.
