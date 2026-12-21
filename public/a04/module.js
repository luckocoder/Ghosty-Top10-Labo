/* A04 Cryptographic Failures - challenge definitions. All values are fake. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  // VULN-A04-c2: the "secret" travels in a Base64 token (encoding, not encryption).
  var TOKEN = 'eyJ1c2VyIjoiZGVtbyIsInJvbGUiOiJzdHVkZW50Iiwibm90ZSI6IkdIT1NUWXthMDQtYzItYzcxZH0ifQ==';
  var explanation = null;

  G.renderModule({
    code: 'A04',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Yon modpas an klè li dirèkteman. Yon hash MD5 se 32 karaktè eksadesimal. Yon hash bcrypt kòmanse ak $2b$ ak yon kantite "round".',
          'MD5 san sèl = hash fèb. bcrypt (ak sèl entegre) = hash solid. Klase 6 itilizatè yo.'
        ],
        render: function (area) {
          var users = [
            ['alice', 'sunshine123'],
            ['bob', '0d3b7f9c2e1a4856b7c0d9e3f1a2b4c6'],
            ['carol', '$2b$12$Q3labonlyfakesalt00001FAKEhashvalueLABONLY0123456789a'],
            ['dave', 'Welcome2024!'],
            ['erin', '7a1e5c3b9d2f4068a1b3c5d7e9f02468'],
            ['frank', '$2b$12$Zk9labonlyfakesalt0002FAKEhashvalueLABONLY9876543210b']
          ];
          var selects = {};
          var tbody = el('tbody');
          users.forEach(function (u) {
            var id = 'cls-' + u[0];
            var sel = el('select', { id: id, 'aria-label': 'Klasifikasyon pou ' + u[0] }, [
              el('option', { value: '', text: 'Chwazi...' }),
              el('option', { value: 'plaintext', text: 'Klè (plaintext)' }),
              el('option', { value: 'weak', text: 'Hash fèb (MD5 san sèl)' }),
              el('option', { value: 'strong', text: 'Hash solid (bcrypt)' })
            ]);
            selects[u[0]] = sel;
            tbody.appendChild(el('tr', {}, [el('td', { text: u[0] }), el('td', {}, [el('code', { text: u[1] })]), el('td', {}, [sel])]));
          });
          area.appendChild(el('div', { class: 'table-wrap' }, [
            el('table', {}, [
              el('thead', {}, [el('tr', {}, [el('th', { text: 'Itilizatè' }), el('th', { text: 'Modpas estoke' }), el('th', { text: 'Klasifikasyon' })])]),
              tbody
            ])
          ]));
          var box = G.out();
          area.appendChild(G.button('Verifye klasifikasyon an', function () {
            var answers = {};
            Object.keys(selects).forEach(function (k) { answers[k] = selects[k].value; });
            G.post('/api/a04/check', { challenge: 'c1', answers: answers }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "// VULN: plaintext or unsalted MD5\nstoredPassword = password;\nstoredHash = md5(password);",
          fixed: "// slow, salted hash (PBKDF2 here; bcrypt/Argon2 where available)\nconst salt = crypto.getRandomValues(new Uint8Array(16));\nconst key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);\nconst hash = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, key, 256);",
          text: 'Estoke modpas yo ak yon fonksyon dousman ak sèl inik pou chak itilizatè, pa an klè, pa MD5.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Base64 se yon fason pou ekri done an tèks. Li pa gen okenn kle. Nenpòt moun ka dekode l.',
          'Nan konsòl navigatè a ekri: atob("...token an...") epi li JSON ki soti a. Chèche chan "note" la.'
        ],
        beforeVerify: function () {
          if (!explanation || explanation.value.trim().length < 20) {
            return 'Ekri omwen yon fraz (20 karaktè oswa plis) ki eksplike poukisa Base64 pa chifreman.';
          }
          return null;
        },
        render: function (area) {
          area.appendChild(el('p', { text: 'Men yon token yon aplikasyon te bay:' }));
          area.appendChild(el('div', { class: 'cookie-box', text: TOKEN }));
          area.appendChild(el('p', { class: 'small muted', text: 'Dekode l ak zouti pa ou (konsòl navigatè a, egzanp). Kòd la nan chan "note" la.' }));
          var f = G.field('Poukisa Base64 pa chifreman? (omwen 20 karaktè)', { tag: 'textarea', name: 'why' });
          explanation = f.input;
          area.appendChild(f.wrap);
        },
        fix: {
          vuln: "// VULN: encoding is not encryption\nconst token = btoa(JSON.stringify({ user, note: secret }));",
          fixed: "// keep secrets server-side; sign tokens (HMAC/JWT) and encrypt if the content is private\nconst sig = await hmacHex(env.LAB_SECRET, payload);\nconst token = payload + '.' + sig; // no secret inside the payload",
          text: 'Base64 se yon kodaj san kle; pou kache yon done sèvi ak vrè chifreman (AES-GCM) epi pa mete sekrè nan token.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Gade kolòn hash la: èske gen de ranje ki parèy?',
          'Sa vle di de itilizatè sa yo gen menm modpas, paske pa gen sel pou chanje rezilta a. Antre de non yo.'
        ],
        render: function (area) {
          var rows = [
            ['henri', '2f7b52aacaa13b1e3c0f6a9d84e1b7c5'],
            ['ivana', '91ac3d0e7b564f28a0d3c95be1f47820'],
            ['jules', '4e8c1a7d3f9b20565d0a8b1c3e7f9a24'],
            ['karine', '2f7b52aacaa13b1e3c0f6a9d84e1b7c5']
          ];
          area.appendChild(el('div', { class: 'table-wrap' }, [
            el('table', {}, [
              el('thead', {}, [el('tr', {}, [el('th', { text: 'Itilizatè' }), el('th', { text: 'MD5 (san sèl)' })])]),
              el('tbody', {}, rows.map(function (r) { return el('tr', {}, [el('td', { text: r[0] }), el('td', {}, [el('code', { text: r[1] })])]); }))
            ])
          ]));
          var a = G.field('Premye non itilizatè', { name: 'u1' });
          var b = G.field('Dezyèm non itilizatè', { name: 'u2' });
          var box = G.out();
          area.appendChild(el('div', { class: 'field-row two' }, [a.wrap, b.wrap]));
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a04/check', { challenge: 'c3', users: [a.input.value.trim().toLowerCase(), b.input.value.trim().toLowerCase()] }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "const hash = md5(password); // same password -> same hash",
          fixed: "const salt = crypto.getRandomValues(new Uint8Array(16)); // unique per user\nconst hash = await pbkdf2(password, salt); // same password -> different hash",
          text: 'Yon sèl inik pou chak itilizatè fè menm modpas la bay hash diferan, sa ki anpeche konparezon ak tablo pre-kalkile.'
        }
      }
    ]
  });
})();
