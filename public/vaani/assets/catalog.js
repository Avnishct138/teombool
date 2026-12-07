/* ═══════════════════════════════════════════════════════════════
   वाणी — मॉडल कैटलॉग
   NVIDIA (और कोई भी OpenAI-कॉम्पैटिबल) के मॉडल:
   लाइव सूची + किसका क्या काम है + कितनी बार चलाया।
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CATEGORIES = [
    { id: 'text',   label: 'बात',            hint: 'टेक्स्ट — लिखो, सोचो, जवाब दो' },
    { id: 'code',   label: 'कोड',            hint: 'प्रोग्रामिंग और कोड समझना' },
    { id: 'vision', label: 'तस्वीर समझना',   hint: 'चित्र, स्क्रीनशॉट, दस्तावेज़' },
    { id: 'video',  label: 'वीडियो',          hint: 'वीडियो समझना और बनाना' },
    { id: 'embed',  label: 'एम्बेडिंग',       hint: 'खोज और RAG के लिए वेक्टर' },
    { id: 'safety', label: 'सुरक्षा',         hint: 'जाँच, फ़िल्टर और PII' },
    { id: 'audio',  label: 'आवाज़',           hint: 'बोली, अनुवाद, ट्रांसक्राइब' },
    { id: 'other',  label: 'अन्य',            hint: 'ख़ास काम के मॉडल' },
  ];

  /* ── vendor → लोगो रंग + निशान ─────────────────────── */
  var VENDORS = {
    nvidia:        { name: 'NVIDIA',    color: '#76B900', mark: 'N' },
    google:        { name: 'Google',    color: '#4285F4', mark: 'G' },
    meta:          { name: 'Meta',      color: '#5B8DEF', mark: 'M' },
    mistralai:     { name: 'Mistral',   color: '#F97316', mark: 'M' },
    moonshotai:    { name: 'Moonshot',  color: '#9A7BFF', mark: 'K' },
    'z-ai':        { name: 'Z.ai',      color: '#2DD4BF', mark: 'Z' },
    deepseek:      { name: 'DeepSeek',  color: '#4F7DF3', mark: 'D' },
    qwen:          { name: 'Qwen',      color: '#8B5CF6', mark: 'Q' },
    openai:        { name: 'OpenAI',    color: '#10A37F', mark: 'O' },
    bigcode:       { name: 'BigCode',   color: '#3B82F6', mark: 'B' },
    fastino:       { name: 'Fastino',   color: '#EF4444', mark: 'F' },
    perplexity:    { name: 'Perplexity',color: '#20B8CD', mark: 'P' },
    poolside:      { name: 'Poolside',  color: '#EC4899', mark: 'P' },
    snowflake:     { name: 'Snowflake', color: '#29B5E8', mark: 'S' },
    stepfun:       { name: 'StepFun',   color: '#F59E0B', mark: 'S' },
    minimaxai:     { name: 'MiniMax',   color: '#EF4444', mark: 'M' },
    'thinkingmachines': { name: 'Thinking Machines', color: '#A3A3A3', mark: 'T' },
    black:         { name: 'Black Forest Labs', color: '#F43F5E', mark: 'B' },
    stabilityai:   { name: 'Stability', color: '#A855F7', mark: 'S' },
    wan:           { name: 'Wan',       color: '#22D3EE', mark: 'W' },
  };

  /* ── हर मॉडल परिवार का काम ─────────────────────────── */
  var META = {
    'nvidia/nemotron-3.5-bolt-e4b':        { cat: 'text',   blurb: 'रोज़मर्रा के काम का तेज़ मॉडल — तुरंत जवाब देता है।' },
    'nvidia/nemotron-3.5-lightning-30b-a3b': { cat: 'text', blurb: 'तेज़ सोच-समझ (reasoning) — कठिन सवालों के लिए।' },
    'nvidia/nemotron-3-ultra-550b-a55b':   { cat: 'text',   blurb: 'बहुत बड़ा मॉडल — गहरी समझ और लंबा काम।' },
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning': { cat: 'text', blurb: 'सोचने वाला छोटा omni मॉडल — टेक्स्ट और आवाज़ दोनों।' },
    'nvidia/nemotron-3.5-super-vl-120b-a12b': { cat: 'vision', blurb: 'बड़ा vision-language — चित्र पढ़ता और समझता है।' },
    'nvidia/nemotron-3.5-content-safety':  { cat: 'safety', blurb: 'असभ्य सामग्री पहचानकर रोकता है।' },
    'nvidia/llama-3.1-nemotron-safety-guard-8b-v3': { cat: 'safety', blurb: 'Llama-आधारित सुरक्षा-गार्ड।' },
    'nvidia/llama-3.1-nemoguard-8b-topic-control': { cat: 'safety', blurb: 'बातचीत का विषय नियंत्रण करता है।' },
    'nvidia/cosmos-reason2-8b':            { cat: 'video',  blurb: 'वीडियो समझता है — क्या दिख रहा है, क्यों।' },
    'nvidia/ai-synthetic-video-detector':  { cat: 'video',  blurb: 'AI-बनाई वीडियो पहचानता है।' },
    'nvidia/nvclip':                       { cat: 'vision', blurb: 'क्लिप-आधारित चित्र-टेक्स्ट मिलान।' },
    'nvidia/embed-qa-4':                   { cat: 'embed',  blurb: 'दस्तावेज़ खोज के लिए छोटा एम्बेडिंग मॉडल।' },
    'nvidia/llama-3.2-nv-embedqa-1b-v1':   { cat: 'embed',  blurb: 'सवाल-जवाब खोज के लिए एम्बेडिंग।' },
    'nvidia/llama-3.2-nemoretriever-1b-vlm-embed-v1': { cat: 'embed', blurb: 'चितर-समेत एम्बेडिंग रिट्रीवर।' },
    'nvidia/nv-embedqa-mistral-7b-v2':     { cat: 'embed',  blurb: 'Mistral-आधारित एम्बेडिंग — खोज और RAG।' },
    'nvidia/nemotron-3.5-embed-1b':       { cat: 'embed',  blurb: 'नया छोटा एम्बेडिंग मॉडल।' },
    'nvidia/nemotron-3.5-embed-8b':       { cat: 'embed',  blurb: 'नया बड़ा एम्बेडिंग मॉडल — बेहतर गुणवत्ता।' },
    'nvidia/riva-translate-4b-instruct-v2': { cat: 'audio', blurb: 'अनुवाद — बोली बदलता है।' },
    'nvidia/ising-calibration-1.5-31b':    { cat: 'other',  blurb: 'क्वांटम Ising-कैलिब्रेशन के लिए ख़ास।' },
    'google/gemma-3-12b-it':               { cat: 'text',   blurb: 'हल्का Gemma — तेज़ और सस्ता चैट।' },
    'google/gemma-3-4b-it':                { cat: 'text',   blurb: 'और छोटा Gemma — बहुत तेज़।' },
    'mistralai/mistral-large-4-1t-a52b':   { cat: 'text',   blurb: 'Mistral का बड़ा मॉडल — लंबा संदर्भ।' },
    'moonshotai/kimi-k3.1-pro':            { cat: 'text',   blurb: 'Kimi Pro — लंबा संदर्भ और गहरी सोच।' },
    'z-ai/glm-5.3-flash':                  { cat: 'text',   blurb: 'GLM फ़्लैश — रोज़ का जवाब तेज़ी से।' },
    'minimaxai/minimax-m3.1-flash':        { cat: 'text',   blurb: 'MiniMax फ़्लैश — हल्का और तेज़।' },
    'stepfun-ai/step-5-preview':           { cat: 'text',   blurb: 'Step-5 प्रीव्यू — नई पीढ़ि का सोच।' },
    'bigcode/starcoder2-15b':              { cat: 'code',   blurb: 'कोड पूरा करता और समझाता है।' },
    'poolside/laguna-xs-2.1':              { cat: 'code',   blurb: 'Poolside का कोड मॉडल — रिपॉट-स्तर का काम।' },
    'fastino/gliner2-pii':                 { cat: 'safety', blurb: 'निजी जानकारी (PII) पहचानकर छाँटता है।' },
    'perplexity-ai/pplx-decider-v1.3':     { cat: 'other',  blurb: 'सोच-समझ का फ़ैसला देता है।' },
    'snowflake/arctic-embed-l':            { cat: 'embed',  blurb: 'Snowflake का लंबा-संदर्भ एम्बेडिंग।' },
    'thinkingmachines/inkling-2-small':    { cat: 'other',  blurb: 'छोटा प्रयोगात्मक मॉडल।' },
  };

  /* NVIDIA NIM की सूची — खाते में नहीं होने पर भी दिखती है (फ़्लैग के साथ) */
  var CATALOG_EXTRA = [
    { id: 'black-forest-labs/flux.1-dev',   cat: 'image',  blurb: 'FLUX.1 — तेज़, अच्छी क्वालिटी वाली तस्वीर।' },
    { id: 'stabilityai/stable-diffusion-3-medium', cat: 'image', blurb: 'SD3 Medium — संतुलित तस्वीर-निर्माण।' },
    { id: 'nvidia/cosmos-predict2-14b',     cat: 'video',  blurb: 'Cosmos Predict2 — टेक्स्ट से वीडियो।' },
    { id: 'wan-ai/wan2.2-t2v-fast',         cat: 'video',  blurb: 'Wan 2.2 — टेक्स्ट से तेज़ वीडियो।' },
    { id: 'meta/llama-3.2-90b-vision-instruct', cat: 'vision', blurb: 'Llama Vision — चित्र समझने वाला।' },
    { id: 'deepseek-ai/deepseek-r1',        cat: 'text',   blurb: 'DeepSeek R1 — खुला सोच-समझ वाला मॉडल।' },
    { id: 'qwen/qwen3-coder-480b-a35b',     cat: 'code',   blurb: 'Qwen Coder — बड़ा कोड मॉडल।' },
    { id: 'nvidia/parakeet-tdt-0.6b-v2',    cat: 'audio',  blurb: 'Parakeet — बोली को टेक्स्ट में बदलता है।' },
    { id: 'nvidia/rerank-qa-mistral-4b',     cat: 'embed',  blurb: 'Rerank — खोज के नतीजे दोबारा क्रम में लगाता है।' },
  ];

  var EXTRA_CATS = { image: { id: 'image', label: 'तस्वीर बनाना', hint: 'टेक्स्ट से चित्र' } };

  function vendorOf(id) {
    var owner = String(id).split('/')[0] || 'other';
    var v = VENDORS[owner];
    if (v) return v;
    var key = owner.replace(/[-_.]/g, '');
    for (var k in VENDORS) if (k.replace(/[-_.]/g, '') === key) return VENDORS[k];
    return { name: owner, color: '#6B7280', mark: owner.slice(0, 1).toUpperCase() };
  }

  function metaOf(id) {
    if (META[id]) return META[id];
    var family = String(id).split('/').slice(1).join('/');
    if (META[family]) return META[family];
    var s = id.toLowerCase();
    if (s.indexOf('embed') >= 0) return { cat: 'embed', blurb: 'एम्बेडिंग — खोज और RAG के लिए।' };
    if (s.indexOf('safety') >= 0 || s.indexOf('guard') >= 0) return { cat: 'safety', blurb: 'सुरक्षा जाँच और फ़िल्टर।' };
    if (s.indexOf('cosmos') >= 0 || s.indexOf('video') >= 0) return { cat: 'video', blurb: 'वीडियो से जुड़ा काम।' };
    if (s.indexOf('vl') >= 0 || s.indexOf('vision') >= 0 || s.indexOf('clip') >= 0) return { cat: 'vision', blurb: 'चितर समझता है।' };
    if (s.indexOf('coder') >= 0 || s.indexOf('code') >= 0 || s.indexOf('starcoder') >= 0) return { cat: 'code', blurb: 'कोड लिखता और समझाता है।' };
    if (s.indexOf('translate') >= 0 || s.indexOf('parakeet') >= 0) return { cat: 'audio', blurb: 'आवाज़ और अनुवाद।' };
    return { cat: 'text', blurb: 'टेक्स्ट मॉडल — बात, सोच और जवाब।' };
  }

  /* ── उपयोग गिनती (इसी ब्राउज़र में) ─────────────────── */
  var USE_KEY = 'vaani.usage.v1';
  function usage() {
    try { return JSON.parse(localStorage.getItem(USE_KEY) || '{}'); } catch (e) { return {}; }
  }
  function bump(id) {
    var u = usage();
    u[id] = (u[id] || 0) + 1;
    try { localStorage.setItem(USE_KEY, JSON.stringify(u)); } catch (e) {}
  }
  function usageOf(id) { return usage()[id] || 0; }

  /* ── लाइव सूची लाना (proxy के ज़रिए — NVIDIA CORS बंद है) ── */
  async function fetchModels(cfg, proxy) {
    var base = String(cfg.baseUrl || 'https://integrate.api.nvidia.com/v1').replace(/\/+$/, '');
    var url = base + '/models';
    var headers = { authorization: 'Bearer ' + (cfg.apiKey || '') };
    var res;
    try {
      if (cfg.proxyOnly) throw new TypeError('proxy only');
      res = await fetch(url, { headers: headers });
      if (!res.ok) throw new Error('HTTP ' + res.status);
    } catch (e) {
      if (!proxy) throw e;
      var pr = await fetch(window.VaaniProxyPath(), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: url, method: 'GET', headers: headers }),
      });
      if (!pr.ok) throw new Error('proxy HTTP ' + pr.status);
      res = pr;
    }
    var obj = await res.json();
    var list = (obj && obj.data) || [];
    return list.map(function (m) {
      var meta = metaOf(m.id);
      var v = vendorOf(m.id);
      return {
        id: m.id,
        owner: m.owned_by || String(m.id).split('/')[0],
        vendor: v.name,
        color: v.color,
        mark: v.mark,
        cat: meta.cat,
        blurb: meta.blurb,
        context: m.context_window || null,
        type: m.model_type || null,
        thinking: !!m.supports_thinking,
        tools: !!m.supports_tools,
        vision: !!m.model_type || m.id.toLowerCase().indexOf('vl') >= 0 || m.id.toLowerCase().indexOf('clip') >= 0,
        available: true,
      };
    });
  }

  function withExtra(live) {
    var seen = {};
    live.forEach(function (m) { seen[m.id] = 1; });
    CATALOG_EXTRA.forEach(function (e) {
      if (seen[e.id]) return;
      var v = vendorOf(e.id);
      var meta = metaOf(e.id);
      live.push({
        id: e.id, owner: e.id.split('/')[0], vendor: v.name, color: v.color, mark: v.mark,
        cat: e.cat || meta.cat, blurb: e.blurb, context: null, type: null,
        thinking: false, tools: false, vision: false, available: false,
      });
    });
    return live;
  }

  function allCategories() {
    var list = CATEGORIES.slice();
    list.push(EXTRA_CATS.image);
    return list;
  }

  /* proxy path page ke saath-saath (root par /api/proxy, /vaani par /vaani/api/proxy) */
  window.VaaniProxyPath = function () {
    var dir = location.pathname.replace(/[^/]*$/, '');
    return dir + 'api/proxy';
  };

  window.VaaniCatalog = {
    categories: allCategories,
    fetchModels: fetchModels,
    withExtra: withExtra,
    metaOf: metaOf,
    vendorOf: vendorOf,
    usageOf: usageOf,
    bump: bump,
    usage: usage,
  };
})();
