# 7.8.0 · Persistent author papers and error statistics

- All five existing author papers (112 tasks: 83 short, 29 developed) now use one persistent editable draft per paper. Answers and optional manual self-check marks are stored in the existing v1 payload as additive `authorPaperDrafts` and `authorPaperChecks` fields; no changes to old identifiers, previous records, account schema, or official score log. A resume button selects the first unverified edited answer or unanswered position. The five paper definitions are unchanged.
- Short answers are checked as whole answers, not primary EGE points; blanks are not errors. Rechecking an unchanged equivalent answer with the same result does not add another event. Developed responses and essays are saved and can be marked solved or needing repetition, but never scored automatically. Historical checks remain; edits are distinguished from verified outcomes. Statistics on Progress show checks/errors, last outcome, and outstanding questions by learning number; manual assessments are separate. One outstanding author-paper question per subject/number is offered in the existing Compass, with an exact paper link and a clearly labelled number-based reference. Correcting a specific question removes its outstanding error; other variants at that number may remain. Official active sessions are protected from the route shortcut.
- Drafts and events use the existing local save, backup, cloud payload and three-way merge. The early local-progress guard now detects paper-only progress before cloud startup. Distinct question edits and independent checks merge; simultaneous changes to the same field follow existing conflict handling and backup. No new account or storage key. Real Supabase account/device synchronization was not performed. Author-paper checks do not contribute to official primary/test-score graphs or the legacy weekly automated-activity counts; there is no formal partial-credit scoring or separate locked timed-attempt archive.
- 323 targeted simulated checks of actual paper data, draft serialization/restoration, 83 short keys, manual marks, repeated checks, wrong/blank inputs, per-number grouping, preserved previous data, route actions and three-way merge passed. After moving the first-sync guard to the early app module, seven guard/merge and three statistics-render checks also passed. All 29 external scripts plus one inline script compile together and are in the cache manifest; live browser/device, real cloud and real offline tests remain pending.

# 7.7.9 · Organ systems and subject practice papers

- Renamed the misleading cardiovascular shortcut to «Системы органов человека» and the atlas heading to «Атлас систем органов человека». All ten system options and legacy shortcut IDs retained. Reopening the system atlas no longer resets the selection to cardiovascular.
- Added one original full-length biology practice paper (21 short + seven developed items, four schematic SVGs) and one Russian paper (26 short + essay, two original texts, 259-word essay source). Structure checked against the available 2027 biology specification, printed pp. 17–20, and the published Russian 2027 generalized plan: https://horoshist-center.ru/ege-2027/biologiya/ege-2027-biologiya-specifikaciya.pdf ; https://4ege.ru/russkiy/80645-demoversija-ege-2027-po-russkomu-jazyku-v2.html . Official materials: https://fipi.ru/ege/demoversii-specifikacii-kodifikatory . Original learning papers are not official KIM; difficulty and formal partial-credit scoring have not been independently calibrated. Only fully correct short answers counted. Essay and developed answers use self-check guides, not expert marks.
- Subject-specific panels build only when opened; inputs survive subject switches within the current page, not reloads; no automatic recording into the account or new persistent storage. Existing official trials and math papers unchanged. 195 targeted assertions passed in simulated DOM (all 47 short keys, wrong/empty inputs, ordering, route visibility, 8 developed answer fields, essay counter, session retention and unchanged sample old state). Combined syntax of all 28 external and one inline script passed, all external files precached. Real-device/browser testing, full independent subject review and cloud persistence for these new papers remain open.

# 7.7.8 · Essay and examination practice

- Three original essay texts (260/273/275 words) with optional commentary guides in Russian Archive and matching Academy tasks. Old three Archive texts, indices and draft schema preserved. No automated expert scoring.
- Two new biology modules: selection and biotechnology, six short and two developed tasks; six schematic atlas models (67 total). Third author math practice paper (19 tasks), seven developed tasks mirrored in Academy. Totals: 31 modules, 194 additional short records, 88 developed records, six Archive essay sources.
- 303 bank/essay/practice UI assertions, 462 simulated atlas assertions, 54 independent calculations/sample checks (including all 36 short-answer keys in the three math papers). Full combined syntax of 27 external scripts plus one inline script passed; all external scripts present in precache. A transient numeric validation regex defect in variant C was found and corrected before merge. Existing data fixture and previous records retained. Atlas visual accuracy, full legacy-bank subject expertise, real-device and account tests remain pending. See CODIFIER-MAP-2027.md for sources and limitations.

# 7.7.7 · Content depth

