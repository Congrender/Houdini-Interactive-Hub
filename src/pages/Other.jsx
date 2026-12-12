// Trang Phím tắt, Mới trong 22, Gỡ rối, Thuật ngữ, Tài liệu gốc, Cài đặt.
import { useEffect, useMemo, useState } from "react";
import { Card, Chip, Icon, NewBadge, PageHead, Ext, kb } from "../components/ui.jsx";
import { useStore } from "../lib/store.jsx";
import { useTheme } from "../lib/theme.js";
import { useCatalog } from "../lib/data.js";
import { href } from "../lib/router.js";
import { tr, lx, num, nm } from "../lib/i18n.js";
import { SHORTCUTS, QUIZ, NEWS, NEWS_AREAS, ERRORS, DICTIONARY, GLOSSARY, SOFTWARE_TERMS, DOC_SECTIONS, PERSONAS, TRACKS, LESSONS, docUrl, norm, lessonsFor } from "../lib/content.js";

/* ---------- Phím tắt ---------- */
const ROWS = [["1", "2", "3", "4", "5", "="], ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"], ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Enter"], ["Tab", "Z", "X", "C", "V", "B", "N", "M", "Esc", "Space"]];
export function KeyboardPanel({ focusId }) {
  const [ctx, setCtx] = useState("viewport"), [active, setActive] = useState(null);
  useEffect(() => { const s = SHORTCUTS.find(x => x.id === focusId); if (s) { setCtx(s.ctx); setActive(s.key); } }, [focusId]);
  const map = {}; SHORTCUTS.filter(s => s.ctx === ctx).forEach(s => { if (!map[s.key]) map[s.key] = s; }); const cur = active && map[active];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><Chip active={ctx === "viewport"} onClick={() => { setCtx("viewport"); setActive(null); }}>Viewport 3D</Chip><Chip active={ctx === "network"} onClick={() => { setCtx("network"); setActive(null); }}>Network Editor</Chip></div>
      <div className="space-y-2 overflow-x-auto pb-1 thin force-dark bg-ink rounded-xl p-3">{ROWS.map((row, ri) => <div key={ri} className="flex gap-1.5" style={{ paddingLeft: ri * 12 }}>{row.map(k => { const has = !!map[k], on = active === k; const w = k === "Space" ? "min-w-[120px]" : k.length > 1 ? "min-w-[64px]" : "min-w-[44px]";
        return <button key={k} onMouseEnter={() => has && setActive(k)} onClick={() => has && setActive(k)} disabled={!has} className={"h-12 px-2 rounded-lg font-mono text-sm border-b-4 transition " + w + " " + (on ? "bg-hou border-[#b8340f] text-white shadow-[0_0_24px_#FF4E1B88]" : has ? "bg-[#2a2a31] border-[#16161a] text-fg hover:bg-[#33333b]" : "bg-sunk border-[#121214] text-[#4a4a52] cursor-default")}>{k}</button>; })}</div>)}</div>
      <div className="min-h-[88px] bg-ink border border-line rounded-xl p-4">{cur ? <><div className="flex flex-wrap items-center gap-2 mb-1"><kbd>{cur.key}</kbd><b>{lx(cur, "title")}</b>{cur.isNew && <NewBadge />}</div><p className="text-sm text-mute">{lx(cur, "desc")}</p></> : <p className="text-sm text-mute">{tr("Rê chuột hoặc bấm phím sáng để xem chức năng trong", "Hover or click a lit key to see what it does in the")} {ctx === "viewport" ? "Viewport 3D" : "Network Editor"}.</p>}</div>
    </div>
  );
}
function QuizPanel() {
  const [qi, setQi] = useState(0), [score, setScore] = useState({ ok: 0, total: 0 }), [fb, setFb] = useState(null), [started, setStarted] = useState(false);
  useEffect(() => {
    if (!started) return;
    const h = e => { if (e.key === "Escape" || ["Shift", "Control", "Alt", "Meta"].includes(e.key) || fb || e.target.tagName === "INPUT") return; e.preventDefault();
      const q = QUIZ[qi], got = e.key === " " ? "Space" : e.key, g = got.toLowerCase(); const ok = g === q.key.toLowerCase() || (q.alt && g === q.alt);
      setFb({ ok, got: got.length === 1 ? got.toUpperCase() : got, want: q.key.length === 1 ? q.key.toUpperCase() : q.key }); setScore(s => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }));
      setTimeout(() => { setFb(null); setQi(i => (i + 1) % QUIZ.length); }, 1100); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [qi, started, fb]);
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm"><span className="text-mute">{tr("Câu", "Question")} {qi + 1}/{QUIZ.length}</span><span className="font-mono">{tr("Điểm", "Score")}: <b className="text-hou">{score.ok}</b>/{score.total}</span></div>
      <div className={"rounded-2xl border p-6 min-h-[170px] grid place-items-center text-center transition " + (fb ? (fb.ok ? "border-[#3DD68C] bg-[#3DD68C14]" : "border-[#E5484D] bg-[#E5484D14]") : "border-line bg-ink")}>
        {!started ? <div className="space-y-3"><p className="text-mute text-sm">{tr("Đọc câu hỏi và bấm phím thật trên bàn phím của bạn.", "Read the question and press the real key on your keyboard.")}</p><button onClick={() => setStarted(true)} className="min-h-[44px] px-5 rounded-xl bg-hou text-white font-semibold">{tr("Bắt đầu quiz", "Start the quiz")}</button></div>
          : fb ? <div><div className="text-2xl font-bold mb-1">{fb.ok ? tr("Chính xác!", "Correct!") : tr("Chưa đúng", "Not quite")}</div><p className="text-sm text-mute">{tr("Bạn bấm", "You pressed")} <kbd>{fb.got}</kbd>{!fb.ok && <> — {tr("đáp án", "answer")} <kbd>{fb.want}</kbd></>}</p></div>
          : <div><p className="text-lg font-semibold mb-3">{lx(QUIZ[qi], "q")}</p><p className="text-xs text-mute flex items-center justify-center gap-1.5"><Icon n="Ear" className="w-3.5 h-3.5" />{tr("Đang lắng nghe bàn phím…", "Listening to your keyboard…")}</p></div>}
      </div>
      <button onClick={() => { setScore({ ok: 0, total: 0 }); setQi(0); setFb(null); }} className="text-sm text-mute hover:text-fg flex items-center gap-1.5"><Icon n="RotateCcw" />{tr("Làm lại", "Restart")}</button>
    </div>
  );
}
export function Shortcuts() {
  const [focus] = useState(() => { const f = sessionStorage.getItem("hub-sc"); sessionStorage.removeItem("hub-sc"); return f; });
  return (
    <div className="space-y-8">
      <PageHead eyebrow={tr("Phím tắt", "Shortcuts")} title={tr("Thuộc phím tắt bằng cách nhìn và luyện phản xạ", "Learn shortcuts by seeing them and drilling reflexes")} desc={tr("Bàn phím ảo theo hai khu vực làm việc, danh sách đầy đủ và quiz bắt phím thật. Đối chiếu bảng hotkey chính thức của Houdini 22.", "A virtual keyboard for two work areas, the full list, and a quiz that listens to real key presses. Checked against the official Houdini 22 hotkey reference.")} />
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4"><Card className="p-5"><KeyboardPanel focusId={focus} /></Card><Card className="p-5"><h2 className="font-bold mb-3 flex items-center gap-2"><Icon n="Zap" className="text-hou" />{tr("Quiz phản xạ", "Reflex quiz")}</h2><QuizPanel /></Card></div>
      <div className="grid md:grid-cols-2 gap-4">{["viewport", "network"].map(c => <Card key={c} className="p-5"><h2 className="font-bold mb-3">{c === "viewport" ? "Viewport 3D" : "Network Editor"}</h2><div className="divide-y divide-line">{SHORTCUTS.filter(s => s.ctx === c).map(s => <div key={s.id} className="py-2.5 flex gap-3"><kbd className="h-fit">{s.key}</kbd><div className="min-w-0"><div className="text-sm font-medium">{lx(s, "title")} {s.isNew && <NewBadge />}</div><div className="text-xs text-mute">{lx(s, "desc")}</div></div></div>)}</div></Card>)}</div>
      <p className="text-sm text-mute">{tr("Nguồn đối chiếu", "Sources")}: <Ext href={docUrl("start/hotkeys")}>Hotkey quick reference</Ext> · <Ext href={docUrl("network/shortcuts")}>Network editor shortcuts</Ext>. {tr("Bạn có thể đổi phím trong Houdini (Ctrl + Alt + Shift + click vào nút).", "You can rebind keys in Houdini (Ctrl + Alt + Shift + click a button).")}</p>
    </div>
  );
}

