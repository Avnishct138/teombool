/**
 * Jotform AI Agent (NEXI) — site integration.
 *
 * The agent itself is the Jotform widget (embed.js from cdn.jotfor.ms). This
 * module only wires it into the site so that it never fights the other
 * floating controls:
 *
 *   - the bubble is pushed ABOVE the bottom-right corner row
 *     (⚙ settings gear + 🌐 language switcher),
 *   - the pulse ring and the standing greeting bubble are switched off
 *     (the greeting only shows while the pointer is over the avatar),
 *   - while the chat is open the site's own corner controls step aside,
 *   - the widget can be switched off or removed completely from the ⚙ panel;
 *     the choice is remembered in this browser and the widget is then never
 *     loaded at all.
 *
 * Everything is served from the Worker (/teom/agent.css, /teom/agent.js) so
 * that pages with a strict CSP (the AGNi pages) can use it too.
 */

export const AGENT_ID = '01a250495d3870018b207fa79f4108e2272d';
export const AGENT_ROOT_ID = 'JotformAgent-' + AGENT_ID;
export const AGENT_EMBED_URL = 'https://cdn.jotfor.ms/agent/embedjs/' + AGENT_ID + '/embed.js';

/* ── styles ──────────────────────────────────────────────────────────── */

export const AGENT_CSS = [
'/* NEXI (Jotform agent) — corner layout + the settings gear. */',
'',
'/* 1. The bubble lives above the corner row, never on top of it. */',
'.embedded-agent-container{ bottom:64px !important; }',
'.ai-agent-chat-avatar-container{ padding-right:14px; }',
'',
'/* 2. Not annoying: no pulse ring, greeting only on hover. */',
'.ai-agent-chat-avatar-pulse{ display:none !important; }',
'.ai-agent-chat-avatar-container .ai-agent-chat-avatar-tooltip{',
'  opacity:0 !important; visibility:hidden; pointer-events:none;',
'  transition:opacity .15s ease, visibility .15s ease; }',
'.ai-agent-chat-avatar-container:hover .ai-agent-chat-avatar-tooltip{',
'  opacity:1 !important; visibility:visible; }',
'',
'/* 3. While the chat is open it owns the screen — the corner steps aside. */',
'body.teom-agent-open .teom-lang,',
'body.teom-agent-open #teom-gear,',
'body.teom-agent-open #agni-dev-assistant{ display:none !important; }',
'',
'/* 4. While the settings panel is open the bubble steps aside, and a widget',
'      that the visitor switched off stays hidden. The widget ROOT is hidden',
'      (not its inner container) — Jotform tears itself down when its own',
'      container disappears, and then it cannot be shown again. */',
'body.teom-agent-settings-open [id^="JotformAgent-"],',
'body.teom-agent-off [id^="JotformAgent-"]{ display:none !important; }',
'',
'/* 5. The gear: one small button next to the language switcher. */',
'#teom-gear{ position:fixed; right:14px; bottom:14px; z-index:2147483000;',
'  width:40px; height:40px; padding:0; display:inline-flex; align-items:center; justify-content:center;',
'  border-radius:999px; border:1px solid #2b4a5e; background:#0d1622; color:#e9f2f8;',
'  box-shadow:0 8px 24px #0006; cursor:pointer; }',
'#teom-gear:hover{ border-color:#7fe3c8; color:#7fe3c8; }',
'#teom-gear:focus-visible{ outline:3px solid #ffd27a; outline-offset:3px; }',
'#teom-gear{ font-size:19px; line-height:1; font-family:system-ui,-apple-system,sans-serif; }',
'#teom-gear[aria-expanded="true"]{ border-color:#7fe3c8; color:#7fe3c8; }',
'',
'/* 6. Make room for the gear: the language pill moves left. */',
'.teom-lang{ right:62px !important; }',
'',
'/* 7. The AGNi development assistant used to hide under the language pill —',
'      it moves to the bottom-left corner, where nothing else lives. */',
'#agni-assistant-toggle{ right:auto !important; left:14px !important; bottom:14px !important; }',
'@media (max-width:480px){ #agni-assistant-toggle{ left:12px !important; bottom:12px !important; } }',
'',
'/* 8. Pages with a bottom tab bar (Te\'o bool) lift the whole corner. */',
'body:has(.tabbar) .teom-lang{ bottom:84px !important; }',
'body:has(.tabbar) #teom-gear{ bottom:84px !important; }',
'body:has(.tabbar) .embedded-agent-container{ bottom:134px !important; }',
'',
'/* 9. The settings panel. */',
'#teom-gear-panel{ position:fixed; right:14px; bottom:66px; z-index:2147483001;',
'  width:min(88vw,300px); padding:14px; border-radius:14px;',
'  background:#0d1622; border:1px solid #2b4a5e; color:#e9f2f8;',
'  box-shadow:0 14px 40px #000a;',
'  font-family:"Noto Sans Devanagari","Noto Sans Bengali",system-ui,-apple-system,sans-serif;',
'  font-size:14px; line-height:1.45; }',
'#teom-gear-panel[hidden]{ display:none; }',
'#teom-gear-panel h3{ margin:0 0 4px; font-size:15px; }',
'#teom-gear-panel .teom-gear-note{ margin:8px 0 0; font-size:11.5px; color:#7d93a6; }',
'#teom-gear-panel .teom-gear-row{ display:flex; align-items:center; justify-content:space-between;',
'  gap:12px; padding:10px 0; border-top:1px solid #1d3a4d; }',
'#teom-gear-panel .teom-gear-label{ font-weight:600; }',
'#teom-gear-panel .teom-gear-state{ display:block; font-size:11.5px; color:#7d93a6; font-weight:400; }',
'#teom-gear-panel .teom-gear-sw{ position:relative; flex:none; width:44px; height:26px; padding:0;',
'  border-radius:999px; border:1px solid #2b4a5e; background:#16283a; cursor:pointer; }',
'#teom-gear-panel .teom-gear-sw::after{ content:""; position:absolute; top:3px; left:3px;',
'  width:18px; height:18px; border-radius:50%; background:#7d93a6; transition:transform .15s ease, background .15s ease; }',
'#teom-gear-panel .teom-gear-sw[aria-checked="true"]{ background:#16302c; border-color:#7fe3c8; }',
'#teom-gear-panel .teom-gear-sw[aria-checked="true"]::after{ transform:translateX(18px); background:#7fe3c8; }',
'#teom-gear-panel .teom-gear-sw:focus-visible{ outline:2px solid #ffd27a; outline-offset:2px; }',
'#teom-gear-panel .teom-gear-remove{ width:100%; margin-top:8px; padding:8px 12px; border-radius:10px;',
'  border:1px solid #7a3b3b; background:#2a1414; color:#ffb4a8; font:inherit; font-weight:600; cursor:pointer; }',
'#teom-gear-panel .teom-gear-remove:hover{ background:#3a1a1a; color:#ffd2cb; }',
'#teom-gear-panel .teom-gear-remove[hidden]{ display:none; }',
'',
'@media (max-width:560px){ #teom-gear{ right:10px; bottom:10px; }',
'  #teom-gear-panel{ right:10px; bottom:62px; }',
'  body:has(.tabbar) #teom-gear{ bottom:80px !important; } }',
'',
'/* 10. The widget must never trap clicks on the page. */',
'.embedded-agent-container{ pointer-events:none !important; }',
'.embedded-agent-container .ai-agent-chat-avatar-container{ pointer-events:auto !important; }',
].join('\n');

