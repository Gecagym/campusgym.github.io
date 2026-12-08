/* Levels page: one plate per level. A level with no exercises shows "Coming soon". */
(function () {
  'use strict';
  var G = window.Gym, el = G.el;

  function byOrder(a, b) { return G.toInt(a.order, 99) - G.toInt(b.order, 99); }

  G.loadData(function (d) {
    var list = G.$('#level-list');
    while (list.firstChild) list.removeChild(list.firstChild);

    d.levels.slice().sort(byOrder).forEach(function (lv) {
      var exs = d.exercises.filter(function (e) { return e.level_id === lv.level_id; });
      var ready = String(lv.status).toLowerCase() === 'open' && exs.length > 0;
      var li = el('li');

      if (ready) {
        var days = exs.map(function (e) { return G.toInt(e.day, 1); });
        var firstDay = Math.min.apply(null, days);
        var dayExs = exs.filter(function (e) { return G.toInt(e.day, 1) === firstDay; });
        var sess = G.Store.getSession(G.Store.sessionKey(lv.level_id, firstDay));
        var doneNow = dayExs.filter(function (e) { return sess.done.indexOf(e.exercise_id) >= 0; }).length;

        var a = el('a', { class: 'level level--open', href: 'session.html?level=' + encodeURIComponent(lv.level_id) }, [
          el('span', { class: 'pin-bar', 'aria-hidden': 'true' }),
          el('span', { class: 'pin-knob', 'aria-hidden': 'true' }),
          el('span', {}, [
            el('span', { class: 'level-name', text: lv.name }),
            lv.subtitle ? el('span', { class: 'level-sub', text: lv.subtitle, style: 'display:block' }) : null
          ]),
          el('span', { class: 'level-foot' }, [
            el('span', { class: 'chip-start', text: 'Start' }),
            el('span', { class: 'level-count', text: doneNow + ' of ' + dayExs.length + ' done today' })
          ])
        ]);
        li.appendChild(a);
      } else {
        li.appendChild(el('div', { class: 'level level--soon' }, [
          el('span', { class: 'level-name', text: lv.name }),
          el('span', { class: 'chip-soon', text: 'Coming soon' })
        ]));
      }
      list.appendChild(li);
    });

    G.setWhatsApp(d.settings);
    G.setFooter(d.settings);
    G.updateChips(d.settings);
  });
})();
