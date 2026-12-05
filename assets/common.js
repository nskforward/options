/* ============================================================
   Опционы: бизнес оценки рисков — общий движок сайта.
   Отвечает за: тему, сайдбар-оглавление, хлебные крошки,
   prev/next навигацию, поиск, тесты (renderQuiz), прогресс чтения,
   сохранение чеклистов, оглавление на главной.
   КОНТРАКТ: контент страниц НИКОГДА не редактируется здесь.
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
    8: { title: 'Тренажёр «Лотерейные билеты»', emoji: '🎟️' },
    9: { title: 'Московская биржа', emoji: '🏛️' },
    10: { title: 'Опционы + фьючерсы', emoji: '🔗' }
  };

  // f — файл; t — заголовок; p — часть; k — ключевые слова для поиска
  var NAV = [
    { f: '01-01-option-basics.html',          t: 'Что такое опцион: права и обязанности',        p: 1, k: 'опцион премия право обязательство покупатель продавец экспирация азбука базовый актив' },
    { f: '01-02-call-put.html',               t: 'Колл и пут: четыре базовые позиции',           p: 1, k: 'колл пут long short лонг шорт покупка продажа длинный короткий позиции' },
    { f: '01-03-terms.html',                  t: 'Ключевые термины: страйк, экспирация, премия', p: 1, k: 'страйк strike экспирация премия спецификация лот дата исполнения цена страйка' },
    { f: '01-04-moneyness.html',              t: 'ITM, ATM и OTM: «в деньгах» и «вне денег»',    p: 1, k: 'itm atm otm в деньгах вне денег при деньгах moneyness внутренняя стоимость' },
    { f: '01-05-value.html',                  t: 'Внутренняя и временная стоимость',             p: 1, k: 'внутренняя временная стоимость intrinsic extrinsic распад тета время' },
    { f: '01-06-payoff.html',                 t: 'Графики выплат (payoff)',                      p: 1, k: 'payoff график выплат безубыточность точка максимальный убыток прибыль калькулятор' },

    { f: '02-01-insurance.html',              t: 'Опционы как страховка',                        p: 2, k: 'страховка страхование аналогия премия аварийность франшиза полис' },
    { f: '02-02-pricing-factors.html',        t: 'Что двигает цену опциона: шесть факторов',     p: 2, k: 'факторы цена базовый актив время волатильность ставка дивиденды страйк ценообразование' },
    { f: '02-03-volatility.html',             t: 'Волатильность: историческая и ожидаемая',      p: 2, k: 'волатильность iv hv историческая ожидаемая подразумеваемая(sigma) сигма' },
    { f: '02-04-greeks.html',                 t: 'Греки: приборная панель трейдера',             p: 2, k: 'греки дельта гамма тета вега ро delta gamma theta vega rho' },
    { f: '02-05-volatility-smile.html',       t: 'Улыбка волатильности',                         p: 2, k: 'улыбка skew ухмылка перекос term structure структура терминов хвосты' },

    { f: '03-01-probability.html',            t: 'Дельта как вероятность',                       p: 3, k: 'вероятность дельта probability itm otm шанс hit rate' },
    { f: '03-02-expected-value.html',         t: 'Матожидание и преимущество (Edge)',            p: 3, k: 'матожидание ev expected value edge преимущество ожидание частота результат' },
    { f: '03-03-position-sizing.html',        t: 'Размер позиции',                               p: 3, k: 'размер позиции келли kelly риск на сделку 2 процента фракционный банкролл' },
    { f: '03-04-scenario-analysis.html',      t: 'Сценарный анализ: «а что, если»',              p: 3, k: 'сценарии стресс тест что если таблица сценариев убыток' },
    { f: '03-05-capital-management.html',     t: 'Управление капиталом',                         p: 3, k: 'капитал просадка drawdown диверсификация корреляция резерв' },

    { f: '04-01-delta-hedging.html',          t: 'Дельта-хеджирование',                          p: 4, k: 'дельта-хедж хеджирование ребалансировка нейтральность гамма' },
    { f: '04-02-protective-structures.html',  t: 'Защитные конструкции: пут и коллар',           p: 4, k: 'защитный пут коллар collar страховка портфель акций франшиза' },
    { f: '04-03-options-hedging.html',        t: 'Хеджирование опционами и замки',               p: 4, k: 'замок частичное хедж спред хеджирование конструкций реверсия' },

    { f: '05-01-long-options.html',           t: 'Покупка колла и пута',                         p: 5, k: 'покупка колл пут длинная позиция тета лотерейный билет' },
    { f: '05-02-covered-strategies.html',     t: 'Покрытый колл и денежно-обеспеченный пут',     p: 5, k: 'покрытый колл covered call csp обеспеченный пут wheel колесо аренда акций' },
    { f: '05-03-vertical-spreads.html',       t: 'Вертикальные спреды',                          p: 5, k: 'вертикальный спред бычий медвежий дебетовый кредитный bull call bear put' },
    { f: '05-04-straddle-strangle.html',      t: 'Стрэддл и стрэнгл',                            p: 5, k: 'стрэддл стрэнгл straddle strangle волатильность движение ставка' },
    { f: '05-05-condor-butterfly.html',       t: 'Железный кондор и бабочка',                    p: 5, k: 'кондор бабочка condor butterfly диапазон страйк profits' },
    { f: '05-06-calendar-diagonal.html',      t: 'Календарные и диагональные спреды',            p: 5, k: 'календарный диагональный временной спред тета разница экспираций' },

    { f: '06-01-management-philosophy.html',  t: 'Философия управления позицией',                p: 6, k: 'управление позицией решения коррекция бездействие микроменеджмент' },
    { f: '06-02-rolling.html',                t: 'Роллирование',                                 p: 6, k: 'ролл роллирование выкатить up down out перенос калькулятор' },
    { f: '06-03-construction-adjustments.html', t: 'Коррекция конструкций',                      p: 6, k: 'коррекция достройка ног кондор сужение расширение разворот' },
    { f: '06-04-management-rules.html',       t: 'Правила и чеклист управления',                 p: 6, k: 'правила чеклист управления журнал точки действий' },

    { f: '07-01-trading-plan.html',           t: 'Торговый план и журнал',                       p: 7, k: 'план журнал сделки статистика системность бизнес' },
    { f: '07-02-sell-vs-buy.html',            t: 'Продажа против покупки премии',                p: 7, k: 'продажа премии покупка премии статистика тета страховщикhouse' },
    { f: '07-03-exit-rules.html',             t: 'Точки выхода',                                 p: 7, k: 'выход стоп тейк время выход волатильность цель убыток' },
    { f: '07-04-iv-rank.html',                t: 'IV-ранк и режимы волатильности',               p: 7, k: 'iv rank ранг перцентиль режимы волатильности высокая низкая' },
    { f: '07-05-liquidity.html',              t: 'Ликвидность и спреды',                         p: 7, k: 'ликвидность спред bid ask объём открытый интерес маркет-мейкер' },
    { f: '07-06-psychology.html',             t: 'Психология и дисциплина',                      p: 7, k: 'психология дисциплина тильта tilt эмоции мстительная сделка' },
    { f: '07-07-taxes.html',                  t: 'Налоги и учёт',                                p: 7, k: 'налоги учёт ндфл отчётность брокер сальдирование' },

    { f: '08-01-lottery-theory.html',         t: 'Лотерея с известными шансами',                 p: 8, k: 'лотерея билеты шанс матожидание организатор страховщик чудо' },
    { f: '08-02-lottery-simulator.html',      t: 'Симулятор «Лотерейные билеты»',                p: 8, k: 'симулятор игра тираж билеты тренировка практика экзамен' },
    { f: '08-03-family-game.html',            t: 'Игра для семьи',                               p: 8, k: 'семья родственники новый год игра сервис очки призы' },

    { f: '09-01-moex.html',                   t: 'Московская биржа: краткий гид',                p: 9, k: 'мосбиржа moex фьючерсы го маржируемые премиальные экспирация срочный рынок' },

    { f: '10-01-synthetics.html',             t: 'Синтетика: из опционов — фьючерс, из фьючерса — опцион', p: 10, k: 'синтетика паритет конверсия реверсия синтетический фьючерс арбитраж пут-колл' },
    { f: '10-02-futures-lock.html',           t: 'Фьючерс как инструмент управления опционной позицией', p: 10, k: 'фьючерс замок фиксация прибыли малая ликвидность дельта обратная позиция хедж' },
    { f: '10-03-joint-constructions.html',    t: 'Совместные конструкции и экспирация на практике', p: 10, k: 'совместные конструкции коллар защита фьючерсной позиции экспирация опцион на фьючерс назначение' },
    { f: '10-04-crypto-bybit.html',           t: 'Криптобиржи: опционы и фьючерсы на примере ByBit', p: 10, k: 'крипта криптобиржа bybit биткоин bitcoin эфириум ethereum perpetual перп funding usdc опционы' }
  ];

  /* ---------------- Утилиты ---------------- */
  function storeGet(key, dflt) {
    try { var v = localStorage.getItem(key); return v == null ? dflt : JSON.parse(v); }
    catch (e) { return dflt; }
  }
  function storeSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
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
    // порядковый номер раздела внутри части
    var n = 0;
    for (var i = 0; i < NAV.length; i++) {
      if (NAV[i].p === item.p) { n++; if (NAV[i].f === item.f) return n; }
    }
    return n;
  }
  function partNum(item) { return item.p; }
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
  function isAllRead(list) { return list.every(function (x) { return isRead(x.f); }); }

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
      // обновить отметки в сайдбаре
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

  /* ---------------- Запуск ---------------- */
  function init() {
    initTheme();
    initProgressBar();
    renderSidebar();
    renderCrumbs();
    renderPager();
    initSearch();
    initChecklists();
    initMobileNav();
    renderTOC();
    // автоотметка «прочитано», если пользователь долистал до пейджера (без теста тоже честно)
    var pager = document.querySelector('[data-pager]');
    if (pager && findNav()) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { markRead(currentFile()); io.disconnect(); } });
      }, { threshold: 0.5 });
      io.observe(pager);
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
    currentFile: currentFile
  };
})();