- Ten additional modules (29 total), 40 explanatory paragraphs, 30 short and six developed exercises (188 and 76 records total). New original reading passage and integrated practice. 61 atlas models unchanged. Content codes verified against selected 2027 codifier tables; partial coverage only, not official KIM. Developed probability exercise is a study solution, not an official second-part question.
- 316 targeted data/answer assertions and 28 independent numerical/combinatorial checks passed: all 158 previous short and 70 developed records unchanged, new keys/answers and diagnostic selections, no new exact normalized short-prompt duplicates, saved-progress fixture unchanged. New mathematical/biological derivations checked during authoring and independently recalculated, including all 792 seven-element subsets in the pigeonhole proof. Full independent subject review not performed.
- All 25 external scripts in cache manifest, new JS, inline script and SW syntax checked; combined syntax check across all external files was blocked by the connector call limit. No changes to existing design, navigation, storage or account code. Live browser/device/account and offline tests remain pending.

# 7.7.6 · Personal study compass

- Enhanced the existing Compass on Today and Progress, rather than adding a second study plan. It uses existing events and draft stores, latest outcomes across four canonical duplicate groups, overdue repetitions, and mode-dependent limits (one, two or three focus items after warm-up; rest mode has none). Unmarked saved drafts receive highest priority; resolved short/developed errors no longer enter this queue. Other lab queues retain their prior logic.
- Direct theory links use explicit content codes when available, otherwise clearly labelled position-based references. Opening a recommended short task preserves an active diagnostic. The primary Today button follows the first recommendation after warm-up; no new persistent data, storage key, learning IDs or sync schema.
- 26 assertions passed for event-based planning and links, five for primary home action transitions, in isolated simulated UI using actual exercise banks. Versioned module, inline script and service worker syntax checked; all 24 external scripts listed in precache. Real browser/device, real account data and performance were not tested. No new educational content in this release.

# 7.7.5 · Topic navigation and deferred rendering

- Eight new modules (19 total), 16 new short-answer and five developed-answer tasks (158 and 70 records total); 61 atlas models unchanged. Codes linked in CODIFIER-MAP-2027.md, not a full codifier certification.
- Study hub search indexes 19 topic modules, 74 base reference entries and 61 atlas models on first nonempty search (154 entries). Subject filter, up to 12 results, direct links, topic search and return from exercises. Mobile-specific scoped styles; no changes to account/storage schemas or five main sections.
- Four existing simulations initialize once when their details panel is open and visible, rather than at page load. JavaScript assets still load normally and are precached. No measured browser speedup claimed.
- 373 targeted bank/navigation assertions and 18 deferred-render assertions passed in simulated DOM. The 142 old short and 65 old developed records matched byte-for-byte; all 61 atlas navigation targets tested through mocked UI. Existing progress fixture unchanged. 23 external scripts precached; real device/browser/cloud/offline tests and full subject audit remain pending.

# 7.7.4 · Selected codifier gaps

- Added 11 topic modules with 33 original explanatory paragraphs, 22 short and five developed exercises. All new records have content codes and append-only IDs. The Academy information tab provides direct practice links; task numbers remain learning guides rather than verified KIM mappings.
- Ten previously unconfirmed topic rows now have partial evidence; one previously partial row expanded. The updated CODIFIER-MAP-2027.md lists concrete exercise IDs. Selected codes checked against section 2 tables in the available 2027 PDF copies; no claim of complete coverage or external expert review.
- Totals: 142 short records (138 groups after the four prior aliases), 65 developed records, 61 atlas models unchanged. No storage, design, or synchronization code changed.
- 281 targeted assertions passed using actual bank data and simulated UI: prior 120 short and 60 developed objects unchanged; new IDs and accepted keys, subject filtering, 27 practice links, diagnostic protection and compatibility with saved progress fixture. All 21 external scripts in the cache manifest; new JS, inline script and service worker syntax checked. Actual browser and device/account testing remains pending.

# 7.7.2 · Audit-first expansion

- 61 atlas models, 120 additional short records, 60 developed-answer records; 12 new diagrams, 20 short and 6 developed tasks.
- Four wording/explanation clarifications with original answer keys retained; coverage reports distinct normalized wording separately.
- 795 bank checks plus 806 simulated navigation/model checks passed; old IDs, data and storage code retained. Full expert audit and live device/cloud checks remain pending. See CONTENT-AUDIT-7.7.2.md.

# 7.7.1 · Thematic laboratory navigation