/* ---------- Mới trong 22 ---------- */
export function News() {
  const cat = useCatalog(); const [area, setArea] = useState("all");
  return (
    <div>
      <PageHead eyebrow="Houdini 22" title={tr("Có gì mới trong Houdini 22", "What’s new in Houdini 22")} desc={tr("Tóm tắt các thay đổi đáng chú ý, nhóm theo mảng. Bài học và trang kiến thức có nhãn “Mới 22” đã được cập nhật theo bản này.", "A summary of notable changes, grouped by area. Lessons and topics tagged “New in 22” have been updated for this release.")} />
      <div className="flex gap-2 overflow-x-auto thin pb-2 mb-4"><Chip small active={area === "all"} onClick={() => setArea("all")}>{tr("Tất cả", "All")}</Chip>{NEWS_AREAS.map(a => <Chip small key={a} active={area === a} onClick={() => setArea(a)}>{nm(a)}</Chip>)}</div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{NEWS.filter(n => area === "all" || n.area === area).map(n => <Card key={n.id} className="p-4 flex flex-col"><div className="text-xs text-hou font-semibold mb-1">{lx(n, "area")}</div><div className="font-semibold">{lx(n, "title")}</div><p className="text-sm text-mute mt-1.5 flex-1">{lx(n, "desc")}</p><Ext href={docUrl(n.doc)} className="text-xs mt-2">{(cat.pageTitle && cat.pageTitle[n.doc]) || tr("Trang gốc", "Original page")}</Ext></Card>)}</div>
    </div>
  );
}

