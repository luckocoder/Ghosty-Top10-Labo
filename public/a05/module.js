/* A05 Injection - challenge definitions.
   SQL is SIMULATED on the server by a tiny evaluator (no database).
   The XSS challenge runs ONLY inside a sandboxed iframe (no allow-same-origin). */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;
  var COMMENTS_KEY = 'ghosty_a05_comments';

  // Side panel: the parametrized-query fix
  document.getElementById('extra-top').appendChild(
    el('aside', { class: 'callout side-panel', 'aria-labelledby': 'fix-side' }, [
      el('h2', { id: 'fix-side', text: 'Solisyon: rekèt paramètrize' }),
      el('p', { text: 'Pa janm konkatène done itilizatè nan yon rekèt SQL. Voye rekèt la ak done yo separeman:' }),
      G.codeBlock("// VULNERABLE (string concatenation)\nconst q = \"SELECT * FROM users WHERE name = '\" + u + \"' AND pass = '\" + p + \"'\";\n\n// FIXED (parametrized query, placeholders ?)\nconst stmt = db.prepare('SELECT * FROM users WHERE name = ? AND pass_hash = ?');\nconst row = await stmt.bind(u, await hashPassword(p)).first();"),
      el('p', { class: 'small muted', text: 'Egzanp sa a se sèlman pou montre lide a. Labo a pa gen okenn vrè baz done.' })
    ])
  );

  function getComments() {
    try {
      var c = JSON.parse(localStorage.getItem(COMMENTS_KEY) || '[]');
      return Array.isArray(c) ? c : [];
    } catch (e) {
      return [];
    }
  }

  function buildDoc(comments) {
    var items = comments.length
      // VULN-A05-c3: comments are inserted as raw HTML, with no escaping (runs only inside the sandboxed iframe).
      ? comments.map(function (c) { return '<li>' + c + '</li>'; }).join('')
      : '<li><em>Poko gen kòmantè.</em></li>';
    return '<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:sans-serif;padding:8px;color:#222}li{margin-bottom:6px}</style>' +
      '<script>window.alert=function(){parent.postMessage({type:"ghosty-xss"},"*");};<\/script>' +
      '</head><body><h4>Kòmantè yo</h4><ul>' + items + '</ul></body></html>';
  }

  G.renderModule({
    code: 'A05',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Sèvè a konstwi rekèt la ak gillemet: name = \'...\' AND pass = \'...\'. Ki sa k ap pase si ou mete yon gillemet nan chan an?',
          "Eseye non itilizatè: ' OR '1'='1' --  (ak nenpòt modpas). Gade rekèt la ki afiche anba a.\nOswa: admin' --"
        ],
        render: function (area) {
          var u = G.field('Non itilizatè', { name: 'username' });
          var p = G.field('Modpas', { name: 'password', type: 'password' });
          var q = el('pre', { class: 'out', 'aria-live': 'polite', text: 'Rekèt SQL la ap parèt isit la.' });
          var box = G.out();
          var form = el('form', {}, [u.wrap, p.wrap, el('button', { type: 'submit', class: 'btn', text: 'Konekte' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            G.post('/api/a05/login', { username: u.input.value, password: p.input.value }).then(function (res) {
              q.textContent = res.data && res.data.query ? res.data.query : 'Pa gen rekèt.';
              G.showJson(box, res);
            });
          });
          area.appendChild(form);
          area.appendChild(el('p', { class: 'small muted', text: 'Rekèt ki konstwi a:' }));
          area.appendChild(q);
          area.appendChild(box);
        },
        fix: {
          vuln: "const q = \"SELECT * FROM users WHERE name = '\" + u + \"' AND pass = '\" + p + \"'\";",
          fixed: "const row = await db.prepare('SELECT * FROM users WHERE name = ? AND pass_hash = ?')\n  .bind(u, await hashPassword(p)).first();",
          text: 'Rekèt paramètrize separe kòd SQL la ak done yo, kidonk done yo pa janm ka vin kòmand.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Rechèch la sipoze montre sèlman pwodwi ki piblike (published = 1). Gade rekèt la ki afiche.',
          "Eseye: ' OR 1=1 --   nan chan rechèch la. Gade ranje ki pa t ap dwe parèt."
        ],
        render: function (area) {
          var s = G.field('Rechèch pwodwi', { name: 'q', type: 'search', placeholder: 'egz: kafe' });
          var q = el('pre', { class: 'out', 'aria-live': 'polite', text: 'Rekèt SQL la ap parèt isit la.' });
          var box = G.out();
          var form = el('form', {}, [s.wrap, el('button', { type: 'submit', class: 'btn', text: 'Chèche' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            G.api('/api/a05/search?q=' + encodeURIComponent(s.input.value)).then(function (res) {
              q.textContent = res.data && res.data.query ? res.data.query : 'Pa gen rekèt.';
              G.showJson(box, res);
            });
          });
          area.appendChild(form);
          area.appendChild(q);
          area.appendChild(box);
        },
        fix: {
          vuln: "const sql = \"SELECT name, price FROM products WHERE published = 1 AND name LIKE '%\" + q + \"%'\";",
          fixed: "const rows = await db.prepare('SELECT name, price FROM products WHERE published = 1 AND name LIKE ?')\n  .bind('%' + q + '%').all();",
          text: 'Mete tèm rechèch la kòm paramèt: li tretè kòm tèks senp, pa kòm pati nan kòmand SQL la.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Kòmantè yo parèt nan paj la kòm HTML brit, san yo pa eskape. Ki tag HTML ki ka egzekite JavaScript?',
          'Eseye yon kòmantè tankou: <img src=x onerror=alert(1)>   (alert la voye yon siyal bay paj prensipal la).'
        ],
        render: function (area) {
          var iframe = el('iframe', { class: 'iframe-box', sandbox: 'allow-scripts allow-modals', title: 'Bwat kòmantè (iframe sandbox)' });
          var box = G.out();
          var done = false;

          function paint() {
            iframe.srcdoc = buildDoc(getComments());
          }

          window.addEventListener('message', function (ev) {
            if (ev.source !== iframe.contentWindow) return;
            if (!ev.data || ev.data.type !== 'ghosty-xss') return;
            if (done) return;
            done = true;
            G.post('/api/a05/xss-complete', { event: 'ghosty-xss' }).then(function (res) {
              G.showJson(box, res);
              done = false;
            });
          });

          var c = G.field('Kòmantè ou', { tag: 'textarea', name: 'comment', placeholder: 'Ekri yon kòmantè...' });
          var form = el('form', {}, [c.wrap, el('div', { class: 'btn-row' }, [
            el('button', { type: 'submit', class: 'btn', text: 'Poste kòmantè' }),
            G.button('Efase kòmantè yo', function () {
              localStorage.removeItem(COMMENTS_KEY);
              paint();
            }, 'secondary')
          ])]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            var text = c.input.value.trim().slice(0, 500);
            if (!text) return;
            var list = getComments();
            list.push(text);
            localStorage.setItem(COMMENTS_KEY, JSON.stringify(list.slice(-20)));
            c.input.value = '';
            paint();
          });

          area.appendChild(el('p', { class: 'small muted sandbox-note', text: 'Kòmantè yo sove nan navigatè pa ou sèlman, epi yo parèt nan yon iframe sandbox izole (sandbox="allow-scripts allow-modals"). Kòd la pa ka manyen cookie ni stockage labo a.' }));
          area.appendChild(form);
          area.appendChild(iframe);
          area.appendChild(box);
          paint();
        },
        fix: {
          vuln: "li.innerHTML = comment; // raw HTML",
          fixed: "li.textContent = comment; // escaped as text\n// + Content-Security-Policy: default-src 'self'; script-src 'self'",
          text: 'Eskape done itilizatè a lè w afiche l (textContent) epi ajoute yon Content-Security-Policy.'
        }
      }
    ]
  });
})();
