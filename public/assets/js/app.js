/* Labo Ghosty - shared helpers: progress, hints, flag verification, logger, DOM helpers.
   Plain vanilla JavaScript. No framework, no build step.
   NOTE: no flag is stored here. Flags come from the server (functions/) only. */
(function () {
  'use strict';

  var PROGRESS_KEY = 'ghosty_progress';
  var LOG_KEY = 'ghosty_logs';
  var MAX_LOGS = 200;

  var CATALOG = [
    {
      code: 'A01', name: 'Broken Access Control', slug: 'A01_2025-Broken_Access_Control', path: '/a01/',
      desc: 'Itilizatè ki wè oswa fè sa yo pa ta dwe gen dwa fè.',
      challenges: [
        { id: 'a01-c1', title: 'Konekte ak kont demo a (idantifyan yo sou paj labo a).' },
        { id: 'a01-c2', title: 'Jwenn yon fason pou wè pwofil yon lòt itilizatè.' },
        { id: 'a01-c3', title: 'Jwenn yon fason pou antre nan paj admin lan san w pa admin.' }
      ]
    },
    {
      code: 'A02', name: 'Security Misconfiguration', slug: 'A02_2025-Security_Misconfiguration', path: '/a02/',
      desc: 'Paramèt pa defo, fichye ekspoze, enfòmasyon sansib kite deyò.',
      challenges: [
        { id: 'a02-c1', title: 'Jwenn yon panel admin ki itilize idantifyan pa defo.' },
        { id: 'a02-c2', title: 'Jwenn yon fichye konfigirasyon ki ekspoze sou sit la.' },
        { id: 'a02-c3', title: 'Note ki enfòmasyon sansib ou jwenn ladan l.' }
      ]
    },
    {
      code: 'A03', name: 'Software Supply Chain Failures', slug: 'A03_2025-Software_Supply_Chain_Failures', path: '/a03/',
      desc: 'Dependans, pakè ak script ekstèn ou pa kontwole.',
      challenges: [
        { id: 'a03-c1', title: 'Idantifye pakè ki gen vèsyon vilnerab.' },
        { id: 'a03-c2', title: 'Jwenn yon script ekstèn ki chaje san SRI.' },
        { id: 'a03-c3', title: 'Jwenn yon pakè ki gen yon non sispèk (typosquatting).' }
      ]
    },
    {
      code: 'A04', name: 'Cryptographic Failures', slug: 'A04_2025-Cryptographic_Failures', path: '/a04/',
      desc: 'Modpas an klè, hash fèb, kodaj ki pa chifreman.',
      challenges: [
        { id: 'a04-c1', title: 'Idantifye ki modpas ki estoke an klè ak ki hash ki fèb.' },
        { id: 'a04-c2', title: 'Dekode yon token Base64 epi eksplike poukisa se pa chifreman.' },
        { id: 'a04-c3', title: 'Konpare de itilizatè ki gen menm modpas: kisa hash yo montre lè pa gen sel?' }
      ]
    },
    {
      code: 'A05', name: 'Injection', slug: 'A05_2025-Injection', path: '/a05/',
      desc: 'Done itilizatè ki melanje ak kòmand (SQL, HTML/JavaScript).',
      challenges: [
        { id: 'a05-c1', title: 'Kontoune paj koneksyon an ak yon SQL injection (simile).' },
        { id: 'a05-c2', title: 'Jwenn yon rechèch ki montre plis done pase sa li ta dwe montre.' },
        { id: 'a05-c3', title: 'Fè yon alèt parèt nan bwat kòmantè a ak yon XSS.' }
      ]
    },
    {
      code: 'A06', name: 'Insecure Design', slug: 'A06_2025-Insecure_Design', path: '/a06/',
      desc: 'Defo nan lojik ak konsepsyon, pa nan kòd la sèlman.',
      challenges: [
        { id: 'a06-c1', title: 'Nan boutik labo a, jwenn yon fason pou panye a bay yon total negatif oswa twò ba.' },
        { id: 'a06-c2', title: 'Jwenn yon kopon ki ka itilize plizyè fwa.' },
        { id: 'a06-c3', title: 'Jwenn pwosesis rekipere modpas la ki twò fasil pou devine.' }
      ]
    },
    {
      code: 'A07', name: 'Authentication Failures', slug: 'A07_2025-Authentication_Failures', path: '/a07/',
      desc: 'Koneksyon, sesyon ak modpas ki pa byen pwoteje.',
      challenges: [
        { id: 'a07-c1', title: 'Konpare mesaj erè yo: ki non itilizatè ki egziste?' },
        { id: 'a07-c2', title: 'Fè 10 tantativ koneksyon. Èske gen yon limit?' },
        { id: 'a07-c3', title: 'Gade cookie sesyon an epi note ki pwoblèm ou wè nan idantifyan an.' }
      ]
    },
    {
      code: 'A08', name: 'Software or Data Integrity Failures', slug: 'A08_2025-Software_or_Data_Integrity_Failures', path: '/a08/',
      desc: 'Fè konfyans a done oswa mizajou san verifye entegrite yo.',
      challenges: [
        { id: 'a08-c1', title: 'Chanje yon chan kache oswa yon cookie ki gen yon pri oswa yon wòl.' },
        { id: 'a08-c2', title: "Jwenn yon 'mizajou' ki chaje san verifikasyon siyati." },
        { id: 'a08-c3', title: 'Eksplike ki mekanis ta anpeche chak atak sa yo.' }
      ]
    },
    {
      code: 'A09', name: 'Security Logging & Alerting Failures', slug: 'A09_2025-Security_Logging_and_Alerting_Failures', path: '/a09/',
      desc: 'Lòg ki manke, lòg ki gen done sansib, pa gen alèt.',
      challenges: [
        { id: 'a09-c1', title: 'Fè kèk aksyon nan modil A01 ak A07.' },
        { id: 'a09-c2', title: 'Louvri paj logs labo a: ki evènman ki parèt, epi ki sa ki manke?' },
        { id: 'a09-c3', title: 'Jwenn yon log ki gen done sansib.' },
        { id: 'a09-c4', title: 'Eksplike ki alèt ki ta dwe egziste.' }
      ]
    },
    {
      code: 'A10', name: 'Mishandling of Exceptional Conditions', slug: 'A10_2025-Mishandling_of_Exceptional_Conditions', path: '/a10/',
      desc: 'Erè ki montre twòp detay oswa ki ouvri pòt la (fail open).',
      challenges: [
        { id: 'a10-c1', title: 'Pwovoke yon erè nan kalkilatè oswa fòm labo a ki montre yon stack trace.' },
        { id: 'a10-c2', title: 'Jwenn yon kote sistèm nan fail open.' },
        { id: 'a10-c3', title: 'Eksplike ki enfòmasyon erè a te bay, epi ki sa ki ta dwe montre olye.' }
      ]
    }
  ];

  // ---------- storage helpers (never throw) ----------
  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage full or blocked: ignore */
    }
  }

  function getProgress() {
    var p = readJson(PROGRESS_KEY, {});
    return p && typeof p === 'object' ? p : {};
  }

  function isSolved(id) {
    return getProgress()[id] === true;
  }

  function markSolved(id) {
    var p = getProgress();
    p[id] = true;
    writeJson(PROGRESS_KEY, p);
  }

  function resetProgress() {
    try {
      localStorage.removeItem(PROGRESS_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function countSolved(mod) {
    var p = getProgress();
    return mod.challenges.filter(function (c) { return p[c.id] === true; }).length;
  }

  // ---------- shared logger (used by A01, A07 and read by A09) ----------
  // event: { module: 'A01', type: 'login_success', msg: 'login ok user=demo' }
  function ghostyLog(event) {
    var logs = readJson(LOG_KEY, []);
    if (!Array.isArray(logs)) logs = [];
    logs.push({
      ts: new Date().toISOString(),
      module: String((event && event.module) || 'APP'),
      type: String((event && event.type) || 'event'),
      msg: String((event && event.msg) || '')
    });
    if (logs.length > MAX_LOGS) logs = logs.slice(logs.length - MAX_LOGS);
    writeJson(LOG_KEY, logs);
  }

  function getLogs() {
    var logs = readJson(LOG_KEY, []);
    return Array.isArray(logs) ? logs : [];
  }

  function clearLogs() {
    try {
      localStorage.removeItem(LOG_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function formatLog(e) {
    return e.ts + ' [' + e.module + '] INFO ' + e.msg;
  }

  // ---------- DOM helpers (use textContent: output is never injected as HTML) ----------
  var uid = 0;

  function el(tag, props, children) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v !== null && v !== undefined) node.setAttribute(k, v);
    });
    [].concat(children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  function button(label, onclick, cls) {
    return el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: onclick, text: label });
  }

  // Labeled input. Returns { wrap, input }.
  function field(label, attrs) {
    var id = 'f' + ++uid;
    var a = Object.assign({ id: id, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }, attrs || {});
    var input = a.tag === 'textarea' ? el('textarea', omit(a, 'tag')) : el('input', a);
    var wrap = el('div', { class: 'field' }, [el('label', { for: id, text: label }), input]);
    return { wrap: wrap, input: input };
  }

  function omit(obj, key) {
    var copy = Object.assign({}, obj);
    delete copy[key];
    return copy;
  }

  // Checklist of checkboxes. items: [{ value, label }]. Returns { node, values() }.
  function checklist(name, items) {
    var inputs = [];
    var node = el('div', { role: 'group', 'aria-label': name });
    items.forEach(function (it) {
      var id = 'c' + ++uid;
      var input = el('input', { type: 'checkbox', id: id, value: it.value });
      inputs.push(input);
      node.appendChild(el('label', { class: 'check-item', for: id }, [input, el('span', { text: it.label })]));
    });
    return {
      node: node,
      values: function () {
        return inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      }
    };
  }

  function codeBlock(text) {
    return el('pre', {}, [el('code', { text: text })]);
  }

  function out() {
    return el('pre', { class: 'out', 'aria-live': 'polite', text: 'Rezilta a ap parèt isit la.' });
  }

  // Shows the raw JSON response (flag included when the server returns it).
  function showJson(box, res) {
    var data = res.data;
    box.textContent = 'HTTP ' + res.status + '\n' + JSON.stringify(data, null, 2);
    box.classList.toggle('flag-found', !!(data && (data.flag || (data.flags && Object.keys(data.flags).length))));
  }

  // Shows a friendly message + the flag line for "check" endpoints.
  function showMsg(box, res) {
    var data = res.data || {};
    box.textContent = data.message || data.error || 'Pa gen repons.';
    box.classList.toggle('flag-found', !!data.flag);
    if (data.flag) {
      box.appendChild(el('span', { class: 'flag-line', text: 'Kòd konfimasyon: ' + data.flag }));
      box.appendChild(el('span', { class: 'small muted', text: 'Kopye kòd la nan chan "Kòd konfimasyon" anba a.' }));
    }
  }

  // ---------- API ----------
  function api(path, options) {
    options = options || {};
    var init = { method: options.method || 'GET', credentials: 'same-origin', headers: {} };
    if (options.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    return fetch(path, init)
      .then(function (r) {
        return r.text().then(function (text) {
          var data;
          try {
            data = JSON.parse(text);
          } catch (e) {
            data = { error: 'Repons sèvè a pa JSON (status ' + r.status + ').' };
          }
          return { status: r.status, data: data };
        });
      })
      .catch(function () {
        return { status: 0, data: { error: 'Pa ka rive jwenn sèvè a. Èske Functions yo disponib (wrangler pages dev)?' } };
      });
  }

  function post(path, body) {
    return api(path, { method: 'POST', body: body });
  }

  function verifyFlag(challengeId, flag) {
    return post('/api/verify', { challengeId: challengeId, flag: flag }).then(function (res) {
      return !!(res.data && res.data.ok === true);
    });
  }

  // ---------- module renderer ----------
  function findModule(code) {
    return CATALOG.filter(function (m) { return m.code === code; })[0];
  }

  function fixPanel(fix) {
    return el('section', { class: 'fix', hidden: true, 'aria-label': 'Kijan pou korije' }, [
      el('h4', { text: 'Kijan pou korije' }),
      el('div', { class: 'fix-grid' }, [
        el('div', { class: 'bad' }, [el('h4', { text: 'Kòd vilnerab' }), codeBlock(fix.vuln)]),
        el('div', { class: 'good' }, [el('h4', { text: 'Kòd korije' }), codeBlock(fix.fixed)])
      ]),
      el('p', { text: fix.text })
    ]);
  }

  function renderModule(cfg) {
    var mod = findModule(cfg.code);
    var root = document.getElementById('challenges');
    if (!mod || !root) return;

    var progressText = el('span', { class: 'muted', 'aria-live': 'polite' });
    var bar = el('span');
    var barWrap = el('div', { class: 'progress-bar', role: 'presentation' }, [bar]);
    function refresh() {
      var n = countSolved(mod);
      progressText.textContent = 'Pwogrè modil la: ' + n + ' / ' + mod.challenges.length + ' defi fini';
      bar.style.width = Math.round((n / mod.challenges.length) * 100) + '%';
    }
    root.appendChild(el('div', {}, [progressText, barWrap]));

    cfg.challenges.forEach(function (ch) {
      var meta = mod.challenges.filter(function (c) { return c.id === cfg.code.toLowerCase() + '-' + ch.id; })[0];
      if (!meta) return;
      var id = meta.id;
      var card = el('article', { class: 'challenge', id: id });
      var status = el('span', { class: 'status' });
      var fix = fixPanel(ch.fix);
      var msg = el('p', { class: 'msg', 'aria-live': 'polite' });

      function paintStatus() {
        var done = isSolved(id);
        status.textContent = done ? 'fini' : 'poko fini';
        status.className = 'status' + (done ? ' done' : '');
        card.classList.toggle('solved', done);
        fix.hidden = !done;
        refresh();
      }

      // Hints: hidden until clicked, progressive.
      var hintBoxes = ch.hints.map(function (h, i) {
        return el('div', { class: 'hint-box', hidden: true, id: id + '-hint' + (i + 1), text: h });
      });
      var hintBtns = ch.hints.map(function (h, i) {
        var b = el('button', { type: 'button', class: 'btn secondary', 'aria-expanded': 'false', 'aria-controls': id + '-hint' + (i + 1), text: 'Endis ' + (i + 1) });
        if (i > 0) b.disabled = true;
        b.addEventListener('click', function () {
          hintBoxes[i].hidden = !hintBoxes[i].hidden;
          b.setAttribute('aria-expanded', String(!hintBoxes[i].hidden));
          if (i + 1 < hintBtns.length) hintBtns[i + 1].disabled = false;
        });
        return b;
      });

      var area = el('div', { class: 'area' });
      var flagInput = el('input', { type: 'text', id: id + '-flag', placeholder: 'GHOSTY{...}', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      var form = el('form', { class: 'flag-form' }, [
        el('label', { for: id + '-flag', text: 'Kòd konfimasyon' }),
        el('div', { class: 'row' }, [flagInput, el('button', { type: 'submit', class: 'btn', text: 'Verifye' })]),
        msg
      ]);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        msg.className = 'msg';
        if (typeof ch.beforeVerify === 'function') {
          var problem = ch.beforeVerify();
          if (problem) {
            msg.textContent = problem;
            msg.classList.add('bad');
            return;
          }
        }
        var value = flagInput.value.trim();
        if (!value) {
          msg.textContent = 'Antre kòd la anvan.';
          msg.classList.add('bad');
          return;
        }
        verifyFlag(id, value).then(function (ok) {
          if (ok) {
            markSolved(id);
            msg.textContent = 'Kòd la bon! Defi a fini.';
            msg.classList.add('ok');
            paintStatus();
          } else {
            msg.textContent = 'Kòd la pa bon. Eseye ankò.';
            msg.classList.add('bad');
          }
        });
      });

      card.appendChild(el('div', { class: 'challenge-head' }, [el('h3', { text: meta.title }), status]));
      card.appendChild(el('div', { class: 'hints' }, [el('div', { class: 'btn-row' }, hintBtns)].concat(hintBoxes)));
      card.appendChild(area);
      card.appendChild(form);
      card.appendChild(fix);
      root.appendChild(card);

      paintStatus();
      ch.render(area, { id: id });
    });
  }

  // ---------- home + progress pages ----------
  function renderHome() {
    var grid = document.getElementById('module-grid');
    if (!grid) return;
    var total = 0;
    var done = 0;
    CATALOG.forEach(function (m) {
      var n = countSolved(m);
      total += m.challenges.length;
      done += n;
      var pct = Math.round((n / m.challenges.length) * 100);
      grid.appendChild(el('article', { class: 'module-card' }, [
        el('h3', {}, [el('span', { class: 'code-tag', text: m.code }), m.name]),
        el('p', { text: m.desc }),
        el('div', { class: 'progress-bar', role: 'presentation' }, [el('span', { style: 'width:' + pct + '%' })]),
        el('p', { class: 'small muted', text: n + ' / ' + m.challenges.length + ' defi fini' }),
        el('a', { class: 'btn', href: m.path, 'aria-label': 'Louvri modil ' + m.code + ' ' + m.name, text: 'Louvri modil la' })
      ]));
    });
    var total$ = document.getElementById('total-progress');
    if (total$) total$.textContent = done + ' / ' + total + ' defi fini';
  }

  function renderProgress() {
    var root = document.getElementById('progress-root');
    if (!root) return;
    var p = getProgress();
    var total = 0;
    var done = 0;
    CATALOG.forEach(function (m) {
      var rows = m.challenges.map(function (c) {
        total++;
        var ok = p[c.id] === true;
        if (ok) done++;
        return el('tr', {}, [
          el('td', {}, [el('code', { text: c.id })]),
          el('td', { text: c.title }),
          el('td', {}, [el('span', { class: ok ? 'pill-done' : 'pill-todo', text: ok ? 'fini' : 'poko fini' })])
        ]);
      });
      root.appendChild(el('section', { class: 'challenge' }, [
        el('h3', {}, [el('span', { class: 'code-tag', text: m.code }), el('a', { href: m.path, text: m.name })]),
        el('div', { class: 'table-wrap' }, [
          el('table', {}, [
            el('thead', {}, [el('tr', {}, [el('th', { text: 'ID' }), el('th', { text: 'Defi' }), el('th', { text: 'Estati' })])]),
            el('tbody', {}, rows)
          ])
        ])
      ]));
    });
    var sum = document.getElementById('total-progress');
    if (sum) sum.textContent = done + ' / ' + total + ' defi fini';
    var bar = document.getElementById('total-bar');
    if (bar) bar.style.width = Math.round((done / total) * 100) + '%';
    var reset = document.getElementById('reset-progress');
    if (reset) {
      reset.addEventListener('click', function () {
        if (window.confirm('Ou sèten ou vle efase tout pwogrè ou?')) {
          resetProgress();
          window.location.reload();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHome();
    renderProgress();
  });

  window.ghostyLog = ghostyLog;
  window.Ghosty = {
    CATALOG: CATALOG,
    el: el,
    button: button,
    field: field,
    checklist: checklist,
    codeBlock: codeBlock,
    out: out,
    showJson: showJson,
    showMsg: showMsg,
    api: api,
    post: post,
    verifyFlag: verifyFlag,
    renderModule: renderModule,
    getProgress: getProgress,
    isSolved: isSolved,
    getLogs: getLogs,
    clearLogs: clearLogs,
    formatLog: formatLog,
    log: ghostyLog
  };
})();
