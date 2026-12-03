import { readFileSync, writeFileSync } from "node:fs";
import { DICTIONARIES } from "../src/i18n/translate.mjs";
const en = DICTIONARIES.en;
const seen = new Map();
for (const [k, v] of en) {
  const key = k.replace(/\\(['"`])/g, "$1");
  if (!seen.has(key)) seen.set(key, v);
}
const pairs = [...seen.entries()];
writeFileSync("/tmp/pivot.json", JSON.stringify(pairs, null, 1));
writeFileSync("src/i18n/pivot.json", JSON.stringify(pairs, null, 1));
console.log("pivot pairs:", pairs.length);
console.log("english chars:", pairs.reduce((n, p) => n + p[1].length, 0));
