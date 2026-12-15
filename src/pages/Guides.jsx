// Trang Kiến thức (danh sách chủ đề) và trang chi tiết một chủ đề.
import { useEffect, useMemo, useState } from "react";
import { Card, Icon, PageHead, Ext, NotTranslated } from "../components/ui.jsx";
import DocDrawer from "../components/DocDrawer.jsx";
import { useStore } from "../lib/store.jsx";
import { useCatalog } from "../lib/data.js";
import { href } from "../lib/router.js";
import { tr, lx, loc, hasEn } from "../lib/i18n.js";
import { GUIDES, NODE_DOCS, NODE_VI, nodeWhat, LESSONS_OF_GUIDE, guideById, docUrl, nodeSlug, norm, inTrack } from "../lib/content.js";

const GROUP_ICON = { "Bắt đầu": "Compass", "Dùng Houdini": "Box", "Động lực học": "Flame", "Nhân vật": "PersonStanding", "Solaris, Karma, Copernicus": "Aperture", "Lập trình": "Code2", "Pipeline": "Network" };

export function Guides() {
  const st = useStore(); const [q, setQ] = useState("");
  const groups = [...new Set(GUIDES.map(g => g.group))];
  const nq = norm(q.trim());
  const list = GUIDES.filter(g => !nq || norm([g.title, g.summary, g.intro.join(" "), lx(g, "title"), lx(g, "summary")].join(" ")).includes(nq));
  const relevant = g => st.track === "all" || LESSONS_OF_GUIDE(g.id).some(l => inTrack(l, st.track));
  return (
    <div>
      <PageHead eyebrow={tr("Kiến thức", "Topics")} title={tr("Mọi mảng của Houdini, giải thích lại bằng tiếng Việt", "Every area of Houdini, explained in plain language")} desc={tr(`${GUIDES.length} chủ đề theo đúng cấu trúc tài liệu gốc: khái niệm, quy trình từng bước, node chính và lỗi hay gặp. Chủ đề gắn với lộ trình của bạn được đánh dấu.`, `${GUIDES.length} topics following the structure of the original docs: concepts, step-by-step workflow, key nodes and common pitfalls. Topics linked to your path are highlighted.`)}>
        <div className="relative w-full sm:w-72"><Icon n="Search" className="w-4 h-4 text-mute absolute left-3 top-3.5" /><input value={q} onChange={e => setQ(e.target.value)} placeholder={tr("Lọc chủ đề…", "Filter topics…")} className="w-full h-11 pl-9 pr-3 rounded-xl bg-card border border-line outline-none focus:border-hou text-base" /></div>
      </PageHead>
      <div className="space-y-8">{groups.map(gr => { const gs = list.filter(g => g.group === gr); if (!gs.length) return null; return (
        <section key={gr}>
          <h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n={GROUP_ICON[gr] || "BookOpen"} className="w-5 h-5 text-hou" />{lx(gs[0], "group")}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{gs.map(g => { const ls = LESSONS_OF_GUIDE(g.id); const rel = relevant(g); return (
            <a key={g.id} href={href.guide(g.id)} className={"group rounded-2xl bg-card border p-4 hover:border-hou flex flex-col " + (rel && st.track !== "all" ? "border-hou/40" : "border-line")}>
              <div className="font-semibold group-hover:text-hou">{lx(g, "title")}</div>
              <p className="text-sm text-mute mt-1.5 flex-1">{lx(g, "summary")}</p>
              <div className="text-xs text-mute mt-3 flex flex-wrap gap-x-3">{!!ls.length && <span className="flex items-center gap-1"><Icon n="BookOpen" className="w-3.5 h-3.5" />{ls.length} {tr("bài học", "lessons")}</span>}<span className="flex items-center gap-1"><Icon n="Workflow" className="w-3.5 h-3.5" />{g.nodes.length} node</span>{rel && st.track !== "all" && <span className="text-hou">{tr("Thuộc lộ trình của bạn", "In your path")}</span>}</div>
            </a>); })}</div>
        </section>); })}</div>
    </div>
  );
}