/* ── client script ────────────────────────────────────────────────────── */

export const AGENT_JS = [
'(function () {',
'  var AGENT_ID = ' + JSON.stringify(AGENT_ID) + ';',
'  var ROOT_ID = "JotformAgent-" + AGENT_ID;',
'  var EMBED_URL = "https://cdn.jotfor.ms/agent/embedjs/" + AGENT_ID + "/embed.js";',
'  var PREF_KEY = "teom.agent.pref";',
'  var doc = document;',
'',
'  var lang = (doc.documentElement.getAttribute("lang") || "hi").toLowerCase();',
'  var hi = lang.indexOf("hi") === 0;',
'  var T = hi ? {',
'    title: "सेटिंग्स",',
'    agent: "AI सहायक (NEXI)",',
'    on: "चालू",',
'    off: "बंद",',
'    stateOn: "चालू है — बाबल नीचे-दाईं ओर",',
'    stateOff: "बंद है",',
'    remove: "पूरी तरह हटाएँ",',
'    restore: "पुनः लाएँ",',
'    note: "हटाने के बाद यह इस ब्राउज़र में दोबारा खुलेगा नहीं।"',
'  } : {',
'    title: "Settings",',
'    agent: "AI assistant (NEXI)",',
'    on: "On",',
'    off: "Off",',
'    stateOn: "On — bubble in the bottom-right corner",',
'    stateOff: "Off",',
'    remove: "Remove completely",',
'    restore: "Bring it back",',
'    note: "Once removed, it will not load again in this browser."',
'  };',
'',
'  function pref() {',
'    try { return localStorage.getItem(PREF_KEY) || "on"; } catch (e) { return "on"; }',
'  }',
'  function setPref(v) {',
'    try { localStorage.setItem(PREF_KEY, v); } catch (e) {}',
'  }',
'',
'  /* The Jotform embed script may run only once per document (it declares',
'     top-level constants), so it is loaded once and never again. */',
'  function loadAgent() {',
'    if (pref() !== "on") return;',
'    if (root()) return; // already on the page',
'    if (window.__teomAgentScriptRan) return;',
'    window.__teomAgentScriptRan = true;',
'    var s = doc.createElement("script");',
'    s.src = EMBED_URL;',
'    s.async = true;',
'    s.defer = true;',
'    doc.head.appendChild(s);',
'  }',
'',
'  function root() { return doc.getElementById(ROOT_ID); }',
'',
'  function sync() {',
'    var p = pref();',
'    if (sw) {',
'      sw.setAttribute("aria-checked", p === "on" ? "true" : "false");',
'      state.textContent = p === "on" ? T.stateOn : T.stateOff;',
'    }',
'    if (removeBtn) {',
'      var removed = p === "removed";',
'      removeBtn.textContent = removed ? T.restore : T.remove;',
'      removeBtn.hidden = false;',
'    }',
'    if (p !== "on") {',
'      doc.body.classList.add("teom-agent-off");',
'      var r = root();',
'      if (r) r.style.display = "none";',
'    } else {',
'      doc.body.classList.remove("teom-agent-off");',
'      var r2 = root();',
'      if (r2) r2.style.display = "";',
'    }',
'  }',
'',
'  var sw = null, state = null, removeBtn = null, panel = null, gear = null;',
'',
'  function buildPanel() {',
'    panel = doc.createElement("div");',
'    panel.id = "teom-gear-panel";',
'    panel.hidden = true;',
'    panel.setAttribute("role", "dialog");',
'    panel.setAttribute("aria-label", T.title);',
'',
'    var h = doc.createElement("h3");',
'    h.textContent = T.title;',
'    panel.appendChild(h);',
'',
'    var row = doc.createElement("div");',
'    row.className = "teom-gear-row";',
'    var left = doc.createElement("span");',
'    left.className = "teom-gear-label";',
'    left.textContent = T.agent;',
'    state = doc.createElement("span");',
'    state.className = "teom-gear-state";',
'    left.appendChild(state);',
'    row.appendChild(left);',
'',
'    sw = doc.createElement("button");',
'    sw.type = "button";',
'    sw.className = "teom-gear-sw";',
'    sw.setAttribute("role", "switch");',
'    sw.setAttribute("aria-label", T.agent);',
'    sw.addEventListener("click", function () {',
'      var next = pref() === "on" ? "off" : "on";',
'      setPref(next);',
'      sync();',
'      if (next === "on") {',
'        var r = root();',
'        if (r) r.style.display = "";',
'        loadAgent();',
'      } else {',
'        var off = root();',
'        if (off) off.style.display = "none";',
'      }',
'    });',
'    row.appendChild(sw);',
'    panel.appendChild(row);',
'',
'    removeBtn = doc.createElement("button");',
'    removeBtn.type = "button";',
'    removeBtn.className = "teom-gear-remove";',
'    removeBtn.addEventListener("click", function () {',
'      if (pref() === "removed") {',
'        // Bring it back. The widget is still in the page, so showing it is',
'        // enough; if it was never loaded, load it (a fresh page only if the',
'        // Jotform script already ran in this document).',
'        setPref("on");',
'        sync();',
'        panel.hidden = true;',
'        gear.setAttribute("aria-expanded", "false");',
'        doc.body.classList.remove("teom-agent-settings-open");',
'        if (!root()) {',
'          if (window.__teomAgentScriptRan) {',
'            try { location.reload(); } catch (e) { location.href = location.href; }',
'          } else {',
'            loadAgent();',
'          }',
'        }',
'        return;',
'      }',
'      setPref("removed");',
'      sync();',
'    });',
'    panel.appendChild(removeBtn);',
'',
'    var note = doc.createElement("p");',
'    note.className = "teom-gear-note";',
'    note.textContent = T.note;',
'    panel.appendChild(note);',
'',
'    doc.body.appendChild(panel);',
'  }',
'',
'  function buildGear() {',
'    gear = doc.createElement("button");',
'    gear.id = "teom-gear";',
'    gear.type = "button";',
'    gear.setAttribute("aria-label", T.title);',
'    gear.setAttribute("aria-expanded", "false");',
'    gear.textContent = "\u2699";',
'    gear.addEventListener("click", function () {',
'      var open = panel.hidden;',
'      panel.hidden = !open;',
'      gear.setAttribute("aria-expanded", open ? "true" : "false");',
'      doc.body.classList.toggle("teom-agent-settings-open", open);',
'    });',
'    doc.addEventListener("click", function (e) {',
'      if (panel.hidden) return;',
'      if (panel.contains(e.target) || gear.contains(e.target)) return;',
'      panel.hidden = true;',
'      gear.setAttribute("aria-expanded", "false");',
'      doc.body.classList.remove("teom-agent-settings-open");',
'    });',
'    doc.body.appendChild(gear);',
'  }',
'',
'  /* The chat panel covers the screen — the corner controls step aside. */',
'  var ticks = 0;',
'  var timer = setInterval(function () {',
'    ticks++;',
'    var r = root();',
'    if (r) {',
'      var opened = r.querySelector(".embedded-agent-container.opened") !== null;',
'      doc.body.classList.toggle("teom-agent-open", opened);',
'      if (ticks > 120) clearInterval(timer);',
'    } else if (ticks > 120) {',
'      clearInterval(timer);',
'    }',
'  }, 500);',
'',
'  /* Identification helpers — used when the site has a logged-in user. */',
'  window.teomAgent = {',
'    identify: function (user) {',
'      if (!user) return;',
'      var payload = {',
'        userID: user.userID || user.id,',
'        userHash: user.userHash,',
'        metadata: user.metadata || {}',
'      };',
'      if (window.AgentClientSDK && window.AgentClientSDK.identifyUser) {',
'        try { window.AgentClientSDK.identifyUser(payload); return; } catch (e) {}',
'      }',
'      window._jfAgentIdentifiedUser = payload;',
'    },',
'    reset: function () {',
'      if (window.AgentClientSDK && window.AgentClientSDK.resetUser) {',
'        try { window.AgentClientSDK.resetUser(); } catch (e) {}',
'      }',
'    },',
'    get: pref,',
'    set: function (v) { setPref(v); sync(); }',
'  };',
'',
'  function start() {',
'    buildGear();',
'    buildPanel();',
'    sync();',
'    loadAgent();',
'  }',
'',
'  if (doc.readyState === "loading") {',
'    doc.addEventListener("DOMContentLoaded", start);',
'  } else {',
'    start();',
'  }',
'})();',
].join('\n');

