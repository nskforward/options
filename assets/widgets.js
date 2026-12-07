/* ============================================================
   Виджеты курса: payoff-конструктор, слайдер-лаборатории,
   сценарии-табы и «живые» калькуляторы.
   Требует assets/math.js (OCMath). Подключать после common.js.
   Окно: window.OCW
   ============================================================ */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function num(x, d) { return OCMath.fmt(x, d == null ? 2 : d).replace(/^-/, '\u2212'); }
  function sgn(x, d) { return (x > 0 ? '+' : x < 0 ? '\u2212' : '') + num(Math.abs(x), d == null ? 2 : d); }
  function pct(x, d) { return num(x, d == null ? 1 : d) + '%'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function niceStep(range, target) {
    var raw = range / Math.max(1, target);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return step * mag;
  }
  function ticksOf(min, max, target) {
    var step = niceStep(max - min, target);
    var start = Math.ceil(min / step - 1e-9) * step;
    var arr = [];
    for (var v = start; v <= max + 1e-9; v += step) arr.push(Math.round(v * 1e6) / 1e6);
    return { list: arr, step: step };
  }
  function tickFmt(v, step) {
    return num(v, Math.abs(step) < 1 ? 1 : 0);
  }

  /* ============================================================
     Payoff-конструктор
     ============================================================ */
  var P = {
    'long-call':   { title: 'Длинный колл 100, премия 4', spot: 100, legs: [{ t: 'C', k: 100, q: 1, s: 1, p: 4 }] },
    'long-put':    { title: 'Длинный пут 100, премия 4', spot: 100, legs: [{ t: 'P', k: 100, q: 1, s: 1, p: 4 }] },
    'short-call':  { title: 'Короткий колл 100, премия 4', spot: 100, legs: [{ t: 'C', k: 100, q: 1, s: -1, p: 4 }] },
    'short-put':   { title: 'Короткий пут 100, премия 4', spot: 100, legs: [{ t: 'P', k: 100, q: 1, s: -1, p: 4 }] },

    'bull-call':   { title: 'Бычий колл-спред 100/110, дебет 3', spot: 100, legs: [{ t: 'C', k: 100, q: 1, s: 1, p: 5 }, { t: 'C', k: 110, q: 1, s: -1, p: 2 }] },
    'bear-put':    { title: 'Медвежий пут-спред 110/100, дебет 3', spot: 100, legs: [{ t: 'P', k: 110, q: 1, s: 1, p: 5 }, { t: 'P', k: 100, q: 1, s: -1, p: 2 }] },
    'bull-put':    { title: 'Кредитный пут-спред 95/90, кредит 2', spot: 100, legs: [{ t: 'P', k: 95, q: 1, s: -1, p: 3 }, { t: 'P', k: 90, q: 1, s: 1, p: 1 }] },
    'bear-call':   { title: 'Кредитный колл-спред 105/110, кредит 2', spot: 100, legs: [{ t: 'C', k: 105, q: 1, s: -1, p: 3 }, { t: 'C', k: 110, q: 1, s: 1, p: 1 }] },

    'covered-call': { title: 'Покрытый колл: акция + проданный колл 110', spot: 100, legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'C', k: 110, q: 1, s: -1, p: 2.5 }] },
    'csp':          { title: 'Денежно-обеспеченный пут 100, премия 3', spot: 100, legs: [{ t: 'P', k: 100, q: 1, s: -1, p: 3 }] },

    'straddle':     { title: 'Стрэддл 100: колл + пут, премии по 5', spot: 100, legs: [{ t: 'C', k: 100, q: 1, s: 1, p: 5 }, { t: 'P', k: 100, q: 1, s: 1, p: 5 }] },
    'strangle':     { title: 'Стрэнгл 90/110, премии по 2', spot: 100, legs: [{ t: 'C', k: 110, q: 1, s: 1, p: 2 }, { t: 'P', k: 90, q: 1, s: 1, p: 2 }] },

    'iron-condor':  { title: 'Железный кондор 90/95/105/110, кредит 4', spot: 100, legs: [
      { t: 'P', k: 95, q: 1, s: -1, p: 3 }, { t: 'P', k: 90, q: 1, s: 1, p: 1 },
      { t: 'C', k: 105, q: 1, s: -1, p: 3 }, { t: 'C', k: 110, q: 1, s: 1, p: 1 }
    ] },
    'butterfly':    { title: 'Бабочка 95/100/105, дебет 1', spot: 100, legs: [
      { t: 'C', k: 95, q: 1, s: 1, p: 6 }, { t: 'C', k: 100, q: 2, s: -1, p: 3 }, { t: 'C', k: 105, q: 1, s: 1, p: 1 }
    ] },

    'protective-put': { title: 'Защитный пут: акция + пут 95', spot: 100, legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'P', k: 95, q: 1, s: 1, p: 3 }] },
    'collar':         { title: 'Коллар: акция + пут 95 + проданный колл 110', spot: 100, legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'P', k: 95, q: 1, s: 1, p: 3 }, { t: 'C', k: 110, q: 1, s: -1, p: 2.5 }] },
    'covered-futures': { title: 'Фьючерс + проданный колл 110', spot: 100, legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'C', k: 110, q: 1, s: -1, p: 2.5 }] },
    'collar-futures':  { title: 'Коллар на фьючерс: пут 95 + проданный колл 110', spot: 100, legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'P', k: 95, q: 1, s: 1, p: 3 }, { t: 'C', k: 110, q: 1, s: -1, p: 2.5 }] },

    'synthetic-future': { title: 'Синтетический фьючерс: купленный колл − проданный пут', spot: 100,
      legs: [{ t: 'C', k: 100, q: 1, s: 1, p: 5 }, { t: 'P', k: 100, q: 1, s: -1, p: 5 }],
      compare: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }], compareLabel: 'фьючерс' },
    'synthetic-call': { title: 'Фьючерс + пут 95 против купленного колла 95', spot: 100,
      legs: [{ t: 'S', k: 0, q: 1, s: 1, p: 100, e: 100 }, { t: 'P', k: 95, q: 1, s: 1, p: 3 }],
      compare: [{ t: 'C', k: 95, q: 1, s: 1, p: 8 }], compareLabel: 'колл 95' },
    'naked-vs-spread': { title: 'Голый колл 110 против кредитного спреда 110/120', spot: 104,
      legs: [{ t: 'C', k: 110, q: 1, s: -1, p: 4 }],
      compare: [{ t: 'C', k: 110, q: 1, s: -1, p: 4 }, { t: 'C', k: 120, q: 1, s: 1, p: 1.5 }], compareLabel: 'спред с крылом 120' },
    'calendar': { title: 'Календарь: продан колл 100 (7 дн.), куплен колл 100 (37 дн.)', spot: 100,
      legs: [
        { t: 'C', k: 100, q: 1, s: -1, p: 2.3 },
        { t: 'C', k: 100, q: 1, s: 1, p: 4.7, m: { T: 30 / 365, iv: 0.25, r: 0.05 } }
      ] }
  };

  function legPnl(leg, S) {
    var qty = leg.q || 1, side = leg.s || 1;
    if (leg.t === 'S') return (S - (leg.e == null ? leg.p : leg.e)) * qty * side;
    var value;
    if (leg.m) value = OCMath.bs(S, leg.k, leg.m.T, leg.m.r || 0.05, leg.m.iv || 0.25, leg.t).price;
    else value = OCMath.intrinsic(leg.t, S, leg.k);
    return (value - leg.p) * qty * side;
  }
  function pnlAt(legs, S) {
    var total = 0;
    legs.forEach(function (l) { total += legPnl(l, S); });
    return total;
  }

  function payoffWidget(host) {
    var keys = (host.getAttribute('data-presets') || 'long-call').split(',').map(function (s) { return s.trim(); });
    var keys2 = keys.filter(function (k) { return P[k]; });
    if (!keys2.length) return;
    var state = { key: keys2[0] };

    host.innerHTML = '';
    host.appendChild(el('div', 'widget-title')).textContent = 'Посмотрите профиль позиции';
    var chips = el('div', 'w-chips');
    var chartBox = el('div', 'w-chart');
    var ctrl = el('div', 'w-controls');
    var row = el('div', 'w-row');
    var lab = el('label');
    var valB = el('b');
    lab.appendChild(el('span')).textContent = 'Цена актива, пункты';
    lab.appendChild(valB);
    var range = el('input');
    range.type = 'range';
    range.min = 50; range.max = 150; range.step = 0.5; range.value = 100;
    row.appendChild(lab); row.appendChild(range);
    ctrl.appendChild(row);
    var out = el('div', 'w-out');
    var legend = el('div', 'w-legend');
    var note = el('div', 'w-note');

    host.appendChild(chips); host.appendChild(chartBox); host.appendChild(ctrl); host.appendChild(out); host.appendChild(legend); host.appendChild(note);

    keys2.forEach(function (k) {
      var b = el('button', 'w-chip'); b.type = 'button'; b.textContent = P[k].title.split(':')[0].split(',')[0];
      b.addEventListener('click', function () { state.key = k; setRange(); draw(); });
      b.setAttribute('data-k', k);
      chips.appendChild(b);
    });

    function preset() { return P[state.key]; }
    function domain() {
      var pts = [];
      preset().legs.concat(preset().compare || []).forEach(function (l) { if (l.k) pts.push(l.k); if (l.e) pts.push(l.e); });
      pts.push(preset().spot || 100);
      var lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts);
      var pad = Math.max(15, (hi - lo) * 0.6);
      return [Math.max(0, lo - pad), hi + pad];
    }
    function setRange() {
      var d = domain();
      range.min = Math.round(d[0] * 10) / 10;
      range.max = Math.round(d[1] * 10) / 10;
      range.step = Math.round((d[1] - d[0]) / 200 * 100) / 100;
      range.value = preset().spot || 100;
    }

    function draw() {
      var p = preset();
      [].forEach.call(chips.children, function (c) { c.classList.toggle('active', c.getAttribute('data-k') === state.key); });
      valB.textContent = num(parseFloat(range.value), 1);
      var d = domain();
      var x0 = d[0], x1 = d[1];
      var samples = [], samplesC = [];
      var N = 160;
      for (var i = 0; i <= N; i++) {
        var x = x0 + (x1 - x0) * i / N;
        samples.push({ x: x, y: pnlAt(p.legs, x) });
        if (p.compare) samplesC.push({ x: x, y: pnlAt(p.compare, x) });
      }
      var ys = samples.map(function (s) { return s.y; });
      if (samplesC.length) ys = ys.concat(samplesC.map(function (s) { return s.y; }));
      var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var padY = Math.max(2, (y1 - y0) * 0.14);
      y0 -= padY; y1 += padY;

      var W = 460, H = 240, m = { l: 46, r: 14, t: 16, b: 30 };
      var X = function (x) { return m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r); };
      var Y = function (y) { return m.t + (y1 - y) / (y1 - y0) * (H - m.t - m.b); };
      var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': p.title });

      // сетка и подписи — «круглые» деления
      var yt = ticksOf(y0, y1, 5);
      yt.list.forEach(function (gy) {
        svg.appendChild(svgEl('line', { x1: m.l, y1: Y(gy), x2: W - m.r, y2: Y(gy), 'class': 'chart-grid' }));
        var tl = svgEl('text', { x: m.l - 6, y: Y(gy) + 3.5, 'text-anchor': 'end', 'class': 'payoff-label' });
        tl.textContent = tickFmt(gy, yt.step);
        svg.appendChild(tl);
      });
      var xt = ticksOf(x0, x1, 6);
      xt.list.forEach(function (xx) {
        var tx = svgEl('text', { x: X(xx), y: H - 10, 'text-anchor': 'middle', 'class': 'payoff-label' });
        tx.textContent = tickFmt(xx, xt.step);
        svg.appendChild(tx);
      });
      svg.appendChild(svgEl('line', { x1: m.l, y1: Y(0), x2: W - m.r, y2: Y(0), 'class': 'payoff-zero' }));

      function pathOf(arr, cls) {
        var d = arr.map(function (s, i) { return (i ? 'L' : 'M') + X(s.x).toFixed(1) + ',' + Y(s.y).toFixed(1); }).join(' ');
        svg.appendChild(svgEl('path', { d: d, 'class': cls }));
      }
      if (samplesC.length) pathOf(samplesC, 'payoff-compare');
      pathOf(samples, 'payoff-line');

      // безубыточность
      var be = [];
      for (var j = 1; j < samples.length; j++) {
        var a = samples[j - 1], b = samples[j];
        if ((a.y <= 0 && b.y > 0) || (a.y >= 0 && b.y < 0)) {
          var t = a.y / (a.y - b.y);
          be.push(a.x + (b.x - a.x) * t);
        }
      }
      be.forEach(function (bx) {
        svg.appendChild(svgEl('circle', { cx: X(bx), cy: Y(0), r: 3.5, 'class': 'payoff-be' }));
      });

      // курсор
      var cur = parseFloat(range.value);
      var cy = pnlAt(p.legs, cur);
      var cyc = p.compare ? pnlAt(p.compare, cur) : null;
      svg.appendChild(svgEl('line', { x1: X(cur), y1: m.t, x2: X(cur), y2: H - m.b, 'class': 'payoff-cursor' }));
      svg.appendChild(svgEl('circle', { cx: X(cur), cy: Y(cy), r: 4, 'class': 'payoff-dot' }));
      var tag = svgEl('text', { x: X(cur) + (cur > (x0 + x1) / 2 ? -6 : 6), y: Math.max(m.t + 10, Y(cy) - 9), 'text-anchor': cur > (x0 + x1) / 2 ? 'end' : 'start', 'class': 'payoff-tag' });
      tag.textContent = 'P&L ' + sgn(cy, 1);
      svg.appendChild(tag);
      if (cyc !== null) {
        svg.appendChild(svgEl('circle', { cx: X(cur), cy: Y(cyc), r: 3.5, 'class': 'payoff-be' }));
      }

      chartBox.innerHTML = '';
      chartBox.appendChild(svg);

      var rows = [
        ['При цене ' + num(cur, 1) + ': P&L', sgn(cy, 1)],
        ['Безубыточность', be.length ? be.map(function (b) { return num(b, 1); }).join(' и ') : '—'],
        ['Максимум на графике', sgn(y1 - padY, 1)],
        ['Минимум на графике', sgn(y0 + padY, 1)]
      ];
      out.innerHTML = rows.map(function (r) {
        return '<div class="w-line"><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b></div>';
      }).join('');

      legend.innerHTML = '<span><i style="background:var(--accent-2)"></i>' + esc(p.title) + '</span>' +
        (p.compare ? '<span><i style="background:var(--accent)"></i>' + esc(p.compareLabel || 'эквивалент') + '</span>' : '');
      note.textContent = 'Значения — на одну единицу базового актива, без лота.' +
        (p.compare ? ' Пунктир — позиция для сравнения.' : '');

      // перетаскивание курсора
      svg.style.cursor = 'ew-resize';
      svg.style.touchAction = 'none';
      function setFromEvent(e) {
        var r = svg.getBoundingClientRect();
        var k = (e.clientX - r.left) / r.width;
        var xv = x0 + k * (x1 - x0);
        xv = Math.max(parseFloat(range.min), Math.min(parseFloat(range.max), xv));
        range.value = xv;
        draw();
      }
      var dragging = false;
      svg.addEventListener('pointerdown', function (e) { dragging = true; if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId); setFromEvent(e); });
      svg.addEventListener('pointermove', function (e) { if (dragging) setFromEvent(e); });
      svg.addEventListener('pointerup', function () { dragging = false; });
      svg.addEventListener('pointercancel', function () { dragging = false; });
    }

    range.addEventListener('input', draw);
    setRange();
    draw();
  }

  /* ============================================================
     Слайдер-лаборатории
     ============================================================ */
  function lineChart(spec) {
    var W = 460, H = 240, m = { l: 48, r: 16, t: 16, b: 32 };
    var xs = spec.points.map(function (p) { return p.x; });
    var ys = spec.points.map(function (p) { return p.y; });
    var x0 = spec.x0 == null ? Math.min.apply(null, xs) : spec.x0;
    var x1 = spec.x1 == null ? Math.max.apply(null, xs) : spec.x1;
    var y0 = spec.y0 == null ? Math.min.apply(null, ys) : spec.y0;
    var y1 = spec.y1 == null ? Math.max.apply(null, ys) : spec.y1;
    var pad = (y1 - y0) * 0.1 || 1;
    y0 -= pad; y1 += pad;
    var X = function (x) { return m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r); };
    var Y = function (y) { return m.t + (y1 - y) / (y1 - y0) * (H - m.t - m.b); };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });

    var yt = ticksOf(y0, y1, 5);
    yt.list.forEach(function (gy) {
      svg.appendChild(svgEl('line', { x1: m.l, y1: Y(gy), x2: W - m.r, y2: Y(gy), 'class': 'chart-grid' }));
      var t = svgEl('text', { x: m.l - 6, y: Y(gy) + 3.5, 'text-anchor': 'end', 'class': 'chart-label' });
      t.textContent = spec.yfmt ? spec.yfmt(gy) : tickFmt(gy, yt.step);
      svg.appendChild(t);
    });
    var xt = ticksOf(x0, x1, 6);
    xt.list.forEach(function (xx) {
      var tx = svgEl('text', { x: X(xx), y: H - 9, 'text-anchor': 'middle', 'class': 'chart-label' });
      tx.textContent = spec.xfmt ? spec.xfmt(xx) : tickFmt(xx, xt.step);
      svg.appendChild(tx);
    });
    svg.appendChild(svgEl('line', { x1: m.l, y1: H - m.b, x2: W - m.r, y2: H - m.b, 'class': 'chart-axis' }));

    var d = spec.points.map(function (p, i) { return (i ? 'L' : 'M') + X(p.x).toFixed(1) + ',' + Y(p.y).toFixed(1); }).join(' ');
    svg.appendChild(svgEl('path', { d: d, 'class': 'chart-line' }));

    if (spec.cursorX != null) {
      svg.appendChild(svgEl('line', { x1: X(spec.cursorX), y1: m.t, x2: X(spec.cursorX), y2: H - m.b, 'class': 'payoff-cursor' }));
      var cy = spec.cursorY;
      if (cy == null) {
        // ближайшая точка
        var best = spec.points[0];
        spec.points.forEach(function (p) { if (Math.abs(p.x - spec.cursorX) < Math.abs(best.x - spec.cursorX)) best = p; });
        cy = best.y;
      }
      svg.appendChild(svgEl('circle', { cx: X(spec.cursorX), cy: Y(cy), r: 4, 'class': 'chart-dot' }));
    }
    return svg;
  }

  function controlLabel(c, v) {
    if (c.type === 'select') return '';
    return num(v, c.dec == null ? 0 : c.dec) + (c.unit || '');
  }

  var LABS = {
    /* 1.3 — анатомия премии */
    value: {
      title: 'Из чего складывается премия',
      controls: [
        { id: 'S', label: 'Цена актива', min: 50, max: 150, step: 1, value: 100 },
        { id: 'K', label: 'Страйк', min: 70, max: 130, step: 1, value: 100 },
        { id: 'p', label: 'Премия (цена опциона)', min: 0.5, max: 20, step: 0.5, value: 8, dec: 1 },
        { id: 'd', label: 'Дней до экспирации', min: 1, max: 180, step: 1, value: 30, unit: ' дн.' },
        { id: 'iv', label: 'Ожидаемая волатильность', min: 5, max: 80, step: 1, value: 25, unit: '%' },
        { id: 'type', label: 'Тип', type: 'select', options: [['C', 'Колл'], ['P', 'Пут']], value: 'C' }
      ],
      render: function (s) {
        var g = OCMath.bs(s.S, s.K, s.d / 365, 0.05, s.iv / 100, s.type);
        var intr = OCMath.intrinsic(s.type, s.S, s.K);
        var time = Math.max(0, g.price - intr);
        var status = Math.abs(s.S - s.K) <= 1 ? 'ATM' : (intr > 0 ? 'ITM' : 'OTM');
        return {
          html: '<div class="w-line"><span>Модельная цена опциона</span><b>' + num(g.price, 2) + '</b></div>' +
            '<div class="w-line"><span>Внутренняя стоимость</span><b>' + num(intr, 2) + '</b></div>' +
            '<div class="w-line"><span>Временная стоимость</span><b>' + num(time, 2) + '</b></div>' +
            '<div class="w-line"><span>Состояние</span><b>' + status + '</b></div>',
          note: 'Сравните: при той же премии ' + num(s.p, 1) + ' модельная цена ' + num(g.price, 2) +
            ' — если она ниже премии, вы платите за «надежду» дороже её модели.'
        };
      }
    },

    /* 2.1 — шесть факторов */
    factors: {
      title: 'Что двигает цену: покрутите факторы',
      controls: [
        { id: 'S', label: 'Цена актива', min: 80, max: 120, step: 1, value: 100 },
        { id: 'd', label: 'Дней до экспирации', min: 1, max: 180, step: 1, value: 30, unit: ' дн.' },
        { id: 'iv', label: 'Ожидаемая волатильность', min: 5, max: 100, step: 1, value: 25, unit: '%' }
      ],
      render: function (s) {
        var c = OCMath.bs(s.S, 100, s.d / 365, 0.05, s.iv / 100, 'C');
        var p = OCMath.bs(s.S, 100, s.d / 365, 0.05, s.iv / 100, 'P');
        return {
          html: '<div class="w-line"><span>Колл 100</span><b>' + num(c.price, 2) + '</b></div>' +
            '<div class="w-line"><span>Пут 100</span><b>' + num(p.price, 2) + '</b></div>' +
            '<div class="w-line"><span>Дельта колла</span><b>' + num(c.delta, 2) + '</b></div>',
          note: 'Страйк вы выбираете сами, ставка и дивиденды на коротком сроке влияют слабо. Главные «ручки» — цена актива, время и ожидаемая волатильность.'
        };
      }
    },

    /* 2.4 — улыбка */
    smile: {
      title: 'Улыбка волатильности',
      controls: [
        { id: 'atm', label: 'IV при страйке = цена', min: 5, max: 100, step: 1, value: 20, unit: '%' },
        { id: 'put', label: 'Наклон путов (хвост страха)', min: 0, max: 4, step: 0.1, value: 2, dec: 1 },
        { id: 'call', label: 'Наклон коллов', min: 0, max: 2, step: 0.1, value: 0.7, dec: 1 }
      ],
      render: function (s) {
        var spot = 100, pts = [];
        for (var k = 80; k <= 120; k += 1) {
          var iv;
          if (k < spot) iv = s.atm * (1 + s.put * (1 - k / spot));
          else if (k > spot) iv = s.atm * (1 + s.call * (k / spot - 1));
          else iv = s.atm;
          pts.push({ x: k, y: iv });
        }
        return {
          chart: { points: pts, x0: 80, x1: 120, y0: 0, cursorX: 100, xfmt: function (v) { return num(v, 0); }, yfmt: function (v) { return num(v, 0) + '%'; } },
          html: '<div class="w-line"><span>IV пута 90</span><b>' + num(pts[10].y, 1) + '%</b></div>' +
            '<div class="w-line"><span>IV ATM</span><b>' + num(s.atm, 1) + '%</b></div>' +
            '<div class="w-line"><span>IV колла 110</span><b>' + num(pts[30].y, 1) + '%</b></div>',
          note: 'Поднимите наклон путов — и левый хвост улыбки станет дороже: рынок всегда платит за защиту от обвала больше, чем за рост.'
        };
      }
    },

    /* 3.1 — дельта как шанс */
    prob: {
      title: 'Дельта как вероятность',
      controls: [
        { id: 'K', label: 'Страйк', min: 80, max: 120, step: 1, value: 105 },
        { id: 'd', label: 'Дней до экспирации', min: 1, max: 90, step: 1, value: 30, unit: ' дн.' },
        { id: 'iv', label: 'Волатильность', min: 10, max: 80, step: 1, value: 25, unit: '%' },
        { id: 'type', label: 'Тип', type: 'select', options: [['C', 'Колл'], ['P', 'Пут']], value: 'C' }
      ],
      render: function (s) {
        var g = OCMath.bs(100, s.K, s.d / 365, 0.05, s.iv / 100, s.type);
        var per = g.itmProb > 0.001 ? g.price / g.itmProb : NaN;
        return {
          html: '<div class="w-line"><span>Цена опциона (модель)</span><b>' + num(g.price, 2) + '</b></div>' +
            '<div class="w-line"><span>Дельта</span><b>' + num(g.delta, 2) + '</b></div>' +
            '<div class="w-line"><span>P(оказаться в деньгах)</span><b>' + pct(g.itmProb * 100, 0) + '</b></div>' +
            '<div class="w-line"><span>Цена за единицу шанса</span><b>' + num(per, 1) + '</b></div>',
          note: 'Дельта — не точная вероятность, а её рыночная оценка. Сравнивайте «цену за единицу шанса» у разных страйков и сроков.'
        };
      }
    },

    /* 3.2 — матожидание */
    ev: {
      title: 'Матожидание ставки',
      controls: [
        { id: 'p', label: 'Вероятность выигрыша', min: 1, max: 99, step: 1, value: 30, unit: '%' },
        { id: 'w', label: 'Выигрыш', min: 1, max: 500, step: 1, value: 100 },
        { id: 'l', label: 'Проигрыш', min: 1, max: 500, step: 1, value: 40 }
      ],
      render: function (s) {
        var ev = s.p / 100 * s.w - (1 - s.p / 100) * s.l;
        var be = s.l / (s.w + s.l) * 100;
        return {
          html: '<div class="w-line"><span>Матожидание одной ставки</span><b style="color:' + (ev >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(ev, 1) + '</b></div>' +
            '<div class="w-line"><span>Безубыточная вероятность</span><b>' + pct(be, 1) + '</b></div>' +
            '<div class="w-line"><span>Ваш запас (edge)</span><b>' + sgn(s.p - be, 1) + ' п.п.</b></div>',
          note: ev >= 0 ? 'Положительное матожидание — но конкретная ставка всё равно может проиграть. Работает только серия и размер.' : 'Отрицательное матожидание: на дистанции такая ставка отдаёт деньги. Лучший ход — не делать её.'
        };
      }
    },

    /* 3.4 — сценарии */
    scenario: {
      title: 'Две позиции по сценариям',
      controls: [
        { id: 'S', label: 'Цена на экспирации', min: 60, max: 140, step: 1, value: 100 }
      ],
      render: function (s) {
        var A = [{ type: 'P', strike: 100, qty: 1, side: -1, premium: 3 }];
        var B = [{ type: 'C', strike: 100, qty: 1, side: 1, premium: 5 }];
        var rows = [80, 90, 100, 110, 120];
        var html = '<table class="tbl" style="font-size:.92em"><tr><th>Цена</th><th class="num">Продан пут 100</th><th class="num">Куплен колл 100</th></tr>';
        rows.forEach(function (x) {
          var a = OCMath.payoffAt(A, x), b = OCMath.payoffAt(B, x);
          var hl = Math.abs(x - s.S) < 5 ? ' style="background:var(--accent-soft)"' : '';
          html += '<tr' + hl + '><td class="num">' + x + '</td><td class="num" style="color:' + (a >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(a, 0) + '</td><td class="num" style="color:' + (b >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(b, 0) + '</td></tr>';
        });
        html += '</table>';
        var a0 = OCMath.payoffAt(A, s.S), b0 = OCMath.payoffAt(B, s.S);
        return {
          html: html + '<div class="w-line" style="margin-top:6px"><span>При цене ' + num(s.S, 0) + ':</span><b>пут ' + sgn(a0, 1) + ' · колл ' + sgn(b0, 1) + '</b></div>',
          note: 'Сценарный анализ — это таблица «а что, если», а не прогноз. Худший сценарий должен помещаться в ваш лимит риска до входа.'
        };
      }
    },

    /* 5.1 — продажа против покупки */
    sellbuy: {
      title: 'Серия из 10 сделок: продавец против покупателя',
      controls: [
        { id: 'l', label: 'Редкий крупный убыток продавца', min: 2, max: 20, step: 0.5, value: 8, dec: 1 }
      ],
      render: function (s) {
        var seller = 9 - s.l;
        var buyer = -9 + (s.l + 1);
        return {
          html: '<div class="w-line"><span>Продавец: 9 побед по +1 и один убыток −' + num(s.l, 1) + '</span><b style="color:' + (seller >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(seller, 1) + '</b></div>' +
            '<div class="w-line"><span>Покупатель: 9 потерь по −1 и один выигрыш +' + num(s.l + 1, 1) + '</span><b style="color:' + (buyer >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(buyer, 1) + '</b></div>' +
            '<div class="w-line"><span>Соотношение убытка к выигрышу продавца</span><b>' + num(s.l, 1) + ' : 1</b></div>',
          note: 'Обратите внимание: при редком убытке больше 9 продавец уходит в минус. Именно поэтому размер позиции и ограничение риска важнее «частоты побед».'
        };
      }
    },

    /* 5.2 — распад времени */
    decay: {
      title: 'Распад временной стоимости',
      controls: [
        { id: 'd', label: 'Дней до экспирации', min: 0, max: 90, step: 1, value: 45, unit: ' дн.' }
      ],
      render: function (s) {
        var pts = [];
        for (var d = 0; d <= 90; d++) {
          var g = OCMath.bs(100, 100, Math.max(d, 0.01) / 365, 0.05, 0.3, 'C');
          pts.push({ x: d, y: g.price });
        }
        var cur = null;
        pts.forEach(function (p) { if (p.x === s.d) cur = p.y; });
        if (cur == null) cur = OCMath.bs(100, 100, Math.max(s.d, 0.01) / 365, 0.05, 0.3, 'C').price;
        var tomorrow = OCMath.bs(100, 100, Math.max(s.d - 1, 0.01) / 365, 0.05, 0.3, 'C').price;
        return {
          chart: { points: pts, cursorX: s.d, cursorY: cur, x0: 0, x1: 90, y0: 0, xfmt: function (v) { return num(v, 0); } },
          html: '<div class="w-line"><span>Цена колла ATM</span><b>' + num(cur, 2) + '</b></div>' +
            '<div class="w-line"><span>Потеря за следующий день (тета)</span><b style="color:var(--bad)">' + sgn(tomorrow - cur, 2) + '</b></div>',
          note: 'Кривая не прямая: чем ближе экспирация, тем быстрее тает временная стоимость. Поэтому покупка «за неделю до» — самая дорогая по времени.'
        };
      }
    },

    /* 7.1 — издержки */
    costs: {
      title: 'Сколько остаётся после издержек',
      controls: [
        { id: 'g', label: 'Прибыль стратегии до издержек', min: 0, max: 30, step: 0.5, value: 10, unit: '%', dec: 1 },
        { id: 'sp', label: 'Спред (в одну сторону)', min: 0, max: 3, step: 0.05, value: 0.4, unit: '%', dec: 2 },
        { id: 'cm', label: 'Комиссия (в одну сторону)', min: 0, max: 2, step: 0.05, value: 0.2, unit: '%', dec: 2 },
        { id: 'tx', label: 'Налог от прибыли (условно)', min: 0, max: 40, step: 1, value: 13, unit: '%' }
      ],
      render: function (s) {
        var net = s.g - s.sp * 2 - s.cm * 2 - s.g * s.tx / 100;
        return {
          html: '<div class="w-line"><span>Прибыль до издержек</span><b>+' + num(s.g, 1) + '%</b></div>' +
            '<div class="w-line"><span>Спред, вход и выход</span><b style="color:var(--bad)">−' + num(s.sp * 2, 2) + '%</b></div>' +
            '<div class="w-line"><span>Комиссии, вход и выход</span><b style="color:var(--bad)">−' + num(s.cm * 2, 2) + '%</b></div>' +
            '<div class="w-line"><span>Налог</span><b style="color:var(--bad)">−' + num(s.g * s.tx / 100, 2) + '%</b></div>' +
            '<div class="w-line"><span>Остаётся</span><b style="color:' + (net >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + sgn(net, 2) + '%</b></div>',
          note: 'Ставка налога здесь условная и не является консультацией: сверяйтесь с правилами своей юрисдикции. Смысл в том, что издержки входят в матожидание.'
        };
      }
    },

    /* 7.2 — ликвидность */
    liquidity: {
      title: 'Сколько стоит спред',
      controls: [
        { id: 'bid', label: 'Bid — по этой цене купят у вас', min: 0.1, max: 5, step: 0.05, value: 1.0, dec: 2 },
        { id: 'ask', label: 'Ask — по этой цене продадут вам', min: 0.1, max: 6, step: 0.05, value: 1.4, dec: 2 }
      ],
      render: function (s) {
        var bid = Math.min(s.bid, s.ask), ask = Math.max(s.bid, s.ask);
        var spread = ask - bid, p = ask > 0 ? spread / ask * 100 : 0;
        return {
          html: '<div class="w-line"><span>Спред</span><b>' + num(spread, 2) + '</b></div>' +
            '<div class="w-line"><span>Спред от цены</span><b style="color:' + (p > 10 ? 'var(--bad)' : 'var(--ok)') + '">' + pct(p, 1) + '</b></div>' +
            '<div class="w-line"><span>Мгновенный убыток: купили по ask, продали по bid</span><b style="color:var(--bad)">−' + pct(p, 1) + '</b></div>',
          note: p > 10 ? 'Спред больше 10% — красный флаг: рынок должен пройти этот барьер, прежде чем вы начнёте зарабатывать.' : 'Спред в пределах 5–10% — рабочий. Всё равно считайте его в матожидании и ставьте лимитные ордера.'
        };
      }
    },

    /* 8.1 — MOEX */
    moex: {
      title: 'Пункты премии, контракты и залог',
      controls: [
        { id: 'pts', label: 'Премия, пунктов', min: 1, max: 2000, step: 1, value: 500 },
        { id: 'pv', label: 'Стоимость пункта, ₽', min: 0.1, max: 100, step: 0.1, value: 1, dec: 1 },
        { id: 'q', label: 'Контрактов', min: 1, max: 100, step: 1, value: 1 },
        { id: 'go', label: 'Гарантийное обеспечение', min: 0, max: 50, step: 1, value: 15, unit: '%' },
        { id: 'f', label: 'Цена фьючерса', min: 1000, max: 100000, step: 100, value: 30000 }
      ],
      render: function (s) {
        var prem = s.pts * s.pv * s.q;
        var goOne = s.f * s.go / 100;
        var goAll = goOne * s.q;
        return {
          html: '<div class="w-line"><span>Стоимость премии</span><b>' + num(prem, 0) + ' ₽</b></div>' +
            '<div class="w-line"><span>ГО на один контракт</span><b>' + num(goOne, 0) + ' ₽</b></div>' +
            '<div class="w-line"><span>ГО на всю позицию</span><b>' + num(goAll, 0) + ' ₽</b></div>' +
            '<div class="w-line"><span>Во сколько раз ГО больше премии</span><b>' + (prem > 0 ? num(goAll / prem, 1) + '×' : '—') + '</b></div>',
          note: 'Условный пример: на MOEX стоимость пункта и модель ГО берутся из спецификации конкретного контракта. Считайте размер позиции от ГО, а не от премии.'
        };
      }
    },

    /* 8.2 — funding */
    funding: {
      title: 'Стоимость удержания перпетуала',
      controls: [
        { id: 'n', label: 'Номинал позиции', min: 1000, max: 100000, step: 500, value: 60000 },
        { id: 'r', label: 'Funding за 8 часов', min: 0, max: 0.1, step: 0.001, value: 0.01, unit: '%', dec: 3 },
        { id: 'd', label: 'Дней удержания', min: 1, max: 365, step: 1, value: 30, unit: ' дн.' }
      ],
      render: function (s) {
        var per8 = s.n * s.r / 100;
        var perDay = per8 * 3;
        var total = perDay * s.d;
        return {
          html: '<div class="w-line"><span>За период funding (8 ч)</span><b>' + num(per8, 2) + '</b></div>' +
            '<div class="w-line"><span>За сутки (3 выплаты)</span><b>' + num(perDay, 2) + '</b></div>' +
            '<div class="w-line"><span>За ' + num(s.d, 0) + ' дней</span><b>' + num(total, 2) + '</b></div>',
          note: 'Funding может быть и в вашу пользу, и против. Для долгого замка смотрите историю ставки, а не только текущее значение.'
        };
      }
    }
  };

  function labWidget(host) {
    var def = LABS[host.getAttribute('data-kind')];
    if (!def) return;
    host.innerHTML = '';
    var title = el('div', 'widget-title'); title.textContent = def.title; host.appendChild(title);
    var controls = el('div', 'w-controls'); host.appendChild(controls);
    var chartBox = el('div', 'w-chart'); host.appendChild(chartBox);
    var out = el('div', 'w-out'); host.appendChild(out);
    var note = el('div', 'w-note'); host.appendChild(note);

    var state = {};
    def.controls.forEach(function (c) { state[c.id] = c.value; });

    def.controls.forEach(function (c) {
      var row = el('div', 'w-row');
      var lab = el('label');
      var span = el('span'); span.textContent = c.label;
      lab.appendChild(span);
      if (c.type === 'select') {
        var sel = el('select');
        c.options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
        sel.value = c.value;
        sel.addEventListener('change', function () { state[c.id] = sel.value; update(); });
        row.appendChild(lab); row.appendChild(sel);
      } else {
        var b = el('b'); b.textContent = controlLabel(c, c.value); lab.appendChild(b);
        var inp = el('input'); inp.type = 'range'; inp.min = c.min; inp.max = c.max; inp.step = c.step; inp.value = c.value;
        inp.addEventListener('input', function () {
          state[c.id] = parseFloat(inp.value);
          b.textContent = controlLabel(c, state[c.id]);
          update();
        });
        row.appendChild(lab); row.appendChild(inp);
      }
      controls.appendChild(row);
    });

    function update() {
      var r = def.render(state);
      out.innerHTML = r.html;
      chartBox.innerHTML = '';
      if (r.chart) chartBox.appendChild(lineChart(r.chart));
      note.textContent = r.note || '';
    }
    update();
  }

  /* ============================================================
     Сценарии-табы
     ============================================================ */
  function tabsWidget(host) {
    var tabs = [].slice.call(host.children).filter(function (c) { return c.classList && c.classList.contains('tab'); });
    if (!tabs.length) return;
    host.classList.add('tabs');
    var btns = el('div', 'tab-btns');
    host.insertBefore(btns, host.firstChild);
    function activate(i) {
      tabs.forEach(function (t, j) { t.classList.toggle('active', i === j); });
      [].forEach.call(btns.children, function (b, j) { b.classList.toggle('active', i === j); });
    }
    tabs.forEach(function (t, i) {
      t.classList.add('tab-panel');
      var b = el('button', 'tab-btn'); b.type = 'button'; b.textContent = t.getAttribute('data-title') || ('Вариант ' + (i + 1));
      b.addEventListener('click', function () { activate(i); });
      btns.appendChild(b);
    });
    activate(0);
  }

  /* ============================================================
     «Живые» калькуляторы: пересчёт при движении ползунка
     ============================================================ */
  function enhanceCalcs() {
    [].forEach.call(document.querySelectorAll('.calc'), function (calc) {
      var btn = calc.querySelector('button.btn') || calc.querySelector('button[type="button"]');
      if (!btn) return;
      [].forEach.call(calc.querySelectorAll('input, select'), function (inp) {
        inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', function () { btn.click(); });
      });
      try { btn.click(); } catch (e) {}
    });
  }

  /* ============================================================
     Запуск
     ============================================================ */
  function init() {
    [].forEach.call(document.querySelectorAll('[data-widget="payoff"]'), payoffWidget);
    [].forEach.call(document.querySelectorAll('[data-widget="lab"]'), labWidget);
    [].forEach.call(document.querySelectorAll('[data-tabs]'), tabsWidget);
    enhanceCalcs();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.OCW = { presets: P, labs: LABS };
})();
