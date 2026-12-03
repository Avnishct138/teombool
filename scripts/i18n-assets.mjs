// Checks every local script a page loads: does it still contain Hindi after
// the dictionary is applied?
import { compile, translateWith } from '/workspace/repo-teombool/src/i18n/engine.mjs';
const code = process.argv[2] || 'en';
const { default: pairs } = await import('/workspace/repo-teombool/src/i18n/' + code + '/index.mjs');
const compiled = compile(pairs);
const ORIGIN = 'https://teom.avnishchandrathapliyal.workers.dev';
const pages = process.argv.slice(3);
for (const page of pages) {
  const html = await (await fetch(ORIGIN + page, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/131.0' } })).text();
  const srcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((s) => s.startsWith('/'));
  for (const src of srcs) {
    const res = await fetch(ORIGIN + src, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/131.0' } });
    const body = await res.text();
    if (!/[\u0900-\u097F]/.test(body)) { console.log(page, src, 'no hindi'); continue; }
    const out = translateWith(compiled, body);
    const left = out.match(/[\u0900-\u097F][\u0900-\u097F\s\u0964\u0965\u2026]*/g) || [];
    console.log(page, src, 'hindi runs:', left.length, left.length ? [...new Set(left)].slice(0, 6).join(' | ') : '');
  }
}
