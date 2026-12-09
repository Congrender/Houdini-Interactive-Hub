// Trang bài học: mục tiêu, khái niệm, góc nhìn theo người học, sandbox, các bước, bài tập, quiz, điều hướng.
import { useEffect, useState } from "react";
import { Card, Icon, NewBadge, Tag, Ext, Chip } from "../components/ui.jsx";
import { SANDBOX } from "../components/Sandboxes.jsx";
import { useStore } from "../lib/store.jsx";
import { useCatalog } from "../lib/data.js";
import { href } from "../lib/router.js";
import { LESSONS, PERSONAS, TRACKS, NODE_DOCS, NODE_VI, guideById, lessonById, docUrl, nodeSlug, inTrack } from "../lib/content.js";

function PersonaBox({ l, persona }) {
  const [view, setView] = useState(persona);
  useEffect(() => setView(persona), [persona]);
  const P = PERSONAS.find(p => p.id === view);
  return (
    <Card className="p-4 border-hou/40">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="text-sm font-semibold flex items-center gap-2"><Icon n={P.icon} className="text-hou" />{P.box}{view === persona && <span className="text-[11px] text-mute font-normal">· dành cho bạn</span>}</div>
        <div className="flex gap-1">{PERSONAS.map(p => <button key={p.id} onClick={() => setView(p.id)} title={p.label} className={"w-9 h-9 grid place-items-center rounded-lg border " + (view === p.id ? "border-hou text-hou" : "border-line text-mute hover:text-white")}><Icon n={p.icon} /></button>)}</div>
      </div>
      {view === "new" && <p className="text-[15px] leading-relaxed text-[#d6d6dc]">{l.persona.new}</p>}
      {view === "switch" && <div className="grid sm:grid-cols-3 gap-2">{l.persona.switch.map(([a, e]) => <div key={a} className="bg-ink border border-line rounded-xl p-3"><div className="text-xs text-mute">{a}</div><div className="text-sm mt-0.5">{e}</div></div>)}</div>}
      {view === "tech" && <pre className="font-mono text-xs bg-ink border border-line rounded-xl p-3 overflow-x-auto text-[#cfcfd6] leading-relaxed thin">{l.persona.tech}</pre>}
    </Card>
  );
}

function Quiz({ l }) {
  const st = useStore(); const [ans, setAns] = useState({}); const [submitted, setSubmitted] = useState(false);
  const score = l.quiz.filter((q, i) => ans[i] === q.a).length;
  const submit = () => { setSubmitted(true); st.saveQuiz(l.id, score, l.quiz.length); if (score === l.quiz.length) st.markDone(l.id); };
  return (
    <div className="space-y-3">
      {l.quiz.map((q, i) => (
        <Card key={i} className="p-4">
          <div className="font-medium mb-3"><span className="text-hou font-mono mr-2">{i + 1}.</span>{q.q}</div>
          <div className="grid sm:grid-cols-2 gap-2">{q.options.map((o, j) => { const picked = ans[i] === j, right = submitted && j === q.a, wrong = submitted && picked && j !== q.a; return (
            <button key={j} disabled={submitted} onClick={() => setAns(a => ({ ...a, [i]: j }))} className={"text-left min-h-[44px] px-3 py-2 rounded-xl border text-sm transition " + (right ? "border-[#3DD68C] bg-[#3DD68C1a]" : wrong ? "border-[#E5484D] bg-[#E5484D1a]" : picked ? "border-hou bg-hou/10" : "border-line hover:border-[#444]")}>{o}</button>); })}</div>
          {submitted && <p className="text-sm text-mute mt-3 flex gap-2"><Icon n={ans[i] === q.a ? "CircleCheck" : "Info"} className={"w-4 h-4 shrink-0 mt-0.5 " + (ans[i] === q.a ? "text-[#3DD68C]" : "text-hou")} />{q.why}</p>}
        </Card>))}
      <div className="flex flex-wrap items-center gap-3">
        {!submitted ? <button onClick={submit} disabled={Object.keys(ans).length < l.quiz.length} className="min-h-[44px] px-5 rounded-xl bg-hou text-white font-semibold disabled:opacity-40">Nộp bài</button>
          : <><span className="font-semibold">Điểm: {score}/{l.quiz.length}{score === l.quiz.length && " — tuyệt vời, bài đã được đánh dấu hoàn thành!"}</span><button onClick={() => { setAns({}); setSubmitted(false); }} className="min-h-[44px] px-4 rounded-xl border border-line text-sm flex items-center gap-2"><Icon n="RotateCcw" />Làm lại</button></>}
        {st.quiz[l.id] && !submitted && <span className="text-xs text-mute">Điểm cao nhất: {st.quiz[l.id].best}/{st.quiz[l.id].total}</span>}
      </div>
    </div>
  );
}

