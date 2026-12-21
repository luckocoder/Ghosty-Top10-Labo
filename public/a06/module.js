/* A06 Insecure Design - challenge definitions (shop, coupons, password reset). */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  var PRODUCTS = [
    { sku: 'kafe-ghosty', name: 'Kafe Ghosty', price: 5 },
    { sku: 'mug-ghosty', name: 'Mug Ghosty', price: 12 },
    { sku: 'steker-ghosty', name: 'Stikè Ghosty', price: 2.5 }
  ];

  // Editable raw request body: simulates tampering with the request (no DevTools needed on a phone).
  function requestEditor(box) {
    var f = G.field('Demann JSON ki pral voye a (ou ka modifye l)', { tag: 'textarea', name: 'raw' });
    var node = el('div', {}, [
      f.wrap,
      el('div', { class: 'btn-row' }, [
        G.button('Voye demann lan', function () {
          var body;
          try {
            body = JSON.parse(f.input.value);
          } catch (e) {
            box.textContent = 'JSON la pa valid: ' + e.message;
            return;
          }
          G.post('/api/a06/checkout', body).then(function (res) { G.showJson(box, res); });
        })
      ])
    ]);
    return { node: node, set: function (obj) { f.input.value = JSON.stringify(obj, null, 2); } };
  }

  G.renderModule({
    code: 'A06',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Kantite (qty) nan panye a se yon nonb ki soti nan kliyan an. Èske sèvè a tcheke l?',
          'Chanje qty a pou yon valè negatif (egzanp -1) nan demann JSON an, epi voye l. Total la dwe vin pi piti pase 1.'
        ],
        render: function (area) {
          var box = G.out();
          var inputs = {};
          var editor = requestEditor(box);
          function sync() {
            var items = PRODUCTS.map(function (p) { return { sku: p.sku, qty: Number(inputs[p.sku].value) }; })
              .filter(function (i) { return i.qty !== 0; });
            editor.set({ items: items, coupons: [] });
          }
          PRODUCTS.forEach(function (p) {
            var f = G.field(p.name + ' (' + p.price.toFixed(2) + ' HTG fo) - kantite', { type: 'number', min: '0', value: p.sku === 'mug-ghosty' ? '1' : '0', inputmode: 'numeric' });
            f.input.addEventListener('input', sync);
            inputs[p.sku] = f.input;
            area.appendChild(f.wrap);
          });
          area.appendChild(editor.node);
          area.appendChild(box);
          sync();
        },
        fix: {
          vuln: "total += CATALOG[sku].price * qty; // qty can be negative or 0",
          fixed: "if (!Number.isInteger(qty) || qty < 1 || qty > 10) {\n  return json({ error: 'Invalid quantity' }, 400);\n}\ntotal += CATALOG[sku].price * qty;",
          text: 'Valide tout done kliyan an sou sèvè a (kantite antye ant 1 ak yon maksimòm) epi rekalkile total la la.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Kopon BYEVENI10 bay 10% rabè. Kliyan an voye lis kopon yo bay sèvè a. Èske sèvè a verifye si yon kopon repete?',
          'Nan demann JSON an, mete "BYEVENI10" 3 fwa (oswa plis) nan lis coupons lan epi voye l.'
        ],
        render: function (area) {
          var box = G.out();
          var editor = requestEditor(box);
          var applied = [];
          var list = el('p', { class: 'small', 'aria-live': 'polite' });
          function sync() {
            list.textContent = 'Kopon aplike: ' + (applied.length ? applied.join(', ') : 'pa gen');
            editor.set({ items: [{ sku: 'mug-ghosty', qty: 1 }], coupons: applied });
          }
          var c = G.field('Kòd kopon (egzanp: BYEVENI10)', { name: 'coupon' });
          area.appendChild(el('p', { text: 'Panye: 1 x Mug Ghosty. Kopon an dwe sèvi yon sèl fwa.' }));
          area.appendChild(c.wrap);
          area.appendChild(G.button('Aplike kopon', function () {
            var code = c.input.value.trim().toUpperCase();
            if (!code) return;
            if (applied.indexOf(code) !== -1) {
              list.textContent = 'Interface a refize: kopon sa a deja aplike.';
              return;
            }
            applied.push(code);
            sync();
          }));
          area.appendChild(list);
          area.appendChild(editor.node);
          area.appendChild(box);
          sync();
        },
        fix: {
          vuln: "for (const code of coupons) {\n  if (code === 'BYEVENI10') total *= 0.9; // duplicates accepted\n}",
          fixed: "const unique = [...new Set(coupons)];\nif (unique.length !== coupons.length) return json({ error: 'Coupon already used' }, 400);\n// and record usage per order/customer on the server",
          text: 'Sèvè a dwe aplike chak kopon yon sèl fwa epi swiv itilizasyon li, li pa dwe fè konfyans lis kliyan an.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Pwosesis la mande yon sèl kesyon: koulè favori a. Konbyen koulè komen genyen?',
          'Pa gen limit tantativ. Eseye koulè komen yo youn apre lòt (ble, wouj, vèt...). Kont lan se marie.'
        ],
        render: function (area) {
          var attempts = 0;
          var counter = el('p', { class: 'small muted', 'aria-live': 'polite', text: 'Tantativ: 0 (pa gen limit)' });
          var a = G.field('Kesyon sekirite pou marie: Ki koulè favori ou?', { name: 'answer' });
          var box = G.out();
          var form = el('form', {}, [a.wrap, el('button', { type: 'submit', class: 'btn', text: 'Rekipere modpas la' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            attempts++;
            counter.textContent = 'Tantativ: ' + attempts + ' (pa gen limit)';
            G.post('/api/a06/reset', { user: 'marie', answer: a.input.value }).then(function (res) { G.showJson(box, res); });
          });
          area.appendChild(el('p', { text: 'Kont: marie. Ou bliye modpas ou.' }));
          area.appendChild(form);
          area.appendChild(counter);
          area.appendChild(box);
        },
        fix: {
          vuln: "// VULN: guessable question, unlimited attempts\nif (normalize(answer) === 'ble') return resetLink();",
          fixed: "// send a single-use, short-lived link to the verified email\nawait rateLimit(user, { max: 5, perHour: true });\nconst token = crypto.randomUUID(); // expires in 15 min",
          text: 'Pa itilize kesyon ki fasil pou devine; voye yon lyen inik ak limit tantativ epi ajoute MFA.'
        }
      }
    ]
  });
})();