- Biology: atlas shortcuts only within the atlas tab; source links grouped by active atlas; mitosis/meiosis under Cell, linkage/crossing-over under Genetics. Returning to the atlas retains the last selected view during the page session.
- Mathematics: geometry constructions/sections and parameters have separate tabs; author math papers appear only for the math exam subject. Russian task/essay panels already correctly isolated. Shared statistics are still available in collapsed logs.
- All previous HTML IDs and external references retained; 16 structural assertions and 220 simulated-DOM checks passed (110 each for early/lazy initialization). All 49 atlas models render; existing progress fixture unchanged. Full real-browser, mobile and cloud-account testing not performed.
- Only HTML/navigation and service worker changed; learning content, event IDs and storage code unchanged.

# 7.7.0 · Study depth

- 49 atlas models, new cell/microorganism group, external source illustration links.
- 54 developed-answer tasks, 100 additional short-answer tasks, long-text questions, expanded Russian rules and checklist.
- Four interactive calculations/models, two 19-position author math practice papers and actual exercise counts by number.
- 592 simulated-DOM checks passed. Legacy data and storage code retained; full codifier audit and real-device tests remain outstanding. See CONTENT-AUDIT-7.7.0.md.

# 7.6.4 · Separate atlas model lists

- Subject selector filters the model dropdown to 24 human, 4 botanical, or 4 zoological models. Quick buttons select the appropriate group; returning to a group restores its last model within the current page session.
- 124 simulated-DOM checks passed (62 each for early and lazy lab initialization), including all 32 model renders, ecology and previous navigation. No real-browser or device test performed.
- Model definitions, progress keys, learning content and cloud code unchanged. Offline cache bumped to 7.6.4.

# 7.6.3 · Biology lab initialization and atlas switching

- Fixed mismatched ecology game/feedback DOM IDs (`eco*` vs `ecology*`), which previously interrupted `initBioSystems()` before `initOrgans()` could populate the model selector.
- Atlas shortcuts now toggle the human system diagram and the organ constructor explicitly, with a selected-button state; the original Anatomy tab retains access to both.
- 60 assertions passed using actual biology JS with a minimal simulated DOM: initialization, ecology rendering, six shortcut transitions, all 32 model renders, and all eight original tabs. This is not a real-browser or device test.
- Model definitions, existing answer IDs, event keys, study banks, and cloud/local progress code unchanged. Offline cache bumped to 7.6.3.

# 7.6.2 · Atlas navigation

- Four direct links to cardiovascular system, human organs, botany and zoology; existing 32 models and all progress keys are unchanged.
- Cache version updated; no changes to learning data or cloud schema.
- Static source checks performed; live browser and real-device offline tests remain outstanding.

# THE MIND QUEST — история обновлений

## 7.6.1 · Study reference & quality

- 74 краткие теоретические карточки и 13 обзоров блоков с поиском и переходами к практике. Не исчерпывающий учебник.
- Уточнены знаменатель задачи о семенах и термин повтора форм слова, заменены дубли профмата и неудачное задание на корень. Проверка пробелов русского языка. Старые ключи и результаты сохранены.
- Индексация дополнительных попыток, обновление маршрута, обработка недоступного локального хранилища.


## 7.6.0 · Comprehensive practice

- 71 новых кратких упражнения (59 позиций + 12 усложнений), 6 развёрнутых вариантов, покрытие каждого номера минимум двумя авторскими примерами. Диагностика 12 вопросов на предмет, ошибки, адаптивный выбор и план до экзамена. Не официальные КИМ.
- 8 моделей растений и животных в конструкторе, сечения и средняя линия. Раздельные темы аналитики.
- Отложенная инициализация предметных лабораторий, устранение дублирующих перерисовок, резервная копия до импорта, датированные копии. Скрипты остаются в офлайн-пакете.


## 7.5.0 · Deep Practice

- 31 дополнительных авторских вариантов: 14 биология (22–28), 14 профмат (13–19), 3 сочинения (27). Пошаговые ориентиры, черновики и отдельная самооценка, выбор слабого задания. Не оригинальные КИМ, не экспертная проверка.
- Карта покрытия всех 74 позиций: фактическое количество вариантов Академии, без ложного процента освоения кодификатора. Все предыдущие упражнения, маршруты и прогресс сохранены.


## 7.4.0 · Anatomy expanded

- 24 модели органов и тканей (8 новых), уточнённый силуэт, дополнительные эндокринные структуры, ссылки на открытый анатомический учебник.
- 30 новых авторских упражнений: 10 по каждому предмету, общий банк 392. Старые идентификаторы сохранены. Неофициальные упражнения; полный предметный аудит не завершён.


## 7.3.0 · Anatomy & content pass

