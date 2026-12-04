/**
 * The language switcher widget.
 *
 * One entry point for every language of the site:
 *   - a search box (filters the hand-written and the machine-translated
 *     languages at the same time),
 *   - the hand-written languages of the site (real links, one URL each),
 *   - an "auto" group with the machine-translated languages, rendered by our
 *     own list (see /i18n/auto-translate.js) instead of a 100-row native
 *     <select>.
 *
 * The panel is ONE scroll container: the language groups are laid out in
 * grids so that many languages are visible at once, and nothing is squeezed
 * into a nested scroll area.
 *
 * The curated list works without JavaScript; the auto group needs the small
 * bootstrap script, which is served by the Worker itself.
 */

const CSS = `
.teom-lang{position:fixed;right:14px;bottom:14px;z-index:2147483000;
  font-family:"Noto Sans Devanagari","Noto Sans Bengali","Noto Sans Oriya","Noto Sans Tamil",
  "Noto Sans Telugu","Noto Sans Kannada","Noto Sans Malayalam","Noto Sans Gujarati",
  "Noto Sans Gurmukhi","Noto Sans Meetei Mayek","Noto Sans Ol Chiki","Noto Sans Arabic",
  "Noto Sans Hebrew","Noto Sans JP","Noto Sans KR","Noto Sans SC",system-ui,-apple-system,sans-serif;
  font-size:14px;line-height:1.4}
.teom-lang-menu{position:relative}
.teom-lang-btn{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:7px;
  padding:8px 14px;border-radius:999px;background:#0d1622;color:#e9f2f8;
  border:1px solid #2b4a5e;box-shadow:0 8px 24px #0006;font-weight:600}
.teom-lang-btn::-webkit-details-marker{display:none}
.teom-lang-btn:focus-visible{outline:3px solid #ffd27a;outline-offset:3px}
.teom-lang-btn:hover{border-color:#7fe3c8;color:#7fe3c8}

/* One panel, one scroll. */
.teom-lang-list{position:absolute;right:0;bottom:calc(100% + 8px);width:min(92vw,400px);
  max-height:min(88vh,680px);overflow-y:auto;overscroll-behavior:contain;
  padding:10px 10px 12px;background:#0d1622;border:1px solid #2b4a5e;border-radius:16px;
  box-shadow:0 14px 40px #000a;-webkit-overflow-scrolling:touch}
.teom-lang-list::-webkit-scrollbar{width:8px}
.teom-lang-list::-webkit-scrollbar-thumb{background:#2b4a5e;border-radius:8px}

/* The search bar sticks to the top of the scrolling panel. */
.teom-lang-head{position:sticky;top:-10px;z-index:3;margin:-10px -10px 8px;padding:10px 10px 8px;
  background:#0d1622;border-bottom:1px solid #1d3a4d}
.teom-lang-search-wrap{position:relative;display:flex;align-items:center}
.teom-lang-search{width:100%;padding:9px 34px 9px 32px;border-radius:10px;background:#16283a;color:#e9f2f8;
  border:1px solid #2b4a5e;font:inherit;font-size:14px}
.teom-lang-search::placeholder{color:#7d93a6}
.teom-lang-search:focus{outline:2px solid #7fe3c8;outline-offset:1px}
.teom-lang-search-icon{position:absolute;left:10px;font-size:13px;color:#7d93a6;pointer-events:none}
.teom-lang-search-clear{position:absolute;right:6px;display:none;width:22px;height:22px;border:0;
  border-radius:50%;background:#24405a;color:#cfe0ee;font:inherit;font-size:13px;line-height:1;
  cursor:pointer;align-items:center;justify-content:center}
.teom-lang-search-clear:hover{background:#7fe3c8;color:#0d1622}
.teom-lang-search-wrap.has-value .teom-lang-search-clear{display:flex}
.teom-lang-count{margin-top:6px;font-size:11.5px;color:#7d93a6}
.teom-lang-count strong{color:#9fd8c8;font-weight:700}

.teom-lang-group{margin-top:10px}
.teom-lang-group:first-of-type{margin-top:2px}
.teom-lang-group-title{padding:6px 4px;margin:0 -4px;
  font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;
  color:#7d93a6;font-weight:700;background:#0d1622}
.teom-lang-group[hidden]{display:none}

/* Two columns of language chips: many languages at a glance. */
.teom-lang-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:4px}
.teom-lang-item{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;
  padding:6px 4px;border-radius:999px;color:#dbe9f4;text-decoration:none;font-weight:600;
  font-size:12.5px;min-width:0;position:relative;text-align:center}
a.teom-lang-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-item[aria-current="true"]{background:#16302c;color:#7fe3c8}
.teom-lang-item[aria-current="true"]::after{content:"\\2713";font-weight:700;position:absolute;top:6px;right:8px}
.teom-lang-item.is-pending{opacity:.42;cursor:default}
.teom-lang-item.is-pending::after{content:"\\2026";font-weight:400;position:absolute;top:6px;right:8px}
.teom-lang-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.teom-lang-en{display:none}
.teom-lang-ext{opacity:.6;font-weight:400;font-size:11.5px;white-space:nowrap}

.teom-lang-auto-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:3px}
.teom-lang-auto-item{appearance:none;cursor:pointer;font:inherit;font-size:13.5px;
  display:flex;flex-direction:column;align-items:flex-start;gap:0;text-align:left;
  padding:5px 8px;border:0;border-radius:9px;background:transparent;color:#cfe0ee;min-width:0}
.teom-lang-auto-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.teom-lang-auto-en{opacity:.5;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin-top:1px}
.teom-lang-auto-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-auto-item.is-active{background:#16302c;color:#7fe3c8}
.teom-lang-auto-item[hidden],.teom-lang-item[hidden]{display:none!important}

.teom-lang-auto-reset{appearance:none;cursor:pointer;font:inherit;font-size:12.5px;margin:10px 0 0;
  padding:7px 12px;border-radius:9px;border:1px solid #2b4a5e;background:transparent;color:#9fd8c8}
.teom-lang-auto-reset:hover{border-color:#7fe3c8;color:#7fe3c8}
.teom-lang-auto-reset[hidden]{display:none}
.teom-lang-auto-note{margin:8px 2px 0;font-size:11.5px;line-height:1.45;color:#7d93a6}
.teom-lang-empty{display:none;padding:14px 6px;font-size:13px;color:#9fb4c6;text-align:center}
.teom-lang-empty.is-on{display:block}
.teom-lang-engine{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
.teom-lang-auto-group[hidden]{display:none}

@media (max-width:560px){.teom-lang{right:10px;bottom:10px}.teom-lang-btn{padding:8px 12px}
  .teom-lang-list{width:min(95vw,368px);max-height:min(88vh,700px)}
  .teom-lang-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
  .teom-lang-auto-list{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * @param {object} opts
 * @param {string} opts.currentLabel  label shown on the button
 * @param {string} opts.currentLang   code of the current language
 * @param {Array}  opts.items         [{ href, label, lang, current, external, note, pending, dir, en }]
 */
export function languageSwitcher({ currentLabel, currentLang, items, autoTranslate }) {
  const links = items
    .map((item) => {
      const attrs = [
        'class="teom-lang-item' + (item.pending ? ' is-pending' : '') + '"',
        'lang="' + escapeHtml(item.lang) + '"',
        'dir="' + escapeHtml(item.dir || 'ltr') + '"',
        'data-search="' +
          escapeHtml(
            [item.label, item.en, item.lang].filter(Boolean).join(' ').toLowerCase(),
          ) +
          '"',
        'title="' + escapeHtml([item.label, item.en].filter(Boolean).join(' · ')) + '"',
      ];
      if (item.current) attrs.push('aria-current="true"');
      if (item.pending) {
        attrs.push('aria-disabled="true"');
      } else if (item.href) {
        // The current language has no href: it is marked, not linked.
        attrs.push('href="' + escapeHtml(item.href) + '"');
        if (item.external) attrs.push('target="_blank"', 'rel="noopener"');
      }
      const note = item.note ? '<span class="teom-lang-ext">' + escapeHtml(item.note) + '</span>' : '';
      const en =
        item.en && item.en.toLowerCase() !== String(item.label).toLowerCase()
          ? '<span class="teom-lang-en">' + escapeHtml(item.en) + '</span>'
          : '';
      return (
        '      <a ' +
        attrs.join(' ') +
        '><span class="teom-lang-label">' +
        escapeHtml(item.label) +
        '</span>' +
        en +
        note +
        '</a>'
      );
    })
    .join('\n');

  const auto = autoTranslate
    ? `
    <div class="teom-lang-group teom-lang-auto-group" data-group="auto">
      <div class="teom-lang-group-title">और भाषाएँ · ऑटो अनुवाद</div>
      <div class="teom-lang-auto-list" data-auto-list role="list"></div>
      <button type="button" class="teom-lang-auto-reset" data-auto-reset hidden>मूल भाषा में लौटें</button>
      <p class="teom-lang-auto-note">यह अनुवाद आपके ब्राउज़र में होता है — बड़े पेज पर थोड़ा समय लग सकता है।</p>
    </div>`
    : '';

  return `<div class="teom-lang notranslate" data-teom-lang>
  <details class="teom-lang-menu">
    <summary class="teom-lang-btn" aria-label="${escapeHtml(currentLabel)}" title="${escapeHtml(currentLabel)}">🌐 ${escapeHtml(currentLabel)} ▾</summary>
    <div class="teom-lang-list" lang="${escapeHtml(currentLang)}">
      <div class="teom-lang-head">
        <div class="teom-lang-search-wrap">
          <span class="teom-lang-search-icon" aria-hidden="true">🔎</span>
          <input class="teom-lang-search" type="search" placeholder="भाषा खोजें — जैसे रूसी" autocomplete="off" spellcheck="false" aria-label="भाषा खोजें">
          <button type="button" class="teom-lang-search-clear" data-search-clear aria-label="खोज मिटाएँ">×</button>
        </div>
        <div class="teom-lang-count" data-lang-count></div>
      </div>
      <div class="teom-lang-group" data-group="site">
        <div class="teom-lang-group-title">साइट की भाषाएँ</div>
        <div class="teom-lang-grid">