/* ---------- Gỡ rối ---------- */
export function Help() {
  const [open, setOpen] = useState(() => { const f = sessionStorage.getItem("hub-focus"); sessionStorage.removeItem("hub-focus"); return f; });
  useEffect(() => { if (open) setTimeout(() => { const el = document.getElementById(open); el && el.scrollIntoView({ block: "center" }); }, 60); }, []);
  return (
    <div className="space-y-8">
      <PageHead eyebrow={tr("Gỡ rối", "Fix it")} title={tr("Lỗi người mới hay gặp và cách tự sửa", "Common beginner problems and how to fix them")} desc={<>{tr("Bấm vào câu hỏi để xem cách sửa. Cần tra nghĩa một từ hay tên công cụ tương đương ở phần mềm khác? Xem trang", "Click a question to see the fix. Need a term explained or the equivalent tool from another app? See the")} <a href={href.glossary} className="text-hou">{tr("Thuật ngữ", "Glossary")}</a>.</>} />
      <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="LifeBuoy" className="w-5 h-5 text-hou" />{tr("Lỗi thường gặp", "Common problems")} ({ERRORS.length})</h2>
        <div className="space-y-2">{ERRORS.map(e => { const on = open === e.id; return <div key={e.id} id={e.id} className={"rounded-xl border scroll-mt-24 " + (on ? "border-hou/50 bg-card" : "border-line")}><button onClick={() => setOpen(on ? null : e.id)} className="w-full min-h-[48px] text-left px-4 py-2 flex justify-between items-center gap-2 font-medium"><span>{lx(e, "q")}</span><Icon n={on ? "Minus" : "Plus"} className="text-mute shrink-0" /></button>{on && <p className="px-4 pb-4 text-[15px] text-fg2 leading-relaxed">{lx(e, "a")}</p>}</div>; })}</div></section>
    </div>
  );
}

