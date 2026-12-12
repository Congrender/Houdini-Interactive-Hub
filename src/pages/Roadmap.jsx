// Trang Lộ trình: danh sách bài theo giai đoạn, lọc theo lộ trình đang chọn.
import { useState } from "react";
import { Card, Chip, Icon, NewBadge, PageHead, Bar } from "../components/ui.jsx";
import { useStore } from "../lib/store.jsx";
import { href } from "../lib/router.js";
import { LESSONS, PHASES, TRACKS, inTrack, recommended } from "../lib/content.js";
import { tr, lx } from "../lib/i18n.js";

export default function Roadmap() {
  const st = useStore(); const [showAll, setShowAll] = useState(false);
  const track = TRACKS.find(t => t.id === st.track);
  const visible = LESSONS.filter(l => showAll || inTrack(l, st.track));
  const hidden = LESSONS.length - LESSONS.filter(l => inTrack(l, st.track)).length;
  const next = recommended(st.track, st.persona, st.done)[0];
  return (
    <div>
      <PageHead eyebrow={tr("Lộ trình", "Learning path")} title={tr("Ba giai đoạn, từ tư duy procedural đến chuyên sâu", "Three phases, from procedural thinking to in-depth work")} desc={tr("Mỗi bài có mục tiêu, các bước làm, sandbox, bài tập và câu hỏi kiểm tra. Chọn lộ trình để chỉ hiện bài phù hợp hướng bạn muốn đi.", "Each lesson has goals, steps, a sandbox, exercises and a quiz. Pick a path to show only the lessons for the direction you want.")} />
      <div className="flex gap-2 overflow-x-auto thin pb-2 mb-2">{TRACKS.map(t => <Chip key={t.id} active={st.track === t.id} onClick={() => st.set({ track: t.id })}><span className="flex items-center gap-2"><Icon n={t.icon} />{lx(t, "label")}</span></Chip>)}</div>
      <div className="text-sm text-mute mb-6 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>{tr("Đang hiện", "Showing")} <b className="text-fg">{visible.length}</b> {tr("bài", "lessons")}{!showAll && st.track !== "all" && <> {tr("của lộ trình", "in the path")} <b className="text-fg">{lx(track, "label")}</b></>}.</span>
        {st.track !== "all" && hidden > 0 && <button onClick={() => setShowAll(v => !v)} className="text-hou">{showAll ? tr("Chỉ hiện bài của lộ trình", "Only this path") : tr(`Hiện cả ${hidden} bài khác`, `Show ${hidden} more lessons`)}</button>}
      </div>
      <div className="space-y-10">{PHASES.map(ph => { const ls = visible.filter(l => l.phase === ph.n); if (!ls.length) return null; const d = ls.filter(l => st.done[l.id]).length; return (
        <section key={ph.n}>
          <div className="flex items-center gap-4 mb-4">
            <span className="w-11 h-11 rounded-xl bg-hou/15 text-hou grid place-items-center font-mono font-bold text-lg">{ph.n}</span>
            <div className="flex-1"><h2 className="font-bold text-lg">{tr("Giai đoạn", "Phase")} {ph.n}: {lx(ph, "title")}</h2><p className="text-xs text-mute">{lx(ph, "desc")}</p></div>
            <div className="w-32 hidden sm:block"><div className="text-xs text-mute text-right mb-1">{d}/{ls.length}</div><Bar pct={d / ls.length * 100} /></div>
          </div>
          <div className="grid md:grid-cols-2 gap-3">{ls.map(l => { const done = !!st.done[l.id], q = st.quiz[l.id], isNext = next && next.id === l.id, off = !inTrack(l, st.track); return (
            <a key={l.id} href={href.lesson(l.id)} className={"group rounded-2xl border p-4 flex gap-3 transition " + (isNext ? "bg-hou/10 border-hou/60" : "bg-card border-line hover:border-line2") + (off ? " opacity-60" : "")}>
              <span className={"w-9 h-9 rounded-lg grid place-items-center shrink-0 " + (done ? "bg-hou text-white" : "bg-ink text-mute")}><Icon n={done ? "Check" : "BookOpen"} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug group-hover:text-hou">{lx(l, "title")} {l.isNew && <NewBadge />}</span>
                <span className="block text-xs text-mute mt-1">{lx(l, "level")} · {lx(l, "time")}{q ? ` · Quiz ${q.best}/${q.total}` : ""}{isNext ? tr(" · Gợi ý tiếp theo", " · Up next") : ""}</span>
                <span className="block text-xs text-fg2 mt-2 line-clamp-2">{lx(l, "goals").join(" · ")}</span>
              </span>
            </a>); })}</div>
        </section>); })}</div>
    </div>
  );
}