${links}
        </div>
      </div>
${auto}
      <div class="teom-lang-empty" data-lang-empty>कोई भाषा नहीं मिली।</div>
      <div id="teom_auto_translate" class="teom-lang-engine" aria-hidden="true"></div>
      <div class="gtranslate_wrapper teom-lang-engine" aria-hidden="true"></div>
    </div>
  </details>
</div>`;
}

/**
 * Insert the widget (and its styles) just before </body>.
 *
 * With `autoTranslate` the machine-translation layer is added as its own
 * group inside the same dropdown: it machine-translates the page into the
 * languages the site does not ship by hand. The widget script is loaded from
 * GTranslate's CDN and degrades quietly if it is blocked, so the curated
 * language list keeps working without it.
 */
export function injectSwitcher(html, switcherHtml, { autoTranslate, defaultLanguage } = {}) {
  if (typeof html !== 'string' || !html) return html;

  // Rare scripts need their own font, otherwise the reader sees boxes.
  const FONT_BY_LANG = {
    sat: 'Noto+Sans+Ol+Chiki',
    or: 'Noto+Sans+Oriya',
    mni: 'Noto+Sans+Meetei+Mayek',
    ja: 'Noto+Sans+JP',
    ko: 'Noto+Sans+KR',
    zh: 'Noto+Sans+SC',
  };
  const font = FONT_BY_LANG[defaultLanguage];
  const fontName = font ? font.replace(/\+/g, ' ') : '';
  const fontLink = font
    ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font}&display=swap">
<style>body,body *{font-family:"${fontName}",system-ui,-apple-system,"Segoe UI",sans-serif!important}</style>`
    : '';

  const autoBlock = autoTranslate
    ? `<script src="/i18n/auto-translate.js" defer></script>`
    : '';

  // The language names in the list cover many scripts; load them so the
  // reader never sees empty boxes.
  // The css2 endpoint only honours the first family when many are asked
  // for, so the older (still supported) css endpoint is used here.
  const SCRIPT_FONTS = [
    'Noto+Sans+Devanagari', 'Noto+Sans+Bengali', 'Noto+Sans+Oriya', 'Noto+Sans+Tamil',
    'Noto+Sans+Telugu', 'Noto+Sans+Kannada', 'Noto+Sans+Malayalam', 'Noto+Sans+Gujarati',
    'Noto+Sans+Gurmukhi', 'Noto+Sans+Meetei+Mayek', 'Noto+Sans+Ol+Chiki', 'Noto+Sans+Arabic',
    'Noto+Sans+Hebrew', 'Noto+Sans+JP', 'Noto+Sans+KR', 'Noto+Sans+SC',
  ].join('|');
  const scriptFontLink = `<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=${SCRIPT_FONTS}&display=swap">`;

  // Keep the browser's own "translate this page" bubble away: we offer one
  // translation UI of our own, two of them only confuse the reader.
  const notranslate = '<meta name="google" content="notranslate">';
  let out = html;
  if (!out.includes(notranslate)) {
    const head = out.indexOf('<head>');
    if (head >= 0) out = out.slice(0, head + 6) + notranslate + out.slice(head + 6);
  }

  const block = `${scriptFontLink}\n${fontLink}\n${switcherHtml}\n<style>${CSS}</style>\n${autoBlock}`;
  if (out.includes('</body>')) {
    const at = out.lastIndexOf('</body>');
    return out.slice(0, at) + block + '\n' + out.slice(at);
  }
  return block + out;
}
