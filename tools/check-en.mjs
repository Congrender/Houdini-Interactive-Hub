// Kiểm tra bản tiếng Anh khớp cấu trúc bản tiếng Việt (số mục, số bước, số đáp án…). Chạy: node tools/check-en.mjs
import L1 from "../src/content/lessons1.js"; import L2 from "../src/content/lessons2.js"; import L3 from "../src/content/lessons3.js";
import G1 from "../src/content/guides1.js"; import G2 from "../src/content/guides2.js"; import G3 from "../src/content/guides3.js";
import { readdirSync } from "node:fs";
// Bài học và chủ đề có thể trùng id, nên tách theo tên tệp: lessons*.en.js / guides*.en.js
const load = async pre => { const m = {}; for (const f of readdirSync(new URL("../src/content/en/", import.meta.url)).filter(f => f.startsWith(pre))) Object.assign(m, (await import("../src/content/en/" + f)).default); return m; };
const EN = { lesson: await load("lessons"), guide: await load("guides") };
const len = x => (Array.isArray(x) ? x.length : x == null ? 0 : -1);
let bad = 0, done = 0, total = 0;
const cmp = (id, path, a, b) => { if (b === undefined) return; if (Array.isArray(a)) { if (len(a) !== len(b)) { bad++; console.log(id, path, "length", len(a), "≠", len(b)); return; } a.forEach((x, i) => typeof x === "object" && x && cmp(id, path + "[" + i + "]", x, b[i])); } else if (a && typeof a === "object") { for (const k of Object.keys(a)) if (k in (b || {})) cmp(id, path + "." + k, a[k], b[k]); } };
const ALL = [...[...L1, ...L2, ...L3].map(o => ["lesson", o]), ...[...G1, ...G2, ...G3].map(o => ["guide", o])];
for (const [kind, o] of ALL) { total++; const e = EN[kind][o.id]; if (!e) continue; done++;
  for (const k of Object.keys(e)) { if (!(k in o)) { bad++; console.log(o.id, "unknown field", k); } else cmp(o.id, k, o[k], e[k]); } }
const unknown = ["lesson", "guide"].flatMap(kind => Object.keys(EN[kind]).filter(k => !ALL.some(([t, o]) => t === kind && o.id === k)).map(k => kind + ":" + k));
if (unknown.length) { bad++; console.log("unknown ids", unknown); }
console.log(`${done}/${total} translated, ${bad} problems`); process.exit(bad ? 1 : 0);
