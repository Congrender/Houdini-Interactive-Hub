// Trang Node: bản đồ hệ sinh thái + danh mục toàn bộ node; và trang chi tiết từng node.
import { useEffect, useMemo, useState } from "react";
import { Card, Chip, Icon, NewBadge, PageHead, Ext, Tag, kb, NotTranslated } from "../components/ui.jsx";
import { NodeDemo } from "../components/Sandboxes.jsx";
import { useStore } from "../lib/store.jsx";
import { useCatalog } from "../lib/data.js";
import { href } from "../lib/router.js";
import { tr, lx, loc, hasEn, num } from "../lib/i18n.js";
import P4_KEYS from "../content/phase4-keys.js";
import P4B_KEYS from "../content/phase4b-keys.js";
import P6_KEYS from "../content/phase6-keys.js";
import { CONTEXTS, NODE_DOCS, NODE_VI, NODE_REFS, FULL_PARAM_NODES, BASE_NODE_KEYS, EXTRA_NODE_KEYS, paramHelp, lessonById, guideById, nodeWhat, LESSONS, GUIDES, nodeSlug, nodeUrl, norm } from "../lib/content.js";
import DocDrawer from "../components/DocDrawer.jsx";
import { useDeep } from "../lib/deep.js";

const MAP = [
  { id: "obj", key: "OBJ", name: "Object – Cấp đối tượng", x: 60, y: 40, demo: "box", plain: "Thùng chứa ngoài cùng: giữ vị trí, xoay, tỉ lệ; bên trong là mạng SOP tạo hình dáng.", ex: "Geometry “ban_ghe” ở /obj; bấm I hoặc Enter để vào trong.", en: { name: "Object – Object level", plain: "The outer container: holds position, rotation and scale; inside is a SOP network that builds the shape.", ex: "A Geometry node “table” in /obj; press I or Enter to dive inside." },  kids: ["obj/geo", "obj/cam", "obj/null"] },
  { id: "sop", key: "SOP", name: "SOP – Geometry", x: 60, y: 170, demo: "chain", plain: "Trái tim của Houdini: mỗi node làm một việc nhỏ với hình học rồi chuyền xuống.", ex: "Box → PolyExtrude → Copy to Points.", en: { plain: "The heart of Houdini: each node does one small job to the geometry and passes it down.", ex: "Box → PolyExtrude → Copy to Points." },  kids: ["sop/box", "sop/polyextrude", "sop/copytopoints", "sop/attribwrangle"] },
  { id: "dop", key: "DOP", name: "DOP – Dynamics", x: 330, y: 170, demo: "drop", plain: "Mô phỏng vật lý: mỗi frame tính từ frame trước, cần cache.", ex: "FLIP Solver tính nước, File Cache ghi đĩa.", en: { plain: "Physics simulation: each frame is solved from the previous one, so it needs caching.", ex: "FLIP Solver solves water, File Cache writes it to disk." },  kids: ["dop/flipsolver", "dop/pyrosolver_sparse", "dop/popsolver"] },
  { id: "vop", key: "VOP", name: "VOP – Shader & VEX node", x: 330, y: 40, demo: "noise", plain: "Lập trình bằng nối dây; làm vật liệu hoặc tính thuộc tính.", ex: "MtlX Standard Surface trong Material Library.", en: { plain: "Programming by wiring nodes; builds materials or computes attributes.", ex: "MtlX Standard Surface inside a Material Library." },  kids: ["vop/mtlxstandard_surface", "vop/bind", "vop/fit"] },
  { id: "lop", key: "LOP", name: "LOP – Solaris/USD", x: 600, y: 170, demo: "stage", plain: "Dàn dựng cảnh USD: mô hình, đèn, camera, vật liệu.", ex: "SOP Import → Material Library → Dome Light → Karma.", en: { plain: "Lays out the USD scene: models, lights, cameras, materials.", ex: "SOP Import → Material Library → Dome Light → Karma." },  kids: ["lop/sopimport", "lop/materiallibrary", "lop/karmarendersettings"] },
  { id: "out", key: "ROP", name: "ROP – Output", x: 600, y: 40, demo: "render", plain: "Xuất ảnh, cache, file trao đổi ra đĩa.", ex: "USD Render xuất .exr; Geometry ghi .bgeo.sc.", en: { plain: "Writes images, caches and exchange files to disk.", ex: "USD Render writes .exr; Geometry writes .bgeo.sc." },  kids: ["out/usdrender", "out/geometry", "out/alembic"] },
  { id: "cop", key: "COP", name: "COP – Copernicus", x: 195, y: 300, isNew: true, demo: "cop", plain: "Xưởng ảnh GPU: texture, mask, địa hình — vẫn procedural.", ex: "Grunge Rust → Layer Merge → Bake Geometry Textures.", en: { plain: "A GPU image workshop: textures, masks, terrain — still procedural.", ex: "Grunge Rust → Layer Merge → Bake Geometry Textures." },  kids: ["cop/file", "cop/blend", "cop/bakegeometrytextures"] },
  { id: "apex", key: "APEX", name: "APEX – Rig & hoạt hình", x: 465, y: 300, isNew: true, demo: "apex", plain: "Rig thế hệ mới, đóng gói cùng nhân vật, animate trên viewport.", ex: "AutoRig Builder → Pack Character → Scene Animate.", en: { name: "APEX – Rigging & animation", plain: "The new rigging system: packed with the character, animated in the viewport.", ex: "AutoRig Builder → Pack Character → Scene Animate." },  kids: ["sop/apex--autorigbuilder", "sop/apex--sceneanimate"] },
];
const WIRES = [["obj", "sop"], ["sop", "dop"], ["vop", "sop"], ["sop", "lop"], ["dop", "lop"], ["vop", "lop"], ["lop", "out"], ["sop", "cop"], ["cop", "lop"], ["sop", "apex"], ["apex", "lop"]];

