/* A03 Software Supply Chain Failures - challenge definitions.
   Everything is simulated: no script or package is loaded from the network. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  function radioList(name, items) {
    var node = el('div', { role: 'radiogroup', 'aria-label': name });
    var inputs = [];
    items.forEach(function (it, i) {
      var id = name + '-' + i;
      var input = el('input', { type: 'radio', name: name, id: id, value: it.value });
      inputs.push(input);
      node.appendChild(el('label', { class: 'check-item', for: id }, [input, el('span', { text: it.label })]));
    });
    return {
      node: node,
      value: function () {
        var c = inputs.filter(function (i) { return i.checked; })[0];
        return c ? c.value : '';
      }
    };
  }

  G.renderModule({
    code: 'A03',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Pou chak pakè, konpare vèsyon ki enstale a ak kolòn "Afekte" nan tablo avi yo.',
          'Yon pakè vilnerab si vèsyon enstale a ENFERYÈ ak vèsyon ki korije a (egzanp: 0.9.4 < 1.0.0). Gen 3 pakè vilnerab.'
        ],
        render: function (area) {
          area.appendChild(el('p', { text: 'Sa a se yon package.json fo:' }));
          area.appendChild(G.codeBlock('{\n  "name": "ghosty-demo-app",\n  "dependencies": {\n    "pixelrender-lab": "1.2.0",\n    "zipwrap-lab": "3.1.0",\n    "authkit-lab": "0.9.4",\n    "datefmt-lab": "2.3.1",\n    "logtail-lab": "4.0.2"\n  }\n}'));
          var rows = [
            ['LAB-2025-001', 'pixelrender-lab', '< 1.5.0', '1.5.0', 'Depasman memwa (fo)'],
            ['LAB-2025-002', 'zipwrap-lab', '< 3.0.0', '3.0.0', 'Chemen fichye ki pa verifye (fo)'],
            ['LAB-2025-003', 'authkit-lab', '< 1.0.0', '1.0.0', 'Token ki previzib (fo)'],
            ['LAB-2025-004', 'datefmt-lab', '>= 3.0.0 < 3.2.0', '3.2.0', 'Erè fòma dat (fo)'],
            ['LAB-2025-005', 'logtail-lab', '< 4.0.3', '4.0.3', 'Enjeksyon nan logs (fo)']
          ];
          area.appendChild(el('div', { class: 'table-wrap' }, [
            el('table', {}, [
              el('thead', {}, [el('tr', {}, ['ID', 'Pakè', 'Afekte', 'Korije nan', 'Rezime'].map(function (h) { return el('th', { text: h }); }))]),
              el('tbody', {}, rows.map(function (r) {
                return el('tr', {}, r.map(function (c, i) { return el('td', {}, [i < 4 ? el('code', { text: c }) : c]); }));
              }))
            ])
          ]));
          var list = G.checklist('Pakè vilnerab', [
            { value: 'pixelrender-lab', label: 'pixelrender-lab 1.2.0' },
            { value: 'zipwrap-lab', label: 'zipwrap-lab 3.1.0' },
            { value: 'authkit-lab', label: 'authkit-lab 0.9.4' },
            { value: 'datefmt-lab', label: 'datefmt-lab 2.3.1' },
            { value: 'logtail-lab', label: 'logtail-lab 4.0.2' }
          ]);
          var box = G.out();
          area.appendChild(el('p', { text: 'Koche pakè ki vilnerab yo:' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a03/check', { challenge: 'c1', answer: list.values() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: '"authkit-lab": "0.9.4"   // advisory LAB-2025-003 ignored',
          fixed: '"authkit-lab": "^1.0.0"  // patched\n# CI: npm audit --audit-level=high\n# enable Dependabot / Renovate, commit the lockfile',
          text: 'Fè odit dependans yo otomatikman, mete yo ajou, epi konsève yon lockfile.'
        }
      },
      {
        id: 'c2',
        hints: [
          'SRI vle di Subresource Integrity: yon atribi integrity sou tag <script> la.',
          'Gen 3 liy script. Sèlman youn gen atribi integrity. Seleksyone lòt yo (2 liy) epi klike "Verifye".'
        ],
        render: function (area) {
          var lines = [
            '<script src="https://cdn.example-lab.test/lib/ui-kit.js" integrity="sha384-FAKEHASH-lab-only" crossorigin="anonymous"></script>',
            '<script src="https://cdn.example-lab.test/lib/analytics.js"></script>',
            '<script src="https://cdn.example-lab.test/lib/chat-widget.js"></script>'
          ];
          var selected = {};
          area.appendChild(el('p', { text: 'Sa a se yon <head> fo (anyen pa chaje vre). Klike sou liy ki manke SRI yo:' }));
          area.appendChild(G.codeBlock('<head>\n  <meta charset="utf-8" />\n  <title>Paj egzanp</title>'));
          lines.forEach(function (text, i) {
            var n = String(i + 1);
            var b = el('button', { type: 'button', class: 'line-pick', 'aria-pressed': 'false', 'aria-label': 'Liy ' + n + ': ' + text });
            b.textContent = n + '  ' + text;
            b.addEventListener('click', function () {
              selected[n] = !selected[n];
              b.setAttribute('aria-pressed', String(!!selected[n]));
            });
            area.appendChild(b);
          });
          area.appendChild(G.codeBlock('</head>'));
          var box = G.out();
          area.appendChild(G.button('Verifye', function () {
            var picked = Object.keys(selected).filter(function (k) { return selected[k]; });
            G.post('/api/a03/check', { challenge: 'c2', answer: picked }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: '<script src="https://cdn.example-lab.test/lib/analytics.js"></script>',
          fixed: '<script src="https://cdn.example-lab.test/lib/analytics.js"\n        integrity="sha384-<hash>" crossorigin="anonymous"></script>\n<!-- or self-host the file and pin its version -->',
          text: 'Yon atribi integrity fè navigatè a refize script la si kontni l chanje.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Gade byen non yo, lèt pa lèt. Yon atakan kapab enskri yon pakè ak yon non prèske idantik.',
          'Konpare "lodash" ak "lodahs": ki youn ki gen yon lèt echanje?'
        ],
        render: function (area) {
          area.appendChild(G.codeBlock('"dependencies": {\n  "lodash": "^4.17.21",\n  "lodahs": "^1.0.2",\n  "express": "^4.18.2",\n  "axios": "^1.6.0",\n  "chalk": "^5.3.0"\n}'));
          var list = radioList('dep', [
            { value: 'lodash', label: 'lodash' },
            { value: 'lodahs', label: 'lodahs' },
            { value: 'express', label: 'express' },
            { value: 'axios', label: 'axios' },
            { value: 'chalk', label: 'chalk' }
          ]);
          var box = G.out();
          area.appendChild(el('p', { text: 'Ki pakè ki sispèk?' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a03/check', { challenge: 'c3', answer: list.value() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: '"lodahs": "^1.0.2"   // typo: unknown package from a stranger',
          fixed: '"lodash": "^4.17.21"  // verified name, publisher and download history\n# review every new dependency; use a lockfile and a private registry/allowlist',
          text: 'Verifye non egzak pakè a, otè a ak istwa li anvan w enstale l; yon lis pèmisyon ede anpil.'
        }
      }
    ]
  });
})();
