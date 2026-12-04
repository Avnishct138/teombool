/**
 * The language switcher widget.
 *
 * One entry point for every language of the site:
 *   - a search box,
 *   - the hand-written languages of the site (real links, one URL each),
 *   - an "auto" group with the machine-translated languages, rendered by our
 *     own list (see /i18n/auto-translate.js) instead of a 100-row native
 *     <select>.
 *
 * The curated list works without JavaScript; the auto group needs the small
 * bootstrap script, which is served by the Worker itself.
 */

const CSS = `
.teom-lang{position:fixed;right:14px;bottom:14px;z-index:2147483000;
  font-family:"Noto Sans Devanagari","Noto Sans Bengali","Noto Sans Oriya","Noto Sans Tamil",
  "Noto Sans Telugu","Noto Sans Kannada","Noto Sans Malayalam","Noto Sans Gujarati",
  "Noto Sans Gurmukhi","Noto Sans Meetei Mayek","Noto Sans Ol Chiki","Noto Sans Arabic",
  "Noto Sans Hebrew",system-ui,-apple-system,sans-serif;
  font-size:14px;line-height:1.4}
.teom-lang-menu{position:relative}
.teom-lang-btn{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:7px;
  padding:8px 14px;border-radius:999px;background:#0d1622;color:#e9f2f8;
  border:1px solid #2b4a5e;box-shadow:0 8px 24px #0006;font-weight:600}
.teom-lang-btn::-webkit-details-marker{display:none}
.teom-lang-btn:focus-visible{outline:3px solid #ffd27a;outline-offset:3px}
.teom-lang-btn:hover{border-color:#7fe3c8;color:#7fe3c8}
.teom-lang-list{position:absolute;right:0;bottom:calc(100% + 8px);width:292px;
  max-height:min(82vh,640px);overflow:hidden;padding:8px;display:flex;flex-direction:column;
  background:#0d1622;border:1px solid #2b4a5e;border-radius:16px;box-shadow:0 14px 40px #000a}
.teom-lang-search-wrap{position:relative;z-index:2;flex:0 0 auto;padding:0 0 8px;margin:0 0 6px}
.teom-lang-search{width:100%;padding:9px 12px;border-radius:10px;background:#16283a;color:#e9f2f8;
  border:1px solid #2b4a5e;font:inherit;font-size:14px}
.teom-lang-search::placeholder{color:#7d93a6}
.teom-lang-search:focus{outline:2px solid #7fe3c8;outline-offset:1px}
.teom-lang-group{margin-top:4px}
.teom-lang-group[data-group="site"]{max-height:min(34vh,260px);overflow-y:auto;overscroll-behavior:contain}
.teom-lang-auto-list{max-height:min(34vh,260px);overflow-y:auto;overscroll-behavior:contain}
.teom-lang-group-title{padding:8px 12px 4px;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;
  color:#7d93a6;font-weight:700}
.teom-lang-item{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:8px 12px;border-radius:10px;color:#dbe9f4;text-decoration:none;font-weight:600}
a.teom-lang-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-item[aria-current="true"]{color:#7fe3c8}
.teom-lang-item[aria-current="true"]::after{content:"\\2713";font-weight:700}
.teom-lang-item.is-pending{opacity:.42;cursor:default}
.teom-lang-item.is-pending::after{content:"\\2026";font-weight:400}
.teom-lang-name{opacity:.55;font-weight:400;font-size:12px;white-space:nowrap}
.teom-lang-ext{opacity:.6;font-weight:400;font-size:12px;white-space:nowrap}
.teom-lang-auto-list{display:grid;grid-template-columns:1fr 1fr;gap:2px}
.teom-lang-auto-item{appearance:none;cursor:pointer;font:inherit;font-size:13px;
  display:flex;align-items:baseline;justify-content:space-between;gap:6px;text-align:left;
  padding:7px 10px;border:0;border-radius:9px;background:transparent;color:#cfe0ee}
.teom-lang-auto-en{opacity:.45;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.teom-lang-auto-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-auto-item.is-active{background:#16302c;color:#7fe3c8}
.teom-lang-auto-reset{appearance:none;cursor:pointer;font:inherit;font-size:12.5px;margin:6px 0 0;
  padding:7px 12px;border-radius:9px;border:1px solid #2b4a5e;background:transparent;color:#9fd8c8}
.teom-lang-auto-reset:hover{border-color:#7fe3c8;color:#7fe3c8}
.teom-lang-auto-note{margin:8px 12px 4px;font-size:11.5px;line-height:1.45;color:#7d93a6}
.teom-lang-engine{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
.teom-lang-auto-group[hidden]{display:none}
.teom-lang-auto-group{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}
.teom-lang-auto-list{flex:1 1 auto}
@media (max-width:560px){.teom-lang{right:10px;bottom:10px}.teom-lang-btn{padding:8px 12px}
  .teom-lang-list{width:min(84vw,300px);max-height:min(66vh,460px)}
  .teom-lang-auto-list{grid-template-columns:1fr}}
`;

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * @param {object} opts
 * @param {string} opts.currentLabel  label shown on the button
 * @param {string} opts.currentLang   code of the current language
 * @param {Array}  opts.items         [{ href, label, lang, current, external, note, pending, dir }]
 */
export function languageSwitcher({ currentLabel, currentLang, items, autoTranslate }) {
  const links = items
    .map((item) => {
      const attrs = [
        'class="teom-lang-item' + (item.pending ? ' is-pending' : '') + '"',
        'lang="' + escapeHtml(item.lang) + '"',
        'dir="' + escapeHtml(item.dir || 'ltr') + '"',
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
      return '      <a ' + attrs.join(' ') + '>' + escapeHtml(item.label) + note + '</a>';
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
      <div class="teom-lang-search-wrap">
        <input class="teom-lang-search" type="search" placeholder="भाषा खोजें…" autocomplete="off" spellcheck="false" aria-label="भाषा खोजें">
      </div>
      <div class="teom-lang-group" data-group="site">
        <div class="teom-lang-group-title">साइट की भाषाएँ</div>
${links}
      </div>
${auto}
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
    'Noto+Sans+Hebrew',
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