- Атлас: 10 систем/вариантов, более естественные контуры и 15 интерактивных моделей строения. Сборка подписей, изучение, запись ошибок в прежнюю статистику анатомии.
- 62 дополнительных упражнений по трём предметам, прежние ключи и данные сохранены. Частичный аудит и ограничения в CONTENT-AUDIT-7.3.md.


## 7.2.1 · Quality pass

- Просмотр теории после верного ответа разминки больше не регистрирует подсказку; исключена запись от устаревшей карточки.
- Очередь повторения открывает конкретное задание разминки через карту мира. Оптимизирован расчёт счётчика недельного Стража до начала испытания.
- Уточнено округление объёма в стереометрии. Неоднозначный пример с «те, кто» заменён однозначным с «каждый, кто»; прежний ключ задания и статистика сохранены. Справка: https://gramota.ru/spravka/vopros/283282.
- Навигация, данные и банк без изменений. Автоматические проверки на синтетических данных; браузерная проверка и предметный аудит всех заданий остаются открытыми.


## 7.2.0 · The Illustrated Lands

- Три оригинальные векторные иллюстрации земель и панорамный фон главной. Интерактивные узлы карты сохранены.
- Иллюстрированные карточки земель, линейные иконки каталога, контрастные кнопки, типографика и спокойные поверхности. Мобильные карточки в один столбец, пять разделов без изменений.
- Учебные скрипты, сохранение, навигация и прежние ссылки сохранены. Новые SVG включены в офлайн-кеш. Реальный браузерный визуальный аудит и замеры производительности не выполнены.


## 7.1.0 · The Sanctuary

- Пять основных разделов вместо 13: Сегодня, Учёба, Мир, Прогресс, Ещё. На телефонах — нижняя навигация, на широких экранах — верхняя.
- Учебный каталог, отдельные личные разделы, контекстный возврат. Прежние маршруты сохранены; #map ведёт к карте предметов в Учёбе.
- Мастерская: четыре отдельные панели, одновременно видна одна. Прямые ссылки #workshop-general, #workshop-bio, #workshop-math, #workshop-rus; переходы из аналитики учитывают панель. Скрытие панели не уничтожает текущий игровой раунд.
- Главная: одна основная кнопка, краткий маршрут, подробности и игровая статистика свернуты. Все прежние идентификаторы сохранены. Версия PWA обновлена. Браузерный визуальный аудит и замеры скорости ещё не проводились.


## 7.0.0 · Intelligence

- Компас искателя: общий анализ разминки, мира, Стража, Мастерской, трёх лабораторий и текущих записей Академии. Самооценка отдельно от автоматической проверки.
- Учебный маршрут с учётом режима нагрузки и очереди повторений; переходы к соответствующим тренировкам. Отдых без обязательных задач.
- Активность за неделю, фокус, карта тем за 30 дней; чистые решения по парам вопрос–день в каждом разделе. Порог уверенной практики: 5 разных заданий, 2 дня, 80% чистых решений; не оценка ЕГЭ.
- Локальный расчёт без внешнего ИИ; не анализируются личные письма и черновики. История Академии неполная; пересекающиеся задачи учитываются по разделам. Прежние данные и банк сохранены.


## 6.5.0 · The Archive of Words

- 52 авторских упражнения: 12 на запятые, 10 на грамматические основы, 12 на редактуру, 18 на ударения. Приоритет ошибочных заданий, отдельная история проверок.
- Конструктор сочинения с двумя авторскими текстами, сохраняемыми черновиками, приблизительным счётчиком слов и чек-листом самопроверки. Не выставляет баллы ЕГЭ. Структура сопоставлена с доступными материалами о демоверсии 2027, полный PDF недоступен для построчного аудита.
- Сохранены все прежние лаборатории, банк, XP, экзамены и адрес. Черновики входят в существующее локальное/облачное хранилище, без публикации текста в репозитории.


## 6.4.0 · The Citadel Lab

- Пять математических моделей: прямоугольный треугольник, вращаемый параллелепипед и пирамида, единичная окружность, график и касательная, биномиальное распределение и случайные выборки.
- Регулируемые параметры, задачи на вычисления, автоматическая проверка, объяснения и отдельная история попыток. Ползунки и клавиатурное управление; каркасные проекции не скрывают рёбра.
- Сохранены предыдущие ключи, прогресс, банк 300 заданий, био-лаборатория и экзамены. Параметры незавершённых моделей не синхронизируются.


## 6.3.0 · Bio Visual Lab — Systems

