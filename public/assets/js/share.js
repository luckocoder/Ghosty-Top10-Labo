/* Labo Ghosty - client-only progress badge (PNG + QR code).
   No backend call, no network request, no flag and no personal data in the output.
   Progress is encoded as a 31-bit mask in the URL fragment (#g1=...), which is
   never sent to the server by the browser. Everything runs in the visitor's tab. */
(function () {
  'use strict';

  var G = window.Ghosty;
  if (!G || !G.CATALOG) return;

  var HASH_PREFIX = '#g1=';
  var IDS = [];
  G.CATALOG.forEach(function (m) {
    m.challenges.forEach(function (c) { IDS.push(c.id); });
  });
  var TOTAL = IDS.length; // 31

  // Read the site's CSS custom properties so the PNG stays in sync with the theme.
  function theme() {
    var cs = window.getComputedStyle ? window.getComputedStyle(document.documentElement) : null;
    function v(name, fallback) {
      var s = cs ? cs.getPropertyValue(name).trim() : '';
      return s || fallback;
    }
    return {
      bg: v('--bg', '#070b09'),
      panel: v('--panel', '#101815'),
      panel2: v('--panel-2', '#151f1b'),
      line: v('--line', '#2c3b34'),
      text: v('--text', '#dce8e1'),
      muted: v('--muted', '#8da096'),
      green: v('--green', '#83f5b1'),
      ink: v('--ink', '#09110e')
    };
  }

  // ---------- compact progress encoding ----------
  function encodeMask(progress) {
    var bits = 0;
    var p = progress || {};
    for (var i = 0; i < TOTAL && i < 31; i++) {
      if (p[IDS[i]] === true) bits |= (1 << i);
    }
    var hex = (bits >>> 0).toString(16);
    while (hex.length < 8) hex = '0' + hex;
    return hex;
  }

  function decodeMask(hex) {
    if (typeof hex !== 'string' || !/^[0-9a-f]{8}$/i.test(hex)) return null;
    var bits = parseInt(hex, 16) & 0x7fffffff;
    var p = {};
    for (var i = 0; i < TOTAL && i < 31; i++) {
      p[IDS[i]] = (bits & (1 << i)) !== 0;
    }
    return p;
  }

  function summarize(progress) {
    var p = progress || {};
    var done = 0;
    var modules = G.CATALOG.map(function (m) {
      var n = m.challenges.filter(function (c) { return p[c.id] === true; }).length;
      done += n;
      return { code: m.code, name: m.name, done: n, total: m.challenges.length };
    });
    return { done: done, total: TOTAL, pct: Math.round((done / TOTAL) * 100), modules: modules };
  }

  function badgeUrl(mask) {
    var u = new URL('progres.html', window.location.href);
    u.search = '';
    u.hash = HASH_PREFIX + mask;
    return u.href;
  }

  function makeQr(text) {
    if (typeof window.qrcode !== 'function') return null;
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      return qr;
    } catch (e) {
      return null;
    }
  }

  // ---------- PNG card ----------
  function drawQr(ctx, qr, x, y, size, ink) {
    var count = qr.getModuleCount();
    var quiet = 2;
    var cell = Math.floor(size / (count + quiet * 2));
    if (cell < 2) return false;
    var px = cell * (count + quiet * 2);
    var ox = x + Math.floor((size - px) / 2);
    var oy = y + Math.floor((size - px) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox, oy, px, px);
    ctx.fillStyle = ink;
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
      }
    }
    return true;
  }

  function drawCard(canvas, progress, qr) {
    var s = summarize(progress);
    var C = theme();
    var W = 1200;
    var H = 630;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) return false;

    var mono = '"Cascadia Mono", Consolas, "Liberation Mono", monospace';
    var sans = 'Inter, "Segoe UI", Arial, sans-serif';

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid, matching the site background
    ctx.strokeStyle = 'rgba(131, 245, 177, 0.025)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H); ctx.stroke();
    }
    for (var gy = 0; gy <= H; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5); ctx.stroke();
    }

    ctx.strokeStyle = C.line;
    ctx.strokeRect(20.5, 20.5, W - 41, H - 41);
    ctx.fillStyle = C.green;
    ctx.fillRect(20, 20, W - 40, 3);

    // Header
    ctx.fillStyle = C.green;
    ctx.font = '700 20px ' + mono;
    ctx.fillText('LABO GHOSTY // CYBER LAB', 60, 76);
    ctx.fillStyle = C.muted;
    ctx.font = '16px ' + mono;
    ctx.textAlign = 'right';
    ctx.fillText('OWASP TOP 10:2025', W - 60, 76);
    ctx.textAlign = 'left';

    // Title + big count
    ctx.fillStyle = '#effff5';
    ctx.font = '700 44px ' + sans;
    ctx.fillText('Pwogrè ou', 60, 152);
    ctx.fillStyle = C.green;
    ctx.font = '700 56px ' + mono;
    ctx.fillText(s.done + ' / ' + s.total, 60, 220);
    ctx.fillStyle = C.muted;
    ctx.font = '18px ' + mono;
    ctx.fillText('defi fini  (' + s.pct + '%)', 60, 250);

    // Overall progress bar
    ctx.fillStyle = C.panel2;
    ctx.fillRect(60, 272, 700, 10);
    ctx.fillStyle = C.green;
    ctx.fillRect(60, 272, Math.round(700 * s.pct / 100), 10);

    // Module rows
    var y = 322;
    s.modules.forEach(function (m) {
      ctx.fillStyle = C.panel;
      ctx.fillRect(60, y - 22, 700, 28);
      ctx.fillStyle = m.done > 0 ? C.green : C.muted;
      ctx.font = '700 15px ' + mono;
      ctx.fillText(m.code, 72, y - 3);
      ctx.fillStyle = C.text;
      ctx.font = '15px ' + sans;
      ctx.fillText(m.name, 130, y - 3);
      ctx.fillStyle = C.muted;
      ctx.font = '14px ' + mono;
      ctx.textAlign = 'right';
      ctx.fillText(m.done + '/' + m.total, 746, y - 3);
      ctx.textAlign = 'left';
      // mini bar
      ctx.fillStyle = C.panel2;
      ctx.fillRect(130, y + 1, 560, 3);
      if (m.done > 0) {
        ctx.fillStyle = C.green;
        ctx.fillRect(130, y + 1, Math.round(560 * m.done / m.total), 3);
      }
      y += 29;
    });

    // QR panel on the right
    ctx.fillStyle = C.panel;
    ctx.fillRect(800, 108, 340, 400);
    ctx.strokeStyle = C.line;
    ctx.strokeRect(800.5, 108.5, 339, 399);
    ctx.fillStyle = C.muted;
    ctx.font = '14px ' + mono;
    ctx.textAlign = 'center';
    ctx.fillText('ESKANE POU WE BADJ LA', 970, 140);
    ctx.textAlign = 'left';
    if (qr) drawQr(ctx, qr, 820, 158, 300, C.ink);
    ctx.fillStyle = C.muted;
    ctx.font = '13px ' + mono;
    ctx.textAlign = 'center';
    ctx.fillText('Pa gen kòd konfimasyon nan imaj sa a', 970, 480);
    ctx.fillText('ni lyen ki modifye pwogrè ou', 970, 500);
    ctx.textAlign = 'left';

    // Footer
    ctx.fillStyle = C.line;
    ctx.fillRect(60, 566, W - 120, 1);
    ctx.fillStyle = C.muted;
    ctx.font = '13px ' + mono;
    ctx.fillText('LABO EDIKATIF · VILNERABILITE SIMILE · PA ANTRE VRÈ DONE', 60, 592);
    ctx.textAlign = 'right';
    ctx.fillText('GHOSTY', W - 60, 592);
    ctx.textAlign = 'left';
    return true;
  }

  // ---------- read-only badge view ----------
  function renderBadge(progress) {
    var root = document.getElementById('progress-root');
    if (!root) return;
    var existing = document.getElementById('shared-badge');
    if (existing) existing.remove();

    var s = summarize(progress);
    var rows = s.modules.map(function (m) {
      return G.el('li', { class: 'badge-row' }, [
        G.el('code', { text: m.code }),
        ' ' + m.name + ' — ' + m.done + '/' + m.total
      ]);
    });
    var bar = G.el('span', { style: 'width:' + s.pct + '%' });
    var section = G.el('section', { class: 'callout share-panel', id: 'shared-badge' }, [
      G.el('h2', { text: 'Badj pataje' }),
      G.el('p', {}, [G.el('strong', { text: s.done + ' / ' + s.total + ' defi fini (' + s.pct + '%)' })]),
      G.el('div', { class: 'progress-bar', role: 'presentation' }, [bar]),
      G.el('ul', { class: 'badge-list' }, rows),
      G.el('p', { class: 'small muted', text: 'Sa a se yon apèsi sèlman; li pa chanje pwogrè ki nan navigatè ou.' }),
      G.el('button', {
        type: 'button',
        class: 'btn secondary',
        text: 'Fèmen badj la',
        onclick: function () {
          window.history.replaceState(null, '', window.location.pathname);
          section.remove();
        }
      })
    ]);
    root.parentNode.insertBefore(section, root);
  }

  function checkHash() {
    var h = window.location.hash || '';
    if (h.indexOf(HASH_PREFIX) !== 0) {
      var old = document.getElementById('shared-badge');
      if (old) old.remove();
      return;
    }
    var progress = decodeMask(h.slice(HASH_PREFIX.length).split('&')[0]);
    if (progress) renderBadge(progress);
  }

  // ---------- share panel ----------
  function initSharePanel() {
    var btn = document.getElementById('share-generate');
    if (!btn) return;
    var download = document.getElementById('share-download');
    var copyImg = document.getElementById('share-copy-img');
    var copyLink = document.getElementById('share-copy-link');
    var result = document.getElementById('share-result');
    var preview = document.getElementById('share-preview');
    var status = document.getElementById('share-status');
    var canvas = document.createElement('canvas');
    var blob = null;
    var url = badgeUrl(encodeMask(G.getProgress()));

    function note(text) {
      status.textContent = text;
    }

    btn.addEventListener('click', function () {
      if (typeof canvas.getContext !== 'function') {
        note('Navigatè sa a pa sipòte kreyasyon imaj (canvas).');
        return;
      }
      var qr = makeQr(url);
      if (!drawCard(canvas, G.getProgress(), qr)) {
        note('Pa t ka fè imaj la.');
        return;
      }
      if (canvas.toBlob) {
        canvas.toBlob(function (b) {
          blob = b;
          if (b) {
            if (download.href) URL.revokeObjectURL(download.href);
            download.href = URL.createObjectURL(b);
          }
        }, 'image/png');
      } else {
        blob = null;
        download.href = canvas.toDataURL('image/png');
      }
      preview.src = download.href;
      result.hidden = false;
      download.hidden = false;
      copyImg.hidden = !(blob && navigator.clipboard && window.ClipboardItem);
      copyLink.hidden = false;
      note('Badj la pare. Sèvi ak bouton ki anwo yo pou telechaje oswa pataje.');
    });

    copyLink.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        note('Kopye manyèlman: ' + url);
        return;
      }
      navigator.clipboard.writeText(url).then(
        function () { note('Lyen badj la kopye.'); },
        function () { note('Pa t ka kopye lyen an: ' + url); }
      );
    });

    copyImg.addEventListener('click', function () {
      if (!blob || !navigator.clipboard || !window.ClipboardItem) return;
      navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(
        function () { note('Imaj la kopye nan clipboard la.'); },
        function () { note('Kopye imaj la echwe; telechaje PNG a olye.') }
      );
    });

    window.addEventListener('hashchange', checkHash);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSharePanel();
    checkHash();
  });
})();
