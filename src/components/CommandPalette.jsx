// Tìm kiếm nhanh toàn app (Ctrl/Cmd + K): bài học, kiến thức, node, phím tắt, lỗi, thuật ngữ, tính năng mới, tài liệu gốc.
import { useEffect, useMemo, useRef, useState, Fragment } from "react";
import { Icon } from "./ui.jsx";
import { LESSONS, GUIDES, NODE_DOCS, NODE_VI, SHORTCUTS, ERRORS, NEWS, GLOSSARY, SOFTWARE_TERMS, DOC_SECTIONS, nodeSlug, norm, docUrl } from "../lib/content.js";
import { href } from "../lib/router.js";
import { useCatalog } from "../lib/data.js";

const LABEL = { lesson: "Bài học", guide: "Kiến thức", node: "Node", shortcut: "Phím tắt", error: "Lỗi thường gặp", term: "Thuật ngữ", news: "Mới trong 22", doc: "Tài liệu gốc" };
const ICON = { lesson: "BookOpen", guide: "GraduationCap", node: "Workflow", shortcut: "Keyboard", error: "LifeBuoy", term: "Languages", news: "Sparkles", doc: "FileText" };
const SEC = {}; DOC_SECTIONS.forEach(([, ls]) => ls.forEach(([k, v]) => { SEC[k] = v; }));

