/* ============================================================
   Опционы: бизнес оценки рисков — общий движок сайта.
   Отвечает за: тему, сайдбар-оглавление, хлебные крошки,
   prev/next навигацию, поиск, тесты (renderQuiz), прогресс чтения,
   сохранение чеклистов, оглавление на главной, карту раздела,
   сворачиваемые «погружения» и режим «только главное».
   Окно: window.renderQuiz, window.OC
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- Структура курса ---------------- */
  var PARTS = {
    1: { title: 'Азбука опционов', emoji: '🟢' },
    2: { title: 'Ценообразование: интуиция', emoji: '🟡' },
    3: { title: 'Оценка рисков', emoji: '⚖️' },
    4: { title: 'Хеджирование', emoji: '🛡️' },
    5: { title: 'Стратегии', emoji: '♟️' },
    6: { title: 'Управление позицией', emoji: '🎛️' },
    7: { title: 'Системная торговля', emoji: '📈' },
    8: { title: 'Фьючерсы и площадки', emoji: '🔗' },
    9: { title: 'Тренажёр «Лотерейные билеты»', emoji: '🎟️' }
  };

  // f — файл; t — заголовок; p — часть; k — ключевые слова для поиска
  var NAV = [
    { f: '01-01-option-contract.html',        t: 'Что такое опцион и паспорт контракта',       p: 1, k: 'опцион премия право обязанность покупатель продавец экспирация базовый актив страйк лот расчёт спецификация' },
    { f: '01-02-positions-payoff.html',       t: 'Четыре позиции и графики выплат',             p: 1, k: 'колл пут long short лонг шорт позиции payoff график выплат безубыточность' },
    { f: '01-03-moneyness-value.html',        t: 'ITM, ATM, OTM и анатомия премии',              p: 1, k: 'itm atm otm в деньгах вне денег внутренняя временная стоимость intrinsic extrinsic распад тета' },

    { f: '02-01-insurance-factors.html',      t: 'Страховка и шесть факторов цены',              p: 2, k: 'страховка полис франшиза факторы цена актив время волатильность ставка дивиденды' },
    { f: '02-02-volatility-iv-rank.html',     t: 'Волатильность: историческая, ожидаемая, IV-ранг', p: 2, k: 'волатильность iv hv историческая ожидаемая сигма iv-ранг перцентиль режимы' },
    { f: '02-03-greeks.html',                 t: 'Греки: приборная панель трейдера',             p: 2, k: 'греки дельта гамма тета вега ро delta gamma theta vega rho' },
    { f: '02-04-volatility-smile.html',       t: 'Улыбка волатильности',                         p: 2, k: 'улыбка skew ухмылка перекос term structure структура терминов хвосты' },

    { f: '03-01-probability.html',            t: 'Дельта как вероятность',                       p: 3, k: 'вероятность дельта probability itm otm шанс hit rate' },
    { f: '03-02-expected-value.html',         t: 'Матожидание и преимущество (Edge)',            p: 3, k: 'матожидание ev expected value edge преимущество ожидание частота результат' },
    { f: '03-03-sizing-capital.html',         t: 'Размер позиции и управление капиталом',        p: 3, k: 'размер позиции келли kelly риск на сделку капитал просадка диверсификация корреляция резерв' },
    { f: '03-04-scenario-analysis.html',      t: 'Сценарный анализ: «а что, если»',              p: 3, k: 'сценарии стресс тест что если таблица сценариев убыток' },

    { f: '04-01-delta-hedging.html',          t: 'Дельта-хеджирование',                          p: 4, k: 'дельта-хедж хеджирование ребалансировка нейтральность гамма' },
    { f: '04-02-protective-structures.html',  t: 'Защитные конструкции и хеджирование',          p: 4, k: 'защитный пут коллар collar страховка портфель замок частичное хеджирование' },

    { f: '05-01-sell-vs-buy.html',            t: 'Продажа против покупки премии',                p: 5, k: 'продажа премии покупка премии статистика тета страховщик страхователь' },
    { f: '05-02-long-options.html',           t: 'Покупка колла и пута',                         p: 5, k: 'покупка колл пут длинная позиция тета лотерейный билет' },
    { f: '05-03-covered-strategies.html',     t: 'Покрытый колл и денежно-обеспеченный пут',     p: 5, k: 'покрытый колл covered call csp обеспеченный пут wheel колесо аренда акций' },
    { f: '05-04-vertical-spreads.html',       t: 'Вертикальные спреды',                          p: 5, k: 'вертикальный спред бычий медвежий дебетовый кредитный bull call bear put' },
    { f: '05-05-straddle-strangle.html',      t: 'Стрэддл и стрэнгл',                            p: 5, k: 'стрэддл стрэнгл straddle strangle волатильность движение ставка' },
    { f: '05-06-condor-butterfly.html',       t: 'Железный кондор и бабочка',                    p: 5, k: 'кондор бабочка condor butterfly диапазон страйк profits' },
    { f: '05-07-calendar-diagonal.html',      t: 'Календарные и диагональные спреды',            p: 5, k: 'календарный диагональный временной спред тета разница экспираций' },

    { f: '06-01-management-philosophy.html',  t: 'Философия, триггеры и правила управления',     p: 6, k: 'управление позицией решения коррекция бездействие микроменеджмент триггеры правила' },
    { f: '06-02-exit-rules.html',             t: 'Точки выхода',                                 p: 6, k: 'выход стоп тейк время выход волатильность цель убыток' },
    { f: '06-03-rolling.html',                t: 'Роллирование',                                 p: 6, k: 'ролл роллирование выкатить up down out перенос калькулятор' },
    { f: '06-04-construction-adjustments.html', t: 'Коррекция конструкций',                      p: 6, k: 'коррекция достройка ног кондор сужение расширение разворот' },

    { f: '07-01-trading-plan.html',           t: 'Торговый план, журнал и учёт',                 p: 7, k: 'план журнал сделки статистика системность бизнес налоги учёт издержки' },
    { f: '07-02-liquidity.html',              t: 'Ликвидность и спреды',                         p: 7, k: 'ликвидность спред bid ask объём открытый интерес маркет-мейкер' },
    { f: '07-03-psychology.html',             t: 'Психология и дисциплина',                      p: 7, k: 'психология дисциплина тильта tilt эмоции мстительная сделка' },

    { f: '08-01-moex.html',                   t: 'Московская биржа: опционы на фьючерсы',        p: 8, k: 'мосбиржа moex фьючерсы го маржируемые премиальные экспирация назначение срочный рынок' },
    { f: '08-02-crypto-bybit.html',           t: 'Криптобиржи: опционы и фьючерсы на примере ByBit', p: 8, k: 'крипта криптобиржа bybit биткоин bitcoin эфириум ethereum perpetual перп funding usdc опционы' },
    { f: '08-03-joint-constructions.html',    t: 'Фьючерс и опционы: конструкции и синтетика',   p: 8, k: 'совместные конструкции синтетика паритет конверсия реверсия защитный пут покрытый колл коллар фьючерс' },
    { f: '08-04-futures-lock.html',           t: 'Фьючерс как инструмент управления опционной позицией', p: 8, k: 'фьючерс замок фиксация прибыли дельта обратная позиция хедж' },

    { f: '09-01-lottery-theory.html',         t: 'Лотерея с известными шансами',                 p: 9, k: 'лотерея билеты шанс матожидание организатор страховщик чудо' },
    { f: '09-02-lottery-simulator.html',      t: 'Симулятор «Лотерейные билеты»',                p: 9, k: 'симулятор игра тираж билеты тренировка практика экзамен' },
    { f: '09-03-family-game.html',            t: 'Игра для семьи',                               p: 9, k: 'семья родственники новый год игра сервис очки призы' }
  ];

  /* ---------------- Миграция прогресса v2 ---------------- */
  // карта старых имён файлов на новые (после реструктуризации курса)
  var OLD2NEW = {
    '01-01-option-basics.html': '01-01-option-contract.html',
    '01-03-terms.html': '01-01-option-contract.html',
    '01-02-call-put.html': '01-02-positions-payoff.html',
    '01-06-payoff.html': '01-02-positions-payoff.html',
    '01-04-moneyness.html': '01-03-moneyness-value.html',
    '01-05-value.html': '01-03-moneyness-value.html',
    '02-01-insurance.html': '02-01-insurance-factors.html',
    '02-02-pricing-factors.html': '02-01-insurance-factors.html',
    '02-03-volatility.html': '02-02-volatility-iv-rank.html',
    '07-04-iv-rank.html': '02-02-volatility-iv-rank.html',
    '02-04-greeks.html': '02-03-greeks.html',
    '02-05-volatility-smile.html': '02-04-volatility-smile.html',
    '03-01-probability.html': '03-01-probability.html',
    '03-02-expected-value.html': '03-02-expected-value.html',
    '03-03-position-sizing.html': '03-03-sizing-capital.html',
    '03-05-capital-management.html': '03-03-sizing-capital.html',
    '03-04-scenario-analysis.html': '03-04-scenario-analysis.html',
    '04-01-delta-hedging.html': '04-01-delta-hedging.html',
    '04-02-protective-structures.html': '04-02-protective-structures.html',
    '04-03-options-hedging.html': '04-02-protective-structures.html',
    '07-02-sell-vs-buy.html': '05-01-sell-vs-buy.html',
    '05-01-long-options.html': '05-02-long-options.html',
    '05-02-covered-strategies.html': '05-03-covered-strategies.html',
    '05-03-vertical-spreads.html': '05-04-vertical-spreads.html',
    '05-04-straddle-strangle.html': '05-05-straddle-strangle.html',
    '05-05-condor-butterfly.html': '05-06-condor-butterfly.html',
    '05-06-calendar-diagonal.html': '05-07-calendar-diagonal.html',
    '06-01-management-philosophy.html': '06-01-management-philosophy.html',
    '06-04-management-rules.html': '06-01-management-philosophy.html',
    '07-03-exit-rules.html': '06-02-exit-rules.html',
    '06-02-rolling.html': '06-03-rolling.html',
    '06-03-construction-adjustments.html': '06-04-construction-adjustments.html',
    '07-01-trading-plan.html': '07-01-trading-plan.html',
    '07-07-taxes.html': '07-01-trading-plan.html',
    '07-05-liquidity.html': '07-02-liquidity.html',
    '07-06-psychology.html': '07-03-psychology.html',
    '09-01-moex.html': '08-01-moex.html',
    '10-04-crypto-bybit.html': '08-02-crypto-bybit.html',
    '10-03-joint-constructions.html': '08-03-joint-constructions.html',
    '10-01-synthetics.html': '08-03-joint-constructions.html',
    '10-02-futures-lock.html': '08-04-futures-lock.html',
    '08-01-lottery-theory.html': '09-01-lottery-theory.html',
    '08-02-lottery-simulator.html': '09-02-lottery-simulator.html',
    '08-03-family-game.html': '09-03-family-game.html'
  };
  // страницы, где старый файл слился с другим: пункты чеклиста не переносим
  var MERGED_OLD = {
    '01-03-terms.html': 1, '01-06-payoff.html': 1, '01-05-value.html': 1,
    '02-02-pricing-factors.html': 1, '07-04-iv-rank.html': 1, '03-05-capital-management.html': 1,
    '04-03-options-hedging.html': 1, '06-04-management-rules.html': 1, '07-07-taxes.html': 1,
    '10-01-synthetics.html': 1, '10-03-joint-constructions.html': 1
  };

  /* ---------------- Утилиты ---------------- */
  function storeGet(key, dflt) {
    try { var v = localStorage.getItem(key); return v == null ? dflt : JSON.parse(v); }
    catch (e) { return dflt; }
  }
  function storeSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function storeDel(key) { try { localStorage.removeItem(key); } catch (e) {} }
  function currentFile() {
    var m = location.pathname.split('/').pop();
    return m && m.indexOf('.html') > -1 ? m : 'index.html';
  }
  function findNav(file) {
    file = file || currentFile();
    for (var i = 0; i < NAV.length; i++) if (NAV[i].f === file) return NAV[i];
    return null;
  }
  function navIndex(file) {
    file = file || currentFile();
    for (var i = 0; i < NAV.length; i++) if (NAV[i].f === file) return i;
    return -1;
  }
  function sectionNum(item) {
    var n = 0;
    for (var i = 0; i < NAV.length; i++) {
      if (NAV[i].p === item.p) { n++; if (NAV[i].f === item.f) return n; }
    }
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- Прогресс ---------------- */
  var PKEY = 'oc-progress';
  function getProgress() { return storeGet(PKEY, {}); }
  function markRead(file) {
    var p = getProgress();
    if (!p[file]) { p[file] = true; storeSet(PKEY, p); }
  }
  function isRead(file) { return !!getProgress()[file]; }
  function progressStats() {
    var read = 0;
    NAV.forEach(function (n) { if (isRead(n.f)) read++; });
    return { read: read, total: NAV.length };
  }
  function firstUnread() {
    for (var i = 0; i < NAV.length; i++) if (!isRead(NAV[i].f)) return NAV[i];
    return NAV[NAV.length - 1];
  }

  function migrateStorage() {
    if (storeGet('oc-migr-v2', false)) return;
    // прогресс: старый ключ → новый (OR при слиянии)
    try {
      var p = getProgress();
      var np = {};
      Object.keys(p).forEach(function (old) {
        var nf = OLD2NEW[old] || old;
        if (nf && NAV.some(function (n) { return n.f === nf; })) np[nf] = np[nf] || !!p[old];
      });
      storeSet(PKEY, np);
    } catch (e) {}
    // чеклисты: только для страниц, переехавших один-в-один
    try {
      Object.keys(OLD2NEW).forEach(function (old) {
        var nf = OLD2NEW[old];
        if (!nf || MERGED_OLD[old]) return;
        if (old === nf) return;
        for (var i = 0; i < 12; i++) {
          var v = storeGet('oc-cl:' + old + ':' + i, null);
          if (v !== null && storeGet('oc-cl:' + nf + ':' + i, null) === null) {
            storeSet('oc-cl:' + nf + ':' + i, v);
          }
        }
      });
    } catch (e) {}
    storeSet('oc-migr-v2', true);
  }

  /* ---------------- Тема ---------------- */
  function initTheme() {
    var t = storeGet('oc-theme', null);
    if (!t) {
      t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('theme-btn');
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      storeSet('oc-theme', cur);
    });
  }

  /* ---------------- Полоса прогресса чтения ---------------- */
  function initProgressBar() {
    var track = document.createElement('div');
    track.className = 'progress-track';
    track.innerHTML = '<div class="progress-fill"></div>';
    document.body.appendChild(track);
    var fill = track.firstChild;
    function upd() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      fill.style.width = (max > 0 ? Math.min(h.scrollTop / max * 100, 100) : 0) + '%';
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* ---------------- Мобильное меню ---------------- */
  function initMobileNav() {
    var btn = document.getElementById('menu-btn');
    if (!btn) return;
    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    document.body.appendChild(scrim);
    function close() { document.body.classList.remove('nav-open'); }
    btn.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
    scrim.addEventListener('click', close);
  }

  /* ---------------- Сайдбар ---------------- */
  function renderSidebar() {
    var root = document.getElementById('sidebar-root');
    if (!root) return;
    var cur = findNav();
    var curPart = cur ? cur.p : null;
    var html = '<nav class="sidebar" id="sidebar"><div class="sb-title">Оглавление курса</div>';
    var seen = {};
    NAV.forEach(function (n) {
      if (seen[n.p]) return;
      seen[n.p] = true;
      var inPart = NAV.filter(function (x) { return x.p === n.p; });
      var pr = inPart.filter(function (x) { return isRead(x.f); }).length;
      var open = ((cur && curPart === n.p) || (!cur && n.p === 1)) ? ' open' : '';
      html += '<details class="nav-part"' + open + '><summary><span class="np-emoji">' + PARTS[n.p].emoji +
        '</span><span>' + n.p + '. ' + esc(PARTS[n.p].title) + '</span><span class="np-progress">' + pr + '/' + inPart.length + '</span></summary><ul>';
      inPart.forEach(function (x) {
        var cls = (cur && cur.f === x.f) ? ' class="active"' : '';
        var rd = isRead(x.f) ? '<span class="rd">✓</span>' : '';
        var num = sectionNum(x);
        html += '<li><a href="' + x.f + '"' + cls + '>' + rd + x.p + '.' + num + ' ' + esc(x.t) + '</a></li>';
      });
      html += '</ul></details>';
    });
    html += '<div style="margin-top:14px;padding:0 6px"><a href="index.html" style="font-size:.84em">← Главная страница курса</a></div>';
    html += '</nav>';
    root.innerHTML = html;
  }

  /* ---------------- Хлебные крошки ---------------- */
  function renderCrumbs() {
    var el = document.getElementById('crumbs');
    if (!el) return;
    var cur = findNav();
    if (!cur) { el.innerHTML = '<a href="index.html">Оглавление курса</a>'; return; }
    var num = sectionNum(cur);
    el.innerHTML = '<a href="index.html">Курс</a> / <a href="index.html#part' + cur.p + '">Часть ' + cur.p + '. ' +
      esc(PARTS[cur.p].title) + '</a> / <b>' + cur.p + '.' + num + ' ' + esc(cur.t) + '</b>';
  }

  /* ---------------- Pager prev/next ---------------- */
  function renderPager() {
    var els = document.querySelectorAll('[data-pager]');
    if (!els.length) return;
    var idx = navIndex();
    if (idx < 0) return;
    var prev = idx > 0 ? NAV[idx - 1] : null;
    var next = idx < NAV.length - 1 ? NAV[idx + 1] : null;
    els.forEach(function (el) {
      var html = '';
      if (prev) {
        html += '<a href="' + prev.f + '"><span class="pg-dir">← Предыдущий раздел</span><span class="pg-name">' +
          prev.p + '.' + sectionNum(prev) + ' ' + esc(prev.t) + '</span></a>';
      } else {
        html += '<a class="pg-empty" href="index.html"></a>';
      }
      html += '<a href="index.html"><span class="pg-dir">Оглавление</span><span class="pg-name">Все части курса</span></a>';
      if (next) {
        html += '<a class="pg-next" href="' + next.f + '"><span class="pg-dir">Следующий раздел →</span><span class="pg-name">' +
          next.p + '.' + sectionNum(next) + ' ' + esc(next.t) + '</span></a>';
      } else {
        html += '<a class="pg-next" href="index.html"><span class="pg-dir">Курс пройден 🎓</span><span class="pg-name">Вернуться на главную</span></a>';
      }
      el.innerHTML = html;
    });
  }

  /* ---------------- Поиск ---------------- */
  function initSearch() {
    var input = document.getElementById('search-input');
    var panel = document.getElementById('search-results');
    if (!input || !panel) return;
    function render(q) {
      q = q.trim().toLowerCase();
      if (!q) { panel.classList.remove('open'); panel.innerHTML = ''; return; }
      var hits = NAV.filter(function (n) {
        var hay = (n.t + ' ' + n.k + ' ' + PARTS[n.p].title).toLowerCase();
        return q.split(/\s+/).every(function (tok) { return hay.indexOf(tok) > -1; });
      }).slice(0, 12);
      if (!hits.length) {
        panel.innerHTML = '<div class="sr-empty">Ничего не найдено по «' + esc(q) + '»</div>';
      } else {
        panel.innerHTML = hits.map(function (h) {
          return '<a href="' + h.f + '"><span class="sr-part">' + h.p + '.' + sectionNum(h) + ' · ' + esc(PARTS[h.p].title) + '</span>' + esc(h.t) + '</a>';
        }).join('');
      }
      panel.classList.add('open');
    }
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('focus', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = panel.querySelector('a');
        if (first) location.href = first.getAttribute('href');
      }
      if (e.key === 'Escape') { panel.classList.remove('open'); input.blur(); }
    });
    document.addEventListener('click', function (e) {
      if (!panel.contains(e.target) && e.target !== input) panel.classList.remove('open');
    });
  }

  /* ---------------- Чеклисты (сохранение состояния) ---------------- */
  function initChecklists() {
    var file = currentFile();
    var boxes = document.querySelectorAll('.checklist input[type="checkbox"]');
    boxes.forEach(function (cb, i) {
      var key = 'oc-cl:' + file + ':' + i;
      cb.checked = !!storeGet(key, false);
      cb.addEventListener('change', function () { storeSet(key, cb.checked); });
    });
  }

  /* ---------------- Движок тестов ---------------- */
  window.renderQuiz = function (questions, mountId) {
    var mount = document.getElementById(mountId || 'quiz');
    if (!mount || !questions || !questions.length) return;
    mount.innerHTML = '';
    var score = 0, answered = 0;
    var state = questions.map(function () { return { done: false }; });

    questions.forEach(function (q, qi) {
      var card = document.createElement('div');
      card.className = 'quiz-q';
      var title = document.createElement('div');
      title.className = 'quiz-q-title';
      title.textContent = (qi + 1) + '. ' + q.q;
      card.appendChild(title);

      var opts = document.createElement('div');
      opts.className = 'quiz-opts';
      q.options.forEach(function (opt, oi) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'quiz-opt';
        b.textContent = opt;
        b.addEventListener('click', function () {
          if (state[qi].done) return;
          state[qi].done = true;
          answered++;
          var ok = oi === q.correct;
          if (ok) { score++; b.classList.add('correct'); }
          else { b.classList.add('wrong'); opts.children[q.correct].classList.add('correct'); }
          Array.prototype.forEach.call(opts.children, function (c) { c.disabled = true; });
          var ex = document.createElement('div');
          ex.className = 'quiz-explain' + (ok ? '' : ' quiz-explain-wrong');
          ex.innerHTML = (ok ? '✅ <b>Верно.</b> ' : '❌ <b>Неверно.</b> ') + q.explain;
          card.appendChild(ex);
          if (answered === questions.length) finish();
        });
        opts.appendChild(b);
      });
      card.appendChild(opts);
      mount.appendChild(card);
    });

    function finish() {
      var pct = Math.round(score / questions.length * 100);
      var verdict;
      if (pct >= 90) verdict = '🏆 Уровень профиля! Концепция усвоена.';
      else if (pct >= 70) verdict = '👍 Уверенное усвоение. Загляните в разборы вопросов, где ошиблись.';
      else if (pct >= 50) verdict = '🤔 Материал усвоен частично — перечитайте раздел и обратите внимание на примеры.';
      else verdict = '📚 Вернитесь к началу раздела и пройдите тест снова — это нормально.';
      var panel = document.createElement('div');
      panel.className = 'quiz-result';
      panel.innerHTML = '<div class="quiz-score">Результат: ' + score + ' из ' + questions.length + ' (' + pct + '%)</div><div>' + verdict + '</div>';
      var btn = document.createElement('button');
      btn.className = 'btn ghost';
      btn.type = 'button';
      btn.textContent = 'Пройти ещё раз';
      btn.addEventListener('click', function () {
        window.renderQuiz(questions, mountId);
        var block = mount.getBoundingClientRect();
        if (block.top < 0) mount.scrollIntoView({ behavior: 'smooth' });
      });
      panel.appendChild(btn);
      mount.appendChild(panel);
      markRead(currentFile());
      renderSidebar();
      if (document.getElementById('toc-root')) renderTOC();
    }
  };

  /* ---------------- Оглавление на главной ---------------- */
  function renderTOC() {
    var root = document.getElementById('toc-root');
    if (!root) return;
    var st = progressStats();
    var pct = Math.round(st.read / st.total * 100);
    var fill = document.getElementById('index-progress-fill');
    var txt = document.getElementById('index-progress-text');
    if (fill) fill.style.width = pct + '%';
    if (txt) txt.textContent = 'Прочитано ' + st.read + ' из ' + st.total + ' разделов (' + pct + '%)';
    var cont = document.getElementById('continue-link');
    if (cont) {
      var nxt = firstUnread();
      cont.setAttribute('href', nxt.f);
      cont.textContent = st.read === 0 ? '▶ Начать курс' : (st.read === st.total ? '🎓 Курс пройден — повторить с начала' : '▶ Продолжить: ' + nxt.p + '.' + sectionNum(nxt) + ' ' + nxt.t);
    }
    var html = '';
    var seen = {};
    NAV.forEach(function (n) {
      if (seen[n.p]) return;
      seen[n.p] = true;
      var inPart = NAV.filter(function (x) { return x.p === n.p; });
      var pr = inPart.filter(function (x) { return isRead(x.f); }).length;
      html += '<section class="toc-part" id="part' + n.p + '"><h2><span>' + PARTS[n.p].emoji + '</span><span>Часть ' + n.p + '. ' +
        esc(PARTS[n.p].title) + '</span><span class="tp-progress">' + pr + '/' + inPart.length + '</span></h2><ol>';
      inPart.forEach(function (x) {
        var chk = isRead(x.f) ? '<span class="tl-check">✓</span>' : '';
        html += '<li><a href="' + x.f + '"><span class="tl-num">' + x.p + '.' + sectionNum(x) + '</span><span>' + esc(x.t) + '</span>' + chk + '</a></li>';
      });
      html += '</ol></section>';
    });
    root.innerHTML = html;
  }

  /* ---------------- Карта раздела, «погружения», режим ---------------- */
  function initDives() {
    var file = currentFile();
    var dives = document.querySelectorAll('details.dive');
    dives.forEach(function (d, i) {
      var key = 'oc-dive:' + file + ':' + i;
      var saved = storeGet(key, null);
      if (saved !== null) d.open = !!saved;
      d.addEventListener('toggle', function () { storeSet(key, d.open); });
    });
  }

  function initFocusMode() {
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    var themeBtn = document.getElementById('theme-btn');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'focus-btn';
    btn.className = 'focus-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.title = 'Режим «только главное»: скрыть все блоки «Погрузиться»';
    btn.textContent = 'Главное';
    if (themeBtn && themeBtn.parentNode) themeBtn.parentNode.insertBefore(btn, themeBtn);
    else bar.appendChild(btn);
    function apply(on) {
      if (on) document.documentElement.setAttribute('data-focus', 'core');
      else document.documentElement.removeAttribute('data-focus');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('on', on);
    }
    apply(!!storeGet('oc-focus', false));
    btn.addEventListener('click', function () {
      var on = document.documentElement.getAttribute('data-focus') !== 'core';
      storeSet('oc-focus', on);
      apply(on);
    });
  }

  function initPageFrame() {
    var art = document.querySelector('article');
    var cur = findNav();
    if (!art || !cur) return;
    if (art.querySelector('.pmap')) return; // уже вставлена

    var heads = [].slice.call(art.querySelectorAll('h2')).filter(function (h) {
      return !h.closest('.checklist') && !h.closest('.quiz-block') && !h.closest('details') && !h.closest('.callout');
    });
    if (!heads.length) return;

    var chips = '';
    heads.forEach(function (h, i) {
      var id = 's' + (i + 1);
      h.id = id;
      chips += '<a class="pmap-chip" href="#' + id + '">' + esc(h.textContent.trim()) + '</a>';
    });

    var words = (art.textContent || '').split(/\s+/).length;
    var mins = Math.max(2, Math.round(words / 180));
    var idx = navIndex();
    var next = idx >= 0 && idx < NAV.length - 1 ? NAV[idx + 1] : null;

    var bar = document.createElement('div');
    bar.className = 'pmap';
    bar.innerHTML =
      '<div class="pmap-head"><span class="pmap-time">≈ ' + mins + ' мин</span>' +
      '<span class="pmap-label">Карта раздела</span>' +
      '<span class="pmap-actions">' +
      '<a class="pmap-act" href="#quiz">К тесту</a>' +
      '<button type="button" class="pmap-act pmap-skip" title="Отметить раздел пройденным и перейти к следующему">Я это знаю →</button>' +
      '</span></div>' +
      '<div class="pmap-chips">' + chips + '</div>';

    var lead = art.querySelector('.lead');
    if (lead && lead.nextSibling) art.insertBefore(bar, lead.nextSibling);
    else art.insertBefore(bar, art.firstChild);

    var skip = bar.querySelector('.pmap-skip');
    if (skip) skip.addEventListener('click', function () {
      markRead(cur.f);
      renderSidebar();
      if (next) location.href = next.f;
      else location.href = 'index.html';
    });
  }

  /* ---------------- Запуск ---------------- */
  function init() {
    migrateStorage();
    initTheme();
    initProgressBar();
    renderSidebar();
    renderCrumbs();
    renderPager();
    initSearch();
    initChecklists();
    initMobileNav();
    initDives();
    initFocusMode();
    initPageFrame();
    renderTOC();
    // автоотметка «прочитано», если пользователь долистал до пейджера
    var pager = document.querySelector('[data-pager]');
    if (pager && findNav()) {
      if (!('IntersectionObserver' in window)) { markRead(currentFile()); }
      else {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) { markRead(currentFile()); io.disconnect(); renderSidebar(); } });
        }, { threshold: 0.5 });
        io.observe(pager);
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.OC = {
    NAV: NAV,
    PARTS: PARTS,
    markRead: markRead,
    getProgress: getProgress,
    progressStats: progressStats,
    currentFile: currentFile,
    sectionNum: sectionNum
  };
})();
