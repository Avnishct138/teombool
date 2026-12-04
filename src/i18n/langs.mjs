/**
 * Language registry for the teom site.
 *
 * ONE place to add a language:
 *   1. add an entry to LANGUAGES (URL prefix, native label, script direction)
 *   2. drop its dictionary at public/i18n/<code>.json  (see docs/I18N.md)
 *   3. if a page is not covered for that language, list it in PENDING_PAGES
 *
 * The switcher, the /<code>/... routes and the translation engine all read
 * from these tables.
 */

/**
 * dir: text direction of the script.
 * pages: which page keys this language covers (see PAGE_KEYS).
 */
export const LANGUAGES = [
  { code: 'hi', label: 'हिंदी', name: 'Hindi', dir: 'ltr', native: true },
  { code: 'en', label: 'English', name: 'English', dir: 'ltr', native: true },
  { code: 'as', label: 'অসমীয়া', name: 'Assamese', dir: 'ltr' },
  { code: 'or', label: 'ଓଡ଼ିଆ', name: 'Odia', dir: 'ltr' },
  { code: 'kn', label: 'ಕನ್ನಡ', name: 'Kannada', dir: 'ltr' },
  { code: 'ks', label: 'کٲشُر', name: 'Kashmiri', dir: 'rtl' },
  { code: 'kok', label: 'कोंकणी', name: 'Konkani', dir: 'ltr' },
  { code: 'gu', label: 'ગુજરાતી', name: 'Gujarati', dir: 'ltr' },
  { code: 'doi', label: 'डोगरी', name: 'Dogri', dir: 'ltr' },
  { code: 'ta', label: 'தமிழ்', name: 'Tamil', dir: 'ltr' },
  { code: 'te', label: 'తెలుగు', name: 'Telugu', dir: 'ltr' },
  { code: 'ne', label: 'नेपाली', name: 'Nepali', dir: 'ltr' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', name: 'Punjabi', dir: 'ltr' },
  { code: 'bn', label: 'বাংলা', name: 'Bengali', dir: 'ltr' },
  { code: 'brx', label: 'बोडो', name: 'Bodo', dir: 'ltr' },
  { code: 'mni', label: 'मणिपुरी', name: 'Manipuri', dir: 'ltr' },
  { code: 'mr', label: 'मराठी', name: 'Marathi', dir: 'ltr' },
  { code: 'ml', label: 'മലയാളം', name: 'Malayalam', dir: 'ltr' },
  { code: 'mai', label: 'मैथिली', name: 'Maithili', dir: 'ltr' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ', name: 'Santali', dir: 'ltr' },
  { code: 'sa', label: 'संस्कृतम्', name: 'Sanskrit', dir: 'ltr' },
  { code: 'sd', label: 'سنڌي', name: 'Sindhi', dir: 'rtl' },
  { code: 'ru', label: 'Русский', name: 'Russian', dir: 'ltr' },
  { code: 'pt', label: 'Português', name: 'Portuguese', dir: 'ltr' },
  { code: 'fr', label: 'Français', name: 'French', dir: 'ltr' },
  { code: 'de', label: 'Deutsch', name: 'German', dir: 'ltr' },
  { code: 'es', label: 'Español', name: 'Spanish', dir: 'ltr' },
  { code: 'it', label: 'Italiano', name: 'Italian', dir: 'ltr' },
  { code: 'ar', label: 'العربية', name: 'Arabic', dir: 'rtl' },
  { code: 'ja', label: '日本語', name: 'Japanese', dir: 'ltr' },
  { code: 'ko', label: '한국어', name: 'Korean', dir: 'ltr' },
  { code: 'zh', label: '中文', name: 'Chinese', dir: 'ltr' },
];

export const LANG_CODES = LANGUAGES.map((l) => l.code);

/** The pages that can be translated, and the Hindi page each one comes from. */
export const PAGE_KEYS = {
  home: { hi: '/', rel: '' },
  jit: { hi: '/jit', rel: 'jit' },
  agni: { hi: '/hi/agni', rel: 'agni' },
  agniLab: { hi: '/hi/agni/lab', rel: 'agni/lab' },
  ncert: { hi: '/hi/ncert', rel: 'ncert' },
  earthday: { hi: '/hi/पृथ्वी-दिवस', rel: 'earthday' },
  earthday3d: { hi: '/hi/earthday-3d', rel: 'earthday-3d' },
  teombool: { hi: '/hi/teombool', rel: 'teombool' },
  ukb: { hi: '/hi/uttarakhand-board/class-9/study-guide', rel: 'uttarakhand-board/class-9/study-guide' },
};

/** Hindi path -> page key. */
export const PAGE_BY_HINDI_PATH = {};
for (const [key, page] of Object.entries(PAGE_KEYS)) PAGE_BY_HINDI_PATH[page.hi] = key;

/**
 * Pages that only English has for now:
 *   - ukb: the Uttarakhand Board guide carries textbook exercises; the English
 *     version is a written English study map, the other languages follow later.
 *   - the textbook chapter pages (NCERT / board) point at the official English
 *     PDF in English and stay "coming soon" in the other languages.
 */
export const ENGLISH_ONLY_PAGES = new Set(['ukb']);

/** Pages that are textbook chapters: their English version is an official PDF. */
export const TEXTBOOK_CHAPTERS = {
  '/hi/ncert/class-9/science/tissues': 'https://ncert.nic.in/textbook/pdf/iesc103.pdf',
  '/hi/ncert/class-9/mathematics/coordinate-geometry': 'https://ncert.nic.in/textbook/pdf/iemex101.pdf',
  '/hi/uttarakhand-board/class-9/mathematics/surface-area-volume':
    'https://ncert.nic.in/textbook/pdf/iemex111.pdf',
};

/**
 * Which language covers which page.
 * The available set is the list of languages whose dictionary is actually present.
 */
export function languageCovers(langCode, pageKey, available) {
  if (langCode === 'en') return true;
  if (ENGLISH_ONLY_PAGES.has(pageKey)) return false;
  if (available && !available.has(langCode)) return false;
  return true;
}

/** Path of a page in one language, e.g. languagePath('bn', 'agni') -> '/bn/agni'. */
export function languagePath(langCode, rel) {
  return rel ? '/' + langCode + '/' + rel : '/' + langCode;
}

/** The Hindi page a translated page is built from. */
export function hindiPathFor(rel) {
  for (const page of Object.values(PAGE_KEYS)) {
    if (page.rel === rel) return page.hi;
  }
  return null;
}

/** The language + relative path of an incoming /<code>/... request. */
export function parseLanguagePath(path) {
  // Both /<code> and /<code>/ are the language home: the switcher links to
  // /<code> (no trailing slash), so it has to resolve on its own.
  const m = path.match(/^\/([a-z]{2,4})(?:\/(.*))?$/);
  if (!m) return null;
  if (!LANG_CODES.includes(m[1])) return null;
  // Hindi is included on purpose: /hi and /hi/... are served through the same
  // path as the other languages, with an identity (empty) dictionary.
  if (m[2] === undefined) return { code: m[1], rel: '' };
  return { code: m[1], rel: m[2].replace(/\/+$/, '') };
}

export function normalizePath(path) {
  if (!path) return '/';
  let p = path;
  try { p = decodeURIComponent(p); } catch { /* keep the raw path */ }
  if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '');
  return p;
}
