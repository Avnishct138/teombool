/**
 * Rendering a page in a chosen language.
 *
 * A translated page is the Hindi page with its visible strings swapped
 * (see ./translate.mjs) plus a switcher that offers every language the page
 * exists in. Textbook chapters are the exception: their English counterpart is
 * the official English book, so the switcher links out instead.
 */

import {
  LANGUAGES,
  LANG_BY_CODE,
  EXTERNAL_ONLY,
  UKB_GUIDE_HI,
  ENGLISH_LINK_MAP,
  ASSISTANT_CLIENT_SRC,
  HINDI_LABEL,
  PAGE_TABLE,
  normalizePath,
  counterpartsFor,
  hasCounterpart,
  pathForLang,
  langForPath,
  sourceForPath,
} from './langs.mjs';
import { translateHtml, DICTIONARIES } from './translate.mjs';

/** A language is offered only when its dictionary is actually there. */
function hasDictionary(code) {
  return Boolean((DICTIONARIES[code] || []).length);
}
import { languageSwitcher, injectSwitcher } from './switcher.mjs';

/**
 * Point the page's own links at the translated pages.
 *
 * Only links whose exact path has a translated counterpart are rewritten; a
 * personal page (…/earthday/<id>) stays on the Hindi address, because that
 * page is generated in Hindi only.
 */
function rewriteLinks(html, code) {
  const lang = LANG_BY_CODE.get(code);
  if (!lang || !lang.prefix) return html;
  let out = html;
  for (const row of PAGE_TABLE) {
    const target = pathForLang(row.hi, code);
    if (!target) continue;
    out = out.split('href="' + row.hi + '"').join('href="' + target + '"');
  }
  return out;
}

/** Switcher items for a Hindi page: Hindi is current, the rest are options. */
export function switcherForHindiPage(path) {
  const hiPath = normalizePath(path);
  if (!hasCounterpart(hiPath)) return null;
  const items = counterpartsFor(hiPath)
    .filter(({ lang }) => !lang.prefix || hasDictionary(lang.code))
    .map(({ lang, href, external, note }) => ({
      href,
      label: lang.label,
      lang: lang.code,
      current: !lang.prefix,
      external,
      note,
    }));
  return languageSwitcher({ currentLabel: 'भाषा', currentLang: 'hi', items });
}

/** Switcher for a translated page: that language is current, Hindi leads back. */
export function switcherForTranslatedPage(code, langPath, hiPath) {
  const items = counterpartsFor(hiPath)
    .filter(({ lang }) => !lang.prefix || hasDictionary(lang.code))
    .map(({ lang, href, external, note }) => ({
      href,
      // the Hindi entry is written in the language of the page
      label: lang.prefix ? lang.label : (HINDI_LABEL[code] || 'हिंदी'),
      lang: lang.code,
      current: lang.code === code,
      external,
      note,
    }));
  const lang = LANG_BY_CODE.get(code) || LANG_BY_CODE.get('en');
  return languageSwitcher({ currentLabel: lang.switchLabel, currentLang: lang.htmlLang, items });
}

/** Add the switcher to a Hindi page response body. */
export function addHindiSwitcher(html, path) {
  const switcher = switcherForHindiPage(path);
  if (!switcher) return html;
  return injectSwitcher(html, switcher);
}

/** Turn a Hindi page into its version in the requested language. */
export function toLanguage(html, { code = 'en', langPath, hiPath, translate = true }) {
  let out = translate ? translateHtml(html, code) : html;

  if (code === 'en') {
    const linkMap = ENGLISH_LINK_MAP[langPath];
    if (linkMap) {
      for (const [from, to] of Object.entries(linkMap)) {
        out = out.split('href=\"' + from + '\"').join('href=\"' + to + '\"');
      }
    }
  }

  const lang = LANG_BY_CODE.get(code) || LANG_BY_CODE.get('en');
  out = out.replace(/<html\s+lang="[^"]*"/i, '<html lang="' + lang.htmlLang + '"');
  out = out.replace(/<html\s+lang=\x27[^\x27]*\x27/i, "<html lang=\x27" + lang.htmlLang + "\x27"
 + '"');
  if (lang.dir) {
    out = out.replace(/<html\b/i, '<html dir="' + lang.dir + '"');
  }

  // Links inside the page point at the translated pages.
  out = rewriteLinks(out, code);

  // The page own scripts (the legacy AGNi chat) carry Hindi too, so they
  // are asked for in the language of the page.
  out = out.split('src="/agni-ai-chat.js"').join('src="/agni-ai-chat.js?lang=' + code + '"');
  out = out.split("src='/agni-ai-chat.js'").join("src='/agni-ai-chat.js?lang=" + code + "'");

  // The assistant panel script has to know which language it is serving.
  out = out.split('src="' + ASSISTANT_CLIENT_SRC + '"').join('src="' + ASSISTANT_CLIENT_SRC + '?lang=' + code + '"');

  return injectSwitcher(out, switcherForTranslatedPage(code, langPath, hiPath));
}

/** Does this Hindi page have a translated counterpart? */
export function hasCounterpartPage(path) {
  return hasCounterpart(normalizePath(path));
}

export { LANGUAGES, LANG_BY_CODE, EXTERNAL_ONLY, UKB_GUIDE_HI, normalizePath, counterpartsFor, pathForLang, langForPath, sourceForPath, hasCounterpart };
