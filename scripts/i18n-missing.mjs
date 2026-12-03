// Raw literals that the dictionary still does not know (both quote styles).
import { readFileSync } from 'node:fs';
import { compile, translateWith } from '/workspace/repo-teombool/src/i18n/engine.mjs';
const code = process.argv[3] || 'en';
const { default: pairs } = await import('/workspace/repo-teombool/src/i18n/' + code + '/index.mjs');
const compiled = compile(pairs);
const html = readFileSync(process.argv[2], 'utf8');
const known = new Set(pairs.map((p) => p[0]));
const found = new Set();

const literals = (text) => {
  const out = [];
  let m;
  const dq = /\x22((?:[^\x22\\\n]|\\.)*)\x22/g;
  while ((m = dq.exec(text))) out.push(m[1]);
  const sq = /\x27((?:[^\x27\\\n]|\\.)*)\x27/g;
  while ((m = sq.exec(text))) out.push(m[1]);
  return out;
};

const check = (value) => {
  if (!/[\u0900-\u097F]/.test(value)) return;
  if (known.has(value)) return;
  const out = translateWith(compiled, value);
  if (/[\u0900-\u097F]/.test(out)) found.add(value);
};

for (const block of html.match(/<script[^>]*>[\s\S]*?<\/script>/gi) || []) {
  const body = block.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  for (const v of literals(body)) check(v);
}

const noScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');
let n;
const nodeRe = />([^<>]+)</g;
while ((n = nodeRe.exec(noScript))) check(n[1]);
const attrRe = /(?:content|aria-label|placeholder|title|value|alt|data-[a-z-]+)=(\x22)([^\x22]*)\x22/g;
while ((n = attrRe.exec(noScript))) check(n[2]);

console.log('missing raw literals: ' + found.size);
for (const v of found) console.log(JSON.stringify(v));
