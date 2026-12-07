/**
 * Te'o bool — route shim for the existing `teom` Worker.
 *
 * The pre-existing `teom` Worker (a 1-bit model research prototype) is preserved
 * verbatim in ./original-teom.mjs. This module only intercepts two namespaces:
 *
 *   /hi/teombool        → the Te'o bool chat window (+ owner address gate)
 *   /hi/teombool/api/*  → share / owner / user-id API (KV backed)
 *   /s/:id              → short share link (address gated across IP changes)
 *
 * Plus the AGNi Development Assistant (added 2026-11):
 *
 *   /hi/agni, /hi/agni/lab → original pages + assistant panel injected
 *   /api/agni/assistant/*  → assistant API (chat, challenge, approve, assets)
 *
 * Everything else is delegated untouched to the original worker.
 */
import orig from './original-teom.mjs';
import { handleVaaniProxy } from './vaani/proxy.mjs';
import APP_HTML from './generated/app-html.js';
import GATE_HTML from './generated/gate-html.js';
import {
  handleAssistantChallenge,
  handleAssistantChat,
  handleAssistantApprove,
  handleAssistantTools,
  handleAssistantIndex,
} from './agni/routes.mjs';
import { withAssistant, assistantAsset, ASSISTANT_API_BASE } from './agni/inject.mjs';
import {
  addHindiSwitcher,
  hasSwitcher,
  toLanguage,
  languageRequest,
  sourceForLanguagePath,
  languageCovers,
  languageSwitcher,
  injectSwitcher,
  LANGUAGES,
  TEXTBOOK_CHAPTERS,
} from './i18n/routes.mjs';
import { UKB_STUDY_GUIDE_EN } from './i18n/en/ukb-study-guide.mjs';
import { translateText, availableLanguages } from './i18n/translate.mjs';
import { ASSISTANT_JS } from './generated/assistant-assets.js';
import {
  AGENT_CSS,
  AGENT_JS,
  injectAgentTags,
  relaxCspForAgent,
} from './jotform/agent.mjs';

const APP_BASE = '/hi/teombool';
const API_BASE = '/hi/teombool/api';
const SHARE_TTL = 60 * 60 * 24 * 7; // 7 days
const OWNER_TTL = 60 * 60 * 24 * 365;
const GATE_COOKIE = 'tmb_gate';

const WORDS = ['NEON','LAMP','ORBIT','PULSE','ECHO','FLINT','HAZE','JADE','ONYX','RUNE','VAPOR','ZEN','EMBER','FROST','DELTA','NOVA'];
const FILE_WORDS = ['teom','bool','nimbus','quill','ember','drift','onyx','flux','vela','kite'];

const enc = new TextEncoder();

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const html = (body, status = 200, headers = {}) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