/* ── injection ────────────────────────────────────────────────────────── */

/**
 * Add the agent stylesheet + client script to an HTML page.
 * The script decides on its own whether the widget may be loaded (the user
 * can switch it off or remove it in the ⚙ panel).
 */
export function injectAgentTags(html, lang) {
  if (!html || html.indexOf('teom/agent.js') !== -1) return html;
  const tag =
    '<link rel="stylesheet" href="/teom/agent.css">' +
    '<script src="/teom/agent.js" data-lang="' + (lang || 'hi') + '" defer></script>';
  const lower = html.toLowerCase();
  const b = lower.lastIndexOf('</body>');
  if (b !== -1) return html.slice(0, b) + tag + html.slice(b);
  const e = lower.lastIndexOf('</html>');
  if (e !== -1) return html.slice(0, e) + tag + html.slice(e);
  return html + tag;
}

/* ── CSP ──────────────────────────────────────────────────────────────── */

const AGENT_CSP = {
  'script-src': ['https://cdn.jotfor.ms', 'https://*.jotform.com'],
  'style-src': ["'self'", 'https://cdn.jotfor.ms'],
  'connect-src': ['https://cdn.jotfor.ms', 'https://*.jotform.com'],
  'frame-src': ['https://*.jotform.com'],
  'img-src': ['https://cdn.jotfor.ms', 'https://*.jotform.com', 'data:'],
  'media-src': ['https://*.jotform.com'],
  'font-src': ['https://cdn.jotfor.ms', 'https://*.jotform.com'],
};

/**
 * Widen the page CSP just enough for the agent widget (its script, its chat
 * frame, its avatar) and for our own stylesheet. Everything else stays as it
 * was.
 */
export function relaxCspForAgent(headers) {
  const csp = headers.get('content-security-policy');
  if (!csp) return headers;
  const directives = csp.split(';').map((d) => d.trim()).filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const directive of directives) {
    const name = directive.split(/\s+/)[0].toLowerCase();
    const extra = AGENT_CSP[name];
    if (!extra) {
      out.push(directive);
      continue;
    }
    seen.add(name);
    const sources = directive.split(/\s+/).slice(1).filter((s) => s !== "'none'");
    for (const source of extra) if (!sources.includes(source)) sources.push(source);
    if (name === 'script-src' && !sources.includes("'self'")) sources.unshift("'self'");
    out.push([name, ...sources].join(' '));
  }
  for (const [name, extra] of Object.entries(AGENT_CSP)) {
    if (!seen.has(name)) out.push([name, ...extra].join(' '));
  }
  headers.set('content-security-policy', out.join('; '));
  return headers;
}