const Sec = ({ id, icon, title, children }) => <section id={id} className="scroll-mt-24"><h2 className="font-bold text-lg flex items-center gap-2 mb-3"><Icon n={icon} className="w-5 h-5 text-hou" />{title}</h2>{children}</section>;

export default function Lesson({ id }) {
  const st = useStore(); const cat = useCatalog(); const l = lessonById(id);
  const [hints, setHints] = useState(false);
  useEffect(() => { if (l) st.visit("lesson", l.id, l.title); }, [id]);
  if (!l) return <Card className="p-6">Không tìm thấy bài học. <a className="text-hou" href={href.roadmap}>Về lộ trình</a></Card>;
  const order = LESSONS; const idx = order.indexOf(l), prev = order[idx - 1], next = order[idx + 1];
  const SB = l.sandbox && SANDBOX[l.sandbox]; const g = guideById(l.guide); const steps = st.steps[l.id] || {}; const done = !!st.done[l.id];
  const stepsDone = l.steps.filter((_, i) => steps[i]).length;
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_240px] gap-8">
      <article className="space-y-8 min-w-0">
        <header>
          <a href={href.roadmap} className="text-sm text-mute hover:text-white inline-flex items-center gap-1 mb-3"><Icon n="ArrowLeft" />Lộ trình · Giai đoạn {l.phase}</a>
          <h1 className="text-[28px] sm:text-[36px] font-extrabold leading-[1.1] tracking-tight" style={{ textWrap: "balance" }}>{l.title} {l.isNew && <NewBadge />}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-3"><Tag>{l.level}</Tag><Tag><Icon n="Clock" className="w-3 h-3 mr-1" />{l.time}</Tag>{TRACKS.filter(t => l.track.includes(t.id)).map(t => <Tag key={t.id}>{t.short}</Tag>)}{!inTrack(l, st.track) && <span className="text-xs text-mute">· ngoài lộ trình bạn chọn</span>}</div>
          <button onClick={() => st.toggleDone(l.id)} className={"mt-4 min-h-[44px] px-4 rounded-xl border text-sm font-medium flex items-center gap-2 " + (done ? "bg-hou border-hou text-white" : "border-line hover:border-hou")}><Icon n={done ? "CircleCheck" : "Circle"} />{done ? "Đã học xong" : "Đánh dấu đã học"}</button>
        </header>

        <Card className="p-5"><div className="text-sm font-semibold mb-2 flex items-center gap-2"><Icon n="Target" className="text-hou" />Sau bài này bạn sẽ</div><ul className="space-y-1.5">{l.goals.map(x => <li key={x} className="flex gap-2 text-[15px]"><Icon n="Check" className="w-4 h-4 text-hou shrink-0 mt-1" />{x}</li>)}</ul></Card>

        <Sec id="khai-niem" icon="Lightbulb" title="Khái niệm">{l.concept.map((p, i) => <p key={i} className="text-[16px] leading-relaxed text-[#d6d6dc] mb-3">{p}</p>)}<PersonaBox l={l} persona={st.persona} /></Sec>

        {SB && <Sec id="sandbox" icon="FlaskConical" title="Thử ngay"><Card className="p-4 bg-[#18181b]"><SB /></Card><p className="text-xs text-mute mt-2">Mô phỏng trực quan để hiểu ý tưởng — không phải Houdini thật.</p></Sec>}

        <Sec id="cac-buoc" icon="ListChecks" title={`Làm trong Houdini (${stepsDone}/${l.steps.length})`}>
          <ol className="space-y-2">{l.steps.map((s, i) => (
            <li key={i}><button onClick={() => st.toggleStep(l.id, i)} className={"w-full text-left flex gap-3 rounded-xl border p-4 transition " + (steps[i] ? "border-hou/40 bg-hou/5" : "border-line bg-card hover:border-[#444]")}>
              <span className={"w-7 h-7 rounded-lg grid place-items-center shrink-0 font-mono text-sm " + (steps[i] ? "bg-hou text-white" : "bg-ink text-hou")}>{steps[i] ? <Icon n="Check" /> : i + 1}</span>
              <span><span className="block font-semibold">{s.t}</span><span className="block text-[15px] text-[#c9c9d1] mt-0.5 leading-relaxed">{s.d}</span></span>
            </button></li>))}</ol>
          {!!l.tips.length && <div className="mt-3 grid gap-2">{l.tips.map(t => <div key={t} className="flex gap-3 text-sm bg-[#5AA9E614] border border-[#5AA9E633] rounded-xl p-3"><Icon n="Lightbulb" className="w-4 h-4 text-[#5AA9E6] shrink-0 mt-0.5" />{t}</div>)}</div>}
        </Sec>

        <Sec id="bai-tap" icon="Trophy" title="Bài tập thực hành">
          <Card className="p-5 space-y-3">
            <p className="text-[15px] leading-relaxed">{l.exercise.task}</p>
            <button onClick={() => setHints(h => !h)} className="text-sm text-hou flex items-center gap-1.5"><Icon n={hints ? "EyeOff" : "Eye"} />{hints ? "Ẩn gợi ý" : "Xem gợi ý"}</button>
            {hints && <ul className="space-y-1 text-sm text-[#c9c9d1]">{l.exercise.hints.map(h => <li key={h} className="flex gap-2"><Icon n="ChevronRight" className="w-4 h-4 text-hou shrink-0 mt-0.5" />{h}</li>)}</ul>}
            <div className="border-t border-line pt-3"><div className="text-xs font-semibold text-mute mb-1.5">Tự kiểm tra</div><ul className="space-y-1 text-sm">{l.exercise.check.map(c => <li key={c} className="flex gap-2"><Icon n="CircleCheck" className="w-4 h-4 text-[#3DD68C] shrink-0 mt-0.5" />{c}</li>)}</ul></div>
          </Card>
        </Sec>

        <Sec id="quiz" icon="CircleHelp" title="Kiểm tra nhanh"><Quiz key={l.id} l={l} /></Sec>

        <Sec id="lien-quan" icon="Layers" title="Liên quan">
          <div className="grid md:grid-cols-2 gap-3">
            {g && <a href={href.guide(g.id)} className="rounded-2xl bg-card border border-line p-4 hover:border-hou"><div className="text-xs text-mute mb-1">Đọc kỹ hơn trong Kiến thức</div><div className="font-semibold">{g.title}</div><div className="text-xs text-mute mt-1">{g.summary}</div></a>}
            <Card className="p-4"><div className="text-xs text-mute mb-2">Phím tắt dùng trong bài</div><div className="flex flex-wrap gap-2">{l.shortcuts.map(k => <kbd key={k}>{k}</kbd>)}</div></Card>
          </div>
          {!!l.nodes.length && <div className="mt-3"><div className="text-xs text-mute mb-2">Node dùng trong bài</div><div className="grid sm:grid-cols-2 gap-2">{l.nodes.map(k => { const r = cat.byKey && cat.byKey[k]; const d = NODE_DOCS[k]; return <a key={k} href={href.node(nodeSlug(k))} className="rounded-xl bg-card border border-line px-3 py-2.5 hover:border-hou"><div className="text-sm font-medium">{r ? r[2] : k.split("/")[1]} <span className="text-[11px] text-mute font-mono">{k.split("/")[0].toUpperCase()}</span></div><div className="text-xs text-mute truncate">{d ? d.what : NODE_VI[k] || ""}</div></a>; })}</div></div>}
          <div className="mt-3 text-sm"><span className="text-mute">Tài liệu gốc SideFX: </span>{l.docs.map((d, i) => <span key={d}>{i > 0 && " · "}<Ext href={docUrl(d)}>{(cat.pageTitle && cat.pageTitle[d]) || d}</Ext></span>)}</div>
        </Sec>

        <nav className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-line">
          {prev ? <a href={href.lesson(prev.id)} className="rounded-2xl border border-line p-4 hover:border-hou"><div className="text-xs text-mute flex items-center gap-1"><Icon n="ArrowLeft" className="w-3 h-3" />Bài trước</div><div className="font-medium text-sm mt-1">{prev.title}</div></a> : <span />}
          {next && <a href={href.lesson(next.id)} className="rounded-2xl border border-hou/50 bg-hou/5 p-4 hover:border-hou text-right"><div className="text-xs text-mute flex items-center gap-1 justify-end">Bài tiếp theo<Icon n="ArrowRight" className="w-3 h-3" /></div><div className="font-medium text-sm mt-1">{next.title}</div></a>}
        </nav>
      </article>
      <aside className="hidden xl:block"><div className="sticky top-24 space-y-1 text-sm">
        <div className="text-xs font-semibold text-mute mb-2">Trong bài này</div>
        {[["khai-niem", "Khái niệm"], SB && ["sandbox", "Thử ngay"], ["cac-buoc", "Các bước"], ["bai-tap", "Bài tập"], ["quiz", "Kiểm tra"], ["lien-quan", "Liên quan"]].filter(Boolean).map(([a, t]) => <button key={a} onClick={() => document.getElementById(a).scrollIntoView({ behavior: "smooth" })} className="block w-full text-left px-3 py-1.5 rounded-lg text-mute hover:text-white hover:bg-card">{t}</button>)}
      </div></aside>
    </div>
  );
}
