// Đếm độ phủ từ nội dung thật, chạy trước mỗi lần build (npm tự gọi qua prebuild/predev).
// Kết quả nằm trong public/data/coverage/ và không đưa lên repo. Chỉ src/content/coverage.json và verified.json là khai báo tay.
import fs from "node:fs";
import DOCS from "../src/content/doc-summaries.js";
import NODE_DEEP from "../src/content/node-deep.js";
import { CONTEXTS, DOC_SECTIONS, EN_NAMES } from "../src/content/misc.js";
import L1 from "../src/content/lessons1.js";
import L2 from "../src/content/lessons2.js";
import L3 from "../src/content/lessons3.js";
import G1 from "../src/content/guides1.js";
import G2 from "../src/content/guides2.js";
import G3 from "../src/content/guides3.js";
import EN1 from "../src/content/en/lessons1.en.js";
import EN2 from "../src/content/en/lessons2.en.js";
import EN3 from "../src/content/en/lessons3.en.js";

const read = p => JSON.parse(fs.readFileSync(new URL("../" + p, import.meta.url), "utf8"));
const LESSONS = [...L1, ...L2, ...L3], GUIDES = [...G1, ...G2, ...G3], EN = { ...EN1, ...EN2, ...EN3 };
const conf = read("src/content/coverage.json"), verified = read("src/content/verified.json");
const DOC_URL = "https://www.sidefx.com/docs/houdini/";
const slug = k => k.replace(/[^a-zA-Z0-9]/g, "-");
const enName = s => EN_NAMES[s] || s;

const index = (list, field) => { const m = new Map(); for (const o of list) for (const k of o[field] || []) m.set(k, [...(m.get(k) || []), o.id]); return m; };
const lessonsOf = { pages: index(LESSONS, "docs"), nodes: index(LESSONS, "nodes") }, guidesOf = index(GUIDES, "docs");
const lessonLinks = ids => (ids || []).map(id => ({ id, path: "#bai-" + id }));

const pageRow = ([p, title]) => ({ title, href: DOC_URL + p + ".html", explained: guidesOf.has(p) ? "#kien-thuc-" + guidesOf.get(p)[0] : p in DOCS || undefined, lessons: lessonLinks(lessonsOf.pages.get(p)) });
const nodeRow = ([ctx, name, label]) => { const k = ctx + "/" + name; return { title: label || name, href: "#node-" + slug(k), explained: k in NODE_DEEP || undefined, lessons: lessonLinks(lessonsOf.nodes.get(k)) }; };
const chapter = (id, name, rows) => ({ rows, info: { id, name, total: rows.length, explained: rows.filter(r => r.explained).length, lessons: rows.filter(r => r.lessons.length).length, used: rows.filter(r => r.explained || r.lessons.length).length, skip: conf.skip[id] } });

const pages = read("public/data/pages.json"), nodes = read("public/data/nodes.json");
const sections = DOC_SECTIONS.flatMap(s => s[1]), dirOf = p => p[0].split("/")[0];
const known = new Set(sections.map(s => s[0])), other = pages.filter(p => !known.has(dirOf(p)));
const pageBook = sections.map(([id, vi]) => chapter(id, { vi, en: enName(vi) }, pages.filter(p => dirOf(p) === id).map(pageRow))).filter(c => c.info.total);
if (other.length) pageBook.push(chapter("khac", { vi: "Trang khác", en: "Other pages" }, other.map(pageRow)));
const nodeBook = [...new Set(nodes.map(n => n[0]))].map(id => { const c = CONTEXTS[id] || { label: id.toUpperCase() }; return chapter(id, { vi: c.label, en: c.en?.label || c.label }, nodes.filter(n => n[0] === id).map(nodeRow)); }).sort((a, b) => b.info.total - a.info.total);

