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
.teom-lang-list{position:absolute;right:0;bottom:calc(100% + 8px);min-width:186px;padding:6px;
  background:#0d1622;border:1px solid #2b4a5e;border-radius:14px;box-shadow:0 14px 40px #000a}
.teom-lang-item{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:9px 12px;border-radius:10px;color:#dbe9f4;text-decoration:none;font-weight:600}
.teom-lang-item:hover{background:#16283a;color:#7fe3c8}
.teom-lang-item[aria-current="true"]{color:#7fe3c8}
.teom-lang-item[aria-current="true"]::after{content:"✓";font-weight:700}
.teom-lang-ext{opacity:.6;font-weight:400;font-size:12px;white-space:nowrap}
@media (max-width:560px){.teom-lang{right:10px;bottom:10px}.teom-lang-btn{padding:8px 12px}}
`;

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * @param {object} opts
 * @param {string} opts.currentLabel  label shown on the button
 * @param {string} opts.currentLang   html lang of the current page
 * @param {Array}  opts.items         [{ href, label, lang, current, external, note }]
 */
export function languageSwitcher({ currentLabel, currentLang, items }) {
  const links = items
    .map((item) => {
      const attrs = [
        `class="teom-lang-item"`,
        `href="${escapeHtml(item.href)}"`,
        `hreflang="${escapeHtml(item.lang)}"`,
        `lang="${escapeHtml(item.lang)}"`,
      ];
      if (item.current) attrs.push('aria-current="true"');
      if (item.external) attrs.push('target="_blank"', 'rel="noopener"');
      const note = item.note ? `<span class="teom-lang-ext">${escapeHtml(item.note)}</span>` : '';
      return `    <a ${attrs.join(' ')}>${escapeHtml(item.label)}${note}</a>`;
    })
    .join('\n');

  return `<div class="teom-lang" data-teom-lang>
  <details class="teom-lang-menu">
    <summary class="teom-lang-btn" aria-label="${escapeHtml(currentLabel)}" title="${escapeHtml(currentLabel)}">🌐 ${escapeHtml(currentLabel)} ▾</summary>
    <div class="teom-lang-list" lang="${escapeHtml(currentLang)}">
${links}
    </div>
  </details>
</div>`;
}

/** Insert the widget (and its styles) just before </body>. */
export function injectSwitcher(html, switcherHtml) {
  if (typeof html !== 'string' || !html) return html;
  const block = `${switcherHtml}\n<style>${CSS}</style>`;
  if (html.includes('</body>')) {
    const at = html.lastIndexOf('</body>');
    return html.slice(0, at) + block + '\n' + html.slice(at);
  }
  return block + html;
}
