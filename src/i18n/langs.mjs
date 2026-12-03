/**
 * Language registry for the teom site.
 *
 * One place to add a language: add an entry to LANGUAGES, give the page it
 * covers a row in PAGE_TABLE, and drop a dictionary in src/i18n/<code>/.
 * Everything else — the switcher widget, the /<prefix>/ routes, the
 * translation engine — reads from these tables.
 *
 * Route shape:  /              -> Hindi (no prefix)
 *               /en/teombool   -> English
 *               /es/teombool   -> Spanish
 *               ...
 */

export const LANGUAGES = [
  { code: 'hi', label: 'हिंदी',    switchLabel: 'भाषा',    htmlLang: 'hi', prefix: '' },
  { code: 'en', label: 'English',  switchLabel: 'Language', htmlLang: 'en', prefix: '/en' },
  { code: 'es', label: 'Español',  switchLabel: 'Idioma',   htmlLang: 'es', prefix: '/es' },
  { code: 'fr', label: 'Français', switchLabel: 'Langue',   htmlLang: 'fr', prefix: '/fr' },
  { code: 'de', label: 'Deutsch',  switchLabel: 'Sprache',  htmlLang: 'de', prefix: '/de' },
  { code: 'it', label: 'Italiano', switchLabel: 'Lingua',   htmlLang: 'it', prefix: '/it' },
  { code: 'pt', label: 'Português',switchLabel: 'Idioma',   htmlLang: 'pt', prefix: '/pt' },
  { code: 'ar', label: 'العربية',   switchLabel: 'اللغة',    htmlLang: 'ar', prefix: '/ar', dir: 'rtl' },
  { code: 'ja', label: '日本語',     switchLabel: '言語',      htmlLang: 'ja', prefix: '/ja' },
  { code: 'ko', label: '한국어',     switchLabel: '언어',      htmlLang: 'ko', prefix: '/ko' },
  { code: 'ru', label: 'Русский',   switchLabel: 'Язык',     htmlLang: 'ru', prefix: '/ru' },
  { code: 'zh', label: '中文',       switchLabel: '语言',      htmlLang: 'zh', prefix: '/zh' },
];

export const LANG_BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));

/** How each language writes the name "Hindi" — used in the switcher. */
export const HINDI_LABEL = {
  hi: 'हिंदी',
  en: 'Hindi',
  es: 'Hindi',
  fr: 'Hindi',
  de: 'Hindi',
  it: 'Hindi',
  pt: 'Hindi',
  ar: 'الهندية',
  ja: 'ヒンディー語',
  ko: '힌디어',
  ru: 'Хинди',
  zh: '印地语',
};

/** Every prefix that may start a translated URL, longest first. */
export const PREFIXES = LANGUAGES
  .filter((l) => l.prefix)
  .map((l) => l.prefix)
  .sort((a, b) => b.length - a.length);

/**
 * Pages that exist in every language.
 *   hi   -> the Hindi source page
 *   suf  -> path suffix under the language prefix (/en<suffix>)
 */
export const PAGE_TABLE = [
  { hi: '/',              suf: '' },
  { hi: '/jit',           suf: '/jit' },
  { hi: '/hi/agni',       suf: '/agni' },
  { hi: '/hi/agni/lab',   suf: '/agni/lab' },
  { hi: '/hi/ncert',      suf: '/ncert' },
  { hi: '/hi/earthday-3d', suf: '/earthday-3d' },
  { hi: '/hi/पृथ्वी-समुदाय', suf: '/earthday-community' },
  { hi: '/hi/पृथ्वी-दिवस',  suf: '/earthday' },
  { hi: '/hi/teombool',   suf: '/teombool' },
];

/**
 * Pages that are not translated because the content is a textbook chapter.
 * Their only counterpart is the official English book, which is linked out to.
 */
export const EXTERNAL_ONLY = {
  '/hi/ncert/class-9/science/tissues': {
    en: 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
    enLabel: 'Official NCERT English PDF',
  },
  '/hi/ncert/class-9/mathematics/coordinate-geometry': {
    en: 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
    enLabel: 'Official NCERT English PDF',
  },
  '/hi/uttarakhand-board/class-9/mathematics/surface-area-volume': {
    en: 'https://ncert.nic.in/textbook/pdf/iemex111.pdf',
    enLabel: 'Official NCERT English PDF (same syllabus)',
  },
};

/**
 * The Uttarakhand Board guide is textbook content, so it gets a hand written
 * English study map instead of a translation. Other languages fall back to it.
 */
