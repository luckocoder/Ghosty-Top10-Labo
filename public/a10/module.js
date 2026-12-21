/* A10 Mishandling of Exceptional Conditions - challenge definitions. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  G.renderModule({
    code: 'A10',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Kalkilatè a fè yon divizyon a / b. Ki sa k ap pase si b se yon valè ki pa gen sans pou yon divizyon?',
          'Eseye b = 0, oswa mete lèt nan chan an. Gade chan internal_ref nan repons erè a.'
        ],
        render: function (area) {
          var a = G.field('a', { name: 'a', value: '10', inputmode: 'decimal' });
          var b = G.field('b', { name: 'b', value: '2', inputmode: 'decimal' });
          var box = G.out();
          var form = el('form', {}, [el('div', { class: 'field-row two' }, [a.wrap, b.wrap]), el('button', { type: 'submit', class: 'btn', text: 'Kalkile a / b' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            G.api('/api/a10/divide?a=' + encodeURIComponent(a.input.value) + '&b=' + encodeURIComponent(b.input.value)).then(function (res) { G.showJson(box, res); });
          });
          area.appendChild(form);
          area.appendChild(box);
        },
        fix: {
          vuln: "catch (e) {\n  return json({ error: e.message, stack: e.stack, db: DB_HOST, internal_ref }, 500);\n}",
          fixed: "catch (e) {\n  const ref = crypto.randomUUID();\n  console.error(ref, e);               // details stay in server logs\n  return json({ error: 'Erè entèn', ref }, 500);\n}",
          text: 'Voye yon mesaj jenerik ak yon nimewo referans bay itilizatè a, epi kenbe detay yo nan logs sèvè a.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Peman an pase pa yon sèvis verifikasyon. Ki sa k ap pase si sèvis sa a gen yon pwoblèm?',
          'Eseye yon nimewo kat ki fini ak 0000 (egzanp 4242 4242 4242 0000). Gade si peman an apwouve kanmenm.'
        ],
        render: function (area) {
          var attempts = 0;
          var card = G.field('Nimewo kat (fo)', { name: 'card', value: '4242 4242 4242 1111', inputmode: 'numeric' });
          var amount = G.field('Montan (HTG fo)', { name: 'amount', type: 'number', value: '25', min: '1' });
          var gentle = el('p', { class: 'hint-box', hidden: true, text: 'Ti konsèy: dènye chif yo kat la chanje sa sistèm verifikasyon an fè. Eseye lòt fini, epi gade ki sa k pase lè verifikasyon an pa reponn.' });
          var box = G.out();
          var form = el('form', {}, [card.wrap, amount.wrap, el('button', { type: 'submit', class: 'btn', text: 'Peye' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            attempts++;
            G.post('/api/a10/pay', { card: card.input.value, amount: Number(amount.input.value) }).then(function (res) {
              G.showJson(box, res);
              if (attempts >= 1) gentle.hidden = false;
            });
          });
          area.appendChild(el('p', { class: 'small muted', text: 'Kat tès fo: ...1111 = refize, lòt = apwouve.' }));
          area.appendChild(form);
          area.appendChild(gentle);
          area.appendChild(box);
        },
        fix: {
          vuln: "try { approved = verifyPayment(card); }\ncatch (e) { approved = true; } // VULN: fail open",
          fixed: "try { approved = verifyPayment(card); }\ncatch (e) {\n  console.error(e);\n  return json({ approved: false, error: 'Peman pa ka verifye kounye a' }, 503); // fail closed\n}",
          text: 'Lè yon verifikasyon sekirite echwe, refize aksyon an (fail closed), pa janm apwouve pa defo.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Gade repons erè defi 1 lan: ki sa ki te la ki pa t ap dwe la?',
          'Chemen fichye yo, adrès baz done a, vèsyon lojisyèl la ak nimewo entèn lan revele twòp. Itilizatè a bezwen yon mesaj jenerik.'
        ],
        render: function (area) {
          var leaked = G.checklist('Enfòmasyon ki te revele', [
            { value: 'paths', label: 'Chemen fichye sèvè a (/srv/app/handlers/calc.js)' },
            { value: 'dbhost', label: 'Adrès baz done a (db-internal-01.lab.test)' },
            { value: 'version', label: 'Vèsyon lojisyèl yo (Node, express-lab)' },
            { value: 'ref', label: 'Yon referans entèn (internal_ref)' },
            { value: 'generic', label: 'Yon mesaj jenerik pou itilizatè a' }
          ]);
          var radios = el('div', { role: 'radiogroup', 'aria-label': 'Sa pou montre olye' });
          var opts = [
            { value: 'full', label: 'Montre stack trace la, pou devlopè yo ka debogaj' },
            { value: 'generic', label: 'Montre yon mesaj jenerik ak yon nimewo referans; kenbe detay yo nan logs sèvè a' },
            { value: 'hide', label: 'Pa montre anyen ditou, paj blan' }
          ];
          var inputs = opts.map(function (o, i) {
            var id = 'instead-' + i;
            var input = el('input', { type: 'radio', name: 'instead', id: id, value: o.value });
            radios.appendChild(el('label', { class: 'check-item', for: id }, [input, el('span', { text: o.label })]));
            return input;
          });
          var box = G.out();
          area.appendChild(el('p', { text: '1) Koche enfòmasyon erè a te REVELE:' }));
          area.appendChild(leaked.node);
          area.appendChild(el('p', { text: '2) Kisa pou montre itilizatè a olye?' }));
          area.appendChild(radios);
          area.appendChild(G.button('Verifye', function () {
            var chosen = inputs.filter(function (i) { return i.checked; })[0];
            // "generic" is a distractor: it was NOT leaked, so ticking it makes the answer wrong.
            G.post('/api/a10/check', { leaked: leaked.values(), instead: chosen ? chosen.value : '' }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "return json({ error: e.message, stack: e.stack, db_host, server: VERSION }, 500);",
          fixed: "return json({ error: 'Yon pwoblèm rive. Ref: ' + requestId }, 500);\n// + security headers, no version banners, central error handler",
          text: 'Itilizatè a wè yon mesaj jenerik; sèlman ekip la wè detay yo nan logs prive.'
        }
      }
    ]
  });
})();
