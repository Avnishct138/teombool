import { readFileSync } from "node:fs";
const d = await import("../src/i18n/en/dict9.mjs");
const sources = [
  "src/app.html", "src/gate.html", "public/index.html", "public/jit.html",
  "src/original-teom.mjs",
].map(f => { try { return readFileSync(f, "utf8"); } catch { return ""; } });
const blob = sources.join("\n");
let bad = 0;
const norm = (s) => s.replace(/\\(['"`])/g, "$1");
for (const [k0] of d.default) {
  const k = norm(k0);
  if (!blob.includes(k)) { console.log("NOT FOUND:", JSON.stringify(k)); bad++; }
}
console.log("checked", d.default.length, "keys, not found:", bad);