export const UKB_GUIDE_HI = '/hi/uttarakhand-board/class-9/study-guide';
export const UKB_GUIDE_EN = '/en/uttarakhand-board/class-9/study-guide';

/** Pages whose English version links to a different official chapter. */
export const ENGLISH_LINK_MAP = {
  '/en/ncert': {
    '/hi/ncert/class-9/science/tissues': 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
    '/hi/ncert/class-9/mathematics/coordinate-geometry': 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
  },
};

/** The assistant client script is served with ?lang=<code> on translated pages. */
export const ASSISTANT_CLIENT_SRC = '/api/agni/assistant/client.js';

export function normalizePath(path) {
  if (!path) return '/';
  let p = path;
  // The URL keeps non-ASCII segments percent-encoded (e.g. /hi/%E0%A4%AA...),
  // while our tables use the readable form.
  try { p = decodeURIComponent(p); } catch { /* keep the raw path */ }
  if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '');
  return p;
}

/** The language code a URL prefix belongs to, or null for a Hindi URL. */
export function langForPath(path) {
  const p = normalizePath(path);
  for (const prefix of PREFIXES) {
    if (p === prefix || p.startsWith(prefix + '/')) {
      return LANG_BY_CODE.get(prefix.slice(1)).code;
    }
  }
  return null;
}

/** The Hindi page behind a translated URL, or null. */
export function sourceForPath(path) {
  const code = langForPath(path);
  if (!code) return null;
  const lang = LANG_BY_CODE.get(code);
  const rest = normalizePath(path).slice(lang.prefix.length) || '/';
  for (const row of PAGE_TABLE) {
    if (row.suf === rest) return row.hi;
    // the home page has an empty suffix, so '/en' means '/en/'
    if (row.suf === '' && rest === '/') return row.hi;
  }
  if (rest === '/uttarakhand-board/class-9/study-guide') return UKB_GUIDE_HI;
  return null;
}

/** The translated URL of a Hindi page in a given language. */
export function pathForLang(hiPath, code) {
  const lang = LANG_BY_CODE.get(code);
  if (!lang) return hiPath;
  if (!lang.prefix) return hiPath;
  if (code === 'en' && hiPath === UKB_GUIDE_HI) return UKB_GUIDE_EN;
  const row = PAGE_TABLE.find((r) => r.hi === hiPath);
  if (!row) return null;
  return lang.prefix + row.suf;
}

/** Every language that has a counterpart for this Hindi page. */
export function counterpartsFor(hiPath) {
  const out = [];
  for (const lang of LANGUAGES) {
    if (!lang.prefix) { out.push({ lang, href: hiPath }); continue; }
    if (hiPath === UKB_GUIDE_HI) {
      // textbook guide: only the English study map exists
      if (lang.code === 'en') out.push({ lang, href: UKB_GUIDE_EN });
      continue;
    }
    const ext = EXTERNAL_ONLY[hiPath];
    if (ext) {
      if (ext[lang.code]) {
        out.push({ lang, href: ext[lang.code], external: true, note: ext.enLabel });
      }
      continue;
    }
    const p = pathForLang(hiPath, lang.code);
    if (p) out.push({ lang, href: p });
  }
  return out;
}

/** Does this Hindi page have any translated counterpart at all? */
export function hasCounterpart(hiPath) {
  return counterpartsFor(hiPath).some((c) => c.lang.prefix);
}
/**
 * A translated URL of a textbook chapter resolves to the official book
 * instead of a translated page.
 */
export function externalRedirectFor(path) {
  const code = langForPath(path);
  if (!code) return null;
  const lang = LANG_BY_CODE.get(code);
  const rest = normalizePath(path).slice(lang.prefix.length) || '/';
  for (const [hiPath, targets] of Object.entries(EXTERNAL_ONLY)) {
    const suf = hiPath.replace(/^\/hi/, '');
    if (rest === suf) return targets.en || null;
  }
  return null;
}

/**
 * A personal Earth Day page is addressed by its id. The page itself is
 * generated by the original worker in Hindi only, so a translated URL is sent
 * back to the Hindi page instead of showing an empty shell.
 */
export function personalRedirectFor(path) {
  const code = langForPath(path);
  if (!code) return null;
  const lang = LANG_BY_CODE.get(code);
  const rest = normalizePath(path).slice(lang.prefix.length) || '/';
  const match = rest.match(/^\/earthday\/(\d+)\/?$/);
  if (!match) return null;
  return '/hi/पृथ्वी-दिवस/' + match[1];
}