export default function CommandPalette({ open, onClose, onShortcut }) {
  const cat = useCatalog();
  const [q, setQ] = useState(""), [sel, setSel] = useState(0); const ref = useRef(null);
  useEffect(() => { if (open) { setQ(""); setSel(0); setTimeout(() => ref.current && ref.current.focus(), 20); } }, [open]);
  const index = useMemo(() => {
    const out = [];
    LESSONS.forEach(l => out.push({ type: "lesson", id: l.id, title: l.title, sub: "Giai đoạn " + l.phase + " · " + l.time, to: href.lesson(l.id), n: norm(l.title + " " + l.concept.join(" ")) }));
    GUIDES.forEach(g => out.push({ type: "guide", id: g.id, title: g.title, sub: g.group + " · " + g.summary, to: href.guide(g.id), n: norm(g.title + " " + g.summary) }));
    (cat.nodes || []).forEach(r => { const k = r[0] + "/" + r[1]; const vi = NODE_DOCS[k] ? NODE_DOCS[k].what : NODE_VI[k]; out.push({ type: "node", id: k, title: r[2] + " (" + r[0].toUpperCase() + ")", sub: vi || k, to: href.node(nodeSlug(k)), rank: NODE_DOCS[k] ? 0 : vi ? 1 : r[6] ? 3 : 2, n: norm(r[2] + " " + r[1] + " " + r[0] + " " + (vi || "")) }); });
    SHORTCUTS.forEach(s => out.push({ type: "shortcut", id: s.id, title: s.key + " · " + s.title, sub: s.ctx === "viewport" ? "Viewport 3D" : "Network Editor", n: norm(s.key + " " + s.title + " " + s.desc) }));
    ERRORS.forEach(e => out.push({ type: "error", id: e.id, title: e.q, sub: "Lỗi thường gặp", to: href.help + "", focus: e.id, n: norm(e.q + " " + e.a) }));
    GLOSSARY.forEach(([t, d]) => out.push({ type: "term", id: t, title: t, sub: d, to: href.glossary, term: t, n: norm(t + " " + d) }));
    SOFTWARE_TERMS.forEach(r => out.push({ type: "term", id: "sw-" + r.concept.en, title: r.concept.vi + " · " + r.houdini, sub: "Quy đổi: Blender " + r.blender + " · C4D " + r.c4d + " · Maya " + r.maya, to: href.glossary, term: r.concept.vi, n: norm([r.concept.vi, r.concept.en, r.houdini, r.blender, r.c4d, r.maya].join(" ")) }));
    NEWS.forEach(n => out.push({ type: "news", id: n.id, title: n.title, sub: n.area, to: href.news, n: norm(n.title + " " + n.desc + " " + n.area) }));
    (cat.pages || []).forEach(p => out.push({ type: "doc", id: p[0], title: p[1], sub: (SEC[p[0].split("/")[0]] || p[0].split("/")[0]) + " · mở trang gốc", ext: docUrl(p[0]), n: norm(p[1] + " " + p[0]) }));
    return out;
  }, [cat.nodes, cat.pages]);
  const results = useMemo(() => {
    const nq = norm(q.trim());
    if (!nq) return index.filter(r => ["thanh-phan-hinh-hoc", "vex", "copy-instancing", "sop/copytopoints", "sc-n-tab", "er-red"].includes(r.id));
    const w = nq.split(/\s+/); const out = [];
    for (const t of Object.keys(LABEL)) {
      const list = []; for (const r of index) { if (r.type === t && w.every(x => r.n.includes(x))) { list.push(r); if (list.length > 80) break; } }
      const tm = r => { const t = norm(r.title); return t.startsWith(nq) ? 0 : t.includes(nq) ? 1 : w.every(x => t.includes(x)) ? 2 : 3; };
      list.sort((a, b) => tm(a) - tm(b) || (a.rank || 0) - (b.rank || 0) || a.title.length - b.title.length);
      out.push(...list.slice(0, t === "node" ? 7 : t === "doc" ? 4 : 5));
    }
    return out;
  }, [q, index]);
  useEffect(() => setSel(0), [q]);
  if (!open) return null;
  const pick = r => {
    onClose();
    if (r.type === "shortcut") return onShortcut(r.id);
    if (r.ext) return window.open(r.ext, "_blank", "noopener");
    if (r.focus) sessionStorage.setItem("hub-focus", r.focus);
    if (r.term) { sessionStorage.setItem("hub-term", r.term); window.dispatchEvent(new Event("hub-term")); }
    location.hash = r.to;
  };
  const onKey = e => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel(s => Math.min(results.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
    else if (e.key === "Enter" && results[sel]) pick(results[sel]);
    else if (e.key === "Escape") onClose();
  };
  let last = null;
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[9vh] px-4" onMouseDown={onClose}>
      <div className="w-full max-w-2xl bg-card border border-line rounded-2xl shadow-2xl overflow-hidden fade-in" onMouseDown={e => e.stopPropagation()} role="dialog" aria-label="Tìm kiếm nhanh">
        <div className="flex items-center gap-3 px-4 border-b border-line"><Icon n="Search" className="w-5 h-5 text-mute" /><input ref={ref} autoFocus value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder="Gõ để tìm — có thể gõ không dấu" className="flex-1 bg-transparent h-14 outline-none text-base placeholder:text-mute" /><kbd>Esc</kbd></div>
        <div className="max-h-[62vh] overflow-y-auto p-2 thin">
          {!results.length && <div className="p-8 text-center text-mute text-sm">Không tìm thấy “{q}”.</div>}
          {results.map((r, i) => { const head = r.type !== last; last = r.type; return (
            <Fragment key={r.type + r.id}>
              {head && <div className="px-3 pt-3 pb-1 text-xs font-semibold text-hou flex items-center gap-1.5"><Icon n={ICON[r.type]} className="w-3.5 h-3.5" />{LABEL[r.type]}</div>}
              <button onMouseEnter={() => setSel(i)} onClick={() => pick(r)} className={"w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 " + (i === sel ? "bg-hou/15 text-fg" : "text-fg2")}>
                <span className="min-w-0"><span className="block truncate text-sm">{r.title}</span><span className="block truncate text-xs text-mute">{r.sub}</span></span>
                {i === sel && <Icon n={r.ext ? "ExternalLink" : "CornerDownLeft"} className="w-4 h-4 text-hou shrink-0" />}
              </button>
            </Fragment>); })}
        </div>
        <div className="px-4 py-2 border-t border-line text-xs text-mute flex flex-wrap gap-4"><span><kbd>↑</kbd> <kbd>↓</kbd> chọn</span><span><kbd>Enter</kbd> mở</span><span>{index.length.toLocaleString("vi-VN")} mục</span></div>
      </div>
    </div>
  );
}
