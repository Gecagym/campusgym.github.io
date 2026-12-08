/* Workout session: tick exercises, earn XP, keep a forgiving streak, see "Session completed". */
(function () {
  'use strict';
  var G = window.Gym, el = G.el, $ = G.$, Store = G.Store;

  var params = new URLSearchParams(location.search);
  var levelId = params.get('level') || '';
  var wantedDay = params.get('day');
  var D = null, day = null, lastToggleId = '';

  function byOrder(a, b) { return G.toInt(a.order, 99) - G.toInt(b.order, 99); }

  function tickSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', '#FFFFFF');
    s.setAttribute('stroke-width', '3.6');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M4.5 12.5l5 5L19.5 7');
    s.appendChild(p);
    return s;
  }

  function dayList(exs) {
    var seen = {}, out = [];
    exs.forEach(function (e) {
      var n = G.toInt(e.day, 1);
      if (!seen[n]) { seen[n] = true; out.push({ n: n, title: e.day_title || ('Day ' + n) }); }
    });
    return out.sort(function (a, b) { return a.n - b.n; });
  }

  function showEmpty(msg) {
    $('#s-title').textContent = 'Not ready yet';
    $('#s-count').hidden = true;
    $('#s-sub').textContent = '';
    $('#day-tabs').hidden = true;
    $('#s-foot').hidden = true;
    var body = $('#s-body');
    while (body.firstChild) body.removeChild(body.firstChild);
    body.appendChild(el('div', { class: 'empty-card' }, [
      el('h2', { text: 'Coming soon' }),
      el('p', { text: msg }),
      el('a', { class: 'btn-red', href: 'levels.html', text: 'Back to levels' })
    ]));
  }

  function render() {
    var s = D.settings;
    var lv = D.levels.filter(function (l) { return l.level_id === levelId; })[0];
    var all = D.exercises.filter(function (e) { return e.level_id === levelId; });
    if (!lv || String(lv.status).toLowerCase() !== 'open' || !all.length) {
      showEmpty('This level has no exercises yet. Pick another level.');
      G.updateChips(s);
      return;
    }
    var days = dayList(all);
    if (day === null || !days.some(function (x) { return x.n === day; })) {
      var w = G.toInt(wantedDay, NaN);
      day = days.some(function (x) { return x.n === w; }) ? w : days[0].n;
      if (isNaN(w)) {
        var open = days.filter(function (x) { return !Store.getSession(Store.sessionKey(levelId, x.n)).completed; })[0];
        if (open) day = open.n;
      }
    }
    var dayInfo = days.filter(function (x) { return x.n === day; })[0];
    var exs = all.filter(function (e) { return G.toInt(e.day, 1) === day; }).sort(byOrder);
    var key = Store.sessionKey(levelId, day);
    var sess = Store.getSession(key);
    var doneCount = exs.filter(function (e) { return sess.done.indexOf(e.exercise_id) >= 0; }).length;

    document.title = lv.name + ', ' + dayInfo.title + ' | workout';
    $('#s-title').textContent = lv.name;
    $('#s-count').hidden = false;
    $('#s-count').textContent = doneCount + ' of ' + exs.length + ' done';
    $('#s-sub').textContent = dayInfo.title + '. Tap a circle when you finish.';
    $('#s-foot').hidden = false;

    var tabs = $('#day-tabs');
    while (tabs.firstChild) tabs.removeChild(tabs.firstChild);
    tabs.hidden = days.length < 2;
    days.forEach(function (x) {
      var b = el('button', { type: 'button', class: 'day-tab', 'aria-pressed': x.n === day ? 'true' : 'false', text: x.title });
      b.addEventListener('click', function () { day = x.n; render(); });
      tabs.appendChild(b);
    });

    var body = $('#s-body');
    while (body.firstChild) body.removeChild(body.firstChild);
    var list = el('ol', { class: 'stack-list' });
    exs.forEach(function (e, i) {
      var done = sess.done.indexOf(e.exercise_id) >= 0;
      var watch = G.safeUrl(e.video_url);
      var btn = el('button', {
        type: 'button', class: 'ex-toggle', id: 'tg-' + i,
        'aria-pressed': done ? 'true' : 'false',
        'aria-label': (done ? 'Mark not done: ' : 'Mark done: ') + e.name
      }, [tickSvg()]);
      btn.addEventListener('click', function () { toggle(e.exercise_id, exs, 'tg-' + i); });
      list.appendChild(el('li', { class: 'ex' + (done ? ' is-done' : '') }, [
        el('div', { class: 'ex-plate', text: String((i + 1) * 10), 'aria-hidden': 'true' }),
        el('div', { class: 'ex-text' }, [
          el('span', { class: 'ex-name', text: e.name }),
          e.sets_reps ? el('span', { class: 'ex-sets', text: e.sets_reps }) : null,
          watch ? el('a', { class: 'ex-watch', href: watch, target: '_blank', rel: 'noopener noreferrer', text: 'Watch how' }) : null
        ]),
        btn
      ]));
    });
    body.appendChild(el('div', { class: 'stack stack--session' }, [list]));

    G.setFooter(s);
    G.updateChips(s);
    if (lastToggleId) { var f = document.getElementById(lastToggleId); if (f) f.focus(); lastToggleId = ''; }
  }

  function toggle(exId, exs, btnId) {
    var s = D.settings, key = Store.sessionKey(levelId, day);
    var sess = Store.getSession(key), was = sess.completed;
    var at = sess.done.indexOf(exId);
    if (at >= 0) sess.done.splice(at, 1); else sess.done.push(exId);
    var all = exs.every(function (e) { return sess.done.indexOf(e.exercise_id) >= 0; });
    sess.completed = all;
    Store.setSession(key, sess);
    lastToggleId = btnId;
    var streak = null;
    if (all && !was) streak = Store.completeToday(s);
    render();
    if (all && !was) {
      G.track('session-completed', 'Session completed');
      showDone(sess, streak);
    }
  }

  function showDone(sess, streak) {
    var s = D.settings;
    var lv = D.levels.filter(function (l) { return l.level_id === levelId; })[0];
    $('#done-sub').textContent = lv.name + ', day ' + day;
    $('#done-xp').textContent = '+' + Store.sessionXp(s, sess);
    $('#done-streak').textContent = String(streak);
    var o = $('#done');
    o.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#done-btn').focus();
  }
  function closeDone() {
    $('#done').hidden = true;
    document.body.style.overflow = '';
    var f = document.getElementById('tg-0'); if (f) f.focus();
  }

  $('#done-btn').addEventListener('click', closeDone);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#done').hidden) closeDone(); });
  $('#reset').addEventListener('click', function () {
    Store.setSession(Store.sessionKey(levelId, day), { done: [], completed: false });
    render();
  });

  G.loadData(function (d) { D = d; render(); });
})();
