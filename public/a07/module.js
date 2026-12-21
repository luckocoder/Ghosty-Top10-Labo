/* A07 Authentication Failures - challenge definitions.
   Logging rules (see A09): successful logins ARE logged (the A07 event stores the plaintext
   password on purpose). Failed logins are NOT logged. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;
  var CANDIDATES = ['admin', 'demo', 'marie', 'pierre', 'jean', 'test', 'guest', 'root'];

  function login(username, password, challenge) {
    return G.post('/api/a07/login', { username: username, password: password, challenge: challenge }).then(function (res) {
      if (res.data && res.data.ok) {
        // VULN-A07-c3 / A09-c3: the success log line contains the plaintext password.
        window.ghostyLog({ module: 'A07', type: 'login_success', msg: 'login ok user=' + username + ' pass=' + password });
      }
      return res;
    });
  }

  function readCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
    return m ? m[1] : null;
  }

  document.getElementById('extra-top').appendChild(
    el('section', { class: 'callout' }, [
      el('h2', { text: 'Kont demo' }),
      el('p', {}, ['Non itilizatè: ', el('code', { text: 'demo' }), ' / modpas: ', el('code', { text: 'demo123' })])
    ])
  );

  G.renderModule({
    code: 'A07',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Eseye chak non nan lis la ak yon move modpas. Gade si mesaj erè a chanje.',
          'Yon mesaj di "Itilizatè a pa egziste" ak yon lòt di "Modpas la pa bon". Sa ki bay dezyèm mesaj la egziste. Gen 3.'
        ],
        render: function (area) {
          var u = G.field('Non itilizatè', { name: 'username', autocomplete: 'username' });
          var p = G.field('Modpas', { name: 'password', type: 'password', value: 'move-modpas' });
          var chips = el('div', { class: 'btn-row', role: 'group', 'aria-label': 'Non pou teste' });
          CANDIDATES.forEach(function (n) {
            chips.appendChild(G.button(n, function () { u.input.value = n; }, 'secondary'));
          });
          var box = G.out();
          var form = el('form', {}, [u.wrap, p.wrap, el('button', { type: 'submit', class: 'btn', text: 'Eseye konekte' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            login(u.input.value, p.input.value, 'c1').then(function (res) { G.showJson(box, res); });
          });
          area.appendChild(el('p', { text: 'Non ou ka teste (klike pou mete l nan chan an):' }));
          area.appendChild(chips);
          area.appendChild(form);
          area.appendChild(box);

          var found = G.field('Non ki egziste yo (separe yo ak vigil)', { name: 'found', placeholder: 'egz: nom1, nom2, nom3' });
          var box2 = G.out();
          area.appendChild(el('hr'));
          area.appendChild(found.wrap);
          area.appendChild(G.button('Verifye lis la', function () {
            var users = found.input.value.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
            G.post('/api/a07/check', { challenge: 'c1', users: users }).then(function (res) { G.showMsg(box2, res); });
          }));
          area.appendChild(box2);
        },
        fix: {
          vuln: "return known ? 'Modpas la pa bon' : 'Itilizatè a pa egziste'; // reveals which users exist",
          fixed: "return json({ error: 'Non itilizatè oswa modpas pa bon' }, 401); // same message and same timing",
          text: 'Itilize menm mesaj jenerik (ak menm tan repons) kèlkeswa sa ki pa bon.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Eseye konekte plizyè fwa ak yon move modpas. Gade nimewo "attempts" lan nan repons lan.',
          'Kontinye jiska 10 tantativ echwe. Sèvè a pa janm bloke ou: nan 10yèm lan ou jwenn kòd la.'
        ],
        render: function (area) {
          var u = G.field('Non itilizatè', { name: 'username', value: 'demo' });
          var p = G.field('Modpas', { name: 'password', type: 'password', value: 'move-modpas' });
          var count = el('p', { class: 'small muted', 'aria-live': 'polite', text: 'Tantativ echwe: 0' });
          var box = G.out();
          var form = el('form', {}, [u.wrap, p.wrap, el('button', { type: 'submit', class: 'btn', text: 'Eseye konekte' })]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            login(u.input.value, p.input.value, 'c2').then(function (res) {
              if (res.data && res.data.attempts) count.textContent = 'Tantativ echwe: ' + res.data.attempts;
              G.showJson(box, res);
            });
          });
          area.appendChild(el('p', { text: 'Klike "Eseye konekte" plizyè fwa (a lamen) epi obsève repons lan.' }));
          area.appendChild(form);
          area.appendChild(count);
          area.appendChild(box);
        },
        fix: {
          vuln: "// VULN: the counter only counts, nothing is ever blocked\ncount++;",
          fixed: "if (count >= 5) {\n  return json({ error: 'Too many attempts' }, 429, { 'Retry-After': '900' });\n}\n// + exponential backoff, CAPTCHA, alert, MFA",
          text: 'Limite tantativ yo (blokaj tanporè oswa delè ki ogmante) epi voye yon alèt lè gen twòp echèk.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Konekte ak demo / demo123, epi gade valè cookie ghosty_sid la. Èske ou ka li l? Èske li sanble ak yon bagay ou konnen?',
          'Dekode valè a ak atob(): se "user:demo:1001". Chèche tou flag yo (HttpOnly, SameSite) ak dire a (Max-Age = 1 an).'
        ],
        render: function (area) {
          var u = G.field('Non itilizatè', { name: 'username', value: 'demo' });
          var p = G.field('Modpas', { name: 'password', type: 'password', value: '' });
          var cookieBox = el('div', { class: 'cookie-box', 'aria-live': 'polite', text: 'Poko gen cookie. Konekte anvan.' });
          var form = el('form', {}, [u.wrap, p.wrap, el('button', { type: 'submit', class: 'btn', text: 'Konekte' })]);
          function paintCookie() {
            var v = readCookie('ghosty_sid');
            if (v) {
              cookieBox.textContent = 'Set-Cookie: ghosty_sid=' + v + '; Path=/; Max-Age=31536000';
            }
          }
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            login(u.input.value, p.input.value, 'c3').then(function (res) {
              if (res.data && res.data.ok) paintCookie();
              else cookieBox.textContent = (res.data && res.data.message) || 'Koneksyon echwe.';
            });
          });
          var list = G.checklist('Pwoblèm cookie sesyon an', [
            { value: 'predictable', label: 'Valè a previzib (Base64 ki gen non itilizatè a ak yon nimewo)' },
            { value: 'no_httponly', label: 'Pa gen flag HttpOnly (JavaScript ka li l)' },
            { value: 'no_samesite', label: 'Pa gen atribi SameSite' },
            { value: 'long_lifetime', label: 'Dire twò lontan (Max-Age = 1 an)' },
            { value: 'name_short', label: 'Non cookie a twò kout' },
            { value: 'aes', label: 'Valè a chifre ak AES' },
            { value: 'hmac', label: 'Valè a gen yon siyati HMAC' }
          ]);
          var box = G.out();
          area.appendChild(el('p', {}, ['Kont demo: ', el('code', { text: 'demo / demo123' })]));
          area.appendChild(form);
          area.appendChild(el('p', { class: 'small muted', text: 'Sa sèvè a voye pou cookie a (jan w ta wè l nan DevTools):' }));
          area.appendChild(cookieBox);
          area.appendChild(el('p', { text: 'Koche tout pwoblèm ou wè:' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a07/check', { challenge: 'c3', selected: list.values() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
          paintCookie();
        },
        fix: {
          vuln: "Set-Cookie: ghosty_sid=base64('user:demo:1001'); Path=/; Max-Age=31536000",
          fixed: "const sid = crypto.randomUUID() + crypto.randomUUID(); // random, stored/validated server-side\nSet-Cookie: __Host-sid=<sid>; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600",
          text: 'Sesyon an dwe gen yon id o aza, flag HttpOnly, Secure ak SameSite, epi yon dire kout.'
        }
      }
    ]
  });
})();
