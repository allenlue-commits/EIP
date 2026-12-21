/* 四語字典鍵齊全檢查：node scripts/check-i18n.mjs
   1. 四語鍵集合必須完全相同
   2. index.html 用到的 data-i18n / placeholder / aria 鍵必須存在於字典 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "js/i18n.js"), "utf8");
const window = {};
eval(src.replace("window.I18N", "window.I18N"));
const dict = window.I18N;
const langs = Object.keys(dict);
let fail = false;

const base = new Set(Object.keys(dict[langs[0]]));
for (const lang of langs) {
  const keys = new Set(Object.keys(dict[lang]));
  for (const k of base) if (!keys.has(k)) { console.error(`[${lang}] 缺鍵: ${k}`); fail = true; }
  for (const k of keys) if (!base.has(k)) { console.error(`[${lang}] 多鍵: ${k}`); fail = true; }
  for (const [k, v] of Object.entries(dict[lang])) {
    if (!v || !String(v).trim()) { console.error(`[${lang}] 空值: ${k}`); fail = true; }
  }
}

const html = readFileSync(join(root, "index.html"), "utf8");
const used = new Set([...html.matchAll(/data-i18n(?:-placeholder|-aria)?="([^"]+)"/g)].map(m => m[1]));
for (const k of used) if (!base.has(k)) { console.error(`[html] 用到不存在的鍵: ${k}`); fail = true; }

console.log(`語言: ${langs.join(", ")}；每語 ${base.size} 鍵；HTML 使用 ${used.size} 鍵`);
if (fail) { console.error("檢查失敗"); process.exit(1); }
console.log("四語字典鍵齊全 ✓");
