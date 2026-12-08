/* Home page: fills the name, notice, quote, WhatsApp button and support card from the sheet. */
(function () {
  'use strict';
  var G = window.Gym;

  function showQr(settings) {
    var card = G.$('#support');
    var url = G.safeUrl(settings.upi_qr_image, 'image');
    var wanted = String(settings.show_support || 'yes').toLowerCase() !== 'no';
    if (!url || !wanted) { card.hidden = true; return; }
    var img = new Image();
    img.alt = 'UPI QR code for supporting this site';
    img.onload = function () {
      var box = G.$('#qr-box');
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(img);
      card.hidden = false;
    };
    img.onerror = function () { card.hidden = true; };
    img.src = url;
  }

  G.loadData(function (d) {
    var s = d.settings;
    G.setText('#brand-name', s.gym_name);
    G.setText('#brand-college', s.college_name ? s.college_name + ', men only, free' : '');
    G.setText('#notice', s.notice);
    G.$('#q1').textContent = s.quote_line1;
    G.$('#q2').textContent = s.quote_line2;
    G.setText('#quote-sub', s.quote_sub);
    G.setText('#support-title', s.support_title);
    G.setText('#support-text', s.support_text);
    G.setText('#support-note', s.support_note);
    G.setText('#support-foot', s.support_footer);
    G.setWhatsApp(s);
    G.setFooter(s);
    G.updateChips(s);
    if (s.gym_name) document.title = s.gym_name + ' | free college gym';
    showQr(s);
  });
})();
