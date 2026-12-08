/* About page: names from the sheet, and a button to clear what is saved on this phone. */
(function () {
  'use strict';
  var G = window.Gym, $ = G.$;
  var cfg = window.GYM_CONFIG || {};

  G.$$('[data-if-counter]').forEach(function (n) { n.hidden = !cfg.goatcounter; });

  G.loadData(function (d) {
    var s = d.settings;
    G.setText('#about-gym', s.gym_name ? s.gym_name + (s.college_name ? ', ' + s.college_name : '') : (s.college_name || ''));
    G.setText('#about-by', s.made_by ? 'Built by ' + s.made_by + '.' : '');
    G.setWhatsApp(s);
    G.setFooter(s);
    G.updateChips(s);
    $('#clear-btn').onclick = function () {
      if (window.confirm('Clear your XP, streak and ticked exercises from this phone?')) {
        G.Store.clear();
        $('#clear-msg').textContent = 'Your saved progress has been cleared.';
        G.updateChips(s);
      }
    };
  });
})();
