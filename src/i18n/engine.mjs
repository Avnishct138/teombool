/**
 * The translation engine, without any language attached.
 *
 * A translated page is the Hindi page with its visible strings swapped for
 * the equivalents in the requested language, so the versions can never drift
 * apart in structure. One dictionary per language lives in ./<code>/dict.mjs
 * and is applied in a single pass with one alternation regex.
 *
 * Longest key first: the engine then prefers the most specific match, so a
 * whole sentence entry always wins over the words inside it.
 *
 * The page source escapes an apostrophe as \\' inside JS string literals, so
 * a key is matched with an optional backslash in front of every quote and the
 * backslash is dropped before the lookup. That way one dictionary entry
 * covers both "Te'o bool" in markup and "Te\\'o bool" in a script.
 */

/** A Devanagari letter (or a joiner) — used for word boundary checks. */
const WORD_CHAR = /[\u0900-\u097F\u200C\u200D]/;

/** Drop the escape backslash in front of a quote. */
export function unescapeQuotes(s) {
  return s.replace(/\\(['"\x60])/g, '$1');
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * A dictionary value is dropped into the page as-is, and the page holds its
 * strings in single quoted JS literals. A straight apostrophe in a value
 * would end that literal and break the script, so the typographic
 * apostrophe is used instead. The same goes for a straight double quote,
 * which would break an HTML attribute.
 */
export function sanitizeValue(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/'/g, '’').replace(/"/g, '”');
}

/**
 * Compile one dictionary into a matcher.
 *
 * @param {Array<[string,string]>} pairs  [hindiKey, translatedValue]
 */
export function compile(pairs) {
  const entries = (pairs || [])
    .filter((p) => p && p[0] && p[1])
    .map(([k, v]) => [unescapeQuotes(k), sanitizeValue(v)])
    .sort((a, b) => b[0].length - a[0].length);
  const map = new Map(entries);
  // a quote in the key may sit behind an escape backslash in the source
  const alternation = entries
    .map(([k]) => escapeRe(k).replace(/'/g, "\\\\?'"))
    .join('|');
  return { entries, map, re: new RegExp(alternation, 'g'), size: entries.length };
}

/** Replace every known Hindi string (and its HTML-escaped twin). */
export function translateWith(compiled, text) {
  if (typeof text !== 'string' || !text) return text;
  const { map, re } = compiled;
  if (!re.source) return text;
  return text.replace(re, (match, offset, whole) => {
    // A key may only be replaced when it stands on its own. Without this the
    // word "yahan" (here) would lose its last letters to the entry for "han"
    // (yes) and turn into nonsense.
    const before = offset > 0 ? whole[offset - 1] : '';
    const after = whole[offset + match.length] || '';
    if ((before && WORD_CHAR.test(before)) || (after && WORD_CHAR.test(after))) return match;

    const plain = unescapeQuotes(match);
    const direct = map.get(plain);
    if (direct !== undefined) return direct;
    const escaped = escapeHtml(plain);
    const viaEscaped = map.get(escaped);
    if (viaEscaped !== undefined) return escapeHtml(viaEscaped);
    return match;
  });
}

/**
 * Translate a full HTML document.
 *
 * URL attribute values are masked first: a path like /hi/पृथ्वी-दिवस contains
 * Hindi text, but it must stay a path and must not become /hi/Earth-दिवस.
 *
 * The same masking covers paths written inside inline scripts — a page may
 * match its own URL with a regular expression — so the script keeps working.
 */
const URL_ATTRS = /(href|src|action|poster|formaction|data-url|data-href|data-src)="([^"]*)"/g;

/**
 * A path that addresses a page of this site, in markup and in inline scripts.
 * The slashes may be escaped, as in /^\\/hi\\/पृथ्वी-दिवस\\/(\\d+)$/.
 */
const SITE_PATH = /(\\?\/)(hi|en|es|fr|de|it|pt|ar|ja|ko|ru|zh)(\\?\/)[^\s'"\x60<>)\]}]*/g;

export function translateHtmlWith(compiled, html) {
  if (typeof html !== 'string' || !html) return html;
  const saved = [];
  const mask = (value) => {
    saved.push(value);
    return '\u0000U' + (saved.length - 1) + '\u0000';
  };
  let masked = html.replace(URL_ATTRS, (match, name, value) => name + '="' + mask(value) + '"');
  masked = masked.replace(SITE_PATH, (match) => mask(match));
  const out = translateWith(compiled, masked).replace(/\u0000U(\d+)\u0000/g, (m, i) => saved[Number(i)]);
  return out;
}