/* ---------- Thuật ngữ ---------- */
// Bảng Quy đổi dùng chung với TabTab (src/content/software-terms.json, giữ giống hệt content/software-terms.json bên repo tabtab).
const SW_COLS = [["houdini", "Houdini"], ["blender", "Blender"], ["c4d", "Cinema 4D"], ["maya", "Maya"]];
// software-terms.json giữ nguyên bản chung với TabTab; vài ô viết tiếng Việt được dịch tại đây khi ở tiếng Anh.
const SW_EN = { "Alt + LMB trên tham số / K": "Alt + LMB on a parameter / K", "Chuỗi node SOP": "A chain of SOP nodes", "Edit SOP / chọn point, primitive": "Edit SOP / select points, primitives", "Kéo vào Null trong Object Manager": "Drag under a Null in the Object Manager", "Mạng SOP (mặc định)": "SOP network (default)", "Null (làm nhóm)": "Null (as a group)", "Nối input của node trong /obj (parent)": "Wire a node's input in /obj (parent)", "Transform SOP (ghi thẳng vào point)": "Transform SOP (writes straight to points)" };
const swCell = v => tr(v, SW_EN[v] || v);
// Thuật ngữ/từ điển dạng [tên, giải nghĩa VI, giải nghĩa EN?]
const gDef = g => tr(g[1], g[2] || g[1]);
export function Glossary() {
  const take = () => { const f = sessionStorage.getItem("hub-term"); sessionStorage.removeItem("hub-term"); return f; };
  const [q, setQ] = useState(() => take() || "");
  // Ctrl K chọn thuật ngữ khi đang ở sẵn trang này: lọc lại theo từ vừa chọn.
  useEffect(() => { const h = () => { const f = take(); if (f) setQ(f); }; window.addEventListener("hub-term", h); return () => window.removeEventListener("hub-term", h); }, []);
  const has = t => !q.trim() || norm(t).includes(norm(q.trim()));
  const gres = GLOSSARY.filter(g => has(g[0] + " " + g[1] + " " + (g[2] || "")));
  const sres = SOFTWARE_TERMS.filter(r => has(r.concept.vi + " " + r.concept.en + " " + SW_COLS.map(([k]) => r[k]).join(" ")));
  const dres = DICTIONARY.filter(d => has(d[0] + " " + d[1] + " " + (d[2] || "")));
  const empty = <p className="px-4 py-3 text-sm text-mute">{tr("Không có kết quả.", "No results.")}</p>;
  return (
    <div className="space-y-8">
      <PageHead eyebrow={tr("Thuật ngữ", "Glossary")} title={tr("Thuật ngữ Houdini và tên tương đương ở phần mềm khác", "Houdini terms and their equivalents in other apps")} desc={tr("Giải nghĩa từ hay gặp khi học Houdini, bảng quy đổi khái niệm giữa Houdini, Blender, Cinema 4D, Maya (dùng chung với TabTab), và tên công cụ tương đương.", "Plain explanations of words you meet when learning Houdini, a concept table across Houdini, Blender, Cinema 4D and Maya (shared with TabTab), and equivalent tool names.")} />
      <div className="relative max-w-xl"><Icon n="Search" className="w-4 h-4 text-mute absolute left-3 top-3.5" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={tr("Tìm thuật ngữ, khái niệm, tên công cụ… (gõ không dấu được)", "Search terms, concepts, tool names…")} className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-line outline-none focus:border-hou text-base" /></div>
      <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="Repeat" className="w-5 h-5 text-hou" />{tr("Quy đổi giữa phần mềm", "Across apps")} ({sres.length}/{SOFTWARE_TERMS.length})</h2>
        <Card className="overflow-x-auto thin">{sres.length ? <table className="w-full text-sm min-w-[720px]"><thead><tr className="text-left text-xs text-mute border-b border-line"><th className="px-4 py-2.5 font-semibold">{tr("Khái niệm", "Concept")}</th>{SW_COLS.map(([k, l]) => <th key={k} className={"px-3 py-2.5 font-semibold " + (k === "houdini" ? "text-hou" : "")}>{l}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{sres.map(r => <tr key={r.concept.en} className="align-top"><td className="px-4 py-2.5"><div className="font-medium">{r.concept[tr("vi", "en")]}</div><div className="text-xs text-mute">{r.concept[tr("en", "vi")]}</div></td>{SW_COLS.map(([k]) => <td key={k} className={"px-3 py-2.5 " + (k === "houdini" ? "font-mono text-fg" : "text-fg2")}>{swCell(r[k])}</td>)}</tr>)}</tbody></table> : empty}</Card></section>
      <div className="grid lg:grid-cols-2 gap-6">
        <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="Languages" className="w-5 h-5 text-hou" />{tr("Thuật ngữ", "Terms")} ({gres.length}/{GLOSSARY.length})</h2>
          <Card className="divide-y divide-line max-h-[620px] overflow-y-auto thin">{gres.length ? gres.map(g => <div key={g[0]} className="px-4 py-3"><div className="font-semibold text-sm">{g[0]}</div><div className="text-sm text-mute mt-0.5">{gDef(g)}</div></div>) : empty}</Card></section>
        <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="ArrowRight" className="w-5 h-5 text-hou" />{tr("Tên công cụ → Houdini", "Tool name → Houdini")} ({dres.length}/{DICTIONARY.length})</h2>
          <Card className="divide-y divide-line max-h-[620px] overflow-y-auto thin">{dres.length ? dres.map(d => <div key={d[0]} className="px-4 py-2.5 flex items-center gap-3 text-sm"><span className="flex-1 text-mute">{d[0]}</span><Icon n="ArrowRight" className="w-3.5 h-3.5 text-hou" /><span className="flex-1 font-mono">{gDef(d)}</span></div>) : empty}</Card></section>
      </div>
    </div>
  );
}

/* ---------- Tài liệu gốc ---------- */
export function Library() {
  const cat = useCatalog(); const [sec, setSec] = useState("all"), [q, setQ] = useState(""), [limit, setLimit] = useState(120);
  useEffect(() => setLimit(120), [sec, q]);
  const pages = cat.pages; const NAME = {}; DOC_SECTIONS.forEach(([, ls]) => ls.forEach(([k, v]) => { NAME[k] = v; }));
  const counts = useMemo(() => { const c = {}; (pages || []).forEach(p => { const s = p[0].split("/")[0]; c[s] = (c[s] || 0) + 1; }); return c; }, [pages]);
  const list = useMemo(() => { if (!pages) return []; const w = norm(q.trim()).split(/\s+/).filter(Boolean); return pages.filter(p => (sec === "all" || p[0].split("/")[0] === sec) && (!w.length || w.every(x => norm(p[1] + " " + p[0] + " " + p[2].join(" ")).includes(x)))); }, [pages, sec, q]);
  return (
    <div>
      <PageHead eyebrow={tr("Tài liệu gốc", "Docs")} title={tr("Mục lục toàn bộ tài liệu SideFX", "Index of the full SideFX documentation")} desc={tr(`${pages ? num(pages.length) : "Hơn 5.600"} trang của tài liệu Houdini 22.0, xếp theo mục lục gốc, có tiêu đề các mục con. Dùng khi cần đọc bản đầy đủ bằng tiếng Anh — phần học chính nằm ở Lộ trình và Kiến thức.`, `${pages ? num(pages.length) : "5,600+"} pages of the Houdini 22.0 documentation, in the original order, with section headings. Each opens on sidefx.com — the main learning material is in Learning path and Topics.`)} />
      {!pages ? <Card className="p-6 text-sm text-mute">{tr("Đang tải…", "Loading…")} {kb(cat.loaded)}</Card> : (
        <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-4">
          <Card className="p-3 max-h-[680px] overflow-y-auto thin"><button onClick={() => setSec("all")} className={"w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between " + (sec === "all" ? "bg-hou/15" : "hover:bg-ink")}><span>{tr("Tất cả", "All")}</span><span className="text-mute">{pages.length}</span></button>
            {DOC_SECTIONS.map(([g, ls]) => <div key={g} className="mt-3"><div className="px-3 text-[11px] font-semibold text-hou mb-1">{nm(g)}</div>{ls.filter(([k]) => counts[k]).map(([k, v]) => <button key={k} onClick={() => setSec(k)} className={"w-full text-left px-3 py-1.5 rounded-lg text-sm flex justify-between gap-2 " + (sec === k ? "bg-hou/15" : "hover:bg-ink text-fg2")}><span className="truncate">{nm(v)}</span><span className="text-mute text-xs">{counts[k]}</span></button>)}</div>)}</Card>
          <div>
            <div className="relative"><Icon n="Search" className="w-4 h-4 text-mute absolute left-3 top-3.5" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={tr("Tìm tiêu đề hoặc mục con…", "Search titles or section headings…")} className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-line outline-none focus:border-hou text-base" /></div>
            <div className="text-xs text-mute my-2">{num(list.length)} {tr("trang", "pages")}</div>
            <div className="space-y-1.5">{list.slice(0, limit).map(p => <a key={p[0]} href={docUrl(p[0])} target="_blank" rel="noopener" className="block rounded-xl border border-line bg-card px-3 py-2.5 hover:border-hou"><div className="flex justify-between gap-3"><span className="font-medium text-sm break-words">{p[1]}</span><Icon n="ExternalLink" className="w-3.5 h-3.5 text-mute shrink-0 mt-1" /></div>{!!p[2].length && <div className="text-[11px] text-mute mt-1 line-clamp-1">{p[2].slice(0, 8).join(" · ")}</div>}</a>)}</div>
            {list.length > limit && <button onClick={() => setLimit(l => l + 300)} className="mt-3 w-full min-h-[44px] rounded-xl border border-line text-sm text-hou">{tr("Hiện thêm", "Show more")}</button>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Cài đặt ---------- */
export function Settings({ onOnboard }) {
  const st = useStore(); const th = useTheme(); const [msg, setMsg] = useState(""), [imp, setImp] = useState("");
  const exportData = () => { try { navigator.clipboard.writeText(JSON.stringify({ done: st.done, quiz: st.quiz, steps: st.steps })); setMsg(tr("Đã chép tiến độ vào clipboard.", "Progress copied to the clipboard.")); } catch (e) { setMsg(tr("Trình duyệt không cho chép.", "The browser blocked copying.")); } };
  const importData = () => { try { const o = JSON.parse(imp); st.set({ done: o.done || {}, quiz: o.quiz || {}, steps: o.steps || {} }); setMsg(tr("Đã nhập tiến độ.", "Progress imported.")); setImp(""); } catch (e) { setMsg(tr("Dữ liệu không hợp lệ.", "That data is not valid.")); } };
  const done = Object.values(st.done).filter(Boolean).length;
  return (
    <div className="space-y-8 max-w-3xl">
      <PageHead eyebrow={tr("Cài đặt", "Settings")} title={tr("Cá nhân hóa việc học", "Personalise your learning")} />
      <section><h2 className="font-bold text-lg mb-3">{tr("Ngôn ngữ", "Language")}</h2><div className="grid grid-cols-2 gap-2">{[["vi", "Tiếng Việt"], ["en", "English"]].map(([v, l]) => <button key={v} lang={v} onClick={() => st.set({ lang: v })} className={"min-h-[52px] p-3 rounded-xl border text-sm font-medium " + ((st.lang || "vi") === v ? "border-hou bg-hou/10" : "border-line hover:border-line2")}>{l}</button>)}</div>
        <p className="text-xs text-mute mt-2">{tr("Tên node, tham số, menu và phím luôn giữ nguyên tiếng Anh như trong Houdini.", "Node, parameter, menu and key names always stay as they appear in Houdini.")}</p></section>
      <section><h2 className="font-bold text-lg mb-3">{tr("Giao diện", "Theme")}</h2><div className="grid grid-cols-3 gap-2">{[["dark", "Moon", tr("Tối", "Dark")], ["light", "Sun", tr("Sáng", "Light")], ["system", "Monitor", tr("Theo hệ thống", "System")]].map(([v, ic, l]) => <button key={v} onClick={() => th.set(v)} className={"flex flex-col items-center gap-2 p-4 rounded-xl border " + (th.pref === v ? "border-hou bg-hou/10" : "border-line hover:border-line2")}><Icon n={ic} className={"w-6 h-6 " + (th.pref === v ? "text-hou" : "text-mute")} /><span className="text-sm font-medium">{l}</span></button>)}</div></section>
      <section><h2 className="font-bold text-lg mb-3">{tr("Bạn là ai?", "Who are you?")}</h2><div className="grid gap-2">{PERSONAS.map(p => <button key={p.id} onClick={() => st.set({ persona: p.id })} className={"flex items-center gap-3 text-left p-3 rounded-xl border min-h-[60px] " + (st.persona === p.id ? "border-hou bg-hou/10" : "border-line hover:border-line2")}><span className={"w-10 h-10 rounded-lg grid place-items-center shrink-0 " + (st.persona === p.id ? "bg-hou text-white" : "bg-card text-mute")}><Icon n={p.icon} className="w-5 h-5" /></span><span><span className="block font-semibold text-sm">{lx(p, "label")}</span><span className="block text-xs text-mute">{lx(p, "desc")}</span></span></button>)}</div></section>
      <section><h2 className="font-bold text-lg mb-3">{tr("Lộ trình", "Path")}</h2><div className="grid sm:grid-cols-2 gap-2">{TRACKS.map(t => <button key={t.id} onClick={() => st.set({ track: t.id })} className={"flex items-center gap-3 text-left p-3 rounded-xl border " + (st.track === t.id ? "border-hou bg-hou/10" : "border-line hover:border-line2")}><Icon n={t.icon} className={"w-5 h-5 " + (st.track === t.id ? "text-hou" : "text-mute")} /><span><span className="block font-semibold text-sm">{lx(t, "label")}</span><span className="block text-xs text-mute">{lessonsFor(t.id).length} {tr("bài", "lessons")}</span></span></button>)}</div></section>
      <section><h2 className="font-bold text-lg mb-3">{tr("Tiến độ", "Progress")}</h2>
        <Card className="p-5 space-y-4">
          <p className="text-sm text-mute">{tr(`Đã học ${done}/${LESSONS.length} bài. Tiến độ lưu trên trình duyệt này; chép ra để chuyển sang máy khác.`, `${done}/${LESSONS.length} lessons done. Progress is saved in this browser; copy it out to move it to another device.`)}</p>
          <div className="flex flex-wrap gap-2"><button onClick={exportData} className="min-h-[44px] px-4 rounded-xl border border-line text-sm flex items-center gap-2"><Icon n="Copy" />{tr("Chép tiến độ", "Copy progress")}</button><button onClick={onOnboard} className="min-h-[44px] px-4 rounded-xl border border-line text-sm flex items-center gap-2"><Icon n="Compass" />{tr("Mở lại bước làm quen", "Reopen the welcome steps")}</button><button onClick={() => { st.reset(); setMsg(tr("Đã xóa tiến độ.", "Progress cleared.")); }} className="min-h-[44px] px-4 rounded-xl border border-[#E5484D66] text-[#ff9a9d] text-sm flex items-center gap-2"><Icon n="RotateCcw" />{tr("Xóa tiến độ", "Clear progress")}</button></div>
          <div className="flex gap-2"><input value={imp} onChange={e => setImp(e.target.value)} placeholder={tr("Dán dữ liệu tiến độ để nhập…", "Paste progress data to import…")} className="flex-1 h-11 px-3 rounded-xl bg-ink border border-line outline-none focus:border-hou text-sm" /><button onClick={importData} disabled={!imp} className="min-h-[44px] px-4 rounded-xl bg-hou text-white text-sm disabled:opacity-40">{tr("Nhập", "Import")}</button></div>
          {msg && <p className="text-sm text-hou">{msg}</p>}
        </Card></section>
    </div>
  );
}