const sum = (book, k, live) => book.reduce((s, c) => s + (live && c.info.skip ? 0 : c.info[k]), 0);
const interactive = LESSONS.filter(l => l.sandbox).map(l => l.id), goal = new Set([...interactive, ...conf.interactivePlanned]);
const missing = [...goal].filter(id => !interactive.includes(id)), titleVi = id => LESSONS.find(l => l.id === id).title, titleEn = id => EN[id]?.title || titleVi(id);
const tested = LESSONS.filter(l => verified[l.id]).length;
const lessons = { id: "lessons", label: { vi: "Bài học", en: "Lessons" }, done: LESSONS.length, total: LESSONS.length };
const inter = { id: "interactive", label: { vi: "Bài có phần tương tác", en: "Lessons with an interactive part" }, done: interactive.length, total: goal.size,
  note: missing.length ? { vi: `Mục tiêu đợt này là ${goal.size} bài. Còn: ${missing.map(titleVi).join("; ")}.`, en: `The goal for now is ${goal.size} lessons. Still to do: ${missing.map(titleEn).join("; ")}.` } : undefined };
const deep = { id: "nodes", label: { vi: "Node có giải thích chuyên sâu", en: "Nodes explained in depth" }, done: sum(nodeBook, "explained"), total: nodes.length };
const docs = { id: "docs", label: { vi: "Trang tài liệu có bài học hoặc tóm tắt", en: "Doc pages with a lesson or summary" }, done: sum(pageBook, "used", true), total: sum(pageBook, "total", true), note: { vi: "Không tính các bảng tra hàm và lệnh đã chọn không làm.", en: "Function and command references that are left out on purpose do not count." } };
const tryIt = { id: "tested", label: { vi: "Bài đã thử trong Houdini", en: "Lessons tried in Houdini" }, done: tested, total: LESSONS.length, note: { vi: "Các bài còn lại mới đối chiếu với tài liệu gốc.", en: "The others have only been checked against the docs." } };
const first = Object.keys(conf.testFirst), rank = id => (first.includes(id) ? first.indexOf(id) : first.length);

const data = {
  stages: [
    { ...lessons, label: { vi: "Viết bài học", en: "Write the lessons" } },
    { ...deep, label: { vi: "Giải thích node", en: "Explain the nodes" } },
    { ...inter, label: { vi: "Thêm phần tương tác", en: "Add interactive parts" } },
    { ...docs, label: { vi: "Phủ tài liệu gốc", en: "Cover the docs" } },
    { ...tryIt, label: { vi: "Thử trong Houdini", en: "Try in Houdini" } },
  ],
  bars: [{ ...lessons }, { id: "guides", label: { vi: "Chủ đề Kiến thức", en: "Topics" }, done: GUIDES.length, total: GUIDES.length }, inter, deep, docs, tryIt],
  queue: LESSONS.filter(l => !verified[l.id]).sort((a, b) => rank(a.id) - rank(b.id)).map(l => ({ id: l.id, title: { vi: l.title, en: titleEn(l.id) }, path: "#bai-" + l.id, why: conf.testFirst[l.id] })),
  books: [
    { id: "docs", name: { vi: "Trang tài liệu Houdini 22", en: "Houdini 22 doc pages" }, unit: { vi: "trang", en: "pages" }, chapters: pageBook.map(c => c.info) },
    { id: "nodes", name: { vi: "Node", en: "Nodes" }, unit: { vi: "node", en: "nodes" }, chapters: nodeBook.map(c => c.info) },
  ],
};

const out = new URL("../public/data/coverage/", import.meta.url);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL("index.json", out), JSON.stringify(data));
for (const [book, list] of [["docs", pageBook], ["nodes", nodeBook]]) for (const c of list) fs.writeFileSync(new URL(`${book}-${c.info.id}.json`, out), JSON.stringify(c.rows));
console.log(`coverage: ${docs.done}/${docs.total} trang, ${deep.done}/${deep.total} node, ${inter.done}/${inter.total} bài tương tác, ${tested} bài đã thử`);