function NodeMap({ nodes, onCtx }) {
  const [cur, setCur] = useState("sop"); const c = loc(MAP.find(m => m.id === cur)); const col = id => (CONTEXTS[id] || {}).color || "#888";
  return (
    <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4">
      <Card className="p-3 overflow-x-auto thin force-dark" style={{ backgroundImage: "radial-gradient(#2a2a31 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
        <svg viewBox="0 0 780 370" className="w-full min-w-[560px]">
          {WIRES.map(([a, b]) => { const A = MAP.find(n => n.id === a), B = MAP.find(n => n.id === b), hot = cur === a || cur === b, ax = A.x + 75, bx = B.x + 75;
            const d = A.y + 50 <= B.y ? `M${ax} ${A.y + 50} C${ax} ${A.y + 100},${bx} ${B.y - 50},${bx} ${B.y}` : A.y >= B.y + 50 ? `M${ax} ${A.y} C${ax} ${A.y - 50},${bx} ${B.y + 100},${bx} ${B.y + 50}` : `M${A.x + 150} ${A.y + 25} C${A.x + 210} ${A.y + 25},${B.x - 60} ${B.y + 25},${B.x} ${B.y + 25}`;
            return <path key={a + b} d={d} fill="none" stroke={hot ? "#FF4E1B" : "#3a3a44"} strokeWidth={hot ? 2.5 : 1.5} className={hot ? "wire" : ""} />; })}
          {MAP.map(n => { const on = cur === n.id; return (
            <g key={n.id} onClick={() => setCur(n.id)} onMouseEnter={() => setCur(n.id)} style={{ cursor: "pointer" }} tabIndex="0" role="button" aria-label={lx(n, "name")} onKeyDown={e => e.key === "Enter" && setCur(n.id)}>
              <rect x={n.x} y={n.y} width="150" height="50" rx="10" fill={on ? "#26262c" : "#1E1E22"} stroke={on ? "#FF4E1B" : "#3a3a44"} strokeWidth={on ? 2.5 : 1.5} />
              <rect x={n.x} y={n.y} width="10" height="50" rx="4" fill={col(n.id)} />
              <text x={n.x + 22} y={n.y + 23} fill="#fff" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono">{n.key}</text>
              <text x={n.x + 22} y={n.y + 40} fill="#9A9AA5" fontSize="10.5">{(lx(n, "name").split("–")[1] || "").trim().slice(0, 22)}</text>
              {nodes && <text x={n.x + 142} y={n.y + 40} fill="#6b6b75" fontSize="10" textAnchor="end" fontFamily="JetBrains Mono">{nodes.filter(r => r[0] === n.id).length}</text>}
              {n.isNew && <g><rect x={n.x + 118} y={n.y + 8} width="24" height="16" rx="4" fill="#FF4E1B" /><text x={n.x + 130} y={n.y + 20} fill="#fff" fontSize="10" fontWeight="700" textAnchor="middle">22</text></g>}
            </g>); })}
        </svg>
      </Card>
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: col(c.id) }} /><h3 className="font-bold text-lg">{c.name}</h3>{c.isNew && <NewBadge />}</div>
        <div className="force-dark rounded-xl"><NodeDemo kind={c.demo} color={col(c.id)} /></div>
        <p className="text-[15px] text-fg2">{c.plain}</p>
        <div className="bg-ink border border-line rounded-xl p-3 text-sm"><b className="text-hou">{tr("Ví dụ", "Example")}: </b>{c.ex}</div>
        <div className="flex flex-wrap gap-1.5">{c.kids.map(k => <a key={k} href={href.node(nodeSlug(k))} className="font-mono text-xs px-2 py-1.5 rounded-md bg-ink border border-line hover:border-hou">{k.split("/")[1].replace(/^\w+--/, "")}</a>)}<button onClick={() => onCtx(c.id)} className="text-xs px-2 py-1.5 text-hou">{tr("Xem tất cả", "See all")} {c.key} →</button></div>
      </Card>
    </div>
  );
}

