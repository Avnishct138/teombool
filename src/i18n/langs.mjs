/**
 * Language registry for the teom site.
 *
 * One place to add a new language later: add an entry to LANGUAGES, map the
 * page paths in HINDI_PAGES (Hindi path -> English counterpart) and add the
 * English route in ENGLISH_SOURCES. Everything else — the switcher widget,
 * the /en routes, the translation engine — reads from these tables.
 */

export const LANGUAGES = [
  { code: 'hi', label: 'हिंदी', switchLabel: 'भाषा', htmlLang: 'hi' },
  { code: 'en', label: 'English', switchLabel: 'Language', htmlLang: 'en' },
];

/**
 * Hindi pages that have an English counterpart.
 *   en         -> path of the English version (same site)
 *   enExternal -> official English source (textbook chapters); opened in a new tab
 */
export const HINDI_PAGES = {
  '/': { en: '/en' },
  '/jit': { en: '/en/jit' },
  '/hi/agni': { en: '/en/agni' },
  '/hi/agni/lab': { en: '/en/agni/lab' },
  '/hi/ncert': { en: '/en/ncert' },
  '/hi/ncert/class-9/science/tissues': {
    enExternal: 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
    enLabel: 'Official NCERT English PDF',
  },
  '/hi/ncert/class-9/mathematics/coordinate-geometry': {
    enExternal: 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
    enLabel: 'Official NCERT English PDF',
  },
  '/hi/uttarakhand-board/class-9/study-guide': {
    en: '/en/uttarakhand-board/class-9/study-guide',
  },
  '/hi/uttarakhand-board/class-9/mathematics/surface-area-volume': {
    enExternal: 'https://ncert.nic.in/textbook/pdf/iemex111.pdf',
    enLabel: 'Official NCERT English PDF (same syllabus)',
  },
  '/hi/earthday-3d': { en: '/en/earthday-3d' },
  '/hi/पृथ्वी-दिवस': { en: '/en/earthday' },
  '/hi/teombool': { en: '/en/teombool' },
};

/** English paths we render ourselves, and the Hindi page each one is built from. */
export const ENGLISH_SOURCES = {
  '/en': '/',
  '/en/jit': '/jit',
  '/en/agni': '/hi/agni',
  '/en/agni/lab': '/hi/agni/lab',
  '/en/ncert': '/hi/ncert',
  '/en/earthday-3d': '/hi/earthday-3d',
  '/en/earthday': '/hi/पृथ्वी-दिवस',
  '/en/teombool': '/hi/teombool',
};

/** English paths that redirect to an official English source instead of a page. */
export const ENGLISH_REDIRECTS = {
  '/en/ncert/class-9/science/tissues': 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
  '/en/ncert/class-9/mathematics/coordinate-geometry': 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
  '/en/uttarakhand-board/class-9/mathematics/surface-area-volume':
    'https://ncert.nic.in/textbook/pdf/iemex111.pdf',
};

/** Pages whose English version links to a different official chapter (link rewrite). */
export const ENGLISH_LINK_MAP = {
  '/en/ncert': {
    '/hi/ncert/class-9/science/tissues': 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
    '/hi/ncert/class-9/mathematics/coordinate-geometry': 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
  },
};

/** The assistant client script is served with ?lang=en on English pages. */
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