export function GuideDetail({ id }) {
  const st = useStore(); const cat = useCatalog(); const g = loc(guideById(id)); const [open, setOpen] = useState(0);
  useEffect(() => { if (g) st.visit("guide", g.id, g.title); }, [id]);
  if (!g) return <Card className="p-6">{tr("Không tìm thấy chủ đề.", "Topic not found.")} <a className="text-hou" href={href.guides}>{tr("Về Kiến thức", "Back to Topics")}</a></Card>;
  const ls = LESSONS_OF_GUIDE(g.id); const same = GUIDES.filter(x => x.group === g.group && x.id !== g.id);
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_260px] gap-8">
      <article className="space-y-8 min-w-0">
        <header>
          <a href={href.guides} className="text-sm text-mute hover:text-fg inline-flex items-center gap-1 mb-3"><Icon n="ArrowLeft" />{tr("Kiến thức", "Topics")} · {g.group}</a>
          <h1 className="text-[28px] sm:text-[38px] font-extrabold leading-[1.1] tracking-tight" style={{ textWrap: "balance" }}>{g.title}</h1>
          <p className="text-lg text-mute mt-3">{g.summary}</p>
          <div className="xl:hidden mt-4 max-w-md"><DocDrawer docs={g.docs} /></div>
        </header>
        {!hasEn(guideById(id)) && <NotTranslated what="topic" />}
        <section>{g.intro.map((p, i) => <p key={i} className="text-[16px] leading-relaxed text-fg2 mb-3">{p}</p>)}</section>
        <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="Lightbulb" className="w-5 h-5 text-hou" />{tr("Khái niệm chính", "Key concepts")}</h2>
          <div className="grid md:grid-cols-2 gap-3">{g.concepts.map(c => <Card key={c.t} className="p-4"><div className="font-semibold mb-1">{c.t}</div><p className="text-sm text-fg2 leading-relaxed">{c.d}</p></Card>)}</div></section>
        <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="ListChecks" className="w-5 h-5 text-hou" />{tr("Quy trình", "Workflow")}</h2>
          <ol className="relative border-l-2 border-line ml-3 space-y-4">{g.workflow.map((w, i) => <li key={i} className="pl-6 relative"><span className="absolute -left-[13px] top-0 w-6 h-6 rounded-full bg-hou text-white text-xs font-mono grid place-items-center">{i + 1}</span><div className="font-semibold">{w.t}</div><p className="text-[15px] text-fg2 leading-relaxed">{w.d}</p></li>)}</ol></section>
        {!!g.nodes.length && <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="Workflow" className="w-5 h-5 text-hou" />{tr("Node chính", "Key nodes")}</h2>
          <div className="grid sm:grid-cols-2 gap-2">{g.nodes.map(k => { const r = cat.byKey && cat.byKey[k]; const d = NODE_DOCS[k]; return <a key={k} href={href.node(nodeSlug(k))} className="rounded-xl bg-card border border-line px-3 py-3 hover:border-hou"><div className="text-sm font-semibold">{r ? r[2] : k.split("/")[1]} <span className="text-[11px] text-mute font-mono">{k.split("/")[0].toUpperCase()}</span></div><div className="text-xs text-mute mt-0.5">{tr(nodeWhat(k), nodeWhat(k, true)) || tr("Xem tham số", "See parameters")}</div></a>; })}</div></section>}
        {!!g.pitfalls.length && <section><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n="TriangleAlert" className="w-5 h-5 text-hou" />{tr("Lỗi hay gặp", "Common pitfalls")}</h2>
          <div className="space-y-2">{g.pitfalls.map((p, i) => <div key={i} className={"rounded-xl border " + (open === i ? "border-hou/50 bg-card" : "border-line")}><button onClick={() => setOpen(open === i ? -1 : i)} className="w-full min-h-[48px] text-left px-4 py-2 flex justify-between items-center gap-2 font-medium"><span>{p.q}</span><Icon n={open === i ? "Minus" : "Plus"} className="text-mute shrink-0" /></button>{open === i && <p className="px-4 pb-4 text-[15px] text-fg2">{p.a}</p>}</div>)}</div></section>}
        <section className="text-sm border-t border-line pt-4"><span className="text-mute">{tr("Tài liệu gốc SideFX", "SideFX docs")}: </span>{g.docs.map((d, i) => <span key={d}>{i > 0 && " · "}<Ext href={docUrl(d)}>{(cat.pageTitle && cat.pageTitle[d]) || d}</Ext></span>)}</section>
      </article>
      <aside className="space-y-4"><div className="xl:sticky xl:top-24 space-y-4">
        <div className="hidden xl:block"><DocDrawer docs={g.docs} /></div>
        {!!ls.length && <Card className="p-4"><div className="text-sm font-semibold mb-2 flex items-center gap-2"><Icon n="BookOpen" className="text-hou" />{tr("Học thực hành", "Hands-on lessons")}</div><div className="space-y-1.5">{ls.map(l => <a key={l.id} href={href.lesson(l.id)} className="flex items-center gap-2 text-sm rounded-lg px-2 py-1.5 hover:bg-ink"><Icon n={st.done[l.id] ? "CircleCheck" : "Circle"} className={"w-4 h-4 shrink-0 " + (st.done[l.id] ? "text-hou" : "text-mute")} /><span>{lx(l, "title")}</span></a>)}</div></Card>}
        {!!same.length && <Card className="p-4"><div className="text-sm font-semibold mb-2">{tr("Cùng nhóm", "Also in")} “{g.group}”</div><div className="space-y-1">{same.map(x => <a key={x.id} href={href.guide(x.id)} className="block text-sm text-mute hover:text-fg px-2 py-1 rounded-lg hover:bg-ink">{lx(x, "title")}</a>)}</div></Card>}
      </div></aside>
    </div>
  );
}
