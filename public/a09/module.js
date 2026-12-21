/* A09 Security Logging & Alerting Failures - challenge definitions.
   Logs come from localStorage key ghosty_logs, written by modules A01 and A07 via ghostyLog().
   Design (intentional): successful logins ARE logged, failed logins are NOT, IDOR access is NOT,
   non-admin access to the admin endpoint is NOT, one login event logs a plaintext password,
   and no alert exists. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  var SAMPLE = [
    '2026-01-05T10:02:11.000Z [A01] INFO login ok user=demo',
    '2026-01-05T10:05:40.000Z [A07] INFO login ok user=demo pass=demo123'
  ];

  function countByModule() {
    var counts = { A01: 0, A07: 0 };
    G.getLogs().forEach(function (e) {
      if (counts[e.module] !== undefined) counts[e.module]++;
    });
    return counts;
  }

  // Returns real log lines, or a labeled sample when the visitor has none yet.
  function lines() {
    var real = G.getLogs().map(G.formatLog);
    return real.length ? { list: real, sample: false } : { list: SAMPLE, sample: true };
  }

  G.renderModule({
    code: 'A09',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Logs yo sove nan navigatè w. Ale nan modil A01 ak A07 epi konekte ak kont demo a (demo / demo123).',
          'Retounen isit la epi klike "Verifye". Ou bezwen omwen yon evènman A01 ak yon evènman A07.'
        ],
        render: function (area) {
          var summary = el('p', { 'aria-live': 'polite' });
          var box = G.out();
          function paint() {
            var c = countByModule();
            summary.textContent = 'Evènman nan logs ou yo: A01 = ' + c.A01 + ', A07 = ' + c.A07;
          }
          area.appendChild(el('p', {}, ['Ale fè aksyon nan ', el('a', { href: '/a01/', text: 'A01' }), ' ak ', el('a', { href: '/a07/', text: 'A07' }), ', epi retounen.']));
          area.appendChild(summary);
          area.appendChild(G.button('Verifye', function () {
            paint();
            G.post('/api/a09/check', { challenge: 'c1', counts: countByModule() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
          paint();
        },
        fix: {
          vuln: "// events are not recorded consistently\nreturn json({ ok: true });",
          fixed: "await audit({ type: 'login_success', user, ip, ts: Date.now() });\nreturn json({ ok: true });",
          text: 'Defini kisa pou anrejistre: koneksyon, echèk, chanjman dwa, aksè admin, epi fè sa nan yon fòma estriktire.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Gade lis logs la. Ki kalite evènman ki parèt? Ki kalite ki pa janm parèt (echèk, aksè lòt moun)?',
          'Echèk koneksyon, aksè pwofil yon lòt itilizatè, aksè non-admin sou endpoint admin ak alèt: pa gen okenn nan yo nan logs yo. Koche yo.'
        ],
        render: function (area) {
          var viewer = el('pre', { class: 'out', 'aria-label': 'Logs labo a', tabindex: '0' });
          var note = el('p', { class: 'small muted' });
          function paint() {
            var l = lines();
            viewer.textContent = l.list.join('\n');
            note.textContent = l.sample ? 'Ou poko gen logs reyèl: sa yo se egzanp. Fè aksyon nan A01 ak A07 pou wè pa ou yo.' : 'Sa yo se logs reyèl ou nan navigatè a.';
          }
          var list = G.checklist('Evènman ki manke', [
            { value: 'success_login', label: 'Koneksyon ki reyisi' },
            { value: 'failed_login', label: 'Koneksyon ki echwe' },
            { value: 'idor_access', label: "Aksè nan pwofil yon lòt itilizatè" },
            { value: 'admin_denied', label: 'Aksè yon non-admin sou endpoint admin' },
            { value: 'no_alert', label: 'Yon alèt apre plizyè echèk koneksyon' },
            { value: 'page_view', label: 'Chajman paj akèy la' }
          ]);
          var box = G.out();
          area.appendChild(viewer);
          area.appendChild(note);
          area.appendChild(el('div', { class: 'btn-row' }, [
            G.button('Rafrechi logs yo', paint, 'secondary'),
            G.button('Efase logs yo', function () {
              if (window.confirm('Efase logs yo?')) {
                G.clearLogs();
                paint();
              }
            }, 'danger')
          ]));
          area.appendChild(el('p', { text: 'Koche evènman ki DEVRE nan logs yo men ki MANKE:' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a09/check', { challenge: 'c2', selected: list.values() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
          paint();
        },
        fix: {
          vuln: "// VULN: only successes are logged\nif (ok) log('login ok user=' + user);",
          fixed: "log({ type: ok ? 'login_success' : 'login_failed', user, ip });\nif (!allowed) log({ type: 'authz_denied', user, path });",
          text: 'Anrejistre tou sa ki echwe ak sa ki refize, pa sèlman siksè yo, epi sentralize logs yo.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Li chak liy log. Yon liy ka gen yon bagay ki pa t ap dwe la.',
          'Chèche yon liy ki gen "pass=" ak yon modpas an klè. Klike sou li epi klike "Verifye".'
        ],
        render: function (area) {
          var holder = el('div');
          var note = el('p', { class: 'small muted' });
          var chosen = null;
          function paint() {
            holder.textContent = '';
            chosen = null;
            var l = lines();
            note.textContent = l.sample ? 'Ou poko gen logs reyèl: sa yo se egzanp. Konekte nan A01 ak A07 pou wè pa ou yo.' : 'Klike sou liy ki gen done sansib la.';
            l.list.forEach(function (text) {
              var b = el('button', { type: 'button', class: 'line-pick', 'aria-pressed': 'false', text: text });
              b.addEventListener('click', function () {
                [].forEach.call(holder.children, function (c) { c.setAttribute('aria-pressed', 'false'); });
                b.setAttribute('aria-pressed', 'true');
                chosen = text;
              });
              holder.appendChild(b);
            });
          }
          var box = G.out();
          area.appendChild(note);
          area.appendChild(holder);
          area.appendChild(el('div', { class: 'btn-row' }, [
            G.button('Verifye liy la', function () {
              if (!chosen) {
                box.textContent = 'Chwazi yon liy anvan.';
                return;
              }
              G.post('/api/a09/check', { challenge: 'c3', line: chosen }).then(function (res) { G.showMsg(box, res); });
            }),
            G.button('Rafrechi lis la', paint, 'secondary')
          ]));
          area.appendChild(box);
          paint();
        },
        fix: {
          vuln: "log('login ok user=' + user + ' pass=' + pass); // VULN: password in logs",
          fixed: "log('login ok user=' + user); // never log secrets, tokens or full card numbers",
          text: 'Pa janm mete modpas, token oswa done sansib nan logs; si nesesè, maske yo.'
        }
      },
      {
        id: 'c4',
        hints: [
          'Yon bon alèt reponn a yon konpòtman ki sispèk, pa a aktivite nòmal.',
          'Chwazi: anpil echèk koneksyon nan kèk minit, yon non-admin ki frape endpoint admin, ak yon itilizatè ki teste anpil id pwofil.'
        ],
        render: function (area) {
          var list = G.checklist('Règ alèt', [
            { value: 'burst_failed', label: 'Anpil echèk koneksyon nan yon ti tan' },
            { value: 'admin_nonadmin', label: 'Yon non-admin ki eseye aksede endpoint admin' },
            { value: 'profile_enum', label: 'Yon itilizatè ki mande anpil pwofil diferan youn apre lòt' },
            { value: 'normal_login', label: 'Yon itilizatè ki konekte yon fwa nan travay jou a' },
            { value: 'view_home', label: 'Yon vizitè ki louvri paj akèy la' }
          ]);
          var box = G.out();
          area.appendChild(el('p', { text: 'Ki règ alèt ki te dwe egziste? (plizyè repons posib)' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye', function () {
            G.post('/api/a09/check', { challenge: 'c4', selected: list.values() }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "// VULN: no alert rules, nobody is notified",
          fixed: "if (failedLogins(user, '5m') >= 10) alert('Possible brute force', { user });\nif (adminAccessBy(nonAdmin)) alert('Unauthorized admin access attempt');",
          text: 'Defini règ alèt klè (echèk repete, aksè ilegal) ak yon moun ki responsab pou reponn.'
        }
      }
    ]
  });
})();