export function Nodes() {
  const NODE_DEEP = useDeep();
  const cat = useCatalog(); const [ctx, setCtx] = useState("sop"), [q, setQ] = useState(""), [onlyVi, setOnlyVi] = useState(true), [hideDep, setHideDep] = useState(true), [limit, setLimit] = useState(120);
  useEffect(() => setLimit(120), [ctx, q, onlyVi, hideDep]);
  const nodes = cat.nodes;
  const counts = useMemo(() => { const c = {}; (nodes || []).forEach(r => { c[r[0]] = (c[r[0]] || 0) + 1; }); return c; }, [nodes]);
  const list = useMemo(() => {
    if (!nodes) return [];
    const w = norm(q.trim()).split(/\s+/).filter(Boolean);
    return nodes.filter(r => { const k = r[0] + "/" + r[1]; if (ctx !== "all" && r[0] !== ctx) return false; if (hideDep && r[6]) return false; if (onlyVi && !NODE_DOCS[k] && !NODE_VI[k]) return false;
      return !w.length || w.every(x => norm(r[2] + " " + r[1] + " " + r[3] + " " + ((NODE_DOCS[k] || {}).what || NODE_VI[k] || "")).includes(x)); })
      .sort((a, b) => (NODE_DOCS[b[0] + "/" + b[1]] ? 1 : 0) - (NODE_DOCS[a[0] + "/" + a[1]] ? 1 : 0) || a[2].localeCompare(b[2]));
  }, [nodes, ctx, q, onlyVi, hideDep]);
  const viCount = Object.keys(NODE_DOCS).length;
  return (
    <div className="space-y-10">
      <PageHead eyebrow={tr("Node", "Nodes")} title={tr("Hệ sinh thái node và danh mục đầy đủ", "The node ecosystem and the full catalog")} desc={tr(`Bản đồ các loại mạng, rồi tra cứu ${nodes ? num(nodes.length) : "hơn 4.700"} node của Houdini 22.0. ${viCount} node có trang giải thích tiếng Việt, ${Object.keys(NODE_DEEP).length} node đã có bài giải thích chuyên sâu; mọi node đều có danh sách tham số.`, `A map of the network types, then a catalog of ${nodes ? num(nodes.length) : "4,700+"} Houdini 22.0 nodes. ${viCount} nodes have an explanation page (in Vietnamese for now), ${Object.keys(NODE_DEEP).length} have an in-depth one; every node lists its parameters.`)} />
      <NodeMap nodes={nodes} onCtx={id => { setCtx(id); setOnlyVi(false); document.getElementById("danh-muc").scrollIntoView({ behavior: "smooth" }); }} />
      {tr(true, false) && <DeepPlan nodes={nodes} />}
      <section id="danh-muc" className="scroll-mt-24">
        <h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="Library" className="w-5 h-5 text-hou" />{tr("Danh mục node", "Node catalog")}</h2>
        {!nodes ? <Card className="p-6 text-sm text-mute">{cat.error ? tr("Không tải được dữ liệu", "Could not load data") + " (" + cat.error + ")." : tr("Đang tải danh mục… ", "Loading catalog… ") + kb(cat.loaded)}</Card> : <>
          <div className="flex gap-2 overflow-x-auto thin pb-2"><Chip small active={ctx === "all"} onClick={() => setCtx("all")}>{tr("Tất cả", "All")}</Chip>{Object.keys(CONTEXTS).filter(k => counts[k]).map(k => <Chip small key={k} active={ctx === k} onClick={() => setCtx(k)}>{k.toUpperCase()} <span className="opacity-60">{counts[k]}</span></Chip>)}</div>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <div className="relative flex-1 min-w-[220px]"><Icon n="Search" className="w-4 h-4 text-mute absolute left-3 top-3.5" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={tr("Tên node, tên nội bộ, tag, mô tả tiếng Việt…", "Node name, internal name, tag, description…")} className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-line outline-none focus:border-hou text-base" /></div>
            <label className="flex items-center gap-2 text-sm text-mute cursor-pointer"><input type="checkbox" checked={onlyVi} onChange={e => setOnlyVi(e.target.checked)} className="accent-[#FF4E1B] w-4 h-4" />{tr("Chỉ node có giải thích", "Only explained nodes")}</label>
            <label className="flex items-center gap-2 text-sm text-mute cursor-pointer"><input type="checkbox" checked={hideDep} onChange={e => setHideDep(e.target.checked)} className="accent-[#FF4E1B] w-4 h-4" />{tr("Ẩn bản cũ", "Hide old versions")}</label>
          </div>
          <div className="text-xs text-mute mt-2">{list.length.toLocaleString("vi-VN")} node</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">{list.slice(0, limit).map(r => { const k = r[0] + "/" + r[1], d = NODE_DOCS[k]; return (
            <a key={k} href={href.node(nodeSlug(k))} className="rounded-xl bg-card border border-line p-3 hover:border-hou flex gap-2.5">
              <span className="w-1.5 rounded-full shrink-0" style={{ background: (CONTEXTS[r[0]] || {}).color }} />
              <span className="min-w-0"><span className="block text-sm font-semibold truncate">{r[2]} {r[5] && <span className="text-mute text-xs font-normal">v{r[5]}</span>}</span><span className="block text-xs text-mute line-clamp-2 mt-0.5">{d ? lx(d, "what") : tr(NODE_VI[k], nodeWhat(k, true)) || r[0] + "/" + r[1] + " · " + r[7].length + tr(" tham số", " parameters")}</span>{d && <span className="inline-block text-[10px] text-hou mt-1">{NODE_DEEP[k] ? tr("Giải thích chuyên sâu", "In-depth explanation") : tr("Có trang giải thích", "Has an explanation")}</span>}</span>
            </a>); })}</div>
          {list.length > limit && <button onClick={() => setLimit(l => l + 300)} className="mt-3 w-full min-h-[44px] rounded-xl border border-line text-sm text-hou">{tr("Hiện thêm", "Show more")} ({num(list.length - limit)})</button>}
        </>}
      </section>
    </div>
  );
}


