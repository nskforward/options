/* ============================================================
   Модуль расчётов OCMath — общий для всех интерактивных страниц.
   Здесь нет магии: классическая модель Блэка–Шоулза без дивидендов
   и простой подсчёт P&L конструкций на экспирации.
   Окно: window.OCMath
   ============================================================ */
(function () {
  'use strict';

  /** Плотность стандартного нормального распределения */
  function normPdf(x) {
    return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  }

  /** Функция стандартного нормального распределения (аппроксимация Абрамовица–Стегуна 7.1.26) */
  function normCdf(x) {
    var ax = Math.abs(x) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * ax);
    var y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
    var halfTail = 0.5 * y * Math.exp(-ax * ax); // половина хвоста распределения
    return x < 0 ? halfTail : 1 - halfTail;
  }

  /**
   * Цена и греки европейского опциона (Блэк–Шоулз, без дивидендов).
   * @param {number} S    цена базового актива
   * @param {number} K    страйк
   * @param {number} T    время до экспирации в ГОДАХ (например 30/365)
   * @param {number} r    безрисковая ставка, доля (0.05 = 5%)
   * @param {number} sigma волатильность, доля (0.25 = 25%)
   * @param {string} type 'C' — колл, 'P' — пут
   * @returns {{price:number, delta:number, gamma:number, theta:number, vega:number, d1:number, d2:number, itmProb:number}}
   *          theta — в пунктах за календарный день, vega — изменение цены на 1 п.п. волатильности,
   *          itmProb — вероятность оказаться в деньгах к экспирации (в модели).
   */
  function bs(S, K, T, r, sigma, type) {
    if (T <= 0) {
      var intrinsic = type === 'C' ? Math.max(S - K, 0) : Math.max(K - S, 0);
      return { price: intrinsic, delta: S > K ? (type === 'C' ? 1 : -1) : 0, gamma: 0, theta: 0, vega: 0, d1: 0, d2: 0, itmProb: intrinsic > 0 ? 1 : 0 };
    }
    var sqT = Math.sqrt(T);
    var d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqT);
    var d2 = d1 - sigma * sqT;
    var disc = Math.exp(-r * T);
    var Nd1 = normCdf(d1), Nd2 = normCdf(d2);
    var pdf1 = normPdf(d1);

    var price, delta, itmProb;
    if (type === 'C') {
      price = S * Nd1 - K * disc * Nd2;
      delta = Nd1;
      itmProb = Nd2;
    } else {
      price = K * disc * normCdf(-d2) - S * normCdf(-d1);
      delta = Nd1 - 1;
      itmProb = normCdf(-d2);
    }
    var gamma = pdf1 / (S * sigma * sqT);
    var vega = S * pdf1 * sqT / 100; // на 1 п.п. волы
    var theta = (-(S * pdf1 * sigma) / (2 * sqT) - (type === 'C' ? 1 : -1) * r * K * disc * Nd2) / 365;
    // для пута второй член входит со знаком минус (r*K*disc*N(-d2) добавляется), поэтому (type==='C'?1:-1)

    return { price: price, delta: delta, gamma: gamma, theta: theta, vega: vega, d1: d1, d2: d2, itmProb: itmProb };
  }

  /**
   * Внутренняя стоимость на экспирации.
   * @param {string} type 'C'|'P'
   */
  function intrinsic(type, S, K) {
    return type === 'C' ? Math.max(S - K, 0) : Math.max(K - S, 0);
  }

  /**
   * P&L конструкции на экспирации (с учётом уплаченных/полученных премий).
   * @param {Array<{type:'C'|'P', strike:number, qty:number, side:number, premium:number}>} legs
   *        qty — количество опционов, side: +1 — куплено, -1 — продано.
   * @param {number} S — цена базового актива на экспирации
   */
  function payoffAt(legs, S) {
    var total = 0;
    legs.forEach(function (leg) {
      var payoff = intrinsic(leg.type, S, leg.strike) * leg.qty * leg.side;
      var premium = leg.premium * leg.qty * (leg.side === 1 ? -1 : 1);
      total += payoff + premium;
    });
    return total;
  }

  /**
   * Дельта позиции из ног (на текущий момент, по модели).
   * @param {Array<{type:'C'|'P', strike:number, qty:number, side:number}>} legs
   */
  function positionDelta(legs, S, T, r, sigma) {
    var d = 0;
    legs.forEach(function (leg) {
      var g = bs(S, leg.strike, T, r, sigma, leg.type);
      d += g.delta * leg.qty * leg.side;
    });
    return d;
  }

  /** Форматирование числа с фиксированной точностью */
  function fmt(x, digits) {
    if (Math.abs(x) >= 1000) return x.toFixed(digits == null ? 1 : digits).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return x.toFixed(digits == null ? 2 : digits);
  }

  window.OCMath = {
    normPdf: normPdf,
    normCdf: normCdf,
    bs: bs,
    intrinsic: intrinsic,
    payoffAt: payoffAt,
    positionDelta: positionDelta,
    fmt: fmt
  };
})();
