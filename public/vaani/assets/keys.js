/* ═══════════════════════════════════════════════════════════════
   वाणी — कुंजी की खिड़की (अलग विंडो)
   कुंजियाँ यहाँ डाली जाती हैं। सहेजने पर:
   · "याद रखें" चालू  → localStorage (मुख्य विंडो को storage इवेंट से मिल जाता है)
   · "याद रखें" बंद   → सिर्फ़ इस विंडो के memory में + opener को postMessage
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var CONFIG_KEY = 'vaani.config.v1';

  var DEFAULTS = {
    provider: 'gemini',
    gemini: { apiKey: '', chatModel: 'gemini-2.5-flash', imageModel: 'gemini-2.5-flash-image' },
    openai: { baseUrl: 'https://api.xkiro.com/v1', apiKey: '', chatModel: 'mistralai/mistral-small-2603', imageModel: 'gpt-image-1' },
    nvidia: { baseUrl: 'https://integrate.api.nvidia.com/v1', apiKey: '', chatModel: 'nvidia/nemotron-3.5-bolt-e4b', imageModel: '', proxyOnly: true },
    firebase: { apiKey: '', authDomain: '', projectId: '', appId: '' },
    remember: true,
  };

  var cfg = JSON.parse(JSON.stringify(DEFAULTS));
  var memoryOnly = JSON.parse(JSON.stringify(DEFAULTS));

  var $ = function (id) { return document.getElementById(id); };

  function load() {
    try {
      var raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      Object.keys(DEFAULTS).forEach(function (k) {
        if (!saved || saved[k] === undefined) return;
        if (k === 'provider' || k === 'remember') cfg[k] = saved[k];
        else Object.keys(DEFAULTS[k]).forEach(function (sub) {
          if (saved[k] && saved[k][sub] !== undefined && saved[k][sub] !== '') cfg[k][sub] = saved[k][sub];
        });
      });
    } catch (e) {}
  }

  function fill() {
    $('geminiKey').value = cfg.gemini.apiKey || '';
    $('geminiChatModel').value = cfg.gemini.chatModel || DEFAULTS.gemini.chatModel;
    $('geminiImageModel').value = cfg.gemini.imageModel || DEFAULTS.gemini.imageModel;
    $('oaiBase').value = cfg.openai.baseUrl || DEFAULTS.openai.baseUrl;
    $('oaiKey').value = cfg.openai.apiKey || '';
    $('oaiChatModel').value = cfg.openai.chatModel || DEFAULTS.openai.chatModel;
    $('oaiImageModel').value = cfg.openai.imageModel || DEFAULTS.openai.imageModel;
    $('nvBase').value = cfg.nvidia.baseUrl || DEFAULTS.nvidia.baseUrl;
    $('nvKey').value = cfg.nvidia.apiKey || '';
    $('nvChatModel').value = cfg.nvidia.chatModel || DEFAULTS.nvidia.chatModel;
    $('fbApiKey').value = cfg.firebase.apiKey || '';
    $('fbAuthDomain').value = cfg.firebase.authDomain || '';
    $('fbProjectId').value = cfg.firebase.projectId || '';
    $('fbAppId').value = cfg.firebase.appId || '';
    $('remember').checked = cfg.remember !== false;
    setProvider(cfg.provider || 'gemini');
  }

  function setProvider(p) {
    cfg.provider = p;
    document.querySelectorAll('[data-provider]').forEach(function (b) {
      var on = b.dataset.provider === p;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.kgroup[data-for]').forEach(function (g) { g.hidden = g.dataset.for !== p; });
  }

  function collect() {
    var next = JSON.parse(JSON.stringify(memoryOnly));
    next.provider = cfg.provider;
    next.remember = $('remember').checked;
    next.gemini.apiKey = $('geminiKey').value.trim();
    next.gemini.chatModel = $('geminiChatModel').value.trim() || DEFAULTS.gemini.chatModel;
    next.gemini.imageModel = $('geminiImageModel').value.trim() || DEFAULTS.gemini.imageModel;
    next.openai.baseUrl = $('oaiBase').value.trim() || DEFAULTS.openai.baseUrl;
    next.openai.apiKey = $('oaiKey').value.trim();
    next.openai.chatModel = $('oaiChatModel').value.trim() || DEFAULTS.openai.chatModel;
    next.openai.imageModel = $('oaiImageModel').value.trim() || DEFAULTS.openai.imageModel;
    next.nvidia.baseUrl = $('nvBase').value.trim() || DEFAULTS.nvidia.baseUrl;
    next.nvidia.apiKey = $('nvKey').value.trim();
    next.nvidia.chatModel = $('nvChatModel').value.trim() || DEFAULTS.nvidia.chatModel;
    next.firebase.apiKey = $('fbApiKey').value.trim();
    next.firebase.authDomain = $('fbAuthDomain').value.trim();
    next.firebase.projectId = $('fbProjectId').value.trim();
    next.firebase.appId = $('fbAppId').value.trim();
    return next;
  }

  function save() {
    var next = collect();
    memoryOnly = next;
    cfg = JSON.parse(JSON.stringify(next));

    if (next.remember) {
      try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
      } catch (e) {
        $('savedNote').textContent = 'सहेजा नहीं जा सका: ' + e.message;
        return;
      }
      $('savedNote').textContent = 'सहेजा गया ✓';
    } else {
      try { localStorage.removeItem(CONFIG_KEY); } catch (e) {}
      $('savedNote').textContent = 'याद नहीं रखा — सिर्फ़ इस सत्र के लिए';
    }

    if (window.opener && !window.opener.closed) {
      try { window.opener.postMessage({ type: 'vaani:config', config: next }, '*'); } catch (e) {}
    }
    paintStatus();
    setTimeout(function () { $('savedNote').textContent = ''; }, 4000);
  }

  function paintStatus() {
    var hasGem = !!cfg.gemini.apiKey, hasOai = !!cfg.openai.apiKey, hasFb = !!(cfg.firebase.apiKey && cfg.firebase.projectId);
    var seal = $('seal'), line = $('statusLine');
    var active = cfg.provider === 'gemini' ? hasGem : hasOai;
    if (active) { seal.textContent = 'तैयार'; seal.className = 'seal is-on'; }
    else { seal.textContent = 'कुंजी चाहिए'; seal.className = 'seal is-off'; }
    var hasNv = !!cfg.nvidia.apiKey;
    line.textContent = 'जेमिनी ' + (hasGem ? '✓' : '✗') + '  ·  OpenAI ' + (hasOai ? '✓' : '✗') + '  ·  NVIDIA ' + (hasNv ? '✓' : '✗') + '  ·  Google साइन-इन ' + (hasFb ? '✓' : '✗');
  }

  function clearAll() {
    try { localStorage.removeItem(CONFIG_KEY); } catch (e) {}
    memoryOnly = JSON.parse(JSON.stringify(DEFAULTS));
    cfg = JSON.parse(JSON.stringify(DEFAULTS));
    fill();
    $('savedNote').textContent = 'सब मिटा दिया';
    paintStatus();
    if (window.opener && !window.opener.closed) {
      try { window.opener.postMessage({ type: 'vaani:config', config: cfg }, '*'); } catch (e) {}
    }
  }

  document.querySelectorAll('[data-provider]').forEach(function (b) {
    b.addEventListener('click', function () { setProvider(b.dataset.provider); paintStatus(); });
  });
  document.querySelectorAll('[data-reveal]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = $(b.dataset.reveal);
      if (!f) return;
      f.type = f.type === 'password' ? 'text' : 'password';
      b.textContent = f.type === 'password' ? 'दिखाएँ' : 'छिपाएँ';
    });
  });
  /* NVIDIA के मॉडल खाते से लाए जाते हैं और सूची में भर दिए जाते हैं। */
  async function loadNvModels() {
    if (!$('nvKey') || !$('nvKey').value.trim()) return;
    var dl = $('nvModels');
    if (!dl) return;
    try {
      var list = await window.VaaniCatalog.fetchModels({ baseUrl: $('nvBase').value.trim(), apiKey: $('nvKey').value.trim() }, true);
      dl.innerHTML = list.map(function (m) { return '<option value="' + m.id + '"></option>'; }).join('');
      $('savedNote').textContent = list.length + ' मॉडल मिले';
    } catch (e) {
      dl.innerHTML = '';
    }
  }
  var nvBtn = document.createElement('button');
  nvBtn.type = 'button';
  nvBtn.className = 'btn-quiet';
  nvBtn.textContent = 'मॉडल सूची लाओ';
  nvBtn.addEventListener('click', loadNvModels);
  if ($('nvChatModel') && $('nvChatModel').parentNode) $('nvChatModel').parentNode.appendChild(nvBtn);

  $('saveBtn').addEventListener('click', save);
  $('clearBtn').addEventListener('click', clearAll);
  $('remember').addEventListener('change', function () { cfg.remember = $('remember').checked; paintStatus(); });

  load();
  fill();
  paintStatus();
})();
