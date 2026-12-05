/* ============================================================
   Тренажёр «Лотерейные билеты» — движок игры (часть VIII).
   Зависимости (порядок подключения важен):
     1) assets/math.js      → window.OCMath (Блэк–Шоулз, intrinsic)
     2) assets/common.js    → каркас страницы (сайдбар, тесты)
     3) assets/sim-data.js  → window.SIM_DATA (эпизоды)
     4) assets/sim-engine.js → этот файл (последним!)
   Рендерит всю игру в <div id="sim-app"> на странице 08-02.
   Прогресс хранится в localStorage, ключ 'sim-state'.
   Окно: window.SIM
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'sim-state';       // ключ сохранения (префикс sim- по контракту)
  var root = null;             // #sim-app
  var state = null;            // текущее состояние игры
  var savedSnapshot = null;    // сохранённая игра, найденная при загрузке страницы

  /* ================= Утилиты ================= */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  /** Число с разделителями (OCMath.fmt) */
  function fmtNum(x, d) {
    return OCMath.fmt(x, d == null ? 0 : d);
  }
  /** Число со знаком: +123 / −456 */
  function fmtSigned(x) {
    return (x >= 0 ? '+' : '\u2212') + fmtNum(Math.abs(x), 0);
  }
  function curEp() {
    return SIM_DATA.episodes[state.episodeIndex];
  }
  function findOpt(sym) {
    var opts = curEp().options;
    for (var i = 0; i < opts.length; i++) if (opts[i].sym === sym) return opts[i];
    return null;
  }
  function findPosition(sym) {
    for (var i = 0; i < state.positions.length; i++) if (state.positions[i].sym === sym) return state.positions[i];
    return null;
  }
  /** Сумма замороженных залогов по текущим продажам */
  function frozenMargin() {
    var s = 0;
    state.positions.forEach(function (p) { s += p.margin; });
    return s;
  }

  /* ================= Модель цен ================= */

  /** IV для конкретного страйка: улыбка из наклонов эпизода */
  function ivForStrike(ep, opt) {
    if (opt.type === 'P' && opt.strike < ep.spot) {
      return ep.ivAtm * (1 + ep.putSkewSlope * (1 - opt.strike / ep.spot));
    }
    if (opt.type === 'C' && opt.strike > ep.spot) {
      return ep.ivAtm * (1 + ep.callSkewSlope * (opt.strike / ep.spot - 1));
    }
    return ep.ivAtm;
  }
  /** Честная цена модели и греки */
  function modelPrice(ep, opt) {
    return OCMath.bs(ep.spot, opt.strike, ep.dte / 365, ep.r, ivForStrike(ep, opt), opt.type);
  }
  /** «Последняя цена продажи»: честная цена × (1 + bias) */
  function marketPrice(ep, opt) {
    return modelPrice(ep, opt).price * (1 + opt.bias);
  }
  /** Moneyness билета: 'itm' | 'atm' | 'otm' (для классов badge) */
  function moneyness(ep, opt) {
    if (Math.abs(opt.strike / ep.spot - 1) <= 0.01) return 'atm';
    if (opt.type === 'C') return opt.strike < ep.spot ? 'itm' : 'otm';
    return opt.strike > ep.spot ? 'itm' : 'otm';
  }

  /* ================= Состояние и сохранение ================= */

  function defaultState() {
    return {
      v: 1,
      episodeIndex: 0,
      bankroll: SIM_DATA.bankrollStart,
      epStartBank: SIM_DATA.bankrollStart,   // банк на начало тиража (для оценки флагов)
      positions: [],                          // позиции текущего тиража
      chooser: null,                          // {sym, mode:'buy'|'sell'} — открытый выбор размера
      warning: '',                            // предупреждение для игрока
      revealed: false,                        // вскрытие текущего тиража показано
      lastReveal: null,                       // данные последнего вскрытия
      history: [],                            // [{epId, title, pnl, good, bad}]
      disciplineFlags: { good: [], bad: [] }, // [{ep, t}] — тексты флагов за всю игру
      ruined: false,
      finished: false
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || s.v !== 1 || !SIM_DATA.episodes[s.episodeIndex]) return null;
      return s;
    } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* file:// или приватный режим */ }
  }
  function wipe() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  /* ================= Действия игрока ================= */

  function startGame() {
    var old = load();
    // подтверждение нужно только если затираем незавершённую игру
    if (old && !old.finished && !confirm('Начать заново? Сохранённый прогресс будет удалён.')) return;
    state = defaultState();
    save();
    render();
    scrollSim();
  }
  function resetGame() {
    if (!confirm('Сбросить игру? Весь прогресс будет удалён.')) return;
    wipe();
    state = null;
    savedSnapshot = null;
    render();
    scrollSim();
  }
  function removePosition(sym) {
    var idx = -1;
    for (var i = 0; i < state.positions.length; i++) if (state.positions[i].sym === sym) { idx = i; break; }
    if (idx < 0) return;
    var p = state.positions[idx];
    if (p.side === 'buy') {
      state.bankroll += p.cost;                    // вернуть потраченную премию
    } else {
      state.bankroll += p.margin - p.cost;         // разморозить залог, забрать премию
    }
    state.positions.splice(idx, 1);
    state.warning = '';
  }
  function handleChoose(side, sym) {
    var pos = findPosition(sym);
    if (pos) {
      // симметричный повторный клик: отмена позиции
      if (pos.side === side) removePosition(sym);
      save(); render(); return;
    }
    if (state.positions.length >= SIM_DATA.maxPositions) {
      state.chooser = null;
      state.warning = 'На тираж допускается не больше ' + SIM_DATA.maxPositions +
        ' позиций. Отмените одну из них или проведите тираж.';
      save(); render(); return;
    }
    // открыть/закрыть выбор размера (повторный клик по той же кнопке отменяет выбор)
    if (state.chooser && state.chooser.sym === sym && state.chooser.mode === side) {
      state.chooser = null;
    } else {
      state.chooser = { sym: sym, mode: side };
      state.warning = '';
    }
    save(); render();
  }
  function applySize(sym, pct) {
    var ep = curEp();
    var opt = findOpt(sym);
    if (!opt || !state.chooser || state.positions.length >= SIM_DATA.maxPositions) return;
    var price = marketPrice(ep, opt);
    var money = Math.floor(state.bankroll * pct / 100);
    var contracts = Math.floor(money / price);

    if (contracts < 1) {
      state.warning = 'Ставка ' + pct + '% (' + fmtNum(money) + ' очков) не покрывает даже один контракт по цене ' +
        price.toFixed(2) + '. Выберите больший размер или пропустите тираж.';
      save(); render(); return;
    }
    var g = modelPrice(ep, opt);
    if (state.chooser.mode === 'buy') {
      var cost = Math.round(contracts * price * 100) / 100;
      state.bankroll -= cost;
      state.positions.push({
        sym: sym, type: opt.type, strike: opt.strike, side: 'buy',
        entryPrice: price, contracts: contracts, cost: cost, margin: 0, exposure: cost,
        bias: opt.bias, delta: g.delta
      });
    } else {
      var premium = Math.round(contracts * price * 100) / 100;
      var margin = Math.round(0.15 * ep.spot * contracts);   // залог: 15% от спота на контракт
      // продажа возможна, если свободные средства (банкролл без залогов + полученная премия) покрывают залог
      var freeAfter = state.bankroll - frozenMargin() + premium;
      if (freeAfter < margin) {
        state.warning = 'Залог ' + fmtNum(margin) + ' очков не покрывается свободными средствами (' +
          fmtNum(Math.max(freeAfter, 0)) + '). Уменьшите размер позиции.';
        save(); render(); return;
      }
      state.bankroll += premium - margin;                    // премия получена, залог заморожен
      state.positions.push({
        sym: sym, type: opt.type, strike: opt.strike, side: 'sell',
        entryPrice: price, contracts: contracts, cost: premium, margin: margin, exposure: margin,
        bias: opt.bias, delta: g.delta
      });
    }
    state.chooser = null;
    state.warning = '';
    save(); render();
  }

  /* ================= Оценка дисциплины ================= */

  function listSyms(arr) {
    return arr.map(function (p) { return p.sym; }).join(', ');
  }

  /**
   * Авто-оценка решений тиража. Возвращает {good:[тексты], bad:[тексты]}.
   * Считаем по фактам решения: bias, дельта, размер, залог, IV-ранг —
   * а не по тому, «повезло или нет».
   */
  function evaluateFlags(ep, positions, epStartBank, epPnl) {
    var good = [], bad = [];
    var buys = positions.filter(function (p) { return p.side === 'buy'; });
    var sells = positions.filter(function (p) { return p.side === 'sell'; });
    var totalBets = buys.reduce(function (s, p) { return s + p.cost; }, 0);
    var totalMargin = sells.reduce(function (s, p) { return s + p.margin; }, 0);

    /* ---------- ХОРОШИЕ ---------- */
    // 1. Нашёл недооценённый билет
    var g1 = buys.filter(function (p) { return p.bias <= -0.10; });
    if (g1.length) {
      good.push('👍 Куплен недооценённый билет (' + listSyms(g1) + '): цена была ниже честной. ' +
        'Вы искали цену, а не надежду.');
    }
    // 2. Стал страховщиком с ограниченным размером
    var g2 = sells.filter(function (p) { return p.bias >= 0.20; });
    if (g2.length && totalMargin <= epStartBank * 0.30) {
      good.push('👍 Продана переоценённая надежда (' + listSyms(g2) + ') при залоге ≤ 30% банка: ' +
        'вы стали страховщиком с ограниченным риском.');
    }
    // 3. Не купил панику
    if (ep.ivRank >= 70 && buys.length === 0) {
      good.push('👍 IV-ранг ' + ep.ivRank + ' — опционы были дорогими, покупок не было: вы не купили чужую панику.');
    }
    // 4. Не стал покупать дешёвую надежду в тихом рынке
    if (ep.ivRank <= 20 && buys.length === 0) {
      good.push('👍 IV-ранг ' + ep.ivRank + ' — премия копеечная, а вы не стали кормить тету: кэш или продажа — разумно.');
    }
    // 5. Дисциплина размера
    if (positions.length > 0 && positions.every(function (p) { return p.exposure <= epStartBank * 0.10; })) {
      good.push('👍 Дисциплина размера: каждая ставка не больше 10% банка.');
    }

    /* ---------- ПЛОХИЕ ---------- */
    // 1. Ва-банк: суммарный риск тиража
    var risk = totalBets + totalMargin;
    if (risk > epStartBank * 0.40) {
      bad.push('⚠️ Ва-банк: ставки и залоги заняли ' + Math.round(risk / epStartBank * 100) +
        '% банка. Один неудачный исход бьёт по всему капиталу.');
    }
    // 2. Купил переоценённую мечту
    var b2 = buys.filter(function (p) { return p.bias >= 0.25; });
    if (b2.length) {
      bad.push('⚠️ Куплена переоценённая мечта (' + listSyms(b2) + '): переплата к честной цене ≥ 25%.');
    }
    // 3. Лотерейный билет без основания
    var b3 = buys.filter(function (p) { return Math.abs(p.delta) < 0.05 && p.bias > 0; });
    if (b3.length) {
      bad.push('⚠️ Лотерейный билет без основания (' + listSyms(b3) + '): Δ < 0.05 при завышенной цене — ' +
        'шанс крошечный, а платите лишнее.');
    }
    // 4. Перегруз продажей
    if (totalMargin > epStartBank * 0.50) {
      bad.push('⚠️ Перегруз продажей: залог занял ' + Math.round(totalMargin / epStartBank * 100) +
        '% банка — короткая позиция съедает счёт на хвосте.');
    }
    // 5. Потеря контроля
    if (epPnl < 0 && -epPnl > epStartBank * 0.15) {
      bad.push('⚠️ Потеря контроля: убыток тиража превысил 15% банка.');
    }
    return { good: good, bad: bad };
  }

  /* ================= Проведение тиража ================= */

  function settle() {
    if (state.revealed) return;
    var ep = curEp();
    var out = ep.outcome;
    var rows = [];
    var pnlTotal = 0, unfreeze = 0;

    state.positions.forEach(function (p) {
      var intr = OCMath.intrinsic(p.type, out.finalSpot, p.strike);
      var pnl = p.side === 'buy'
        ? (intr - p.entryPrice) * p.contracts
        : (p.entryPrice - intr) * p.contracts;
      unfreeze += p.margin;
      pnlTotal += pnl;
      rows.push({ sym: p.sym, side: p.side, entryPrice: p.entryPrice, contracts: p.contracts, pnl: pnl });
    });

    state.bankroll += unfreeze + pnlTotal;   // залог разморожен + результат позиций
    var flags = evaluateFlags(ep, state.positions, state.epStartBank, pnlTotal);
    flags.good.forEach(function (t) { state.disciplineFlags.good.push({ ep: ep.id, t: t }); });
    flags.bad.forEach(function (t) { state.disciplineFlags.bad.push({ ep: ep.id, t: t }); });

    state.history.push({
      epId: ep.id, title: ep.title, pnl: Math.round(pnlTotal),
      good: flags.good.length, bad: flags.bad.length
    });
    state.lastReveal = { rows: rows, pnlTotal: Math.round(pnlTotal), flags: flags };
    state.positions = [];
    state.chooser = null;
    state.warning = '';
    state.revealed = true;
    if (state.bankroll <= 0) { state.ruined = true; state.finished = true; }
    save();
    render();
    scrollSim();
  }
  function nextEpisode() {
    if (state.episodeIndex + 1 >= SIM_DATA.episodes.length) {
      state.finished = true;
    } else {
      state.episodeIndex++;
      state.positions = [];
      state.chooser = null;
      state.warning = '';
      state.revealed = false;
      state.lastReveal = null;
      state.epStartBank = state.bankroll;
    }
    save();
    render();
    scrollSim();
  }
  function finishGame() {
    state.finished = true;
    save();
    render();
    scrollSim();
  }

  /* ================= Итоговый рейтинг ================= */

  /**
   * Базовый грейд от итогового P&L: S ≥ +30%, A ≥ +10%, B ≥ 0%, C ≥ −10%, D ниже.
   * Модификатор дисциплины: хороших ≥ 6 → +1 ступень, плохих ≥ 4 → −1 ступень
   * (не выше S и не ниже D). Шкала: ['D','C','B','A','S'].
   */
  function gradeOf(s) {
    var pnlPct = (s.bankroll - SIM_DATA.bankrollStart) / SIM_DATA.bankrollStart;
    var idx = pnlPct >= 0.30 ? 4 : pnlPct >= 0.10 ? 3 : pnlPct >= 0 ? 2 : pnlPct >= -0.10 ? 1 : 0;
    var g = s.disciplineFlags.good.length, b = s.disciplineFlags.bad.length;
    if (g >= 6) idx = Math.min(4, idx + 1);
    if (b >= 4) idx = Math.max(0, idx - 1);
    return ['D', 'C', 'B', 'A', 'S'][idx];
  }
  function gradeNote(g) {
    return {
      S: 'Уровень проффи: преимущество и дисциплина в комплекте.',
      A: 'Сильная игра: система работает, минусы под контролем.',
      B: 'В плюсе без ярого преимущества — уже неплохо.',
      C: 'Небольшой минус: контроль есть, нужна лучшая цена решений.',
      D: 'Минус. Вернитесь к правилам дисциплины — результат подтянется.'
    }[g];
  }

  /* ================= Рендер: общие блоки ================= */

  function scrollSim() {
    if (root) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Панель дисклеймера «Как устроены цены» */
  function disclaimerHTML() {
    return '<div class="callout info"><span class="co-title">Как устроены цены</span>' +
      esc(SIM_DATA.disclaimer) + '</div>';
  }

  /** Шапка тиража с чипами */
  function epHeaderHTML(ep) {
    var ivHint;
    if (ep.ivRank < 30) ivHint = '<span style="color:var(--ok)">дешёвые опционы</span>';
    else if (ep.ivRank > 70) ivHint = '<span style="color:var(--bad)">дорогие опционы</span>';
    else ivHint = 'нейтральный режим';
    return '<div class="sim-header"><div class="sim-meta">' +
      '<span class="sim-chip">🎫 <b>' + esc(ep.title) + '</b></span>' +
      '<span class="sim-chip">' + esc(ep.asset) + '</span>' +
      '<span class="sim-chip">' + esc(ep.date) + '</span>' +
      '<span class="sim-chip">Спот: <b>' + fmtNum(ep.spot, 2) + '</b></span>' +
      '<span class="sim-chip">⏳ ' + ep.dte + ' дн. до экспирации</span>' +
      '<span class="sim-chip">IV ATM: <b>' + Math.round(ep.ivAtm * 100) + '%</b></span>' +
      '<span class="sim-chip">IV-ранг: <b>' + ep.ivRank + '</b> · ' + ivHint + '</span>' +
      '</div></div>';
  }

  /** Карточка одного билета */
  function ticketHTML(ep, opt) {
    var iv = ivForStrike(ep, opt);
    var g = modelPrice(ep, opt);
    var price = marketPrice(ep, opt);
    var pos = findPosition(opt.sym);
    var mn = moneyness(ep, opt);
    var mnLabel = mn === 'itm' ? 'ITM' : mn === 'atm' ? 'ATM' : 'OTM';
    var typeLabel = opt.type === 'C' ? 'Колл' : 'Пут';
    var choosing = state.chooser && state.chooser.sym === opt.sym && !pos;

    var html = '<div class="ticket' + (pos ? ' selected' : '') + '">' +
      '<div class="tk-top"><span class="tk-name">' + esc(opt.sym) + '</span>' +
      '<span class="badge neutral">' + typeLabel + '</span>' +
      '<span class="badge ' + mn + '">' + mnLabel + '</span></div>' +
      '<div class="tk-price">Цена: <b>' + price.toFixed(2) + '</b></div>' +
      '<div class="tk-iv">страйк ' + opt.strike + ' · IV страйка ' + (iv * 100).toFixed(1) + '%</div>' +
      '<div class="tk-note">Δ ' + g.delta.toFixed(2) + ' · P(ITM) ~' + Math.round(g.itmProb * 100) + '%</div>';

    if (pos) {
      html += '<div class="tk-note"><b>✓ ' + (pos.side === 'buy' ? 'Куплено' : 'Продано') + ' ' +
        pos.contracts + ' контр. по ' + pos.entryPrice.toFixed(2) + '</b>' +
        (pos.side === 'sell' ? ' · залог ' + fmtNum(pos.margin) : '') +
        ' · повторный клик отменит</div>';
      html += '<div class="ticket-actions">' +
        '<button class="t-buy' + (pos.side === 'buy' ? ' sel' : '') + '" data-action="choose-buy" data-sym="' + esc(opt.sym) + '"' +
        (pos.side !== 'buy' ? ' disabled' : '') + '>' + (pos.side === 'buy' ? '✓ Отменить покупку' : 'Купить') + '</button>' +
        '<button class="t-sell' + (pos.side === 'sell' ? ' sel' : '') + '" data-action="choose-sell" data-sym="' + esc(opt.sym) + '"' +
        (pos.side !== 'sell' ? ' disabled' : '') + '>' + (pos.side === 'sell' ? '✓ Отменить продажу' : 'Продать') + '</button>' +
        '</div>';
    } else if (choosing) {
      // открытый выбор размера ставки
      var previews = SIM_DATA.betPercents.map(function (pct) {
        var money = Math.floor(state.bankroll * pct / 100);
        return pct + '% → ' + Math.max(Math.floor(money / price), 0) + ' контр.';
      }).join(' · ');
      html += '<div class="tk-note"><b>Размер позиции:</b> ' + previews + '</div>';
      html += '<div class="ticket-actions">' +
        SIM_DATA.betPercents.map(function (pct) {
          var money = Math.floor(state.bankroll * pct / 100);
          return '<button class="' + (state.chooser.mode === 'buy' ? 't-buy' : 't-sell') +
            '" data-action="size" data-pct="' + pct + '" data-sym="' + esc(opt.sym) + '">' +
            pct + '% · ' + fmtNum(money) + '</button>';
        }).join('') +
        '<button data-action="cancel-choose">✕</button>' +
        '</div>';
      if (state.chooser.mode === 'sell') {
        var mPrev = SIM_DATA.betPercents.map(function (pct) {
          var c = Math.max(Math.floor(Math.floor(state.bankroll * pct / 100) / price), 0);
          return fmtNum(Math.round(0.15 * ep.spot * c));
        }).join(' / ');
        html += '<div class="tk-note">залог при 5/10/20%: ' + mPrev + '</div>';
      }
    } else {
      html += '<div class="ticket-actions">' +
        '<button class="t-buy" data-action="choose-buy" data-sym="' + esc(opt.sym) + '">Купить</button>' +
        '<button class="t-sell" data-action="choose-sell" data-sym="' + esc(opt.sym) + '">Продать</button>' +
        '</div>';
    }
    return html + '</div>';
  }

  /* ================= Рендер: экраны ================= */

  /** Экран 1: правила + старт */
  function screenIntro() {
    var html = '<div class="sim">' +
      '<h2 style="margin-top:.2em">🎟️ Правила игры</h2>' +
      '<ul>' +
      '<li><b>10 тиражей</b> на реальных исторических событиях — от Volmageddon до шорт-сквиза GameStop.</li>' +
      '<li>Стартовый банк: <b>' + fmtNum(SIM_DATA.bankrollStart) + ' очков</b>. В каждом тираже — до ' + SIM_DATA.maxPositions + ' позиций.</li>' +
      '<li>Размер ставки на позицию: <b>' + SIM_DATA.betPercents.join('%, ') + '%</b> банка.</li>' +
      '<li>Каждый «билет» можно <b>купить</b> или <b>продать</b> другому мечтателю. Продажа — роль организатора: ' +
      'вы получаете премию, но замораживаете залог 15% стоимости актива за контракт.</li>' +
      '<li>После решения — <b>вскрытие</b>: реальный исторический исход эпизода.</li>' +
      '<li>Оцениваются <b>две вещи</b>: итоговый P&amp;L и <b>рейтинг дисциплины</b> — размер ставок, покупки ' +
      'переоценённых билетов, «ва-банк», перегруз залогами.</li>' +
      '</ul>' +
      disclaimerHTML();

    if (savedSnapshot) {
      html += '<p class="sim-bank">Найдена сохранённая игра: тираж ' + (savedSnapshot.episodeIndex + 1) + ' из ' +
        SIM_DATA.episodes.length + ', банк ' + fmtNum(savedSnapshot.bankroll) + ' очков.</p>';
      html += '<div class="sim-controls">' +
        '<button class="btn" data-action="continue">▶ Продолжить</button>' +
        '<button class="btn ghost" data-action="start">Начать тираж 1 заново</button>' +
        '<button class="btn ghost" data-action="reset">Сбросить игру</button>' +
        '</div>';
    } else {
      html += '<div class="sim-controls">' +
        '<span class="sim-bank">Стартовый банк: <b>' + fmtNum(SIM_DATA.bankrollStart) + '</b> очков</span>' +
        '<button class="btn" data-action="start">Начать тираж 1</button>' +
        '</div>';
    }
    html += '</div>';
    root.innerHTML = html;
  }

  /** Экран 2: тираж — торговая зона */
  function screenEpisode() {
    var ep = curEp();
    var html = '<div class="sim">' + epHeaderHTML(ep);
    html += '<div class="sim-story">' + esc(ep.story) + '</div>';
    html += '<div class="ticket-grid">' + ep.options.map(function (o) { return ticketHTML(ep, o); }).join('') + '</div>';

    var frozen = frozenMargin();
    html += '<div class="sim-controls">' +
      '<span class="sim-bank">Банк: <b>' + fmtNum(state.bankroll) + '</b> · свободно: <b>' +
      fmtNum(state.bankroll - frozen) + '</b> · позиций: <b>' + state.positions.length + '/' + SIM_DATA.maxPositions + '</b></span>' +
      '<button class="btn ghost" data-action="skip">Пропустить тираж (кэш)</button>' +
      '<button class="btn" data-action="settle"' + (state.positions.length ? '' : ' disabled') + '>Провести тираж</button>' +
      '<button class="btn ghost" data-action="reset">Сбросить игру</button>' +
      '</div>';
    if (state.warning) {
      html += '<div class="callout warn" style="margin-top:10px"><span class="co-title">Внимание</span>' +
        esc(state.warning) + '</div>';
    }
    html += '</div>';
    root.innerHTML = html;
  }

  /** Панель флагов дисциплины после вскрытия */
  function flagsHTML(flags) {
    if (!flags.good.length && !flags.bad.length) {
      return '<div class="discipline-flags"><span class="dflag">🙂 Решения тиража без особых замечаний ' +
        '(пропуск тиража при честных ценах — нейтральное решение, не ошибка).</span></div>';
    }
    var h = '<div class="discipline-flags">';
    flags.good.forEach(function (t) { h += '<span class="dflag">' + t + '</span>'; });
    flags.bad.forEach(function (t) { h += '<span class="dflag">' + t + '</span>'; });
    return h + '</div>';
  }

  /** Экран 3: вскрытие */
  function screenReveal() {
    var ep = curEp();
    var r = state.lastReveal;
    var out = ep.outcome;
    var chg = (out.finalSpot / ep.spot - 1) * 100;
    var chgCls = chg >= 0 ? 'pnl-pos' : 'pnl-neg';

    var html = '<div class="sim">' + epHeaderHTML(ep) + '<div class="sim-result">';
    html += '<div class="reveal"><div class="rv-title">Экспирация ' + esc(out.date) + '. ' + esc(ep.asset) +
      ': ' + fmtNum(ep.spot, 2) + ' → ' + fmtNum(out.finalSpot, 2) +
      ' (<span class="' + chgCls + '">' + (chg >= 0 ? '+' : '\u2212') + Math.abs(chg).toFixed(1) + '%</span>)</div>' +
      '<p style="margin:.4em 0 0">' + esc(out.note) + '</p></div>';

    if (r.rows.length) {
      html += '<div class="table-wrap"><table class="tbl">' +
        '<tr><th>Билет</th><th>Позиция</th><th class="num">Вход</th><th class="num">Контракты</th><th class="num">P&amp;L, очки</th></tr>';
      r.rows.forEach(function (row) {
        html += '<tr><td>' + esc(row.sym) + '</td><td>' + (row.side === 'buy' ? 'куплен' : 'продан') +
          '</td><td class="num">' + row.entryPrice.toFixed(2) + '</td><td class="num">' + row.contracts +
          '</td><td class="num ' + (row.pnl >= 0 ? 'pnl-pos' : 'pnl-neg') + '">' + fmtSigned(row.pnl) + '</td></tr>';
      });
      html += '</table></div>';
    } else {
      html += '<p>Вы пропустили тираж — кэш тоже позиция.</p>';
    }

    html += '<p>Итог тиража: <b class="' + (r.pnlTotal >= 0 ? 'pnl-pos' : 'pnl-neg') + '">' +
      fmtSigned(r.pnlTotal) + '</b> очков · Новый банк: <b>' + fmtNum(state.bankroll) + '</b></p>';

    if (state.ruined) {
      html += '<div class="callout danger"><span class="co-title">💀 Вы разорены</span>' +
        'Банк обнулился. В реальном рынке это называется «margin call»: проданные позиции требовали залог, ' +
        'а убыток превысил весь капитал. Виноват не рынок, а размер позиции — со ставками по 5–10% банка ' +
        'и худший тираж оставил бы вас в игре. Сбросьте игру и пройдите её заново, следя за размером: ' +
        'см. разделы 3.3 и 3.5.</div>';
    }

    html += '<div class="lesson-box"><b>Урок тиража.</b> ' + esc(ep.lesson) + '</div>';
    html += flagsHTML(r.flags);

    html += '<div class="sim-controls">';
    if (state.ruined) {
      html += '<button class="btn" data-action="restart">Сыграть заново</button>' +
        '<button class="btn ghost" data-action="reset">На стартовый экран</button>';
    } else if (state.episodeIndex + 1 >= SIM_DATA.episodes.length) {
      html += '<button class="btn" data-action="finish">Итоги →</button>' +
        '<button class="btn ghost" data-action="reset">Сбросить игру</button>';
    } else {
      html += '<button class="btn" data-action="next">Следующий тираж →</button>' +
        '<button class="btn ghost" data-action="reset">Сбросить игру</button>';
    }
    html += '</div></div></div>';
    root.innerHTML = html;
  }

  /** Экран 4: итоги */
  function screenFinal() {
    var start = SIM_DATA.bankrollStart;
    var total = Math.round(state.bankroll - start);
    var grade = gradeOf(state);
    var nGood = state.disciplineFlags.good.length;
    var nBad = state.disciplineFlags.bad.length;

    var html = '<div class="sim"><h2 style="margin-top:.2em">🏆 Итоги игры</h2>';
    html += '<table class="tbl">' +
      '<tr><th>Показатель</th><th class="num">Значение</th></tr>' +
      '<tr><td>Итоговый банк</td><td class="num"><b>' + fmtNum(Math.round(state.bankroll)) + '</b> очков</td></tr>' +
      '<tr><td>Суммарный P&amp;L</td><td class="num ' + (total >= 0 ? 'pnl-pos' : 'pnl-neg') + '">' + fmtSigned(total) + '</td></tr>' +
      '<tr><td>Хороших решений 👍</td><td class="num">' + nGood + '</td></tr>' +
      '<tr><td>Ошибок дисциплины ⚠️</td><td class="num">' + nBad + '</td></tr>' +
      '<tr><td><b>Итоговый рейтинг</b></td><td class="num"><b style="font-size:1.4em">' + grade +
      '</b> — ' + gradeNote(grade) + '</td></tr>' +
      '</table>';

    // история по тиражам
    html += '<h3>Тиражи</h3><div class="table-wrap"><table class="tbl">' +
      '<tr><th>Тираж</th><th class="num">P&amp;L, очки</th><th class="num">Флаги</th></tr>';
    state.history.forEach(function (h) {
      html += '<tr><td>' + esc(h.title) + '</td><td class="num ' + (h.pnl >= 0 ? 'pnl-pos' : 'pnl-neg') + '">' +
        fmtSigned(h.pnl) + '</td><td class="num">👍 ' + h.good + ' · ⚠️ ' + h.bad + '</td></tr>';
    });
    html += '</table></div>';

    // правила дисциплины — за что ставились флаги
    html += '<h3>За что ставились флаги</h3>' +
      '<p style="font-size:.93em"><b>Хорошие решения</b> (порог рейтинга: ≥ 6 за игру → плюс одна ступень):</p>' +
      '<ul style="font-size:.93em">' +
      '<li>куплен недооценённый билет (цена ниже честной на 10% и больше);</li>' +
      '<li>продан переоценённый билет (+20% и больше) при залоге ≤ 30% банка;</li>' +
      '<li>при IV-ранге ≥ 70 не было ни одной покупки (не купил панику);</li>' +
      '<li>при IV-ранге ≤ 20 — только кэш или продажа (не кормил тету);</li>' +
      '<li>каждая ставка в тираже ≤ 10% банка.</li>' +
      '</ul>' +
      '<p style="font-size:.93em"><b>Ошибки</b> (≥ 4 за игру → минус одна ступень):</p>' +
      '<ul style="font-size:.93em">' +
      '<li>суммарный риск тиража (ставки + залоги) &gt; 40% банка — «ва-банк»;</li>' +
      '<li>куплен билет с переоценкой ≥ +25% (чужая мечта);</li>' +
      '<li>куплен «лотерейный билет без основания» (Δ &lt; 0.05 при завышенной цене);</li>' +
      '<li>залог по продажам &gt; 50% банка (перегруз);</li>' +
      '<li>убыток тиража &gt; 15% банка (потеря контроля).</li>' +
      '</ul>' +
      '<p style="font-size:.93em;color:var(--muted)">Пропуск тиража при честных ценах (средний |bias| &lt; 0.1) — ' +
      'нейтральное решение: не флаг, ни хороший, ни плохой.</p>';

    // финальный урок
    html += '<div class="callout accent"><span class="co-title">Главный урок</span>' +
      'В классической лотерее организатор выигрывает всегда. Здесь вы могли быть и покупателем, и ' +
      'организатором. Проффи — не тот, кто выиграл тираж, а тот, у кого решения были ' +
      'дисциплинированными.</div>';

    html += '<div class="sim-controls">' +
      '<button class="btn" data-action="restart">Сыграть заново</button>' +
      '<button class="btn ghost" data-action="reset">На стартовый экран</button>' +
      '</div></div>';
    root.innerHTML = html;
  }

  /* ================= Главный рендер ================= */

  function render() {
    if (!root) return;
    if (!state) { screenIntro(); return; }
    if (state.ruined && state.revealed) { screenReveal(); return; }
    if (state.finished) { screenFinal(); return; }
    if (state.revealed) { screenReveal(); return; }
    screenEpisode();
  }

  /* ================= Обработка кликов (делегирование) ================= */

  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-action');
    var sym = el.getAttribute('data-sym');
    var pct = parseInt(el.getAttribute('data-pct'), 10);
    switch (act) {
      case 'start':
      case 'restart': startGame(); break;
      case 'continue':
        state = load();
        if (!state) savedSnapshot = null;
        render(); scrollSim();
        break;
      case 'reset': resetGame(); break;
      case 'choose-buy': handleChoose('buy', sym); break;
      case 'choose-sell': handleChoose('sell', sym); break;
      case 'size': applySize(sym, pct); break;
      case 'cancel-choose':
        state.chooser = null;
        state.warning = '';   // убираем и устаревшее предупреждение
        save(); render();
        break;
      case 'skip': settle(); break;
      case 'settle': if (state.positions.length) settle(); break;
      case 'next': nextEpisode(); break;
      case 'finish': finishGame(); break;
    }
  }

  /* ================= Запуск ================= */

  function init() {
    root = document.getElementById('sim-app');
    if (!root) return;                      // страница без игровой зоны
    root.addEventListener('click', onClick);
    savedSnapshot = load();                 // «восстановление при загрузке»
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Публичный API (минимальный)
  window.SIM = {
    render: render,
    reset: resetGame,
    state: function () { return state; }
  };
})();
