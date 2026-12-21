/* A01 Broken Access Control - challenge definitions (UI only; the logic lives in functions/api/a01/*). */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;
  var SESSION_KEY = 'ghosty_a01_user';

  function getUser() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  // Reads the user id from the (unsigned, readable) cookie ghosty_a01.
  function cookieUserId() {
    var m = document.cookie.match(/(?:^|;\s*)ghosty_a01=([^;]+)/);
    if (!m) return null;
    try {
      return atob(decodeURIComponent(m[1]));
    } catch (e) {
      return null;
    }
  }

  document.getElementById('extra-top').appendChild(
    el('section', { class: 'callout', 'aria-labelledby': 'demo-title' }, [
      el('h2', { id: 'demo-title', text: 'Kont demo yo' }),
      el('p', {}, ['Non itilizatè: ', el('code', { text: 'demo' }), ' / modpas: ', el('code', { text: 'demo123' })]),
      el('p', { class: 'small muted', text: 'Itilizatè ki egziste nan labo a: id 1 (admin), id 105 (demo), id 106 (marie). Se kont demo a sèlman ki gen idantifyan piblik.' })
    ])
  );

  G.renderModule({
    code: 'A01',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Gade nan kòmansman paj la: kont demo a gen yon non itilizatè ak yon modpas ki afiche.',
          'Antre demo nan chan non itilizatè a ak demo123 nan chan modpas la, epi klike "Konekte".'
        ],
        render: function (area) {
          var u = G.field('Non itilizatè', { name: 'username', autocomplete: 'username' });
          var p = G.field('Modpas', { name: 'password', type: 'password', autocomplete: 'current-password' });
          var box = G.out();
          var form = el('form', {}, [u.wrap, p.wrap, el('button', { type: 'submit', class: 'btn', text: 'Konekte' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            G.post('/api/a01/login', { username: u.input.value, password: p.input.value }).then(function (res) {
              G.showJson(box, res);
              if (res.data && res.data.ok) {
                sessionStorage.setItem(SESSION_KEY, JSON.stringify(res.data.user));
                // Successful logins ARE logged (see A09). Failed logins are NOT logged.
                window.ghostyLog({ module: 'A01', type: 'login_success', msg: 'login ok user=' + res.data.user.name });
              }
            });
          });
          area.appendChild(form);
          area.appendChild(box);
        },
        fix: {
          vuln: "// session cookie = base64 of the user id (forgeable)\nSet-Cookie: ghosty_a01=" + 'MTA1' + "; Path=/",
          fixed: "// random, unguessable id + HttpOnly flags\nconst sid = crypto.randomUUID();\nSet-Cookie: sid=<sid>; Path=/; HttpOnly; Secure; SameSite=Lax",
          text: 'Yon sesyon dwe gen yon valè o aza ki pa ka devine (oswa siyen), ak flag HttpOnly, Secure ak SameSite.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Gade URL demann lan: /api/a01/profile?id=105. Ki sa k ap pase si ou chanje nimewo a?',
          'Konekte nan c1 anvan, epi ouvri /api/a01/profile?id=106 nan yon lòt onglè navigatè a (cookie a ap voye otomatikman). Gade chan notes la.'
        ],
        render: function (area) {
          var box = G.out();
          var info = el('p', { class: 'small muted' });
          function myId() {
            var user = getUser();
            return (user && user.id) || cookieUserId() || '105';
          }
          info.textContent = 'Demann pwofil ou a se: GET /api/a01/profile?id=' + myId();
          area.appendChild(el('p', { text: 'Pwofil ou a chaje ak yon demann ki gen yon id. Konekte nan defi 1 anvan.' }));
          area.appendChild(info);
          area.appendChild(G.button('Chaje pwofil mwen', function () {
            G.api('/api/a01/profile?id=' + encodeURIComponent(myId())).then(function (res) {
              G.showJson(box, res);
            });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "const user = users[url.searchParams.get('id')];\nreturn json(user); // VULN: id is never compared to the session",
          fixed: "const session = await getSession(request);\nconst id = url.searchParams.get('id');\nif (id !== session.userId && session.role !== 'admin') {\n  return json({ error: 'Forbidden' }, 403);\n}",
          text: 'Toujou konpare idantifyan resous la ak itilizatè sesyon an sou sèvè a anvan w retounen done yo.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Lyen Admin lan kache nan meni an paske wòl ou pa admin. Men èske sèvè a tcheke wòl la tou?',
          'Pandan w konekte, ouvri /api/a01/admin/users dirèkteman nan navigatè a.'
        ],
        render: function (area) {
          var menu = el('nav', { 'aria-label': 'Meni labo a', class: 'btn-row' });
          function paintMenu() {
            menu.textContent = '';
            var user = getUser();
            menu.appendChild(el('span', { class: 'btn secondary', text: 'Pwofil mwen' }));
            // VULN-A01-c3: the Admin link is only hidden in the UI; the server does not check the role.
            if (user && user.role === 'admin') {
              menu.appendChild(el('a', { class: 'btn secondary', href: '/api/a01/admin/users', text: 'Admin' }));
            }
          }
          paintMenu();
          var who = el('p', { class: 'small muted' });
          var user = getUser();
          who.textContent = user ? 'Ou konekte kòm ' + user.name + ' (wòl: ' + user.role + '). Lyen Admin lan pa parèt pou ou.' : 'Ou poko konekte. Fè defi 1 anvan.';
          area.appendChild(el('p', { text: 'Sa a se meni aplikasyon an. Gade: pa gen okenn lyen Admin.' }));
          area.appendChild(menu);
          area.appendChild(who);
        },
        fix: {
          vuln: "// only checks that a session exists\nif (!session) return json({ error: 'Unauthorized' }, 401);\nreturn json({ users });",
          fixed: "if (!session) return json({ error: 'Unauthorized' }, 401);\nif (session.role !== 'admin') return json({ error: 'Forbidden' }, 403);\nreturn json({ users });",
          text: 'Kache yon bouton se pa sekirite: sèvè a dwe tcheke wòl itilizatè a pou chak demann admin.'
        }
      }
    ]
  });
})();
