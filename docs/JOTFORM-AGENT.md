# Jotform AI Agent (NEXI) — एकीकरण

साइट पर Jotform का AI agent (NEXI — "AI Companion for AGNi") लगाया गया है। यह
पूरी तरह `corner-safe` है: न यह किसी चीज़ को ढँकता है, न यह परेशान करता है, और
इसे बंद या पूरी तरह हटाया जा सकता है।

## क्या-क्या बदला

| फ़ाइल | काम |
|---|---|
| `src/jotform/agent.mjs` | नया मॉड्यूल — CSS, client script, HTML injection, CSP |
| `src/worker.js` | हर HTML पेज पर agent टैग, `/teom/agent.css`, `/teom/agent.js` रूट, CSP छूट |
| `scripts/verify-agent.mjs` | लाइव साइट पर रेंडर-चेक (ओवरलैप + सेटिंग्स + console errors) |

## कोने की बनावट (bottom-right)

```
┌─────────────────────────────┐
│                    [ NEXI ]  │  ← agent का बबल (ऊपर, भाषा बटन से ऊपर)
│  [ 🌐 भाषा ]      [ ⚙ ]      │  ← भाषा पिल + सेटिंग्स गियर (एक ही पंक्ति)
└─────────────────────────────┘
```

- agent का बबल **भाषा बटन से ऊपर** बैठता है — कोई ओवरलैप नहीं।
- भाषा पिल 62px बाईं खिसकाई गई है ताकि ⚙ गियर के लिए जगह बने।
- AGNi पेज पर पहले "सहायक" बटन भाषा बटन के **नीचे छिपा** रहता था (पुराना
  बग) — वह अब नीचे-बाईं ओर है।
- Te'o bool जैसे पेज जिनमें नीचे tab bar है, पूरा कोना 70px ऊपर उठ जाता है
  (`body:has(.tabbar)` से)।
- चैट खुलने पर (Jotform का panel पूरा स्क्रीन लेता है) भाषा बटन, ⚙ गियर और
  AGNi पैनल अपने आप छिप जाते हैं — किसी का ओवरलैप नहीं।

## परेशानी नहीं करने वाली बातें

- बबल अपने आप नहीं खुलता (Jotform default `openByDefault: No`).
- पल्स (धड़कता गोला) बंद है — `.ai-agent-chat-avatar-pulse { display:none }`.
- खड़ा हुआ "Hi! How can I assist you?" बबल छिपा है; वह सिर्फ़ माउस hover पर
  दिखता है.
- जब तक विज़िटर कुछ करें, Jotform का कोई रिक्वेस्ट नहीं जाता (स्क्रिप्ट तब
  लोड होती है जब पसंद `on` हो)।

## ⚙ सेटिंग्स (नीचे-दाईं गियर)

पैनल में दो काम होते हैं:

1. **AI सहायक (NEXI)** — on/off स्विच. बंद करने पर बबल छिप जाता है और अगली
   बार पेज खुलने पर Jotform की स्क्रिप्ट **लोड ही नहीं होती**.
2. **पूरी तरह हटाएँ** — विकल्प इस ब्राउज़र में हमेशा के लिए हटा देता है (फिर
   कभी लोड नहीं होगा)। वही बटन "पुनः लाएँ" बन जाता है और वापस ला देता है.

पसंद `localStorage['teom.agent.pref']` में रहती है: `on` | `off` | `removed`.

> छुपाने के लिए Jotform का **root** element छिपाया जाता है, उसके अंदरूनी
> container को नहीं — Jotform अपना आप उखाड़ फेंकता है जब उसका container DOM
> से गायब हो, और फिर उसे वापस नहीं दिखाया जा सकता।

## पहचान (logged-in user)

साइट पर अभी login नहीं है, इसलिए agent अभी अतिथि (guest) के रूप में चलता है।
जब login आ जाए:

```js
window.teomAgent.identify({ userID: 'USER-42', userHash: '<server hash>', metadata: { name: '...' } });
window.teomAgent.reset();          // logout
```

`userHash` सिर्फ़ server से बनना चाहिए (Jotform का secret) — client में नहीं।

## CSP

AGNi पेजों की strict CSP (`default-src 'none'`) में इतना जोड़ा गया है:
`cdn.jotfor.ms` (script/style/font/img/connect), `*.jotform.com`
(script/connect/frame/img/media/font) और `style-src 'self'` (हमारी शीट के
लिए). बाकी नीति ज्यों की त्यों है.

## जाँच (live, deploy के बाद)

```bash
NODE_PATH=/usr/local/lib/node_modules node scripts/verify-agent.mjs
```

यह हर पेज पर बबल/गियर/भाषा बटन के आपस में ओवरलैप, ⚙ पैनल, on/off, "हटाएँ"
और "पुनः लाएँ" — और console errors — जाँचता है.
