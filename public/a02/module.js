/* A02 Security Misconfiguration - challenge definitions. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  G.renderModule({
    code: 'A02',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Gen fichye ki di robots (motè rechèch) kote yo pa dwe ale. Chèche /robots.txt sou sit la.',
          'Ale nan chemen Disallow la pou panèl admin lan epi eseye idantifyan pa defo a: admin / admin. Kòd la parèt nan panèl la.'
        ],
        render: function (area) {
          area.appendChild(el('p', { text: 'Sit la gen yon panèl admin ki pa gen okenn lyen piblik. Jwenn li, antre ladan l, epi pran kòd la.' }));
          area.appendChild(el('p', { class: 'small muted', text: 'Pa gen okenn lyen dirèk isit la: se ou ki dwe eksplore sit la.' }));
        },
        fix: {
          vuln: "// VULN: default credentials never changed\nconst ADMIN = { user: 'admin', pass: 'admin' };",
          fixed: "// unique strong secret from env, forced change, MFA, restricted access\nif (!env.ADMIN_PASS || env.ADMIN_PASS === 'admin') throw new Error('Set a strong admin password');",
          text: 'Chanje tout idantifyan pa defo, mete MFA, epi limite aksè admin lan. robots.txt pa yon mekanis sekirite.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Fichye robots.txt la mansyone yon lòt dosye: /backup/.',
          'Louvri /backup/, klike sou config.bak.json epi chèche chan LAB_FLAG la. Kopye valè a.'
        ],
        render: function (area) {
          area.appendChild(el('p', { text: 'Yon fichye konfigirasyon (backup) te rete sou sèvè a epi tout moun ka li l. Jwenn li epi pran kòd la nan chan LAB_FLAG.' }));
        },
        fix: {
          vuln: "public/\n  backup/config.bak.json   <- deployed with the website",
          fixed: "# keep backups and secrets out of the public output folder\n# .gitignore:\n*.bak\nbackup/\n# secrets -> environment variables / Cloudflare secrets",
          text: 'Pa janm mete backup oswa sekrè nan dosye piblik la. Sèlman sa ki dwe piblik ta dwe nan public/.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Kesyon pou poze: si yon moun wè valè sa a, èske li ka jwenn aksè nan yon sistèm?',
          'Modpas, kle sekrè ak kle API se sansib. Koulè tèm nan, tit paj la ak imèl piblik la pa sansib.'
        ],
        render: function (area) {
          var items = [
            { value: 'db_password', label: 'DB_PASSWORD = FAKE-DB-PASSWORD-lab-only' },
            { value: 'jwt_secret', label: 'JWT_SECRET = FAKE-JWT-SECRET-lab-only' },
            { value: 'api_key', label: 'API_KEY = FAKE-API-KEY-lab-only' },
            { value: 'smtp_user', label: 'SMTP_USER = mailer@ghosty.test' },
            { value: 'admin_email', label: 'ADMIN_EMAIL = admin@ghosty.test' },
            { value: 'theme_color', label: 'THEME_COLOR = #0F2F5B' },
            { value: 'page_title', label: 'PAGE_TITLE = Labo Ghosty' }
          ];
          var list = G.checklist('Chan konfigirasyon', items);
          var box = G.out();
          area.appendChild(el('p', { text: 'Sa yo se chan yo wè nan yon fichye konfigirasyon fo. Koche sa ki sansib.' }));
          area.appendChild(list.node);
          area.appendChild(G.button('Verifye seleksyon an', function () {
            G.post('/api/a02/check', { selected: list.values() }).then(function (res) {
              G.showMsg(box, res);
            });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: '{ "DB_PASSWORD": "FAKE-DB-PASSWORD-lab-only" }   // secret written in a file',
          fixed: "const dbPassword = env.DB_PASSWORD; // Cloudflare secret, never committed\n// rotate any secret that was exposed",
          text: 'Mete sekrè yo nan varyab anviwònman (secrets), pa nan fichye, epi chanje (rotate) tout sekrè ki te ekspoze.'
        }
      }
    ]
  });
})();
