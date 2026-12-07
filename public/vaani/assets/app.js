/* ═══════════════════════════════════════════════════════════════
   वाणी — client (liquid glass)
   · Google sign-in (Firebase Auth)
   · टेक्स्ट चैट: Gemini (SSE) या OpenAI-कॉम्पैटिबल (SSE)
   · चित्र-निर्माण: Gemini image model या /images/generations
   · कुंजी: अलग विंडो (keys.html), इसी origin के localStorage में
   · नीचे का पैनल = स्क्रीन पर चल रहे SDF का असली सोर्स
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

  var state = {
    config: loadConfig(),
    mode: 'talk',
    history: [],
    images: [],
    busy: false,
    firebase: null,
    user: null,
    scene: null,
    sceneOverride: null,
  };

  var $ = function (id) { return document.getElementById(id); };
  var thread = $('thread'), gallery = $('gallery'), work = $('work');
  var input = $('input'), sendBtn = $('sendBtn'), composer = $('composer');
  var notice = $('notice'), codeBody = $('codeBody'), codeFile = $('codeFile');
  var orbSign = $('orbSign');

  /* ── config ────────────────────────────────────────── */
  function loadConfig() {
    var cfg = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var raw = localStorage.getItem(CONFIG_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        Object.keys(DEFAULTS).forEach(function (k) {
          if (!saved || saved[k] === undefined) return;
          if (k === 'provider' || k === 'remember') cfg[k] = saved[k];
          else Object.keys(DEFAULTS[k]).forEach(function (sub) {
            if (saved[k] && saved[k][sub] !== undefined && saved[k][sub] !== '') cfg[k][sub] = saved[k][sub];
          });
        });
        if (saved.remember === false) cfg.remember = false;
      }
    } catch (e) {}
    return cfg;
  }
  function activeProvider() { return state.config.provider; }
  var LABELS = { gemini: 'जेमिनी', openai: 'OpenAI', nvidia: 'NVIDIA' };
  function providerLabel() { return LABELS[activeProvider()] || 'Provider'; }
  /* OpenAI-कॉम्पैटिबल सेक्शन: OpenAI और NVIDIA दोनों */
  function oaiCfg() { return state.config[activeProvider()] || state.config.openai; }
  function hasKey() {
    return !!(activeProvider() === 'gemini' ? state.config.gemini.apiKey : oaiCfg().apiKey);
  }
  function chatModel() { return activeProvider() === 'gemini' ? state.config.gemini.chatModel : oaiCfg().chatModel; }
  function imageModel() { return activeProvider() === 'gemini' ? state.config.gemini.imageModel : (oaiCfg().imageModel || ''); }

  /* ── chrome ────────────────────────────────────────── */
  function paintChrome() {
    $('providerName').textContent = providerLabel();
    $('providerState').textContent = hasKey() ? 'तैयार' : 'कुंजी डालें';
    $('modeIco').textContent = state.mode === 'talk' ? '💬' : '🎨';
    $('modeLabel').textContent = state.mode === 'talk' ? 'बात' : 'चित्र';
    $('modeValue').textContent = state.mode === 'talk' ? chatModel() : imageModel();
    $('orbArt').classList.toggle('is-on', state.mode === 'art');
    $('heroSub').innerHTML = state.mode === 'talk'
      ? 'बात करो — <b>' + providerLabel() + '</b> से, ' + chatModel()
      : 'चित्र बनाओ — <b>' + imageModel() + '</b> से';
    if (state.scene) state.scene.scene(state.sceneOverride || state.mode);
    var hint = $('emptyHint');
    if (hint) hint.hidden = state.history.length > 0;
    paintCode();
  }

  function say(text, kind) {
    notice.textContent = text;
    notice.className = 'notice' + (kind === 'ok' ? ' is-ok' : '');
    notice.hidden = false;
    clearTimeout(say._t);
    say._t = setTimeout(function () { notice.hidden = true; }, 6000);
  }

  /* ── syntax highlight (the panel shows real source) ── */
  var KEYWORDS = /\b(const|let|var|return|for|of|in|if|else|function|new|class|this|async|await|try|catch|throw|while|break|continue|import|export|from|typeof|true|false|null|undefined)\b/g;
  function highlight(code) {
    var out = '';
    code.split('\n').forEach(function (line, i) {
      var body;
      var comment = line.indexOf('//');
      if (comment >= 0) {
        body = esc(line.slice(0, comment)) + '<span class="tok-com">' + esc(line.slice(comment)) + '</span>';
      } else {
        body = esc(line)
          .replace(/(&lt;[^&]*&gt;)/g, '$1')
          .replace(/'([^']*)'/g, "<span class='tok-str'>'$1'</span>")
          .replace(KEYWORDS, '<span class="tok-key">$1</span>')
          .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
          .replace(/\b([A-Za-z_$][\w$]*)\s*\(/g, '<span class="tok-fn">$1</span>(');
      }
      out += '<span class="ln">' + (i + 1) + '</span>' + body + '\n';
    });
    return out;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var lastSource = '';
  function paintCode() {
    if (!state.scene) return;
    var src = state.scene.source();
    if (src.code === lastSource) return;
    lastSource = src.code;
    codeFile.textContent = src.file;
    codeBody.innerHTML = highlight(src.code);
  }

  /* ── messages ──────────────────────────────────────── */
  function addMessage(role, text, opts) {
    opts = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + (role === 'user' ? 'is-me' : 'is-ai') + (opts.error ? ' is-error' : '');
    var roleEl = document.createElement('p');
    roleEl.className = 'msg-role';
    roleEl.textContent = role === 'user' ? 'आप' : 'वाणी';
    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = text;
    wrap.appendChild(roleEl);
    wrap.appendChild(bubble);
    thread.appendChild(wrap);
    var hint = $('emptyHint');
    if (hint) hint.hidden = true;
    work.scrollTop = work.scrollHeight;
    return { wrap: wrap, bubble: bubble };
  }
  function typingBubble() {
    var m = addMessage('ai', '');
    var t = document.createElement('span');
    t.className = 'typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    m.bubble.appendChild(t);
    work.scrollTop = work.scrollHeight;
    return m;
  }
  function setBubbleText(bubble, text) {
    bubble.textContent = text;
    work.scrollTop = work.scrollHeight;
  }

  /* ── gallery ───────────────────────────────────────── */
  function addImageCard(dataUrl, prompt) {
    var fig = document.createElement('figure');
    var img = document.createElement('img');
    img.src = dataUrl;
    img.alt = prompt || 'बना हुआ चित्र';
    var cap = document.createElement('figcaption');
    cap.textContent = prompt || '';
    fig.appendChild(img);
    fig.appendChild(cap);
    gallery.insertBefore(fig, gallery.firstChild);
    gallery.hidden = false;
    state.images.unshift({ dataUrl: dataUrl, prompt: prompt });
  }

  /* ── providers ─────────────────────────────────────── */
  async function errorText(res) {
    var txt = '';
    try { txt = await res.text(); } catch (e) {}
    var msg = '';
    try {
      var obj = JSON.parse(txt);
      msg = (obj.error && (obj.error.message || obj.error)) || obj.message || '';
    } catch (e) { msg = txt.slice(0, 300); }
    return msg ? providerLabel() + ': ' + msg : providerLabel() + ': HTTP ' + res.status;
  }

  async function openAiCall(path, payload, stream) {
    var cfg = oaiCfg();
    var base = String(cfg.baseUrl || '').replace(/\/+$/, '');
    var url = base + path;
    var headers = { 'content-type': 'application/json' };
    if (cfg.apiKey) headers.authorization = 'Bearer ' + cfg.apiKey;
    if (stream) headers.accept = 'text/event-stream';
    try {
      // NVIDIA jaise providers CORS band rakhte hain — wahan seedha proxy par jate hain.
      if (cfg.proxyOnly) throw new TypeError('proxy only');
      var direct = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(payload) });
      if (!direct.ok) throw new Error(await errorText(direct));
      return direct;
    } catch (e) {
      if (e instanceof TypeError) {
        var res = await fetch(window.VaaniProxyPath(), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            url: url, method: 'POST',
            headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.apiKey, accept: stream ? 'text/event-stream' : 'application/json' },
            body: payload,
          }),
        });
        if (!res.ok) throw new Error(await errorText(res));
        return res;
      }
      throw e;
    }
  }

  function geminiUrl(model, action) {
    var key = encodeURIComponent(state.config.gemini.apiKey);
    var verb = action === 'stream' ? ':streamGenerateContent?alt=sse&key=' : ':generateContent?key=';
    return 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + verb + key;
  }
  function geminiBody(text) {
    var contents = state.history.map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] };
    });
    contents.push({ role: 'user', parts: [{ text: text }] });
    return {
      contents: contents,
      systemInstruction: { parts: [{ text: 'आप वाणी हैं — सीधे-सादे, कुशल सहायक। उत्तर हिंदी (या उपयोगकर्ता की भाषा) में दें। छोटे पैराग्राफ़, स्पष्ट शब्द।' }] },
      generationConfig: { temperature: 0.75, maxOutputTokens: 2048 },
    };
  }

  async function geminiStream(text, onChunk) {
    var res = await fetch(geminiUrl(state.config.gemini.chatModel, 'stream'), {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(geminiBody(text)),
    });
    if (!res.ok) throw new Error(await errorText(res));
    return readSSE(res, function (obj) {
      var out = '';
      var cands = obj.candidates || [];
      for (var c = 0; c < cands.length; c++) {
        var parts = (cands[c].content && cands[c].content.parts) || [];
        for (var p = 0; p < parts.length; p++) if (parts[p].text) out += parts[p].text;
      }
      return out;
    }, onChunk);
  }

  async function openAiStream(text, onChunk) {
    var msgs = state.history.map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', content: m.text }; });
    msgs.push({ role: 'user', content: text });
    var res = await openAiCall('/chat/completions', {
      model: oaiCfg().chatModel, messages: msgs, stream: true, temperature: 0.75,
    }, true);
    return readSSE(res, function (obj) {
      var ch = obj.choices || [];
      if (ch[0] && ch[0].delta && ch[0].delta.content) return ch[0].delta.content;
      if (ch[0] && ch[0].message && ch[0].message.content) return ch[0].message.content;
      return '';
    }, onChunk);
  }

  async function readSSE(res, pick, onChunk) {
    var reader = res.body.getReader();
    var decoder = new TextDecoder('utf-8');
    var buf = '', full = '';
    for (;;) {
      var chunk = await reader.read();
      if (chunk.done) break;
      buf += decoder.decode(chunk.value, { stream: true });
      var parts = buf.split('\n\n');
      buf = parts.pop();
      for (var i = 0; i < parts.length; i++) {
        var line = parts[i].trim();
        if (line.indexOf('data:') !== 0) continue;
        var json = line.slice(5).trim();
        if (!json || json === '[DONE]') continue;
        var delta = '';
        try { delta = pick(JSON.parse(json)); } catch (e) { continue; }
        if (delta) { full += delta; onChunk(full); }
      }
    }
    return full;
  }

  async function geminiImage(text) {
    var res = await fetch(geminiUrl(state.config.gemini.imageModel, 'generate'), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: text }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });
    if (!res.ok) throw new Error(await errorText(res));
    var obj = await res.json();
    var cands = obj.candidates || [];
    for (var c = 0; c < cands.length; c++) {
      var parts = (cands[c].content && cands[c].content.parts) || [];
      for (var p = 0; p < parts.length; p++) {
        var inline = parts[p].inlineData || parts[p].inline_data;
        if (inline && inline.data) {
          return { dataUrl: 'data:' + (inline.mimeType || inline.mime_type || 'image/png') + ';base64,' + inline.data, text: parts[p].text || '' };
        }
      }
    }
    var blocked = obj.promptFeedback && obj.promptFeedback.blockReason;
    throw new Error(blocked ? 'यह प्रॉम्प्ट सुरक्षा-नीति में रोक दिया गया।' : 'चित्र नहीं बना। प्रॉम्प्ट थोड़ा और स्पष्ट करें।');
  }

  async function openAiImage(text) {
    var res = await openAiCall('/images/generations', {
      model: oaiCfg().imageModel, prompt: text, n: 1, size: '1024x1024',
    }, false);
    var obj = await res.json();
    var d = (obj.data && obj.data[0]) || obj;
    if (d.b64_json) return { dataUrl: 'data:image/png;base64,' + d.b64_json, text: '' };
    if (d.url) return { dataUrl: d.url, text: '' };
    throw new Error('इस प्रोवाइडर ने चित्र नहीं लौटाया।');
  }

  /* ── उपयोग गिनना ───────────────────────────────────── */
  function noteUsed(id) {
    if (!id || !window.VaaniCatalog) return;
    window.VaaniCatalog.bump(id);
    if (window.VaaniRail && window.VaaniRail.refreshUsage) window.VaaniRail.refreshUsage();
  }

  /* ── send ──────────────────────────────────────────── */
  async function send() {
    if (state.busy) return;
    var text = input.value.trim();
    if (!text) return;
    if (!hasKey()) { say('पहले कुंजी डालें — अलग विंडो खुल रही है।'); openKeys(); return; }

    input.value = '';
    input.style.height = 'auto';
    state.busy = true;
    sendBtn.disabled = true;

    var isArt = state.mode === 'art';
    addMessage('user', text);
    state.history.push({ role: 'user', text: text });

    var bubble = typingBubble();
    try {
      if (isArt) {
        setBubbleText(bubble.bubble, 'चित्र बन रहा है…');
        var out = activeProvider() === 'gemini' ? await geminiImage(text) : await openAiImage(text);
        addImageCard(out.dataUrl, text);
        noteUsed(imageModel());
        setBubbleText(bubble.bubble, out.text ? out.text : 'चित्र तैयार है।');
      } else {
        var full = '';
        var paint = function (t) { setBubbleText(bubble.bubble, t); };
        full = activeProvider() === 'gemini' ? await geminiStream(text, paint) : await openAiStream(text, paint);
        if (!full) full = '(कोई उत्तर नहीं मिला)';
        setBubbleText(bubble.bubble, full);
        state.history.push({ role: 'model', text: full });
        noteUsed(chatModel());
      }
    } catch (err) {
      bubble.wrap.classList.add('is-error');
      setBubbleText(bubble.bubble, (err && err.message) ? err.message : 'कुछ गड़बड़ हो गई।');
      if (state.history[state.history.length - 1] && state.history[state.history.length - 1].role === 'user') state.history.pop();
      say('कुंजी/मॉडल जाँचें — कुंजी की खिड़की में।');
    } finally {
      state.busy = false;
      sendBtn.disabled = false;
      paintChrome();
      input.focus();
    }
  }

  /* ── keys window ───────────────────────────────────── */
  function openKeys() {
    flashScene('keys');
    var win = window.open('./keys.html', 'vaani_keys', 'width=760,height=880,menubar=no,toolbar=no');
    if (!win) say('पॉपअप ब्लॉक है — पॉपअप की अनुमति दें।');
    else { try { win.focus(); } catch (e) {} }
  }
  function flashScene(name) {
    state.sceneOverride = name;
    if (state.scene) state.scene.scene(name);
    paintCode();
    setTimeout(function () {
      state.sceneOverride = null;
      if (state.scene) state.scene.scene(state.mode);
      paintCode();
    }, 2200);
  }

  window.addEventListener('storage', function (e) {
    if (e.key === CONFIG_KEY) { state.config = loadConfig(); paintChrome(); }
  });
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'vaani:config' || !e.data.config) return;
    state.config = e.data.config;
    paintChrome();
  });

  /* ── Firebase auth ─────────────────────────────────── */
  function firebaseReady(fb) { return !!(fb && fb.apiKey && fb.authDomain && fb.projectId && fb.appId); }
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  async function initFirebase() {
    var fb = state.config.firebase;
    if (!firebaseReady(fb)) return;
    try {
      await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');
      if (!window.firebase) throw new Error('sdk');
      if (!window.firebase.apps || !window.firebase.apps.length) window.firebase.initializeApp(fb);
      state.firebase = window.firebase.auth();
      state.firebase.onAuthStateChanged(function (user) {
        state.user = user;
        if (user) {
          orbSign.innerHTML = '<img src="' + (user.photoURL || '') + '" alt="" />';
          orbSign.title = user.displayName || 'सदस्य';
        } else {
          orbSign.textContent = 'G';
          orbSign.title = 'Google से जुड़ें';
        }
      });
    } catch (e) {
      console.warn('Firebase लोड नहीं हुआ:', e);
    }
  }
  async function signIn() {
    flashScene('sign');
    if (!state.firebase) { say('साइन-इन के लिए Firebase कॉन्फ़िग चाहिए — कुंजी की खिड़की में भरें।'); openKeys(); return; }
    try {
      var provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await state.firebase.signInWithPopup(provider);
    } catch (e) {
      say('साइन-इन नहीं हो पाया: ' + (e && e.message ? e.message : 'अज्ञात कारण'));
    }
  }

  /* ── wiring ────────────────────────────────────────── */
  function wire() {
    composer.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
    });
    input.addEventListener('input', function () {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 110) + 'px';
    });
    $('modePill').addEventListener('click', function () {
      state.mode = state.mode === 'talk' ? 'art' : 'talk';
      paintChrome();
      input.focus();
    });
    $('orbArt').addEventListener('click', function () {
      state.mode = state.mode === 'art' ? 'talk' : 'art';
      paintChrome();
    });
    $('orbKeys').addEventListener('click', openKeys);
    $('providerPill').addEventListener('click', openKeys);
    $('orbSign').addEventListener('click', signIn);
    $('orbCopy').addEventListener('click', function () {
      var bubbles = thread.querySelectorAll('.msg.is-ai .msg-bubble');
      if (!bubbles.length) { say('कॉपी करने के लिए कोई जवाब नहीं है।'); return; }
      var text = bubbles[bubbles.length - 1].textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say('जवाब कॉपी हो गया।', 'ok'); });
      else say('इस ब्राउज़र में कॉपी उपलब्ध नहीं।');
    });
    $('orbClear').addEventListener('click', function () {
      state.history = [];
      thread.innerHTML = '';
      state.images = [];
      gallery.innerHTML = '';
      gallery.hidden = true;
      say('बातचीत साफ़ हो गई।', 'ok');
    });
  }

  /* ── बाहर से इस्तेमाल (मॉडल रेल) ──────────────────── */
  window.VaaniApp = {
    getConfig: function () { return state.config; },
    pickModel: function (id) {
      state.config.nvidia.chatModel = id;
      state.config.provider = 'nvidia';
      try { localStorage.setItem(CONFIG_KEY, JSON.stringify(state.config)); } catch (e) {}
      paintChrome();
      say('मॉडल चुना: ' + id, 'ok');
    },
  };

  wire();
  if (window.VaaniSDF) {
    state.scene = window.VaaniSDF.create($('sceneCanvas'), 'talk');
    setInterval(paintCode, 900);
  }
  paintChrome();
  initFirebase();
  if (!hasKey()) say('शुरू करने के लिए अपनी API कुंजी डालें — 🗝️ दबाएँ।');
})();