- Атлас четырёх систем человека: 20 учебных позиций, изучение и распознавание на схеме.
- Большой и малый круги кровообращения, рефлекторная дуга, две пищевые цепи: интерактивная сборка последовательности.
- Эндокринная схема с шестью позициями и заданиями на функции гормонов.
- Модель передачи энергии с изменяемым коэффициентом; ABO с шестью генотипами, 36 сочетаниями родителей, решёткой и проверкой предсказаний. Без медицинских выводов.
- Отдельная статистика, прежние XP, банк, ключ сохранения, адрес и облачная интеграция сохранены.


## 6.2.0 · Bio Visual Lab

- Био-лаборатория в Мастерской: условные интерактивные схемы животной и растительной клеток (10 уникальных структур, 16 позиций), изучение и задания на распознавание функций.
- Моногибридная и дигибридная генетика: выбор генотипов, решётка Пеннета, вероятности, проверка предсказаний, симуляция 20/100 потомков. Модель полного доминирования и независимого наследования.
- Отдельная история проверок, сохранение в прежнем хранилище, без изменений XP, экзаменов и банка 300 заданий. Учебные ссылки OpenStax. Анатомия и экология остаются следующими модулями.


## 6.1.0 · The Workshop

- Кликабельные символы трёх земель и Стража на карте.
- 18 карточек памяти, 9 раундов сопоставления, 9 заданий на последовательность; отдельная статистика и сроки повторения.
- Лаборатория параболы с ползунками a, h, k, включая вырожденный случай a=0.
- Доступ с клавиатуры, сенсорный интерфейс, учёт prefers-reduced-motion. Существующий банк 300 упражнений, XP и результаты экзаменов не изменены. Незавершённые игровые раунды не синхронизируются.


## 6.0.0 · The Final Trial

- Отдельный экзаменационный раздел: официальные комплекты ФИПИ 2027 и открытые КИМ 2026, таймер полной продолжительности, отметки номеров и отложенные задачи.
- Встроенный авторский мини-вариант по 74 позициям: отложенная проверка кратких ответов, самостоятельный разбор развёрнутых. Не полноценный оригинальный КИМ и не баллы ЕГЭ.
- Ручной журнал полных пробников: первичные и необязательные известные тестовые баллы, источник, дата, заметки и динамика. Без неподтверждённой автоматической шкалы.
- Стратегия времени по предметам, уточнённый статус правил приёма 2027 и ссылки на официальные страницы. Исторические значения не перезаписаны, актуальные условия не подтверждены по всем вузам.
- Сохранены предыдущие ключи, прогресс, банк 300 упражнений, дизайн, PWA и адрес.


## 5.2.0 · The Journey

- Интерактивная карта трёх земель: тематическая практика из существующего банка, все темы доступны без разблокировки.
- Добровольный Страж недели: девять заданий, приоритет слабых тем, постоянная подборка после старта. Ошибки учитываются в общей истории, XP начисляется по прежнему правилу за впервые решённое упражнение.
- Десять артефактов, рассчитываемых по прогрессу. Без штрафов и обязательных серий.
- Кодекс: 12 страниц, ежедневная карточка, фильтр, ссылки на OpenStax для шести новых исследовательских заметок.
- Календарь личных посланий: дата открытия в московском времени, скрытие будущего содержимого в обычном интерфейсе (не криптографическое ограничение). Старые публичные материалы не удалены.
- Исходные задания, XP, идентификаторы, хранилище и адрес сохранены.


## 5.1.0 · Academy

- 300 упражнений разминки (по 100 на предмет), 166 добавлений; 134 старых ключа сохранены.
- Учебные уровни, тематическое повторение, теоретические карточки, недельная аналитика.
- Уточнены счётчики учебной активности и просроченных повторений.
- Новая ротация с 16 декабря; сохранённые планы не перезаписываются.
- Ограничения предметного аудита — в ACADEMY-AUDIT.md.


## 5.0.0 · Foundation

- Главная страница с выбором нагрузки, фактическими счётчиками и маршрутом продолжения.
- Отдельные стили, банк упражнений и приложение; все существующие ключи прогресса сохранены.
- Индексация истории разминки, сохранение открытых упражнений при облачной синхронизации, адаптивный опрос и повторные запросы.
- Manifest, иконки PNG, service worker для офлайн-доступа; API и ответы облака не кешируются.
- Личный архив с синхронизацией в существующем аккаунте. Старые опубликованные материалы сохраняются до подтверждения переноса; предыдущая история Git остаётся публичной.
- Банк 134 упражнений и 74 позиции Академии не изменены.
