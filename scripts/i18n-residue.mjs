/**
 * i18n residue checker.
 *
 * Applies a language dictionary to every Hindi source page and reports the
 * Devanagari that is still left over. Anything listed here is a string the
 * dictionary does not know yet, so that page is not really translated.
 *
 * Only the requested language is loaded, so a half-written dictionary of
 * another language never blocks this check.
 *
 *   node scripts/i18n-residue.mjs            # english (default)
 *   node scripts/i18n-residue.mjs es         # another language
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compile, translateHtmlWith } from "../src/i18n/engine.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lang = process.argv[2] || "en";

const { default: pairs } = await import("../src/i18n/" + lang + "/index.mjs");
const compiled = compile(pairs);

const DEVA = /[\u0900-\u097F][\u0900-\u097F\u200C\u200D\s\u0964\u0965\u2013\u2014\u00B7\u2022]*/g;

/** Pages that exist as local files. */
const LOCAL = [
  ["home", "public/index.html"],
  ["jit", "public/jit.html"],
  ["teombool", "src/app.html"],
  ["gate", "src/gate.html"],
];

/** Pages the Worker generates — fetched from the live site. */
const REMOTE = [
  ["agni", "/hi/agni"],
  ["agni-lab", "/hi/agni/lab"],
  ["ncert", "/hi/ncert"],
  ["earthday", "/hi/%E0%A4%AA%E0%A5%83%E0%A4%A5%E0%A5%8D%E0%A4%B5%E0%A5%80-%E0%A4%A6%E0%A4%BF%E0%A4%B5%E0%A4%B8"],
  ["earthday-community", "/hi/%E0%A4%AA%E0%A5%83%E0%A4%A5%E0%A5%8D%E0%A4%B5%E0%A5%80-%E0%A4%B8%E0%A4%AE%E0%A5%81%E0%A4%A6%E0%A4%BE%E0%A4%AF"],
  ["earthday-3d", "/hi/earthday-3d"],
  ["ukb-guide", "/hi/uttarakhand-board/class-9/study-guide"],
];

const ORIGIN = process.env.TEOM_ORIGIN || "https://teom.avnishchandrathapliyal.workers.dev";

function runs(text){
  const out=[]; let m;
  DEVA.lastIndex=0;
  while((m=DEVA.exec(text))){ const s=m[0].trim(); if(s.length>1) out.push(s); }
  return out;
}

/**
 * Visible text plus the strings inside scripts (comments removed).
 *
 * URLs and the language switcher are left out on purpose: a URL keeps its
 * Hindi path on purpose, and the switcher shows the name of every language.
 */
const PATH_RE = /\\?\/(?:hi|en|es|fr|de|it|pt|ar|ja|ko|ru|zh)\\?\/[^\s'"`<>)\]]*/g;

/** Remove the parts that are Hindi on purpose: URLs and the switcher. */
function stripNoise(text){
  return text
    .replace(/(href|src|action)="[^"]*"/g,'$1=""')
    .replace(PATH_RE, "");
}

function leftovers(html){
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/gi,"")
    .replace(/<style[\s\S]*?<\/style>/gi,"")
    .replace(/<!--[\s\S]*?-->/g,"")
    .replace(/<div class="teom-lang"[\s\S]*?<\/div>\s*<\/details>\s*<\/div>/g,"");
  const vis=runs(stripNoise(visible));
  const scr=[];
  for (const b of html.match(/<script[^>]*>[\s\S]*?<\/script>/gi)||[]) {
    // code comments are not visible to the reader
    const stripped = b.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
    scr.push(...runs(stripNoise(stripped)));
  }
  return [...vis, ...scr];
}

let total=0;
const report=[];
for (const [name,file] of LOCAL){
  const html=readFileSync(resolve(root,file),"utf8");
  const t=translateHtmlWith(compiled, html);
  const left=leftovers(t);
  report.push([name,left]);
  total+=left.length;
}
for (const [name,path] of REMOTE){
  let html;
  try{
    const res=await fetch(ORIGIN+path,{headers:{"User-Agent":"Mozilla/5.0 Chrome/131.0"}});
    if(!res.ok){ report.push([name,["HTTP "+res.status]]); continue; }
    html=await res.text();
  }catch(e){ report.push([name,["FETCH "+e.message]]); continue; }
  const t=translateHtmlWith(compiled, html);
  const left=leftovers(t);
  report.push([name,left]);
  total+=left.length;
}

for (const [name,left] of report){
  const uniq=[...new Set(left)];
  console.log("\n### "+name+"  ("+uniq.length+" unique leftover strings)");
  for(const s of uniq) console.log("   "+JSON.stringify(s.length>150?s.slice(0,150)+"…":s));
}
console.log("\nTOTAL leftover strings: "+total);
