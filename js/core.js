/* Shared code: reads the Google Sheet, keeps progress on the phone, and draws the small bits every page uses.
   No libraries. Text from the sheet is always put on the page as plain text, never as HTML. */
(function () {
  'use strict';

  var CFG = window.GYM_CONFIG || { sheetUrls: {} };
  var DEF = window.GYM_DEFAULTS;
  var CACHE_KEY = 'gym.sheet.v1';
  var PROGRESS_KEY = 'gym.progress.v1';

  /* ---------- small helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') n.className = attrs[k];
        else if (k === 'text') n.textContent = attrs[k];
        else n.setAttribute(k, attrs[k]);
      });
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  /* Only these kinds of links are ever used from the sheet. */
  function safeUrl(u, kind) {
    u = String(u || '').trim();
    if (!u) return '';
    if (kind === 'image' && /^img\/[A-Za-z0-9._\-\/]+$/.test(u)) return u;
    var a;
    try { a = new URL(u); } catch (e) { return ''; }
    if (a.protocol !== 'https:') return '';
    if (kind === 'whatsapp') {
      return /(^|\.)(whatsapp\.com|wa\.me)$/i.test(a.hostname) ? a.href : '';
    }
    return a.href;
  }

  function toInt(v, fallback) {
    var n = parseInt(String(v).trim(), 10);
    return isFinite(n) ? n : fallback;
  }

  function localDate(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function dayNumber(dateStr) {
    var p = String(dateStr).split('-');
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000);
  }

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false, i, c;
    text = String(text).replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = ''; rows.push(row); row = [];
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function toObjects(rows, mustHave) {
    if (!rows.length) return null;
    var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
    for (var i = 0; i < mustHave.length; i++) if (head.indexOf(mustHave[i]) < 0) return null;
    var out = [];
    for (var r = 1; r < rows.length; r++) {
      var o = {}, any = false;
      for (var c = 0; c < head.length; c++) {
        var v = rows[r][c] === undefined ? '' : String(rows[r][c]).trim();
        o[head[c]] = v;
        if (v) any = true;
      }
      if (any) out.push(o);
    }
    return out;
  }

  var TABS = {
    settings: ['key', 'value'],
    levels: ['level_id', 'name', 'status'],
    exercises: ['level_id', 'exercise_id', 'name'],
    dietPlans: ['plan_id', 'plan_name', 'status'],
    dietMeals: ['plan_id', 'meal', 'item']
  };

  function fetchText(url, ms) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
    return fetch(url, { signal: ctl ? ctl.signal : undefined, cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { clearTimeout(timer); return t; }, function (e) { clearTimeout(timer); throw e; });
  }

  function fetchTab(name) {
    var url = safeUrl((CFG.sheetUrls || {})[name]);
    if (!url) return Promise.resolve(null);
    function once() {
      return fetchText(url, 7000).then(function (t) { return toObjects(parseCSV(t), TABS[name]); });
    }
    /* one retry, then give up quietly and use what we already have */
    return once().catch(function () { return once(); }).catch(function () { return null; });
  }

  function settingsFromRows(rows) {
    var s = {};
    rows.forEach(function (r) { if (r.key) s[r.key] = r.value; });
    return s;
  }

  function readCache() {
    try { var c = JSON.parse(localStorage.getItem(CACHE_KEY)); return c && typeof c === 'object' && !Array.isArray(c) ? c : {}; } catch (e) { return {}; }
  }
  function writeCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj)); } catch (e) { /* storage may be off */ }
  }

  /* Saved copies can be damaged or from an older version, so anything of the wrong shape is ignored. */
  function rowsOr(v, fallback) {
    return Array.isArray(v) && v.every(function (r) { return r && typeof r === 'object' && !Array.isArray(r); }) ? v : fallback;
  }
  function build(parts) {
    parts = parts && typeof parts === 'object' ? parts : {};
    var st = parts.settings && typeof parts.settings === 'object' && !Array.isArray(parts.settings) ? parts.settings : {};
    return {
      settings: Object.assign({}, DEF.settings, st),
      levels: rowsOr(parts.levels, DEF.levels),
      exercises: rowsOr(parts.exercises, DEF.exercises),
      dietPlans: rowsOr(parts.dietPlans, DEF.dietPlans),
      dietMeals: rowsOr(parts.dietMeals, DEF.dietMeals)
    };
  }

  /* Draws at once from the last good copy (or the built-in content), then refreshes from the sheet. */
  function loadData(render) {
    var cached = readCache();
    var shown = JSON.stringify(build(cached));
    render(build(cached));
    var names = Object.keys(TABS);
    Promise.all(names.map(fetchTab)).then(function (res) {
      var changed = false, next = Object.assign({}, cached);
      names.forEach(function (n, i) {
        if (res[i]) {
          next[n] = n === 'settings' ? settingsFromRows(res[i]) : res[i];
          changed = true;
        }
      });
      if (!changed) return;
      writeCache(next);
      var after = build(next);
      if (JSON.stringify(after) !== shown) render(after);
    });
  }

  /* ---------- progress kept on this phone ---------- */
  var memory = null;
  function emptyState() { return { v: 1, sessions: {}, streak: { count: 0, last: '', best: 0 } }; }
  function readState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(PROGRESS_KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || !s.sessions) s = memory || emptyState();
    if (!s.streak) s.streak = { count: 0, last: '', best: 0 };
    return s;
  }
  function saveState(s) {
    memory = s;
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(s)); } catch (e) { /* private mode: keep in memory only */ }
  }

  var Store = {
    sessionKey: function (level, day, date) { return (date || localDate()) + '|' + level + '|' + day; },
    getSession: function (key) {
      var s = readState().sessions[key];
      return s ? { done: (s.done || []).slice(), completed: !!s.completed } : { done: [], completed: false };
    },
    setSession: function (key, session) {
      var s = readState();
      if (!session.done.length && !session.completed) delete s.sessions[key];
      else s.sessions[key] = { done: session.done, completed: session.completed };
      saveState(s);
    },
    xp: function (settings) {
      var per = toInt(settings.xp_per_exercise, 10), bonus = toInt(settings.xp_session_bonus, 50);
      var s = readState(), total = 0;
      Object.keys(s.sessions).forEach(function (k) {
        var x = s.sessions[k];
        total += (x.done || []).length * per + (x.completed ? bonus : 0);
      });
      return total;
    },
    sessionXp: function (settings, session) {
      return session.done.length * toInt(settings.xp_per_exercise, 10) + (session.completed ? toInt(settings.xp_session_bonus, 50) : 0);
    },
    /* A finished session on a new day adds one to the streak. Missing up to `grace` days is forgiven. */
    completeToday: function (settings) {
      var s = readState(), today = localDate(), st = s.streak, grace = Math.max(0, toInt(settings.streak_grace_days, 1));
      if (st.last === today) return st.count;
      var gap = st.last ? dayNumber(today) - dayNumber(st.last) : 999;
      st.count = gap <= 1 + grace ? st.count + 1 : 1;
      st.last = today;
      st.best = Math.max(st.best || 0, st.count);
      saveState(s);
      return st.count;
    },
    streak: function (settings) {
      var st = readState().streak, grace = Math.max(0, toInt(settings.streak_grace_days, 1));
      if (!st.last) return 0;
      return dayNumber(localDate()) - dayNumber(st.last) <= 1 + grace ? st.count : 0;
    },
    clear: function () {
      memory = null;
      try { localStorage.removeItem(PROGRESS_KEY); } catch (e) { /* ignore */ }
    }
  };

  /* ---------- shared page bits ---------- */
  function setText(sel, value) {
    var n = $(sel);
    if (!n) return;
    n.textContent = value || '';
    n.hidden = !value;
  }

  function updateChips(settings) {
    var a = $('#chip-streak'), b = $('#chip-xp');
    if (a) a.textContent = String(Store.streak(settings));
    if (b) b.textContent = String(Store.xp(settings));
  }

  function setWhatsApp(settings) {
    var url = safeUrl(settings.whatsapp_url, 'whatsapp');
    $$('[data-whatsapp]').forEach(function (a) {
      if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.hidden = false; }
      else a.hidden = true;
    });
  }

  function setFooter(settings) {
    setText('[data-disclaimer]', settings.disclaimer);
    setText('[data-made-by]', settings.made_by ? 'Made by ' + settings.made_by : '');
  }

  /* ---------- visitor counter (GoatCounter), only if switched on in config.js ---------- */
  function startCounter() {
    var endpoint = safeUrl(CFG.goatcounter);
    if (!endpoint) return;
    window.goatcounter = { endpoint: endpoint };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', endpoint);
    document.head.appendChild(s);
  }
  function track(name, title) {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count({ path: name, title: title || name, event: true });
      }
    } catch (e) { /* counting must never break the page */ }
  }

  startCounter();

  window.Gym = {
    $: $, $$: $$, el: el, safeUrl: safeUrl, toInt: toInt, localDate: localDate,
    loadData: loadData, Store: Store, setText: setText, updateChips: updateChips,
    setWhatsApp: setWhatsApp, setFooter: setFooter, track: track,
    parseCSV: parseCSV, toObjects: toObjects
  };
})();
