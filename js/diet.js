/* Diet page: plans come from the sheet. A plan marked coming_soon, or with no meals, shows "Coming soon". */
(function () {
  'use strict';
  var G = window.Gym, el = G.el, $ = G.$;
  var D = null, current = null;

  function byOrder(a, b) { return G.toInt(a.order, 99) - G.toInt(b.order, 99); }
  function isCost(t) { return /^\s*(rs\.?|₹)?\s*\d/i.test(t); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function render() {
    var plans = D.dietPlans.slice().sort(byOrder);
    if (!plans.length) return;
    if (!current || !plans.some(function (p) { return p.plan_id === current; })) current = plans[0].plan_id;

    var tabs = $('#tabs');
    clear(tabs);
    plans.forEach(function (p, i) {
      var sel = p.plan_id === current;
      var b = el('button', {
        type: 'button', class: 'tab', role: 'tab', id: 'tab-' + p.plan_id,
        'aria-selected': sel ? 'true' : 'false', 'aria-controls': 'panel', tabindex: sel ? '0' : '-1', text: p.plan_name
      });
      b.addEventListener('click', function () { current = p.plan_id; render(); var n = document.getElementById('tab-' + current); if (n) n.focus(); });
      b.addEventListener('keydown', function (e) {
        var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (to === null) return;
        e.preventDefault();
        current = plans[(to + plans.length) % plans.length].plan_id;
        render();
        var n = document.getElementById('tab-' + current); if (n) n.focus();
      });
      tabs.appendChild(b);
    });

    var plan = plans.filter(function (p) { return p.plan_id === current; })[0];
    var meals = D.dietMeals.filter(function (m) { return m.plan_id === current; }).sort(byOrder);
    var panel = $('#panel');
    panel.setAttribute('aria-labelledby', 'tab-' + current);
    clear(panel);

    if (String(plan.status).toLowerCase() !== 'open' || !meals.length) {
      panel.appendChild(el('div', { class: 'empty-card' }, [
        el('h2', { text: 'Coming soon' }),
        el('p', { text: 'This plan is not ready yet. Join the WhatsApp group and you will hear when it goes live.' }),
        el('a', { class: 'btn-wa', 'data-whatsapp': '', href: '#', text: 'Join the gym WhatsApp group' })
      ]));
      G.setWhatsApp(D.settings);
      return;
    }

    panel.appendChild(el('div', { class: 'plan-head' }, [
      plan.title ? el('h2', { text: plan.title }) : null,
      plan.summary ? el('p', { text: plan.summary }) : null
    ]));

    var groups = [], idx = {};
    meals.forEach(function (m) {
      if (idx[m.meal] === undefined) { idx[m.meal] = groups.length; groups.push({ name: m.meal, items: [] }); }
      groups[idx[m.meal]].items.push(m);
    });
    var wrap = el('div', { class: 'meals' });
    groups.forEach(function (g) {
      var ul = el('ul', { class: 'meal-items' });
      g.items.forEach(function (m) {
        ul.appendChild(el('li', {}, [
          el('span', { text: m.item }),
          m.price ? el('b', { class: 'price' + (isCost(m.price) ? ' price--cost' : ''), text: m.price }) : null
        ]));
      });
      wrap.appendChild(el('div', { class: 'meal' }, [el('div', { class: 'meal-name', text: g.name }), ul]));
    });
    panel.appendChild(wrap);

    if (plan.tips) {
      panel.appendChild(el('div', { class: 'tips' }, [
        plan.tips_title ? el('h3', { text: plan.tips_title }) : null,
        el('p', { text: plan.tips })
      ]));
    }
    panel.appendChild(el('p', { class: 'fine', style: 'text-align:left', text: 'Sample plan. The gym can change the foods any time.' }));
  }

  G.loadData(function (d) {
    D = d;
    render();
    G.setWhatsApp(d.settings);
    G.setFooter(d.settings);
    G.updateChips(d.settings);
  });
})();
