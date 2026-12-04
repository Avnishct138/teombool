/**
 * The language switcher and the /<code>/... routes.
 *
 * A translated page is the Hindi page with its visible strings swapped for
 * that language, plus a switcher that marks the current language. Textbook
 * chapters are the exception: their English counterpart is the official
 * English PDF, so that entry opens outside the site.
 */

import {
  LANGUAGES,
  LANG_CODES,
  PAGE_KEYS,
  PAGE_BY_HINDI_PATH,
  ENGLISH_ONLY_PAGES,
  TEXTBOOK_CHAPTERS,
  languageCovers,
  languagePath,
  hindiPathFor,
  parseLanguagePath,
  normalizePath,
} from './langs.mjs';
import { translateHtml } from './translate.mjs';
import { languageSwitcher, injectSwitcher } from './switcher.mjs';

/** Page key for a Hindi path, or null. */
export function pageKeyForHindiPath(path) {
  return PAGE_BY_HINDI_PATH[normalizePath(path)] || null;
}

/**
 * Items for the switcher.
 * @param {object} opts
 * @param {string} opts.currentLang  code of the language of the current page
 * @param {string} opts.pageKey      which page we are on
 * @param {string} opts.hiPath       Hindi path of this page
 * @param {string} opts.currentPath  path of this page in the current language
 */
function switcherItems({ currentLang, pageKey, hiPath, currentPath, available }) {
  const items = [];
  for (const lang of LANGUAGES) {
    const covers = pageKey ? languageCovers(lang.code, pageKey, available) : false;
    const isCurrent = lang.code === currentLang;

    if (isCurrent) {
      items.push({ label: lang.label, lang: lang.code, current: true, dir: lang.dir });
      continue;
    }

    if (!covers) {
      items.push({ label: lang.label, lang: lang.code, pending: true, dir: lang.dir });
      continue;
    }

    // English of a textbook chapter is the official PDF.
    if (lang.code === 'en' && TEXTBOOK_CHAPTERS[hiPath]) {
      items.push({
        label: lang.label,
        lang: lang.code,
        href: TEXTBOOK_CHAPTERS[hiPath],
        external: true,
        note: 'PDF',
        dir: lang.dir,
      });
      continue;
    }

    const rel = pageKey ? PAGE_KEYS[pageKey].rel : null;
    const href = rel === null ? null : languagePath(lang.code, rel);
    items.push({ label: lang.label, lang: lang.code, href, dir: lang.dir });
  }
  return items;
}

/** Switcher for a Hindi page. */
export function switcherForHindiPage(path, available) {
  const hiPath = normalizePath(path);
  const pageKey = pageKeyForHindiPath(hiPath);
  if (!pageKey) return null;
  return languageSwitcher({
    currentLabel: 'भाषा',
    currentLang: 'hi',
    autoTranslate: true,
    items: switcherItems({
      currentLang: 'hi',
      pageKey,
      hiPath,
      currentPath: hiPath,
      available,
    }),
  });
}

/** Switcher for a translated page. */
export function switcherForTranslatedPage(langCode, pageKey, hiPath, available) {
  const lang = LANGUAGES.find((l) => l.code === langCode);
  return languageSwitcher({
    currentLabel: lang ? lang.name : 'Language',
    currentLang: langCode,
    autoTranslate: true,
    items: switcherItems({
      currentLang: langCode,
      pageKey,
      hiPath,
      currentPath: languagePath(langCode, pageKey ? PAGE_KEYS[pageKey].rel : ''),
      available,
    }),
  });
}

/** Add the switcher to a Hindi page response body. */
export function addHindiSwitcher(html, path, available) {
  const switcher = switcherForHindiPage(path, available);
  if (!switcher) return html;
  return injectSwitcher(html, switcher, { autoTranslate: true, defaultLanguage: 'hi' });
}

/** Does this Hindi page have a switcher at all? */
export function hasSwitcher(path) {
  return Boolean(switcherForHindiPage(path));
}

/** Turn a Hindi page into its version in another language. */
export async function toLanguage(html, { langCode, pageKey, hiPath, env, available }) {
  let out = await translateHtml(html, langCode, env);
  out = out.replace(/<html\s+lang="hi"/i, '<html lang="' + langCode + '"');
  out = out.replace(/<html\s+lang='hi'/i, "<html lang='" + langCode + "'");
  // The assistant client script has to know which language it is serving.
  out = out.split('src="/api/agni/assistant/client.js"').join(
    'src="/api/agni/assistant/client.js?lang=' + langCode + '"',
  );
  return injectSwitcher(out, switcherForTranslatedPage(langCode, pageKey, hiPath, available), {
    autoTranslate: true,
    defaultLanguage: langCode,
  });
}

/** Parse an incoming /<code>/... request. */
export function languageRequest(path) {
  return parseLanguagePath(path);
}

/** The Hindi page behind a translated path, plus its page key. */
export function sourceForLanguagePath(rel) {
  const hiPath = hindiPathFor(rel);
  if (!hiPath) return null;
  const pageKey = pageKeyForHindiPath(hiPath);
  if (!pageKey) return null;
  return { hiPath, pageKey };
}

export {
  LANGUAGES,
  LANG_CODES,
  PAGE_KEYS,
  ENGLISH_ONLY_PAGES,
  TEXTBOOK_CHAPTERS,
  languagePath,
  languageCovers,
  languageSwitcher,
  injectSwitcher,
};