function randHex(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function num4() { return String(Math.floor(1000 + Math.random() * 9000)); }
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function hmac(secret, payload) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return [...new Uint8Array(sig)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function clientIp(req) {
  return req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || '0.0.0.0';
}
function cookieValue(req, name) {
  const raw = req.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

/* ── owner (address) record ─────────────────────────────── */
async function getOwner(env) {
  return env.TMB_SHARES.get('owner', 'json');
}
async function ownerAllows(env, req, ip) {
  const owner = await getOwner(env);
  if (!owner || !owner.enabled) return { ok: true, owner: null };
  if (owner.ip === ip) return { ok: true, owner };
  const token = cookieValue(req, GATE_COOKIE);
  if (token && owner.secret) {
    const [body, sig] = token.split('.');
    if (body && sig) {
      const expect = await hmac(owner.secret, body);
      if (safeEqual(sig, expect)) {
        let claims = null;
        try { claims = JSON.parse(atob(body)); } catch { claims = null; }
        if (claims && claims.e > Date.now()) return { ok: true, owner };
      }
    }
  }
  return { ok: false, owner };
}

/* ── API ─────────────────────────────────────────────────── */
async function handleApi(req, env, url) {
  const ip = clientIp(req);
  const route = url.pathname.slice(API_BASE.length) || '/';

  if (env.TMB_RL) {
    const { success } = await env.TMB_RL.limit({ key: ip });
    if (!success) return json({ ok: false, error: 'rate_limited' }, 429);
  }

  /* --- claim a user id to this address --- */
  if (route === '/claim' && req.method === 'POST') {
    const body = await readJson(req);
    const userId = String(body.userId || '').trim();
    if (!/^TB-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(userId)) return json({ ok: false, error: 'bad_user_id' }, 400);
    const prev = await env.TMB_SHARES.get('u:' + userId, 'json');
    await env.TMB_SHARES.put('u:' + userId, JSON.stringify({ ip, createdAt: prev?.createdAt || Date.now(), lastSeen: Date.now() }), { expirationTtl: OWNER_TTL });
    return json({ ok: true, userId, ip });
  }

  /* --- state: is the app locked for me? --- */
  if (route === '/state' && req.method === 'GET') {
    const owner = await getOwner(env);
    return json({
      ok: true,
      locked: !!(owner && owner.enabled),
      isOwner: !!(owner && owner.ip === ip),
      userId: url.searchParams.get('userId') || '',
    });
  }

  /* --- set / change / disable the owner address --- */
  if (route === '/owner' && req.method === 'POST') {
    const body = await readJson(req);
    const address = String(body.address || '').trim().toUpperCase();
    const owner = await getOwner(env);

    if (owner && owner.enabled) {
      const given = await sha256(address);
      if (!safeEqual(given, owner.addressHash)) return json({ ok: false, error: 'wrong_address' }, 403);
    }
    if (body.disable) {
      await env.TMB_SHARES.delete('owner');
      return json({ ok: true, enabled: false });
    }
    if (!/^[A-Z0-9]{2,16}-[0-9]{4}$/.test(address)) return json({ ok: false, error: 'bad_address' }, 400);

    const secret = owner?.secret || randHex(32);
    await env.TMB_SHARES.put('owner', JSON.stringify({
      enabled: true,
      ip,
      addressHash: await sha256(address),
      secret,
      createdAt: owner?.createdAt || Date.now(),
    }), { expirationTtl: OWNER_TTL });
    return json({ ok: true, enabled: true, address });
  }

  /* --- unlock with the owner address → set cookie --- */
  if (route === '/unlock' && req.method === 'POST') {
    const body = await readJson(req);
    const owner = await getOwner(env);
    if (!owner || !owner.enabled) return json({ ok: true });
    const given = await sha256(String(body.address || '').trim().toUpperCase());
    if (!safeEqual(given, owner.addressHash)) {
      await sleep(400);
      return json({ ok: false, error: 'wrong_address' }, 403);
    }
    const claims = btoa(JSON.stringify({ e: Date.now() + 30 * 864e5 }));
    const sig = await hmac(owner.secret, claims);
    return json({ ok: true }, 200, { 'set-cookie': `${GATE_COOKIE}=${claims}.${sig}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure` });
  }

  /* --- create a share --- */
  if (route === '/share' && req.method === 'POST') {
    const body = await readJson(req);
    const userId = String(body.userId || '').trim();
    const title = String(body.title || 'Te\'o bool').slice(0, 160);
    const text = String(body.text || '').slice(0, 4000);
    const meta = body.meta && typeof body.meta === 'object' ? body.meta : {};

    const id = `${pick(FILE_WORDS)}-${num4()}`;
    const addressCode = `${pick(WORDS)}-${num4()}`;
    const rec = {
      ownerId: userId,
      ip,
      addressHash: await sha256(addressCode),
      payload: { title, text, meta, createdAt: Date.now() },
      createdAt: Date.now(),
    };
    await env.TMB_SHARES.put('s:' + id, JSON.stringify(rec), { expirationTtl: SHARE_TTL });
    const origin = url.origin;
    return json({ ok: true, id, shortUrl: `${origin}/s/${id}`, addressCode, expiresIn: SHARE_TTL });
  }

  /* --- resolve a share --- */
  const m = route.match(/^\/share\/([A-Za-z0-9-]{3,40})$/);
  if (m && (req.method === 'GET' || req.method === 'POST')) {
    const id = m[1];
    const rec = await env.TMB_SHARES.get('s:' + id, 'json');
    if (!rec) return json({ ok: false, error: 'not_found' }, 404);
    const body = req.method === 'POST' ? await readJson(req) : {};
    const address = String(body.address ?? url.searchParams.get('address') ?? '').trim().toUpperCase();
    const sameIp = rec.ip === ip;
    if (sameIp) return json({ ok: true, id, payload: rec.payload, viaIp: true });
    if (address) {
      const given = await sha256(address);
      if (safeEqual(given, rec.addressHash)) return json({ ok: true, id, payload: rec.payload, viaAddress: true });
      await sleep(400);
      return json({ ok: false, error: 'wrong_address' }, 403);
    }
    return json({ ok: false, needAddress: true, id, title: rec.payload?.title || 'Te\'o bool' });
  }

  return json({ ok: false, error: 'not_found' }, 404);
}

async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── share short link ───────────────────────────────────── */
async function handleShortLink(req, env, url) {
  const id = url.pathname.slice(3);
  const ip = clientIp(req);
  const rec = await env.TMB_SHARES.get('s:' + id, 'json');
  if (!rec) return html(GATE_HTML.replace('/*__STATE__*/', JSON.stringify({ mode: 'missing' })), 404);

  const sameIp = rec.ip === ip;
  const state = {
    mode: sameIp ? 'granted' : 'gate',
    id,
    title: rec.payload?.title || "Te'o bool",
    text: rec.payload?.text || '',
    meta: rec.payload?.meta || {},
    createdAt: rec.createdAt,
    shortUrl: url.origin + '/s/' + id,
  };
  const htmlOut = GATE_HTML.replace('/*__STATE__*/', JSON.stringify(state).replace(/</g, '\\u003c'));
  return html(htmlOut, sameIp ? 200 : 200, {
    'x-tmb-share': id,
  });
}

const AGNI_PAGES = new Set(['/hi/agni', '/hi/agni/', '/hi/agni/lab', '/hi/agni/lab/']);

async function handleAssistantApi(request, env, path, url) {
  const route = path.slice(ASSISTANT_API_BASE.length) || '/';
  if (route === '/' || route === '') return handleAssistantIndex(request);
  if (route === '/challenge' || route === '/challenge/') return handleAssistantChallenge(request, env);
  if (route === '/chat' || route === '/chat/') return handleAssistantChat(request, env);
  if (route === '/approve' || route === '/approve/') return handleAssistantApprove(request, env);
  if (route === '/tools' || route === '/tools/') return handleAssistantTools(request);
  if (route === '/client.js' || route === '/client.js/') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const lang = (url.searchParams.get('lang') || 'hi').toLowerCase();
    if (lang === 'hi') return assistantAsset('js');
    const js = await translateText(ASSISTANT_JS, lang, env);
    return new Response(js, {
      headers: {
        'content-type': 'application/javascript; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'x-content-type-options': 'nosniff',
      },
    });
  }
  if (route === '/client.css' || route === '/client.css/') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    return assistantAsset('css');
  }
  return new Response(JSON.stringify({ error: 'not_found' }), {
    status: 404,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/* ── auto translation (machine) ─────────────────────────────────────── */

/**
 * The "Auto" row of the language dropdown is the free Google Translate
 * widget: it translates the page in the browser into any language the site
 * does not ship by hand. The widget lives in its own file so that no inline
 * script is needed (some pages of this site run a strict CSP), and so the
 * page language is read from <html lang> at runtime.
 */
const AUTO_TRANSLATE_JS = `/* Te'oM — the auto-translation layer of the language switcher.
 *
 * One entry point for every language: the switcher draws its own list of
 * machine-translated languages and drives GTranslate's engine through it, so
 * the reader never meets a 100-row native <select> (or two translation UIs).
 *
 * GTranslate's free widget is the engine. If it does not show up, the free
 * Google Translate widget takes over. Both are optional: the hand-written
 * languages of the site work without any of this.
 */
(function () {
  var EXTRA = 'af,sq,am,ar,hy,az,eu,be,bg,bs,ca,ceb,zh-CN,zh-TW,co,hr,cs,da,nl,eo,et,fi,fr,fy,gl,ka,de,el,he,ht,ha,haw,hu,is,ig,id,ga,it,ja,jv,kk,km,rw,ko,ku,ky,lo,la,lv,lt,lb,mk,mg,ms,mt,mi,mn,my,nb,ny,ps,fa,pl,pt,ro,ru,sm,gd,sr,st,sn,si,sk,sl,so,es,su,sw,sv,tl,tg,tm,tr,tk,uk,ur,ug,uz,vi,cy,xh,yi,yo,zu';
  /* The languages the site ships by hand: they are listed once, at the top. */
  var SITE_CODES = { hi: 1, en: 1, as: 1, or: 1, kn: 1, ks: 1, kok: 1, gu: 1, doi: 1, ta: 1, te: 1, ne: 1, pa: 1, bn: 1, brx: 1, mni: 1, mr: 1, ml: 1, mai: 1, sat: 1, sa: 1, sd: 1, ru: 1, pt: 1, fr: 1, de: 1, es: 1, it: 1, ar: 1, ja: 1, ko: 1, zh: 1, 'zh-CN': 1 };
  var KNOWN = { hi: 1, en: 1, as: 1, or: 1, kn: 1, ks: 1, kok: 1, gu: 1, doi: 1, ta: 1, te: 1, ne: 1, pa: 1, bn: 1, mr: 1, ml: 1, sd: 1, sa: 1 };
  var RTL = { ar: 1, he: 1, iw: 1, ur: 1, fa: 1, ps: 1, sd: 1, ku: 1, yi: 1, dv: 1, ug: 1, arc: 1 };
  var EN = {"af":"Afrikaans","sq":"Albanian","am":"Amharic","ar":"Arabic","hy":"Armenian","az":"Azerbaijani","eu":"Basque","be":"Belarusian","bg":"Bulgarian","bn":"Bengali","bs":"Bosnian","ca":"Catalan","ceb":"Cebuano","ny":"Chichewa","zh":"Chinese","co":"Corsican","hr":"Croatian","cs":"Czech","da":"Danish","nl":"Dutch","eo":"Esperanto","et":"Estonian","tl":"Filipino","fi":"Finnish","fr":"French","fy":"Frisian","gl":"Galician","ka":"Georgian","de":"German","el":"Greek","ht":"Haitian Creole","ha":"Hausa","haw":"Hawaiian","he":"Hebrew","hi":"Hindi","hmn":"Hmong","hu":"Hungarian","is":"Icelandic","ig":"Igbo","id":"Indonesian","ga":"Irish","it":"Italian","ja":"Japanese","jw":"Javanese","kn":"Kannada","kk":"Kazakh","km":"Khmer","rw":"Kinyarwanda","ko":"Korean","ku":"Kurdish","ky":"Kyrgyz","lo":"Lao","la":"Latin","lv":"Latvian","lt":"Lithuanian","lb":"Luxembourgish","mk":"Macedonian","mg":"Malagasy","ms":"Malay","ml":"Malayalam","mt":"Maltese","mi":"Maori","mr":"Marathi","mn":"Mongolian","my":"Myanmar","nb":"Norwegian","ne":"Nepali","no":"Norwegian","or":"Odia","ps":"Pashto","fa":"Persian","pl":"Polish","pt":"Portuguese","pa":"Punjabi","ro":"Romanian","ru":"Russian","sm":"Samoan","gd":"Scottish Gaelic","sr":"Serbian","st":"Sotho","sn":"Shona","sd":"Sindhi","si":"Sinhala","sk":"Slovak","sl":"Slovenian","so":"Somali","es":"Spanish","su":"Sundanese","sw":"Swahili","sv":"Swedish","tg":"Tajik","ta":"Tamil","tt":"Tatar","te":"Telugu","th":"Thai","tr":"Turkish","tk":"Turkmen","uk":"Ukrainian","ur":"Urdu","ug":"Uyghur","uz":"Uzbek","vi":"Vietnamese","cy":"Welsh","xh":"Xhosa","yi":"Yiddish","yo":"Yoruba","zu":"Zulu","ak":"Akan","bm":"Bambara","om":"Oromo","qu":"Quechua","sa":"Sanskrit","tw":"Twi","ln":"Lingala","mg2":"Malagasy","so2":"Somali"};
  var state = { mode: '', select: null, reset: '' };

  function pageLang() {
    var lang = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return KNOWN[lang] ? lang : 'auto';
  }

  function listEl() { return document.querySelector('[data-auto-list]'); }
  function resetEl() { return document.querySelector('[data-auto-reset]'); }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* Build our own list out of the engine's <select>.
   *
   * The languages the site ships by hand are NOT repeated here: one language
   * must be offered in one place only, otherwise the reader has to choose it
   * twice (once in the curated list, once in the machine list). */
  function buildList(select, mode) {
    var list = listEl();
    if (!list) return;
    list.innerHTML = '';
    state.mode = mode;
    state.select = select;
    state.reset = '';
    var frag = document.createDocumentFragment();
    var rows = [];
    Array.prototype.forEach.call(select.options, function (opt) {
      var value = opt.value;
      if (!value) return;
      var parts = value.split('|');
      var target = mode === 'gt' ? parts[1] : value;
      var source = mode === 'gt' ? parts[0] : '';
      if (!target) return;
      if (mode === 'gt' && source === target) {
        state.reset = value;
        return;
      }
      if (SITE_CODES[target]) return; // already offered above
      rows.push({ value: value, target: target, text: (opt.textContent || '').trim() || target });
    });
    rows.sort(function (a, b) {
      var na = (EN[a.target] || a.text).toLowerCase();
      var nb = (EN[b.target] || b.text).toLowerCase();
      return na < nb ? -1 : na > nb ? 1 : 0;
    });
    rows.forEach(function (row) {
      var value = row.value;
      var target = row.target;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'teom-lang-auto-item';
      b.setAttribute('role', 'listitem');
      b.setAttribute('data-value', value);
      b.setAttribute('lang', target);
      b.setAttribute('dir', RTL[target] ? 'rtl' : 'ltr');
      var native = row.text;
      var english = EN[target] || '';
      b.textContent = native;
      if (english && english.toLowerCase() !== native.toLowerCase()) {
        var hint = document.createElement('span');
        hint.className = 'teom-lang-auto-en';
        hint.textContent = english;
        b.appendChild(hint);
      }
      b.setAttribute('data-search', (native + ' ' + english + ' ' + target).toLowerCase());
      frag.appendChild(b);
    });
    list.appendChild(frag);
    if (typeof applyFilter === 'function') applyFilter();
    var reset = resetEl();
    if (reset) reset.hidden = !state.reset;
    var group = document.querySelector('.teom-lang-auto-group');
    if (group) group.hidden = !list.childNodes.length;
  }

  /* GTranslate loads its translation library lazily; nudge it, then wait. */
  function ensureGtLib() {
    var select = state.select;
    if (!select) return Promise.resolve();
    try {
      select.dispatchEvent(new Event('pointerenter'));
      select.dispatchEvent(new Event('focusin'));
    } catch (e) { /* ignore */ }
    var tries = 0;
    return new Promise(function (resolve) {
      var timer = setInterval(function () {
        tries += 1;
        var loaded = document.querySelector('script[src*="gtranslate.net/widgets/latest/lib.min.js"]');
        if ((loaded && tries > 4) || tries > 40) {
          clearInterval(timer);
          resolve();
        }
      }, 200);
    });
  }

  function markActive(value) {
    var list = listEl();
    if (!list) return;
    Array.prototype.forEach.call(list.querySelectorAll('.teom-lang-auto-item'), function (b) {
      if (b.getAttribute('data-value') === value) b.classList.add('is-active');
      else b.classList.remove('is-active');
    });
  }

  function translateTo(value) {
    if (!state.select) return;
    var apply = function () {
      state.select.value = value;
      state.select.dispatchEvent(new Event('change', { bubbles: true }));
      markActive(value);
    };
    if (state.mode === 'gt') {
      ensureGtLib().then(function () { return wait(700); }).then(apply);
    } else {
      apply();
    }
  }

  function googleFallback() {
    var holder = document.getElementById('teom_auto_translate');
    if (!holder) return;
    window.teomAutoTranslateInit = function () {
      try {
        new google.translate.TranslateElement(
          {
            pageLanguage: pageLang(),
            includedLanguages: EXTRA,
            layout: google.translate.TranslateElement.InlineLayout,
          },
          'teom_auto_translate',
        );
      } catch (e) { /* optional */ }
    };
    loadScript('https://translate.google.com/translate_a/element.js?cb=teomAutoTranslateInit');
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var select = holder.querySelector('select');
      if (select && select.options.length > 3) {
        clearInterval(timer);
        buildList(select, 'google');
      } else if (tries > 40) {
        clearInterval(timer);
      }
    }, 400);
  }

  /* Search box: filters the curated links and the auto list at once.
   *
   * The filter is applied to whatever is in the DOM, and it is re-applied
   * whenever the auto list arrives, so typing while the engine is still
   * loading works too. */
  function applyFilter() {
    var input = document.querySelector('.teom-lang-search');
    if (!input) return;
    var q = input.value.trim().toLowerCase();
    var shown = 0;

    Array.prototype.forEach.call(document.querySelectorAll('.teom-lang-item'), function (a) {
      var hit = !q || (a.getAttribute('data-search') || '').indexOf(q) >= 0;
      a.hidden = !hit;
      if (hit) shown += 1;
    });

    var list = listEl();
    var autoShown = 0;
    if (list) {
      Array.prototype.forEach.call(list.querySelectorAll('.teom-lang-auto-item'), function (b) {
        var hit = !q || (b.getAttribute('data-search') || '').indexOf(q) >= 0;
        b.hidden = !hit;
        if (hit) { autoShown += 1; shown += 1; }
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('.teom-lang-group'), function (g) {
      var any = g.querySelector('.teom-lang-item:not([hidden]), .teom-lang-auto-item:not([hidden])');
      var title = g.querySelector('.teom-lang-group-title');
      if (title) title.hidden = !any;
    });

    var count = document.querySelector('[data-lang-count]');
    if (count) {
      count.innerHTML = q
        ? '<strong>' + shown + '</strong> भाषाएँ मिलीं'
        : '<strong>' + shown + '</strong> भाषाएँ';
    }
    var empty = document.querySelector('[data-lang-empty]');
    if (empty) empty.classList.toggle('is-on', !!q && shown === 0);
  }

  function wireSearch() {
    var input = document.querySelector('.teom-lang-search');
    if (!input) return;
    var wrap = input.parentElement;
    var clear = document.querySelector('[data-search-clear]');
    input.addEventListener('input', function () {
      if (wrap) wrap.classList.toggle('has-value', !!input.value);
      applyFilter();
    });
    if (clear) {
      clear.addEventListener('click', function (e) {
        e.preventDefault();
        input.value = '';
        if (wrap) wrap.classList.remove('has-value');
        applyFilter();
        input.focus();
      });
    }
    applyFilter();
  }

  function wireAutoList() {
    var list = listEl();
    if (!list) return;
    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.teom-lang-auto-item') : null;
      if (!btn) return;
      e.preventDefault();
      translateTo(btn.getAttribute('data-value'));
    });
    var reset = resetEl();
    if (reset) {
      reset.addEventListener('click', function (e) {
        e.preventDefault();
        // The engine remembers the chosen language and re-applies it on
        // every load, so the memory is cleared first and the page reloaded:
        // the URL still carries the original language.
        try { localStorage.removeItem('__GT_TRANSLATE_LANGS'); } catch (e) {}
        try { localStorage.removeItem('gt_autoswitch'); } catch (e) {}
        window.location.reload();
      });
    }
  }

  /* --- start the engine --- */
  window.gtranslateSettings = {
    default_language: pageLang(),
    wrapper_selector: '.gtranslate_wrapper',
    native_language_names: true,
    detect_browser_language: false,
    select_language_label: 'और भाषाएँ',
  };
  loadScript('https://cdn.gtranslate.net/widgets/latest/dropdown.js');

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    var select = document.querySelector('.gtranslate_wrapper select');
    if (select && select.options.length > 3) {
      clearInterval(timer);
      select.classList.add('teom-lang-engine');
      buildList(select, 'gt');
      wireSearch();
      wireAutoList();
      return;
    }
    if (tries > 25) {
      clearInterval(timer);
      googleFallback();
      wireSearch();
      wireAutoList();
    }
  }, 400);
})();
`;

/** Where the machine-translation widget may load from. */
const AUTO_TRANSLATE_CSP = {
  'script-src': [
    'https://translate.google.com',
    'https://translate.googleapis.com',
    'https://translate-pa.googleapis.com',
    'https://cdn.gtranslate.net',
  ],
  'style-src': ['https://www.gstatic.com', 'https://fonts.googleapis.com'],
  'connect-src': [
    'https://translate.google.com',
    'https://translate.googleapis.com',
    'https://translate-pa.googleapis.com',
    'https://cdn.gtranslate.net',
    'https://api.gtranslate.net',
  ],
  'img-src': ['https://www.gstatic.com', 'https://fonts.gstatic.com'],
  'font-src': ['https://fonts.gstatic.com'],
  'frame-src': ['https://translate.google.com'],
};

/**
 * Widen the page CSP just enough for the translation widget. The extra
 * sources are the translation CDN only; everything else stays as it was.
 */
function relaxCspForAutoTranslate(headers) {
  const csp = headers.get('content-security-policy');
  if (!csp) return headers;
  const directives = csp.split(';').map((d) => d.trim()).filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const directive of directives) {
    const name = directive.split(/\s+/)[0].toLowerCase();
    const extra = AUTO_TRANSLATE_CSP[name];
    if (!extra) {
      out.push(directive);
      continue;
    }
    seen.add(name);
    const sources = directive.split(/\s+/).slice(1).filter((s) => s !== "'none'");
    for (const source of extra) if (!sources.includes(source)) sources.push(source);
    // The widget bootstrap (/i18n/auto-translate.js) is served by this worker.
    if (name === 'script-src' && !sources.includes("'self'")) sources.unshift("'self'");
    out.push([name, ...sources].join(' '));
  }
  for (const [name, extra] of Object.entries(AUTO_TRANSLATE_CSP)) {
    if (!seen.has(name)) out.push([name, ...extra].join(' '));
  }
  headers.set('content-security-policy', out.join('; '));
  return headers;
}

/* ── language switcher ─────────────────────────────────────────────── */

/**
 * Add the language dropdown to a Hindi page that has an English counterpart.
 * Pages without a counterpart (community pages, share links, APIs) stay clean.
 */
async function withLanguageSwitcher(response, path, env) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;
  const target = path.replace(/\/+$/, '') || '/';
  if (!hasSwitcher(target)) return response; // this page has no translations
  const available = await availableLanguages(env);
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-store');
  relaxCspForAutoTranslate(headers);
  return new Response(addHindiSwitcher(html, target, available), { status: response.status, headers });
}

/* ── the Jotform agent (NEXI) ───────────────────────────────────────── */

/**
 * Add the agent (styles + client script) to every HTML page.
 *
 * The client script is the only thing that talks to Jotform: it loads the
 * widget only when the user has not switched it off or removed it, and it
 * keeps the widget out of the way of the site's own corner controls.
 */
async function withAgent(response, lang) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return response;
  const html = await response.text();
  const headers = new Headers(response.headers);
  relaxCspForAgent(headers);
  return new Response(injectAgentTags(html, lang), { status: response.status, headers });
}

/* ── translated pages (/<code>/...) ───────────────────────────────── */

/**
 * Serve a page in another language.
 *
 * The page is built from the Hindi page with its strings swapped for that
 * language, so the structure (nav chips, assistant panel, forms) is identical.
 */
async function handleLanguageRequest(request, env, ctx, path, url) {
  const parsed = languageRequest(path);
  if (!parsed) return null;
  const { code, rel } = parsed;

  const source = sourceForLanguagePath(rel);

  // A textbook chapter: English points at the official English PDF.
  if (!source) {
    const chapter = TEXTBOOK_CHAPTERS['/hi/' + rel];
    if (chapter && code === 'en') return Response.redirect(chapter, 302);
    return null;
  }

  const { hiPath, pageKey } = source;

  const available = await availableLanguages(env);
  if (!available.has(code)) {
    const lang = LANGUAGES.find((l) => l.code === code);
    return withAgent(
      html(
      '<!doctype html><html lang="' + code + '"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>Translation in progress</title>' +
        '<style>body{font:16px/1.6 system-ui,sans-serif;background:#07111c;color:#e9f2f8;padding:40px}' +
        'a{color:#7fe3c8}</style></head><body>' +
        '<h1>' + (lang ? lang.label : code) + ' — translation in progress</h1>' +
        '<p>This page is not available in ' + (lang ? lang.name : code) + ' yet.</p>' +
        '<p><a href="' + hiPath + '">हिंदी संस्करण देखें</a> · <a href="/en">' + 'English version</a></p>' +
        '</body></html>',
      404,
      { 'cache-control': 'no-store' },
      ),
      code,
    );
  }

  // The Uttarakhand Board guide carries textbook exercises; English gets a
  // written English study map, the other languages follow later.
  if (!languageCovers(code, pageKey)) {
    if (code === 'en' && pageKey === 'ukb') {
      const body = injectUkbSwitcher();
      return withAgent(html(body, 200, { 'cache-control': 'no-store' }), 'en');
    }
    return null;
  }

  // Te'o bool is served by this shim, not by the original worker.
  if (hiPath === APP_BASE) {
    const ip = clientIp(request);
    const gate = await ownerAllows(env, request, ip);
    if (!gate.ok) {
      const state = { mode: 'owner-gate', title: "Te'o bool" };
      return html(GATE_HTML.replace('/*__STATE__*/', JSON.stringify(state)), 403);
    }
    const body = await toLanguage(APP_HTML, { langCode: code, pageKey, hiPath, env, available });
    const appHeaders = relaxCspForAutoTranslate(
      new Headers({ 'content-type': 'text/html; charset=utf-8', 'x-tmb-app': '1', 'cache-control': 'no-store' }),
    );
    return withAgent(new Response(body, { status: 200, headers: appHeaders }), code);
  }

  const target = new URL(hiPath, url).toString();
  const upstream = await orig.fetch(new Request(target, request), env, ctx);
  const panel = AGNI_PAGES.has(hiPath) ? withAssistant(upstream) : upstream;
  const contentType = panel.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) return panel;

  const headers = new Headers(panel.headers);
  headers.set('cache-control', 'no-store');
  relaxCspForAutoTranslate(headers);
  const body = await toLanguage(await panel.text(), { langCode: code, pageKey, hiPath, env, available });
  return withAgent(new Response(body, { status: panel.status, headers }), code);
}

