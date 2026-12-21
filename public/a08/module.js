/* A08 Software or Data Integrity Failures - challenge definitions. Nothing is downloaded or installed. */
(function () {
  'use strict';
  var G = window.Ghosty;
  var el = G.el;

  // VULN-A08-c1: unsigned, client-controlled cookie holding the plan (base64 JSON).
  function ensureProfileCookie() {
    if (!/(?:^|;\s*)ghosty_profile=/.test(document.cookie)) {
      document.cookie = 'ghosty_profile=' + encodeURIComponent(btoa('{"plan":"gratis"}')) + '; Path=/; SameSite=Lax';
    }
  }

  function currentCookie() {
    var m = document.cookie.match(/(?:^|;\s*)ghosty_profile=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  G.renderModule({
    code: 'A08',
    challenges: [
      {
        id: 'c1',
        hints: [
          'Fòm lan gen yon chan kache (price) epi navigatè a gen yon cookie ghosty_profile. Sèvè a fè yo konfyans.',
          'Nan "Zouti avanse", chanje price a pou yon valè pi piti pase 20. Oswa chanje cookie a (Base64 JSON) pou {"plan":"premium"}.'
        ],
        render: function (area) {
          ensureProfileCookie();
          var box = G.out();
          // VULN-A08-c1: the price is sent from the browser inside a hidden field.
          var hidden = el('input', { type: 'hidden', name: 'price', value: '20' });
          var price = G.field('Pri chan kache a (zouti avanse)', { type: 'number', value: '20', step: 'any' });
          var cookie = G.field('Valè cookie ghosty_profile (Base64)', { value: currentCookie() });
          var form = el('form', {}, [
            el('p', { text: 'Pwodwi: Ebook Ghosty. Pri: 20 HTG (fo).' }),
            hidden,
            el('details', {}, [
              el('summary', { text: 'Zouti avanse (senplifye DevTools)' }),
              price.wrap,
              cookie.wrap,
              G.button('Sove cookie a', function () {
                document.cookie = 'ghosty_profile=' + encodeURIComponent(cookie.input.value.trim()) + '; Path=/; SameSite=Lax';
                box.textContent = 'Cookie a sove.';
              }, 'secondary')
            ]),
            el('div', { class: 'btn-row' }, [el('button', { type: 'submit', class: 'btn', text: 'Achte' })])
          ]);
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            hidden.value = price.input.value;
            G.post('/api/a08/order', { item: 'ebook-ghosty', price: Number(hidden.value) }).then(function (res) { G.showJson(box, res); });
          });
          area.appendChild(form);
          area.appendChild(box);
        },
        fix: {
          vuln: "const price = Number(body.price);            // trusts the browser\nconst plan = JSON.parse(atob(cookie)).plan;  // unsigned cookie",
          fixed: "const price = CATALOG[body.item].price;       // recomputed on the server\nconst plan = await verifyHmacCookie(cookie, env.LAB_SECRET); // signed cookie",
          text: 'Pa janm fè konfyans done kliyan an: rekalkile pri a sou sèvè a epi siyen (HMAC) cookie yo.'
        }
      },
      {
        id: 'c2',
        hints: [
          'Mizajou a pa gen siyati. Sèvè a aksepte nenpòt manifès JSON.',
          'Chanje chan "version" lan pou yon lòt vèsyon (egzanp 9.9.9), epi klike "Aplike mizajou a".'
        ],
        render: function (area) {
          var m = G.field('Manifès mizajou (JSON)', {
            tag: 'textarea',
            value: '',
            name: 'manifest'
          });
          m.input.value = JSON.stringify({ version: '1.0.3', url: 'https://updates.example-lab.test/ghosty-1.0.3.zip', sha256: 'FAKE-SHA256-lab-only-0000000000000000' }, null, 2);
          var box = G.out();
          area.appendChild(el('p', { text: 'Vèsyon ofisyèl la se 1.0.3. Anyen pa telechaje vre: URL a se yon domèn rezève.' }));
          area.appendChild(m.wrap);
          area.appendChild(G.button('Aplike mizajou a', function () {
            var manifest;
            try {
              manifest = JSON.parse(m.input.value);
            } catch (e) {
              box.textContent = 'JSON la pa valid: ' + e.message;
              return;
            }
            G.post('/api/a08/update', { manifest: manifest }).then(function (res) { G.showJson(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "applyUpdate(manifest); // VULN: any manifest accepted, no signature check",
          fixed: "const ok = await crypto.subtle.verify('Ed25519', PUBLIC_KEY, signature, manifestBytes);\nif (!ok || sha256(file) !== manifest.sha256) throw new Error('Rejected update');",
          text: 'Verifye siyati manifès la ak checksum fichye a ak yon kle piblik ou fè konfyans anvan w aplike mizajou a.'
        }
      },
      {
        id: 'c3',
        hints: [
          'Chak atak chanje yon bagay ki pa dwe chanje: yon fichye, yon nonb, yon cookie. Ki jan pou detekte chanjman an?',
          'Fichye mizajou = siyati/checksum. Pri = rekalkile sou sèvè. Cookie = HMAC. CSS pa yon defans.'
        ],
        render: function (area) {
          var attacks = [
            { key: 'update', label: 'Yon atakan ranplase fichye mizajou a ak yon vèsyon modifye.' },
            { key: 'price', label: 'Yon itilizatè chanje pri a nan yon chan kache.' },
            { key: 'cookie', label: 'Yon itilizatè modifye wòl li nan yon cookie san siyati.' }
          ];
          var selects = {};
          attacks.forEach(function (a, i) {
            var f = G.field('Atak ' + (i + 1) + ': ' + a.label, {});
            var sel = el('select', { id: f.input.id, 'aria-label': a.label }, [
              el('option', { value: '', text: 'Chwazi yon defans...' }),
              el('option', { value: 'hmac', text: 'Siyen done a ak yon HMAC' }),
              el('option', { value: 'css', text: 'Kache chan an ak CSS (display:none)' }),
              el('option', { value: 'signature', text: 'Verifye siyati / checksum fichye a' }),
              el('option', { value: 'recompute', text: 'Rekalkile pri a sou sèvè a' })
            ]);
            selects[a.key] = sel;
            f.wrap.replaceChild(sel, f.input);
            area.appendChild(f.wrap);
          });
          var box = G.out();
          area.appendChild(G.button('Verifye asosyasyon yo', function () {
            var mapping = {};
            Object.keys(selects).forEach(function (k) { mapping[k] = selects[k].value; });
            G.post('/api/a08/check', { mapping: mapping }).then(function (res) { G.showMsg(box, res); });
          }));
          area.appendChild(box);
        },
        fix: {
          vuln: "// each trust decision is made without verification\nupdate.apply(); price = body.price; role = cookie.role;",
          fixed: "verifySignature(update); price = lookupPrice(sku); role = verifyHmac(cookie).role;",
          text: 'Chak done ki soti deyò dwe verifye (siyati, checksum, HMAC) oswa rekalkile sou sèvè a.'
        }
      }
    ]
  });
})();
