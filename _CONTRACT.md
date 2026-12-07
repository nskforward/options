# КОНТРАКТ СБОРКИ — курс «Опционы: бизнес оценки рисков»

Технический контракт для агентов, создающих и правящих страницы разделов.
Читать полностью перед началом работы. Нарушение контракта = переделка.

## 1. Что где лежит

```
index.html            — главная (оглавление).
assets/styles.css     — общий стиль, шрифт Inter, компоненты страницы.
assets/common.js      — движок (навигация, тесты, поиск, прогресс, карта раздела,
                        «погружения», режим «только главное»).
assets/math.js        — OCMath: модель цены, греки, payoff.
assets/widgets.js     — виджеты: payoff-конструктор, слайдер-лаборатории, табы.
assets/fonts/         — InterVariable.woff2 + лицензия OFL (локально, без CDN).
assets/sim-data.js    — данные эпизодов симулятора (часть IX).
assets/sim-engine.js  — движок симулятора (часть IX).
NN-MM-slug.html       — страницы разделов.
```

**Владение файлами**: правь только свои страницы из задания. Не редактируй
index.html, assets/* и чужие разделы без явного разрешения владельца курса.

## 2. Скелет страницы

```html
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>N.M. Краткое название | Опционы: бизнес оценки рисков</title>
<link rel="icon" href="data:image/svg+xml,<svg …>📊</svg>">
<link rel="preload" href="assets/fonts/InterVariable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/styles.css">
</head>
<body>
<header class="topbar"> … brand, crumbs, search, theme … </header>
<div class="layout">
  <div id="sidebar-root"></div>
  <main class="content">
    <article>
      <p class="part-label">Часть N · Название части</p>
      <h1>N.M. Название раздела</h1>
      <p class="lead">Вводный абзац — о чём раздел и почему это важно для риска.</p>
      … контент …
      <h2>Коротко: что запомнить</h2>
      <ul>…3–6 пунктов…</ul>
      <section class="checklist">
        <h2>✍️ Чеклист: …</h2>
        <ul><li><label><input type="checkbox"><span>…</span></label></li>…</ul>
      </section>
      <section class="quiz-block">
        <h2>🧠 Проверь себя</h2>
        <p class="quiz-note">N вопросов. После ответа откроется разбор.</p>
        <div id="quiz"></div>
      </section>
    </article>
    <nav class="pager" data-pager></nav>
    <footer class="page-footer">…</footer>
  </main>
</div>
<script src="assets/math.js"></script>      <!-- если нужны OCMath/виджеты -->
<script src="assets/common.js"></script>
<script src="assets/widgets.js"></script>  <!-- если на странице есть виджет/калькулятор -->
<script>
var QUIZ = [ … ];
renderQuiz(QUIZ);
</script>
</body>
</html>
```

Сайдбар, пейджер, крошки, поиск, тема, прогресс, карта раздела и кнопка
«Я это знаю» генерируются `assets/common.js`. Ссылки prev/next вручную НЕ прописывать.

## 3. Двухслойная страница (обязательно для новых и объединённых разделов)

- **Ядро** — видно всегда: lead, ключевая мысль, 3–5 основных блоков, один
  интерактивный блок, «Коротко», чеклист, тест.
- **«Погружение»** — `<details class="dive"><summary>🔍 Пример на числах</summary>…</details>`
  для длинных примеров, таблиц и деталей. Состояние запоминается автоматически.
- В шапке страницы автоматически появляется карта раздела и кнопка «Я это знаю →».
- В верхней панели — глобальный режим «Главное», скрывающий все «погружения».
- Не больше **двух интерактивных блоков** на страницу (`data-widget` / `data-tabs`).

## 4. Виджеты

| Разметка | Что делает |
|---|---|
| `<div class="widget" data-widget="payoff" data-presets="long-call,long-put,…"></div>` | профиль выплат с курсором цены; пресеты из `assets/widgets.js` |
| `<div class="widget" data-widget="lab" data-kind="value"></div>` | слайдер-лаборатория; `kind`: `value`, `factors`, `smile`, `prob`, `ev`, `scenario`, `sellbuy`, `decay`, `costs`, `liquidity`, `moex`, `funding` |
| `<div class="tabs" data-tabs><div class="tab" data-title="…">…</div>…</div>` | сценарии-табы |

Страницы с классом `.calc` (старые калькуляторы) получают `widgets.js` — он
включает live-пересчёт при движении ползунка.

## 5. Доступные CSS-компоненты

| Класс | Назначение |
|---|---|
| `.callout.accent/.tip/.warn/.danger/.info` + `.co-title` | врезки |
| `.example` + `.ex-title`, внутри `.ex-calc` | примеры с числами |
| `table.tbl` (+ `.table-wrap`) | таблицы; `.num` — табличные цифры |
| `.badge itm/.atm/.otm/.neutral` | значки ITM/ATM/OTM |
| `.checklist` | чеклист (состояние сохраняется) |
| `.quiz-block` + `#quiz` | блок теста |
| `.calc` + `.calc-title/.calc-fields/.calc-field/.calc-out` | калькуляторы |
| `.figure` + `.figcap` | inline SVG-схемы (статические) |
| `.pmap`, `.dive`, `.tab*`, `.widget*` | каркас страницы и интерактив |
| `.sim*`, `.ticket*` | симулятор (только часть IX) |

## 6. Формат теста

```js
var QUIZ = [
  {
    q: "Текст вопроса?",
    options: ["Вариант А", "Вариант B", "Вариант C"],
    correct: 0,
    explain: "Разбор: одна-две фразы, отсылка к понятию."
  }
];
renderQuiz(QUIZ);
```

- 4–6 вопросов на раздел (у объединённых — 6).
- Вопросы проверяют понимание: «что произойдёт, если…», «почему это ловушка».
- Дистракторы правдоподобные, правильный ответ не всегда первый.
- `explain` обязателен. Минимум один вопрос — про риск/решение.

## 7. Требования к контенту

- Русский язык, живой учебник для взрослого новичка, без канцелярита.
- **Без формул за пределами школьной арифметики**: только интуиция и числовые примеры.
- Числовые примеры везде: «актив 100, страйк 110, премия 3 → …». Обозначения: пункты/₽.
- Философия курса: опционы = оценка рисков; положительное матожидание, размер позиции,
  стабильный бизнес важнее удачи.
- Межразделные отсылки: «см. раздел N.M» — только на существующие разделы (карта ниже).
- Не дублировать длинно: ссылаться, а не пересказывать.
- HTML валидный, без внешних ресурсов (включая шрифты: только `assets/fonts`).
- Inline SVG разрешён для простых схем; интерактив — через `data-widget`/`data-tabs`.

## 8. Карта разделов (файл → заголовок)

Часть I · Азбука опционов 🟢
- 01-01-option-contract.html — Что такое опцион и паспорт контракта
- 01-02-positions-payoff.html — Четыре позиции и графики выплат
- 01-03-moneyness-value.html — ITM, ATM, OTM и анатомия премии

Часть II · Ценообразование: интуиция 🟡
- 02-01-insurance-factors.html — Страховка и шесть факторов цены
- 02-02-volatility-iv-rank.html — Волатильность: историческая, ожидаемая, IV-ранг
- 02-03-greeks.html — Греки: приборная панель трейдера
- 02-04-volatility-smile.html — Улыбка волатильности

Часть III · Оценка рисков ⚖️
- 03-01-probability.html — Дельта как вероятность
- 03-02-expected-value.html — Матожидание и преимущество (Edge)
- 03-03-sizing-capital.html — Размер позиции и управление капиталом
- 03-04-scenario-analysis.html — Сценарный анализ: «а что, если»

Часть IV · Хеджирование 🛡️
- 04-01-delta-hedging.html — Дельта-хеджирование
- 04-02-protective-structures.html — Защитные конструкции и хеджирование

Часть V · Стратегии ♟️
- 05-01-sell-vs-buy.html — Продажа против покупки премии
- 05-02-long-options.html — Покупка колла и пута
- 05-03-covered-strategies.html — Покрытый колл и денежно-обеспеченный пут
- 05-04-vertical-spreads.html — Вертикальные спреды
- 05-05-straddle-strangle.html — Стрэддл и стрэнгл
- 05-06-condor-butterfly.html — Железный кондор и бабочка
- 05-07-calendar-diagonal.html — Календарные и диагональные спреды

Часть VI · Управление позицией 🎛️
- 06-01-management-philosophy.html — Философия, триггеры и правила управления
- 06-02-exit-rules.html — Точки выхода
- 06-03-rolling.html — Роллирование
- 06-04-construction-adjustments.html — Коррекция конструкций

Часть VII · Системная торговля 📈
- 07-01-trading-plan.html — Торговый план, журнал и учёт
- 07-02-liquidity.html — Ликвидность и спреды
- 07-03-psychology.html — Психология и дисциплина

Часть VIII · Фьючерсы и площадки 🔗
- 08-01-moex.html — Московская биржа: опционы на фьючерсы
- 08-02-crypto-bybit.html — Криптобиржи: опционы и фьючерсы на примере ByBit
- 08-03-joint-constructions.html — Фьючерс и опционы: конструкции и синтетика
- 08-04-futures-lock.html — Фьючерс как инструмент управления опционной позицией

Часть IX · Тренажёр «Лотерейные билеты» 🎟️
- 09-01-lottery-theory.html — Лотерея с известными шансами
- 09-02-lottery-simulator.html — Симулятор «Лотерейные билеты»
- 09-03-family-game.html — Игра для семьи

## 9. Чеклист самопроверки агента

1. `python3 _validate.py` проходит без ошибок.
2. Скелет совпадает: topbar, sidebar-root, part-label, h1, lead, «Коротко», чеклист, quiz, pager, footer.
3. QUIZ объявлен, `renderQuiz(QUIZ)` вызван; 4–6 вопросов; у каждого `explain`.
4. Нет правок в чужих файлах; все ссылки ведут на существующие разделы.
5. Русский язык; двухслойная структура; не больше двух виджетов.
6. Шрифт и все ресурсы локальные (никаких CDN).
