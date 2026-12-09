/* BMI page: type the numbers or tap + and -. The gauge is a 270 degree dial from 15 to 40. */
(function () {
  'use strict';
  var G = window.Gym, $ = G.$, el = G.el;
  var NS = 'http://www.w3.org/2000/svg';

  /* Indian cut-offs: 23 and 25 (2009 consensus), with the higher classes from the WHO steps.
     Check these against the latest Indian guideline before launch. */
  var BANDS = [
    { lo: 15, hi: 18.5, name: 'Underweight', range: 'Under 18.5', note: 'Below 18.5 is underweight. Eat enough protein and train three days a week to build up slowly.' },
    { lo: 18.5, hi: 23, name: 'Healthy range', range: '18.5 to 22.9', note: '18.5 to 22.9 is the healthy range for Indian adults. Keep training to stay here.' },
    { lo: 23, hi: 25, name: 'Overweight', range: '23 to 24.9', note: '23 to 24.9 is overweight for Indian adults. A workout plan and small diet changes can bring it down.' },
    { lo: 25, hi: 30, name: 'Obese', range: '25 to 29.9', note: '25 and above is obese for Indian adults. Start with the Beginner plan and walk every day.' },
    { lo: 30, hi: 35, name: 'Very obese', range: '30 to 34.9', note: '30 and above is well into the obese range. Train steadily and talk to a doctor before big changes.' },
    { lo: 35, hi: 40, name: 'Severely obese', range: '35 and up', note: '35 and above carries a higher health risk. Please see a doctor, and use the plan as a gentle start.' }
  ];
  var LIMITS = { h: [100, 250, 172], w: [20, 300, 62], a: [15, 70, 20] };
  var cx = 150, cy = 150, r = 100, gap = 2;

  function clamp(v) { return Math.max(15, Math.min(40, v)); }
  function ang(v) { return 135 + 270 * (clamp(v) - 15) / 25; }
  function pt(a, rad) { return [cx + rad * Math.cos(a * Math.PI / 180), cy + rad * Math.sin(a * Math.PI / 180)]; }
  function sv(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  var hIn = $('#h'), wIn = $('#w');
  var segs = [], legend = [], dot;

  /* build the dial once */
  (function build() {
    var gSegs = $('#g-segs'), gTicks = $('#g-ticks');
    BANDS.forEach(function (b) {
      var a1 = ang(b.lo) + gap / 2, a2 = ang(b.hi) - gap / 2, p1 = pt(a1, r), p2 = pt(a2, r);
      var p = sv('path', {
        d: 'M ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + ((a2 - a1) > 180 ? 1 : 0) + ' 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2),
        fill: 'none', 'stroke-width': '22', stroke: '#3A3D42'
      });
      gSegs.appendChild(p); segs.push(p);
    });
    [15, 18.5, 23, 25, 30, 35, 40].forEach(function (v) {
      var p = pt(ang(v), r + 24);
      var t = sv('text', { x: p[0].toFixed(1), y: (p[1] + 4).toFixed(1), 'text-anchor': 'middle', fill: '#A8ABB0', 'font-size': '11', 'font-weight': '600', 'font-family': 'Hind, system-ui, sans-serif' });
      t.textContent = String(v);
      gTicks.appendChild(t);
    });
    dot = $('#g-dot');
    BANDS.forEach(function (b) {
      var i = document.createElement('i'), row = document.createElement('div'), tx = document.createElement('span');
      tx.textContent = b.name + ', ' + b.range;
      row.appendChild(i); row.appendChild(tx);
      $('#legend').appendChild(row);
      legend.push({ row: row, dot: i });
    });
  })();

  function valid(raw, key) {
    var n = parseFloat(raw), lim = LIMITS[key];
    return isFinite(n) && n >= lim[0] && n <= lim[1] ? n : null;
  }

  function render() {
    var h = valid(hIn.value, 'h'), w = valid(wIn.value, 'w');
    hIn.setAttribute('aria-invalid', hIn.value !== '' && h === null ? 'true' : 'false');
    wIn.setAttribute('aria-invalid', wIn.value !== '' && w === null ? 'true' : 'false');
    var bmi = h !== null && w !== null ? w / ((h / 100) * (h / 100)) : null;
    var active = -1;
    if (bmi !== null) {
      active = BANDS.length - 1;
      for (var i = 0; i < BANDS.length - 1; i++) if (bmi < BANDS[i].hi) { active = i; break; }
    }
    segs.forEach(function (p, i) { p.setAttribute('stroke', i === active ? '#E01E37' : '#3A3D42'); });
    legend.forEach(function (l, i) {
      l.dot.style.background = i === active ? '#E01E37' : '#4A4D52';
      l.row.style.color = i === active ? '#FFFFFF' : '#A8ABB0';
      l.row.style.fontWeight = i === active ? '700' : '500';
    });
    if (bmi !== null) {
      var p = pt(ang(bmi), r);
      dot.setAttribute('cx', p[0].toFixed(2)); dot.setAttribute('cy', p[1].toFixed(2)); dot.setAttribute('r', '9');
    } else dot.setAttribute('r', '0');
    $('#bmi-num').textContent = bmi !== null ? bmi.toFixed(1) : '--';
    $('#bmi-cat').textContent = bmi !== null ? BANDS[active].name : 'Enter both numbers';
    $('#bmi-note').textContent = bmi !== null ? BANDS[active].note : 'Height should be 100 to 250 cm and weight 20 to 300 kg.';
    $('#gauge').setAttribute('aria-label', bmi !== null ? 'BMI ' + bmi.toFixed(1) + ', ' + BANDS[active].name : 'BMI gauge, waiting for numbers');
    calcCalories();
  }

  function clean(input) {
    var v = input.value.replace(/[^0-9.]/g, '');
    var firstDot = v.indexOf('.');
    if (firstDot >= 0) v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, '');
    input.value = v.slice(0, 6);
  }
  function step(input, key, d) {
    var lim = LIMITS[key], cur = parseFloat(input.value);
    var base = isFinite(cur) ? cur : lim[2];
    input.value = String(Math.max(lim[0], Math.min(lim[1], Math.round(base + d))));
    render();
  }

  hIn.addEventListener('input', function () { clean(hIn); render(); });
  wIn.addEventListener('input', function () { clean(wIn); render(); });
  $('#h-minus').addEventListener('click', function () { step(hIn, 'h', -1); });
  $('#h-plus').addEventListener('click', function () { step(hIn, 'h', 1); });
  $('#w-minus').addEventListener('click', function () { step(wIn, 'w', -1); });
  $('#w-plus').addEventListener('click', function () { step(wIn, 'w', 1); });

  /* ---------- daily calories ----------
     Worked out in the browser from the same height and weight. Nothing is sent anywhere or saved.
     Mifflin-St Jeor equation for men (this is a men's gym): 10 x kg + 6.25 x cm - 5 x age + 5,
     times an activity factor. It is an estimate, usually within about 10 percent. */
  var ACTS = [
    { name: 'Little exercise', sub: 'Mostly sitting and studying', f: 1.2 },
    { name: 'Light', sub: 'Gym 1 to 3 days a week', f: 1.375 },
    { name: 'Moderate', sub: 'Gym 3 to 5 days a week', f: 1.55 },
    { name: 'Heavy', sub: 'Hard training 6 to 7 days a week', f: 1.725 }
  ];
  var ROWS = [
    { id: 'bmr', label: 'Your body burns at rest', sub: 'Just to stay alive, per day' },
    { id: 'keep', label: 'To stay the same weight', sub: 'With your activity, per day' },
    { id: 'lose', label: 'To lose weight slowly', sub: 'About half a kg a week' },
    { id: 'gain', label: 'To build muscle', sub: 'A small surplus, with training' }
  ];
  var actIdx = 1, ageIn = null, calMsg = null, calVal = {};

  function fmtKcal(n) { return (Math.round(n / 10) * 10).toLocaleString('en-IN'); }

  function stepperField(id, label, aria) {
    return el('div', { class: 'field' }, [
      el('label', { 'for': id, text: label }),
      el('div', { class: 'stepper' }, [
        el('button', { type: 'button', class: 'step-btn step-btn--minus', id: id + '-minus', 'aria-label': aria + ' down by 1', text: '-' }),
        el('input', { class: 'num-input', id: id, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: String(LIMITS.a[2]), 'aria-label': aria, 'aria-invalid': 'false' }),
        el('button', { type: 'button', class: 'step-btn step-btn--plus', id: id + '-plus', 'aria-label': aria + ' up by 1', text: '+' })
      ])
    ]);
  }

  (function buildCalories() {
    var anchor = $('.bmi-actions');
    if (!anchor || !anchor.parentNode) return;
    var sec = el('section', { class: 'cal', 'aria-labelledby': 'cal-title' });
    sec.hidden = true; /* shown once its small stylesheet has loaded, so it never flashes unstyled */
    var link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = 'css/calories.css?v=1';
    var reveal = function () { sec.hidden = false; };
    link.onload = reveal; link.onerror = reveal;
    document.head.appendChild(link);
    setTimeout(reveal, 1500);

    var acts = el('div', { class: 'act-list', role: 'group', 'aria-label': 'How active are you' });
    ACTS.forEach(function (a, i) {
      var b = el('button', { type: 'button', class: 'act', 'aria-pressed': i === actIdx ? 'true' : 'false' }, [
        el('b', { text: a.name }), el('span', { text: a.sub })
      ]);
      b.addEventListener('click', function () {
        actIdx = i;
        $('.act', sec) && G.$$('.act', sec).forEach(function (x, j) { x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        calcCalories();
      });
      acts.appendChild(b);
    });

    var card = el('div', { class: 'cal-card', 'aria-live': 'polite' });
    ROWS.forEach(function (r) {
      var v = el('span', { class: 'cal-num', text: '--' });
      calVal[r.id] = v;
      card.appendChild(el('div', { class: 'cal-row cal-row--' + r.id }, [
        el('div', { class: 'cal-label' }, [el('b', { text: r.label }), el('span', { text: r.sub })]),
        el('div', { class: 'cal-val' }, [v, el('small', { text: 'kcal' })])
      ]));
    });
    calMsg = el('p', { class: 'cal-msg', id: 'cal-msg' });

    sec.appendChild(el('h2', { id: 'cal-title', text: 'Daily calories' }));
    sec.appendChild(el('p', { class: 'cal-sub', text: 'Uses your height and weight above, plus your age and how active you are.' }));
    sec.appendChild(el('div', { class: 'bmi-inputs' }, [stepperField('age', 'Age in years', 'Age in years')]));
    sec.appendChild(acts);
    sec.appendChild(card);
    sec.appendChild(calMsg);
    sec.appendChild(el('p', { class: 'fine cal-fine', text: 'An estimate for men, using the Mifflin-St Jeor formula. Real needs vary by about 10 percent, so check your weight every two or three weeks and adjust. If you have a health condition, ask a doctor first.' }));
    anchor.parentNode.insertBefore(sec, anchor);

    ageIn = $('#age');
    ageIn.addEventListener('input', function () { clean(ageIn); calcCalories(); });
    $('#age-minus').addEventListener('click', function () { step(ageIn, 'a', -1); });
    $('#age-plus').addEventListener('click', function () { step(ageIn, 'a', 1); });
  })();

  function calcCalories() {
    if (!ageIn) return;
    var h = valid(hIn.value, 'h'), w = valid(wIn.value, 'w'), a = valid(ageIn.value, 'a');
    ageIn.setAttribute('aria-invalid', ageIn.value !== '' && a === null ? 'true' : 'false');
    if (h === null || w === null || a === null) {
      Object.keys(calVal).forEach(function (k) { calVal[k].textContent = '--'; });
      calMsg.textContent = 'Enter height, weight and an age from 15 to 70 to see your calories.';
      return;
    }
    var bmr = 10 * w + 6.25 * h - 5 * a + 5;
    var keep = bmr * ACTS[actIdx].f;
    /* never suggest eating under 1500 to lose weight, and never above maintenance */
    var lose = Math.min(keep, Math.max(keep - 500, 1500));
    calVal.bmr.textContent = fmtKcal(bmr);
    calVal.keep.textContent = fmtKcal(keep);
    calVal.lose.textContent = fmtKcal(lose);
    calVal.gain.textContent = fmtKcal(keep + 300);
    calMsg.textContent = '';
  }

  render();
  G.loadData(function (d) { G.setFooter(d.settings); G.updateChips(d.settings); });
})();
