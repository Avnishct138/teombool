/* ═══════════════════════════════════════════════════════════════
   वाणी — मॉडल रेल
   होम पेज पर एक छोटी सी खड़ी लकीर। उसे दबाए रखो → सारे मॉडल खुल जाते हैं।
   मॉडल को दबाए रखो → उसकी जानकारी और उपयोग खुलता है।
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var line = $('railLine'), drawer = $('railDrawer');
  if (!line || !drawer) return;

  var state = { models: [], category: 'all', query: '', loading: false, error: '' };
  var holdTimer = 0, cardTimer = 0, holdOpened = false;

  function nvidiaConfig() {
    var app = window.VaaniApp;
    if (app && app.getConfig) return app.getConfig().nvidia || {};
    try { return (JSON.parse(localStorage.getItem('vaani.config.v1') || '{}').nvidia) || {}; } catch (e) { return {}; }
  }

  /* ── खोलना/बंद करना ───────────────────────────────── */
  function openDrawer() {
    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    line.classList.add('is-active');
    loadModels();
  }
  function closeDrawer() {
    drawer.classList.remove('is-open');
    line.classList.remove('is-active');
    setTimeout(function () { drawer.hidden = true; }, 320);
  }

  /* ── मॉडल लाना ─────────────────────────────────────── */
  function loadModels() {
    var cfg = nvidiaConfig();
    if (!cfg.apiKey) {
      state.error = 'no-key';
      render();
      return;
    }
    state.loading = true;
    state.error = '';
    render();
    window.VaaniCatalog.fetchModels(cfg, true).then(function (list) {
      state.models = window.VaaniCatalog.withExtra(list);
      state.loading = false;
      render();
    }).catch(function (e) {
      state.loading = false;
      state.error = 'load-failed';
      render();
      console.warn('मॉडल सूची नहीं आ पाई:', e);
    });
  }

  /* ── रेंडर ─────────────────────────────────────────── */
  function render() {
    var listWrap = $('railList');
    var catsWrap = $('railCats');
    if (!listWrap) return;

    if (state.error === 'no-key') {
      listWrap.innerHTML = '<div class="rail-empty">' +
        '<p><b>NVIDIA कुंजी चाहिए</b></p>' +
        '<p>एक ही कुंजी से करीब-तीस मॉडल चलते हैं — कुंजी डालते ही पूरी सूची खुल जाएगी।</p>' +
        '<button class="btn-primary" id="railKeys">🗝️ कुंजी की खिड़की खोलें</button></div>';
      var kb = $('railKeys');
      if (kb) kb.addEventListener('click', function () { closeDrawer(); openKeys(); });
      if (catsWrap) catsWrap.innerHTML = '';
      return;
    }
    if (state.error === 'load-failed') {
      listWrap.innerHTML = '<div class="rail-empty"><p><b>मॉडल सूची नहीं आ पाई</b></p>' +
        '<p>कुंजी या इंटरनेट जाँचें, फिर दोबारा खोलें।</p>' +
        '<button class="btn-primary" id="railRetry">फिर कोशिश करें</button></div>';
      var rb = $('railRetry');
      if (rb) rb.addEventListener('click', loadModels);
      if (catsWrap) catsWrap.innerHTML = '';
      return;
    }
    if (state.loading) {
      listWrap.innerHTML = '<div class="rail-empty"><p>मॉडल लोड हो रहे हैं…</p></div>';
      if (catsWrap) catsWrap.innerHTML = '';
      return;
    }

    /* category chips */
    if (catsWrap) {
      var used = {};
      state.models.forEach(function (m) { used[m.cat] = 1; });
      var html = '<button class="rail-chip is-on" data-cat="all">सभी</button>';
      window.VaaniCatalog.categories().forEach(function (c) {
        if (!used[c.id]) return;
        html += '<button class="rail-chip" data-cat="' + c.id + '">' + c.label + '</button>';
      });
      catsWrap.innerHTML = html;
      catsWrap.querySelectorAll('.rail-chip').forEach(function (b) {
        b.addEventListener('click', function () {
          state.category = b.dataset.cat;
          catsWrap.querySelectorAll('.rail-chip').forEach(function (x) { x.classList.toggle('is-on', x === b); });
          renderList();
        });
      });
    }
    renderList();
  }

  function renderList() {
    var listWrap = $('railList');
    var q = state.query.trim().toLowerCase();
    var list = state.models.filter(function (m) {
      if (state.category !== 'all' && m.cat !== state.category) return false;
      if (!q) return true;
      return (m.id + ' ' + m.vendor + ' ' + m.blurb + ' ' + m.cat).toLowerCase().indexOf(q) >= 0;
    });

    if (!list.length) {
      listWrap.innerHTML = '<div class="rail-empty"><p>कोई मॉडल नहीं मिला।</p></div>';
      return;
    }

    listWrap.innerHTML = list.map(function (m) {
      var used = window.VaaniCatalog.usageOf(m.id);
      var flags = [];
      if (m.context) flags.push('ctx ' + (m.context >= 1000 ? (m.context / 1000) + 'k' : m.context));
      if (m.thinking) flags.push('सोच');
      if (m.tools) flags.push('tools');
      if (!m.available) flags.push('खाते में नहीं');
      return '<article class="rail-card' + (m.available ? '' : ' is-locked') + '" data-id="' + m.id + '">' +
        '<span class="rail-logo" style="--c:' + m.color + '">' + m.mark + '</span>' +
        '<span class="rail-card-main">' +
          '<strong class="rail-name">' + m.id + '</strong>' +
          '<small class="rail-blurb">' + m.blurb + '</small>' +
          '<span class="rail-tags">' +
            '<i class="rail-tag">' + m.vendor + '</i>' +
            '<i class="rail-tag">' + (catLabel(m.cat)) + '</i>' +
            (used ? '<i class="rail-tag is-use">आपका उपयोग ' + used + '×</i>' : '') +
          '</span>' +
        '</span>' +
        '<span class="rail-chev" aria-hidden="true">›</span>' +
        '<span class="rail-detail">' +
          '<span class="rail-detail-row">काम: ' + m.blurb + '</span>' +
          '<span class="rail-detail-row">पहचान: ' + m.id + '</span>' +
          '<span class="rail-detail-row">वर्ग: ' + catLabel(m.cat) + ' · ' + m.vendor + '</span>' +
          (flags.length ? '<span class="rail-detail-row">विशेषताएँ: ' + flags.join(' · ') + '</span>' : '') +
          '<span class="rail-detail-row">आपका उपयोग: ' + used + ' बार' + (used ? ' (इसी ब्राउज़र में)' : ' (अभी नहीं)') + '</span>' +
          (m.available
            ? '<button class="btn-primary rail-pick" data-pick="' + m.id + '">इसे चुनें</button>'
            : '<span class="rail-locked-note">यह मॉडल आपके खाते में नहीं है — कुंजी डालने पर सूची बदल जाएगी।</span>') +
        '</span>' +
      '</article>';
    }).join('');

    listWrap.querySelectorAll('.rail-card').forEach(function (card) {
      var pick = card.querySelector('.rail-pick');
      if (pick) {
        pick.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.VaaniApp && window.VaaniApp.pickModel) window.VaaniApp.pickModel(pick.dataset.pick);
          closeDrawer();
        });
      }
      card.addEventListener('pointerdown', function () {
        clearTimeout(cardTimer);
        cardTimer = setTimeout(function () {
          card.classList.add('is-open');
          if (navigator.vibrate) navigator.vibrate(12);
        }, 420);
      });
      ['pointerup', 'pointercancel', 'pointerleave', 'pointermove'].forEach(function (ev) {
        card.addEventListener(ev, function () { clearTimeout(cardTimer); });
      });
      card.addEventListener('click', function () {
        if (!card.classList.contains('is-open')) card.classList.add('is-open');
      });
    });
  }

  function catLabel(cat) {
    var list = window.VaaniCatalog.categories();
    for (var i = 0; i < list.length; i++) if (list[i].id === cat) return list[i].label;
    return 'अन्य';
  }

  function openKeys() {
    var btn = $('openKeys');
    if (btn) btn.click();
  }

  /* ── होल्ड (दबाए रखो) ─────────────────────────────── */
  function startHold() {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () {
      if (navigator.vibrate) navigator.vibrate(18);
      holdOpened = true;
      openDrawer();
    }, 460);
  }
  function endHold() { clearTimeout(holdTimer); }

  line.addEventListener('pointerdown', startHold);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    line.addEventListener(ev, endHold);
  });
  line.addEventListener('click', function () {
    // होल्ड के बाद छोड़ने पर click भी आता है — उससे ड्रॉअर तुरंत बंद नहीं होना चाहिए।
    if (holdOpened) { holdOpened = false; return; }
    if (drawer.hidden) openDrawer(); else closeDrawer();
  });
  line.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(); }
  });

  $('railClose').addEventListener('click', closeDrawer);
  $('railSearch').addEventListener('input', function (e) {
    state.query = e.target.value;
    renderList();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
  });

  window.VaaniRail = { open: openDrawer, close: closeDrawer, reload: loadModels, refreshUsage: renderList };
})();