// Kế hoạch & tiến độ viết giải thích chuyên sâu — số liệu tự tính từ nội dung hiện có. Chỉ hiện ở tiếng Việt.
function DeepPlan({ nodes }) {
  const NODE_DEEP = useDeep();
  const [open, setOpen] = useState(false);
  const deep = new Set(Object.keys(NODE_DEEP)); const core = new Set(FULL_PARAM_NODES);
  const cnt = keys => keys.filter(k => deep.has(k)).length;
  const p2 = BASE_NODE_KEYS.filter(k => !core.has(k));
  const rest = nodes ? nodes.filter(r => !r[6] && !NODE_DOCS[r[0] + "/" + r[1]]).map(r => r[0] + "/" + r[1]) : [];
  const phases = [
    { t: "Giai đoạn 1 · 43 node cốt lõi", d: "Box, Transform, PolyExtrude, Copy to Points, Scatter, Wrangle, VDB, Heightfield… — node dùng hằng ngày.", done: cnt(FULL_PARAM_NODES), total: FULL_PARAM_NODES.length },
    { t: "Giai đoạn 2 · Các node còn lại của bộ trang gốc", d: "Phần còn lại trong 236 trang đầu tiên: Vellum, Pyro, FLIP, RBD, KineFX, LOP, DOP, COP, TOP…", done: cnt(p2), total: p2.length },
    { t: "Giai đoạn 3 · 433 trang node bổ sung", d: "Các trang thêm sau: nhóm, thuộc tính, đường cong, UV, VDB, terrain, POP, Karma, Copernicus, CHOP…", done: cnt(EXTRA_NODE_KEYS), total: EXTRA_NODE_KEYS.length },
    { t: "Giai đoạn 4 · Node chưa có trang tiếng Việt", d: P4_KEYS.length.toLocaleString("vi-VN") + " node chọn lọc (bản mới nhất) của SOP, LOP, DOP, COP, TOP, CHOP, OBJ, OUT — node cốt lõi trước, KineFX/APEX trong SOP sau; mỗi node làm thẳng bản chuyên sâu.", done: cnt(P4_KEYS), total: P4_KEYS.length },
    { t: "Giai đoạn 4b · VOP, APEX và node cũ", d: P4B_KEYS.length.toLocaleString("vi-VN") + " node còn lại — VOP, đồ thị APEX, SHOP/COP2 cũ và phiên bản cũ — viết dạng gọn: tổng quan, cổng vào/ra, giải thích ngắn cho mọi tham số.", done: cnt(P4B_KEYS), total: P4B_KEYS.length },
    { t: "Giai đoạn 5 · Rà soát bài học và Kiến thức", d: "Rà từng bài học và chủ đề Kiến thức: node nào được nhắc trong nội dung đều có thẻ dẫn sang trang node chuyên sâu (thêm 172 liên kết, kèm mô tả một dòng song ngữ).", done: LESSONS.length + GUIDES.length, total: LESSONS.length + GUIDES.length },
    { t: "Giai đoạn 6 · Lấp chỗ còn thiếu", d: P6_KEYS.length + " node cuối cùng chưa có giải thích (Sky, Cloud, nhóm cơ và da, glTF, vải đời cũ…), nay cả danh mục đều có trang chuyên sâu.", done: cnt(P6_KEYS), total: P6_KEYS.length },
  ];
  const cur = phases.findIndex(p => !p.total || p.done < p.total);
  const all = phases.slice(0, 3).reduce((a, p) => [a[0] + p.done, a[1] + p.total], [0, 0]);
  return (
    <Card className="p-4 sm:p-5">
      <button type="button" onClick={() => setOpen(v => !v)} className="w-full flex items-center gap-3 text-left">
        <Icon n="ListChecks" className="w-5 h-5 text-hou shrink-0" />
        <div className="flex-1 min-w-0"><div className="font-bold">Kế hoạch giải thích chuyên sâu</div><div className="text-xs text-mute mt-0.5">{cur < 0 ? "Đã xong mọi giai đoạn" : "Đang ở " + phases[cur].t.split(" · ")[0].toLowerCase()} · {deep.size} node đã xong · giai đoạn 1–3: {all[0]}/{all[1]}</div></div>
        <Icon n={open ? "ChevronUp" : "ChevronDown"} className="w-4 h-4 text-mute" />
      </button>
      {open && <div className="mt-4 space-y-3">{phases.map((p, i) => { const pct = p.total ? Math.round(p.done / p.total * 100) : 0; const st = p.total && p.done >= p.total ? "Xong" : i === cur ? "Đang làm" : "Chờ"; return (
        <div key={i} className="rounded-xl border border-line px-4 py-3">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-sm flex-1">{p.t}</span><span className={"text-[11px] px-2 py-0.5 rounded-full border " + (st === "Đang làm" ? "border-hou text-hou" : st === "Xong" ? "border-[#3FB950] text-[#3FB950]" : "border-line text-mute")}>{st}</span><span className="text-xs text-mute font-mono">{p.total ? p.done + "/" + num(p.total) : "—"}</span></div>
          <p className="text-xs text-mute mt-1">{p.d}</p>
          {!!p.total && <div className="h-1.5 rounded-full bg-sunk mt-2 overflow-hidden"><div className="h-full bg-hou rounded-full" style={{ width: Math.max(pct, p.done ? 2 : 0) + "%" }} /></div>}
        </div>); })}
        <p className="text-xs text-mute">Đã xong: {[...deep].map(k => k.split("/")[1]).join(", ")}.</p>
      </div>}
    </Card>
  );
}

export function NodeDetail({ slug }) {
  const NODE_DEEP = useDeep();
  const st = useStore(); const cat = useCatalog(); const [pq, setPq] = useState(""), [copied, setCopied] = useState(false), [tip, setTip] = useState(null), [inline, setInline] = useState(false);
  useEffect(() => { setTip(null); const off = () => setTip(null); window.addEventListener("scroll", off, true); window.addEventListener("resize", off); return () => { window.removeEventListener("scroll", off, true); window.removeEventListener("resize", off); }; }, [slug]);
  const key = cat.bySlug ? cat.bySlug[slug] : null; const r = key && cat.byKey[key];
  useEffect(() => { if (r) st.visit("node", slug, r[2]); }, [slug, !!r]);
  if (!cat.nodes) return <Card className="p-6 text-sm text-mute">{tr("Đang tải dữ liệu node…", "Loading node data…")}</Card>;
  if (!r) return <Card className="p-6">{tr("Không tìm thấy node.", "Node not found.")} <a className="text-hou" href={href.nodes}>{tr("Về danh mục", "Back to the catalog")}</a></Card>;
  const d = loc(NODE_DOCS[key]), vi = NODE_VI[key], refs = NODE_REFS[key], C = CONTEXTS[r[0]] || {};
  const nq = norm(pq.trim()); const groups = new Map();
  r[7].forEach(p => { if (nq && !norm(p[0] + " " + p[1]).includes(nq)) return; const f = p[2] || tr("Chung", "General"); if (!groups.has(f)) groups.set(f, []); groups.get(f).push(p); });
  const tech = st.persona === "tech";
  const help = paramHelp(key, NODE_DEEP); const helpOf = p => help[(p[0] || "").trim().toLowerCase()] || help[(p[1] || "").toLowerCase()];
  const nHelp = r[7].filter(helpOf).length;
  // Thẻ "Tra tài liệu gốc": trang node trên sidefx.com (tóm tắt Buddini tự viết + tên nhóm tham số) và các trang nguồn của bài/chủ đề có dùng node này.
  const relDocs = [...new Set([...(refs ? refs.lessons.map(id => (lessonById(id) || {}).docs || []) : []), ...(refs ? refs.guides.map(id => (guideById(id) || {}).docs || []) : [])].flat())];
  const docPrimary = { path: "nodes/" + key, title: r[2], summary: tr(nodeWhat(key), nodeWhat(key, true)) || (NODE_DEEP[key] && NODE_DEEP[key].overview && NODE_DEEP[key].overview[0]) || tr("Trang tham khảo đầy đủ của node này: tham số, input/output và ví dụ.", "The full reference page for this node: parameters, inputs/outputs and examples."), sections: [...new Set(r[7].map(p => p[2]).filter(Boolean))], sectionsLabel: tr("Nhóm tham số của node", "Parameter groups of this node") };
  const showTip = (e, text, pin) => { const b = e.currentTarget.getBoundingClientRect(); setTip(t => pin && t && t.text === text && t.pin ? null : { text, x: b.left, y: b.bottom, top: b.top, pin }); };
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-8">
      <article className="space-y-6 min-w-0">
        <header>
          <a href={href.nodes} className="text-sm text-mute hover:text-fg inline-flex items-center gap-1 mb-3"><Icon n="ArrowLeft" />{tr("Node", "Nodes")} · <span style={{ color: C.color }}>{lx(C, "label") || r[0]}</span></a>
          <h1 className="text-[28px] sm:text-[38px] font-extrabold leading-[1.1] tracking-tight [overflow-wrap:anywhere]">{r[2]}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-3"><code className="font-mono text-sm text-mute break-all">{key}</code>{r[5] && <Tag>{tr("Phiên bản", "Version")} {r[5]}</Tag>}{r[4] && <Tag>{tr("Có từ", "Since")} H{r[4]}</Tag>}{r[6] ? <Tag color="#E5484D">{tr("Bản cũ / deprecated", "Deprecated")}</Tag> : null}</div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={() => { try { navigator.clipboard.writeText(r[1].replace(/-[\d.]*$/, "")); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch (e) {} }} className="min-h-[40px] px-3 rounded-xl border border-line text-sm flex items-center gap-1.5 hover:border-hou"><Icon n={copied ? "Check" : "Copy"} />{copied ? tr("Đã chép", "Copied") : tr("Chép tên để gõ trong Tab menu", "Copy the name for the Tab menu")}</button>
            <a href={nodeUrl(key)} target="_blank" rel="noopener" className="min-h-[40px] px-3 rounded-xl border border-hou/50 text-hou text-sm flex items-center gap-1.5">{tr("Tài liệu gốc SideFX", "SideFX docs")}<Icon n="ExternalLink" className="w-3.5 h-3.5" /></a>
          </div>
          <div className="xl:hidden mt-4 max-w-md"><DocDrawer primary={docPrimary} docs={relDocs} /></div>
        </header>
        {(d || vi) && !(hasEn(NODE_DOCS[key]) && NODE_DOCS[key].en.when) && <NotTranslated what="node explanation" />}
        {d ? (
          <div className="space-y-4">
            <Card className="p-5"><div className="text-xs font-semibold text-hou mb-1">{tr("Node này làm gì", "What this node does")}</div><p className="text-[16px] leading-relaxed">{lx(NODE_DOCS[key], "what")}</p><div className="text-xs font-semibold text-hou mt-4 mb-1">{tr("Khi nào dùng", "When to use it")}</div><p className="text-[15px] text-fg2">{d.when}</p></Card>
            {!!d.params.length && <div><h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Icon n="Settings" className="w-5 h-5 text-hou" />{tr("Tham số quan trọng", "Key parameters")}</h2>
              <div className="divide-y divide-line border border-line rounded-2xl overflow-hidden">{d.params.map(([lab, ex]) => { const p = r[7].find(x => x[0].trim().toLowerCase() === lab.toLowerCase()); return (
                <div key={lab} className="px-4 py-3 bg-card"><div className="flex flex-wrap items-baseline gap-x-3"><span className="font-semibold">{lab}</span>{p && p[1] && <code className={"font-mono text-xs " + (tech ? "text-[#A78BFA]" : "text-mute")}>{p[1]}</code>}{p && p[4] && <span className="text-xs text-mute">{tr("mặc định", "default")}: <span className="font-mono">{p[4]}</span></span>}</div><p className="text-sm text-fg2 mt-1">{(NODE_DEEP[key] && help[lab.trim().toLowerCase()]) || ex}</p></div>); })}</div></div>}
            {d.tip && <div className="flex gap-3 text-sm bg-[#5AA9E614] border border-[#5AA9E633] rounded-xl p-4"><Icon n="Lightbulb" className="w-5 h-5 text-[#5AA9E6] shrink-0" />{d.tip}</div>}
          </div>
        ) : (
          (vi || !NODE_DEEP[key]) && <Card className="p-5">{vi ? <p className="text-[16px]">{tr(vi, nodeWhat(key, true) || vi)}</p> : <p className="text-sm text-mute">{tr("Node này chưa có trang giải thích tiếng Việt. Bên dưới là toàn bộ tham số; mô tả chi tiết xem ở tài liệu gốc hoặc bấm F1 khi chọn node trong Houdini.", "This node has no explanation page yet. All parameters are listed below; for details see the SideFX docs or press F1 with the node selected in Houdini.")}</p>}</Card>
        )}
        {NODE_DEEP[key] && (() => { const D = NODE_DEEP[key]; return (
          <section className="space-y-4">
            <h2 className="font-bold text-lg flex items-center gap-2"><Icon n="BookOpen" className="w-5 h-5 text-hou" />{tr("Hiểu sâu node này", "This node in depth")}</h2>
            {!D.__en && <NotTranslated what="section" />}
            <Card className="p-5 space-y-3">{D.overview.map((t, i) => <p key={i} className="text-[15px] leading-relaxed text-fg2">{t}</p>)}</Card>
            {D.terms && <div className="grid sm:grid-cols-2 gap-2">{D.terms.map(([a, b]) => <div key={a} className="rounded-xl border border-line bg-card px-4 py-3"><div className="font-semibold text-sm">{a}</div><div className="text-sm text-fg2 mt-0.5">{b}</div></div>)}</div>}
            {D.howto && <div className="space-y-3">{D.howto.map(h => <Card key={h.t} className="p-4"><div className="font-semibold mb-2 flex items-center gap-2"><Icon n="ListChecks" className="w-4 h-4 text-hou" />{h.t}</div><ol className="space-y-1.5">{h.steps.map((s, i) => <li key={i} className="flex gap-2.5 text-sm text-fg2"><span className="shrink-0 w-5 h-5 rounded-full bg-hou/15 text-hou text-[11px] font-bold grid place-items-center mt-0.5">{i + 1}</span><span>{s}</span></li>)}</ol></Card>)}</div>}
            {D.groups.some(g => g.note) && <Card className="p-4"><div className="font-semibold mb-2 text-sm">{tr("Lưu ý theo nhóm tham số", "Notes by parameter group")}</div><ul className="space-y-1.5">{D.groups.filter(g => g.note).map(g => <li key={g.t} className="text-sm text-fg2"><span className="font-semibold text-fg">{g.t}: </span>{g.note}</li>)}</ul></Card>}
          </section>); })()}
        <section>
          <div className="flex flex-wrap items-center gap-3 mb-3"><h2 className="font-bold text-lg flex-1 flex items-center gap-2"><Icon n="ListChecks" className="w-5 h-5 text-hou" />{tr("Toàn bộ tham số", "All parameters")} ({r[7].length})</h2><input value={pq} onChange={e => setPq(e.target.value)} placeholder={tr("Lọc tham số…", "Filter parameters…")} className="h-10 w-48 px-3 rounded-xl bg-card border border-line outline-none focus:border-hou text-sm" /></div>
          {!!nHelp && <p className="text-xs text-mute -mt-1 mb-3 flex flex-wrap items-center gap-1.5"><Icon n="Info" className="w-3.5 h-3.5" /><span className="flex-1">{nHelp}/{r[7].length} {tr("tham số có giải thích — rê chuột (hoặc chạm) vào tên có gạch chấm.", "parameters have an explanation (Vietnamese) — hover or tap a dotted name.")}</span><button type="button" onClick={() => setInline(v => !v)} className="shrink-0 px-2.5 py-1 rounded-lg border border-line hover:border-hou text-fg2">{inline ? tr("Ẩn giải thích", "Hide explanations") : tr("Hiện giải thích trong bảng", "Show explanations in the table")}</button></p>}
          {tip && <div role="tooltip" onClick={() => setTip(null)} className="fixed z-50 max-w-[360px] text-[13px] leading-snug rounded-lg bg-[#1E1E22] text-[#EDEDED] border border-[#3A3A40] shadow-xl px-3 py-2 pointer-events-auto" style={{ left: Math.max(8, Math.min(tip.x, window.innerWidth - 368)), ...(tip.y + 200 > window.innerHeight ? { bottom: window.innerHeight - tip.top + 6 } : { top: tip.y + 6 }) }}>{tip.text}</div>}
          {!r[7].length ? <p className="text-sm text-mute">{tr("Không có tham số (node chỉ có input/output).", "No parameters (the node only has inputs/outputs).")}</p> : <div className="space-y-4">{[...groups.entries()].map(([f, ps]) => (
            <div key={f}><div className="text-xs font-semibold text-hou mb-1.5">{f}</div><div className="divide-y divide-line border border-line rounded-xl overflow-hidden">{ps.map((p, i) => (
              <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm bg-card/60">{helpOf(p) ? <span className="flex-1 min-w-[45%]"><button type="button" onMouseEnter={e => showTip(e, helpOf(p))} onMouseLeave={() => setTip(t => t && t.pin ? t : null)} onFocus={e => showTip(e, helpOf(p))} onBlur={() => setTip(null)} onClick={e => showTip(e, helpOf(p), true)} className="text-left underline decoration-dotted decoration-mute underline-offset-4 hover:text-hou hover:decoration-hou cursor-help">{p[0] || p[1]}</button></span> : <span className="flex-1 min-w-[45%]">{p[0] || p[1]}</span>}{p[1] && <code className={"font-mono text-xs max-w-full truncate " + (tech ? "text-[#A78BFA]" : "text-mute")}>{p[1]}</code>}{p[3] && <span className="text-[10px] px-1.5 py-0.5 rounded bg-ink border border-line text-mute">{p[3]}</span>}{p[4] && <span className="font-mono text-xs text-fg2 max-w-full truncate" title={p[4]}>{p[4]}</span>}{inline && helpOf(p) && <p className="basis-full text-[13px] leading-snug text-mute pt-0.5">{helpOf(p)}</p>}</div>))}</div></div>))}</div>}
        </section>
      </article>
      <aside><div className="xl:sticky xl:top-24 space-y-4">
        <div className="hidden xl:block"><DocDrawer primary={docPrimary} docs={relDocs} /></div>
        {refs && <Card className="p-4"><div className="text-sm font-semibold mb-2">{tr("Xuất hiện trong", "Used in")}</div><div className="space-y-1">{refs.lessons.map(id => { const l = lessonById(id); return <a key={id} href={href.lesson(id)} className="flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-ink"><Icon n="BookOpen" className="w-4 h-4 text-hou shrink-0" />{lx(l, "title")}</a>; })}{refs.guides.map(id => { const g = guideById(id); return <a key={id} href={href.guide(id)} className="flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-ink"><Icon n="GraduationCap" className="w-4 h-4 text-hou shrink-0" />{lx(g, "title")}</a>; })}</div></Card>}
        {r[3] && <Card className="p-4"><div className="text-sm font-semibold mb-2">Tag</div><div className="flex flex-wrap gap-1.5">{r[3].split(",").map(t => t.trim()).filter(Boolean).map(t => <Tag key={t}>#{t}</Tag>)}</div></Card>}
      </div></aside>
    </div>
  );
}
