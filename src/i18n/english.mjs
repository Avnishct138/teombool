/**
 * English routes and the language switcher wiring.
 *
 * An English page is the Hindi page with its visible strings swapped
 * (see ./translate.mjs) plus a switcher whose English entry is marked as
 * current. Textbook chapters are the exception: their English counterpart is
 * the official English PDF, so the switcher links out instead.
 */

import {
  HINDI_PAGES,
  ENGLISH_SOURCES,
  ENGLISH_REDIRECTS,
  ENGLISH_LINK_MAP,
  ASSISTANT_CLIENT_SRC,
  normalizePath,
} from './langs.mjs';
import { translateHtml } from './translate.mjs';
import { languageSwitcher, injectSwitcher } from './switcher.mjs';

const HI_LABEL = 'हिंदी';
const EN_LABEL = 'English';

/** Does this Hindi page have an English counterpart? */
export function hasEnglishCounterpart(path) {
  return Boolean(HINDI_PAGES[normalizePath(path)]);
}

/** Switcher for a Hindi page: Hindi is current, English is the other option. */
export function switcherForHindiPage(path) {
  const entry = HINDI_PAGES[normalizePath(path)];
  if (!entry) return null;
  const items = [{ href: normalizePath(path), label: HI_LABEL, lang: 'hi', current: true }];
  if (entry.en) {
    items.push({ href: entry.en, label: EN_LABEL, lang: 'en' });
  } else if (entry.enExternal) {
    items.push({
      href: entry.enExternal,
      label: EN_LABEL,
      lang: 'en',
      external: true,
      note: entry.enLabel || 'official source',
    });
  }
  return languageSwitcher({ currentLabel: 'भाषा', currentLang: 'hi', items });
}

/** Switcher for an English page: English is current, Hindi leads back. */
export function switcherForEnglishPage(enPath, hiPath) {
  const items = [
    { href: hiPath, label: HI_LABEL, lang: 'hi' },
    { href: enPath, label: EN_LABEL, lang: 'en', current: true },
  ];
  return languageSwitcher({ currentLabel: 'Language', currentLang: 'en', items });
}

/** Add the switcher to a Hindi page response body. */
export function addHindiSwitcher(html, path) {
  const switcher = switcherForHindiPage(path);
  if (!switcher) return html;
  return injectSwitcher(html, switcher);
}

/** Turn a Hindi page into its English version. */
export function toEnglish(html, { enPath, hiPath, translate: doTranslate = true }) {
  let out = doTranslate ? translateHtml(html) : html;

  const linkMap = ENGLISH_LINK_MAP[enPath];
  if (linkMap) {
    for (const [from, to] of Object.entries(linkMap)) {
      out = out.split(`href="${from}"`).join(`href="${to}"`);
    }
  }

  out = out.replace(/<html\s+lang="hi"/i, '<html lang="en"');
  out = out.replace(/<html\s+lang='hi'/i, "<html lang='en'");

  // The assistant panel script has to know it is serving an English page.
  out = out.split(`src="${ASSISTANT_CLIENT_SRC}"`).join(`src="${ASSISTANT_CLIENT_SRC}?lang=en"`);

  return injectSwitcher(out, switcherForEnglishPage(enPath, hiPath));
}

export function isEnglishPath(path) {
  return path === '/en' || path.startsWith('/en/');
}

export function englishRedirectFor(path) {
  return ENGLISH_REDIRECTS[normalizePath(path)] || null;
}

export function englishSourceFor(path) {
  return ENGLISH_SOURCES[normalizePath(path)] || null;
}

export { ENGLISH_SOURCES, ENGLISH_REDIRECTS };
