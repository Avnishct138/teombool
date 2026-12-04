/**
 * The language switcher widget.
 *
 * A CSS-only dropdown (details/summary) so it works on every page without a
 * script and without needing any extra CSP permission. It floats at the
 * bottom-right on desktop and stays thumb-friendly on mobile.
 */

const CSS = `
.teom-lang{position:fixed;right:14px;bottom:14px;z-index:2147483000;
  font:14px/1.4 system-ui,-apple-system,"Noto Sans Devanagari","Mangal",sans-serif}
.teom-lang-menu{position:relative}
.teom-lang-btn{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:7px;
  padding:8px 14px;border-radius:999px;background:#0d1622;color:#e9f2f8;
  border:1px solid #2b4a5e;box-shadow:0 8px 24px #0006;font-weight:600}
.teom-lang-btn::-webkit-details-marker{display:none}
.teom-lang-btn:focus-visible{outline:3px solid #ffd27a;outline-offset:3px}
.teom-lang-btn:hover{border-color:#7fe3c8;color:#7fe3c8}
.teom-lang-list{position:absolute;right:0;bottom:calc(100% + 8px);width:230px;max-height:min(58vh,420px);
  overflow-y:auto;overscroll-behavior:contain;padding:6px;
  background:#0d1622;border:1px solid #2b4a5e;border-radius:14px;box-shadow:0 14px 40px #000a}
.teom-lang-item{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:8px 12px;border-radius:10px;color:#dbe9f4;text-decoration:none;font-weight:600}
a.teom-lang-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-item[aria-current="true"]{color:#7fe3c8}
.teom-lang-item[aria-current="true"]::after{content:"\\2713";font-weight:700}
.teom-lang-item.is-pending{opacity:.42;cursor:default}
.teom-lang-item.is-pending::after{content:"\\2026";font-weight:400}
.teom-lang-name{opacity:.55;font-weight:400;font-size:12px;white-space:nowrap}
.teom-lang-ext{opacity:.6;font-weight:400;font-size:12px;white-space:nowrap}
.teom-lang-auto{margin-top:6px;padding-top:8px;border-top:1px solid #2b4a5e}
.teom-lang-auto-label{display:block;padding:0 12px 6px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.55}
.teom-lang-auto select{width:calc(100% - 24px);margin:0 12px 4px;padding:7px 8px;border-radius:8px;
  background:#16283a;color:#dbe9f4;border:1px solid #2b4a5e;font:inherit;font-size:13px}
.teom-lang-auto .goog-te-combo{width:calc(100% - 24px);margin:0 12px 4px;font:inherit;font-size:13px}
.teom-lang-auto .goog-te-combo select{padding:7px 8px;border-radius:8px;background:#16283a;
  color:#dbe9f4;border:1px solid #2b4a5e}
.goog-te-banner-frame,.goog-te-promo,.skiptranslate > iframe{display:none!important}
.teom-lang-auto .goog-te-gadget{display:block!important}
@media (max-width:560px){.teom-lang{right:10px;bottom:10px}.teom-lang-btn{padding:8px 12px}
  .teom-lang-list{width:min(78vw,260px)}}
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
      return '    <a ' + attrs.join(' ') + '>' + escapeHtml(item.label) + note + '</a>';
    })
    .join('\n');

  const auto =
    autoTranslate
      ? `
    <div class="teom-lang-auto">
      <span class="teom-lang-auto-label">Auto · और भाषाएँ</span>
      <div id="teom_auto_translate" class="notranslate"></div>
      <div class="gtranslate_wrapper notranslate"></div>
    </div>`
      : '';

  return `<div class="teom-lang notranslate" data-teom-lang>
  <details class="teom-lang-menu">
    <summary class="teom-lang-btn" aria-label="${escapeHtml(currentLabel)}" title="${escapeHtml(currentLabel)}">🌐 ${escapeHtml(currentLabel)} ▾</summary>
    <div class="teom-lang-list" lang="${escapeHtml(currentLang)}">
${links}${auto}
    </div>
  </details>
</div>`;
}

/**
 * Insert the widget (and its styles) just before </body>.
 *
 * With `autoTranslate` the free GTranslate widget is added as one extra
 * "auto" row inside the same dropdown: it machine-translates the page into
 * any of the ~100 languages the site does not ship by hand. The script comes
 * from GTranslate's CDN and fails quietly, so the curated list keeps
 * working without it.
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
  const block = `${fontLink}\n${switcherHtml}\n<style>${CSS}</style>\n${autoBlock}`;
  if (html.includes('</body>')) {
    const at = html.lastIndexOf('</body>');
    return html.slice(0, at) + block + '\n' + html.slice(at);
  }
  return block + html;
}