/** The English Uttarakhand Board guide (already written in English). */
function injectUkbSwitcher() {
  return injectSwitcher(
    UKB_STUDY_GUIDE_EN,
    languageSwitcher({
      currentLabel: 'Language',
      currentLang: 'en',
      items: buildUkbItems(),
    }),
  );
}

function buildUkbItems() {
  const items = [];
  for (const lang of LANGUAGES) {
    if (lang.code === 'en') {
      items.push({ label: lang.label, lang: lang.code, current: true, dir: lang.dir });
    } else if (lang.code === 'hi') {
      items.push({ label: lang.label, lang: lang.code, href: '/hi/uttarakhand-board/class-9/study-guide', dir: lang.dir });
    } else {
      items.push({ label: lang.label, lang: lang.code, pending: true, dir: lang.dir });
    }
  }
  return items;
}

/* ── main router ────────────────────────────────────────────────────── */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path.startsWith(ASSISTANT_API_BASE)) {
        return await handleAssistantApi(request, env, path, url);
      }
      if (path.startsWith('/s/') && request.method === 'GET') {
        return await handleShortLink(request, env, url);
      }
      if (path.startsWith(API_BASE)) {
        return await handleApi(request, env, url);
      }
      if (path === '/teom/agent.css') {
        return new Response(AGENT_CSS, {
          headers: {
            'content-type': 'text/css; charset=utf-8',
            'cache-control': 'public, max-age=3600',
            'x-content-type-options': 'nosniff',
          },
        });
      }
      if (path === '/teom/agent.js') {
        return new Response(AGENT_JS, {
          headers: {
            'content-type': 'application/javascript; charset=utf-8',
            'cache-control': 'public, max-age=3600',
            'x-content-type-options': 'nosniff',
          },
        });
      }
      if (path === '/i18n/auto-translate.js') {
        return new Response(AUTO_TRANSLATE_JS, {
          headers: {
            'content-type': 'application/javascript; charset=utf-8',
            'cache-control': 'public, max-age=3600',
            'x-content-type-options': 'nosniff',
          },
        });
      }
      if (path === APP_BASE || path === APP_BASE + '/') {
        const ip = clientIp(request);
        const gate = await ownerAllows(env, request, ip);
        if (!gate.ok) {
          const state = { mode: 'owner-gate', title: "Te'o bool" };
          return html(GATE_HTML.replace('/*__STATE__*/', JSON.stringify(state)), 403);
        }
        const appHeaders = relaxCspForAutoTranslate(
          new Headers({ 'content-type': 'text/html; charset=utf-8', 'x-tmb-app': '1', 'cache-control': 'no-store' }),
        );
        return withAgent(
          new Response(
            addHindiSwitcher(APP_HTML, path, await availableLanguages(env)),
            { status: 200, headers: appHeaders },
          ),
          'hi',
        );
      }
    } catch (err) {
      return json({ ok: false, error: 'server_error', detail: String(err && err.message || err) }, 500);
    }

    // Translated versions of the pages (/<code>/...) — Hindi page + translation + switcher.
    if ((request.method === 'GET' || request.method === 'HEAD')) {
      const translated = await handleLanguageRequest(request, env, ctx, path, url);
      if (translated) return translated;
    }

    // vaani (alag app): /vaani/* apne assets, /vaani/api/proxy pass-through.
    // Ye app apni UI rakhta hai - NEXI agent / language switcher yahan nahi lagte.
    if (path === '/vaani') return Response.redirect('/vaani/', 302);
    if (path.startsWith('/vaani/')) {
      if (path.startsWith('/vaani/api/')) return handleVaaniProxy(request, env);
      if (env.ASSETS) {
        const assetPath = path.endsWith('/') ? path + 'index.html' : path;
        const assetUrl = new URL(assetPath, url).toString();
        const assetRes = await env.ASSETS.fetch(new Request(assetUrl, request));
        if (assetRes.ok) return assetRes;
      }
      return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    // AGNi pages: keep the original Worker's markup, add the assistant panel.
    if (AGNI_PAGES.has(path) && (request.method === 'GET' || request.method === 'HEAD')) {
      const upstream = await orig.fetch(request, env, ctx);
      return withAgent(await withLanguageSwitcher(withAssistant(upstream), path, env), 'hi');
    }

    let response = await orig.fetch(request, env, ctx);
    // /jit is a static asset; if the original Worker does not serve it, fall
    // back to the assets binding (html_handling maps /jit to jit.html).
    if (!response.ok && env.ASSETS && (path === '/jit' || path === '/jit/')) {
      const assetUrl = new URL('/jit.html', url).toString();
      response = await env.ASSETS.fetch(new Request(assetUrl, request));
    }
    return withAgent(await withLanguageSwitcher(response, path, env), 'hi');
  },
};
