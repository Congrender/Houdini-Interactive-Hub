// Trang Tổng quan: học tiếp, tiến độ, gợi ý theo người học, lối tắt.
import { Card, Icon, Ring, Bar, NewBadge, SectionTitle } from "../components/ui.jsx";
import { useStore } from "../lib/store.jsx";
import { useCatalog } from "../lib/data.js";
import { href } from "../lib/router.js";
import { LESSONS, GUIDES, NEWS, PERSONAS, TRACKS, PHASES, DICTIONARY, NODE_DOCS, lessonById, lessonsFor, recommended } from "../lib/content.js";

const PERSONA_CARD = {
  new: { icon: "Sprout", title: "Bắt đầu từ gốc", text: "Đừng vội mô phỏng. Ba bài đầu (giao diện, mạng node, point/primitive) là nền cho mọi thứ sau này. Mỗi bài có hộp “Hiểu từ gốc” giải thích bằng ví dụ đời thường.", link: [href.help, "Xem bảng thuật ngữ"] },
  switch: { icon: "Repeat", title: "Bảng chuyển đổi cho bạn", text: "Mỗi bài có thẻ so sánh với Blender, Maya, C4D. Từ điển ở trang Trợ giúp tra nhanh tên công cụ tương đương.", link: [href.help, "Mở từ điển chuyển đổi"] },
  tech: { icon: "Code2", title: "Lối tắt cho lập trình viên", text: "Bài VEX, Python, HDA, TOPs được đưa lên trước trong gợi ý. Mỗi bài và trang node hiện code mẫu và tên tham số nội bộ.", link: [href.lesson("vex"), "Vào thẳng bài VEX"] },
};

export default function Overview() {
  const st = useStore(); const cat = useCatalog();
  const persona = PERSONAS.find(p => p.id === st.persona), track = TRACKS.find(t => t.id === st.track);
  const list = lessonsFor(st.track), done = list.filter(l => st.done[l.id]).length, pct = list.length ? Math.round(done / list.length * 100) : 0;
  const recs = recommended(st.track, st.persona, st.done);
  const cont = (st.lastLesson && !st.done[st.lastLesson] && lessonById(st.lastLesson)) || recs[0];
  const pc = PERSONA_CARD[st.persona];
  const sample = st.persona === "switch" ? DICTIONARY.slice(0, 6) : null;
  return (
    <div className="space-y-8">
      <section className="grid lg:grid-cols-[1.35fr_1fr] gap-4">
        <Card className="p-6 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-hou/10 blur-2xl" />
          <div className="text-hou text-sm font-semibold mb-2 flex items-center gap-2"><Icon n={persona.icon} />{persona.label} · {track.label}</div>
          <h1 className="text-[30px] sm:text-[36px] font-extrabold leading-[1.08] tracking-tight" style={{ textWrap: "balance" }}>{done === 0 ? "Chào mừng! Bắt đầu hành trình Houdini của bạn." : pct === 100 ? "Bạn đã hoàn thành lộ trình này 🎉" : "Tiếp tục nào — bạn đang làm rất tốt."}</h1>
          {cont ? (
            <a href={href.lesson(cont.id)} className="mt-5 flex items-center gap-4 rounded-xl bg-ink border border-line p-4 hover:border-hou group">
              <span className="w-12 h-12 rounded-xl bg-hou grid place-items-center shrink-0"><Icon n="Play" className="w-5 h-5 text-white" /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs text-mute">{st.lastLesson === cont.id ? "Học tiếp" : "Bài gợi ý tiếp theo"} · Giai đoạn {cont.phase} · {cont.time}</span><span className="block font-semibold truncate group-hover:text-hou">{cont.title}</span></span>
              <Icon n="ArrowRight" className="w-5 h-5 text-mute group-hover:text-hou" />
            </a>
          ) : <a href={href.roadmap} className="mt-5 inline-flex items-center gap-2 text-hou">Xem lại lộ trình <Icon n="ArrowRight" /></a>}
          <div className="mt-4 flex flex-wrap gap-2 text-xs"><a href={href.settings} className="px-3 py-1.5 rounded-lg border border-line text-mute hover:text-white">Đổi người học / lộ trình</a></div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-5"><Ring pct={pct} size={96} /><div><div className="text-sm text-mute">Lộ trình {track.short}</div><div className="text-2xl font-bold">{done}/{list.length} bài</div><div className="text-xs text-mute mt-1">{Object.values(st.quiz).filter(q => q.best === q.total).length} bài đạt điểm tối đa quiz</div></div></div>
          <div className="mt-5 space-y-3">{PHASES.map(ph => { const ls = list.filter(l => l.phase === ph.n), d = ls.filter(l => st.done[l.id]).length; return ls.length ? <div key={ph.n}><div className="flex justify-between text-xs mb-1"><span className="text-mute">Giai đoạn {ph.n}: <span className="text-[#d6d6dc]">{ph.title}</span></span><span className="font-mono">{d}/{ls.length}</span></div><Bar pct={d / ls.length * 100} /></div> : null; })}</div>
        </Card>
      </section>

      <section className="grid lg:grid-cols-[1.35fr_1fr] gap-4">
        <div>
          <SectionTitle icon="Target" right={<a href={href.roadmap} className="text-sm text-hou">Toàn bộ lộ trình →</a>}>Gợi ý cho bạn</SectionTitle>
          <div className="grid gap-2">{recs.slice(0, 4).map((l, i) => (
            <a key={l.id} href={href.lesson(l.id)} className="flex items-center gap-3 rounded-xl bg-card border border-line p-3 hover:border-hou">
              <span className="w-8 h-8 rounded-lg bg-ink grid place-items-center font-mono text-sm text-hou shrink-0">{i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium truncate">{l.title} {l.isNew && <NewBadge />}</span><span className="block text-xs text-mute">{l.level} · {l.time} · {l.goals[0]}</span></span>
              <Icon n="ChevronRight" className="text-mute" />
            </a>))}
            {!recs.length && <Card className="p-4 text-sm text-mute">Bạn đã học hết bài trong lộ trình này. Thử chọn lộ trình khác ở Cài đặt.</Card>}
          </div>
        </div>
        <Card className="p-5 border-hou/40">
          <div className="flex items-center gap-2 font-semibold mb-2"><Icon n={pc.icon} className="w-5 h-5 text-hou" />{pc.title}</div>
          <p className="text-sm text-[#d6d6dc] leading-relaxed">{pc.text}</p>
          {sample && <div className="grid grid-cols-2 gap-1.5 mt-3">{sample.map(([a, b]) => <div key={a} className="text-xs bg-ink rounded-lg px-2.5 py-2"><span className="text-mute">{a}</span> → <span className="font-mono">{b}</span></div>)}</div>}
          <a href={pc.link[0]} className="inline-flex items-center gap-1.5 text-sm text-hou mt-3">{pc.link[1]}<Icon n="ArrowRight" /></a>
        </Card>
      </section>

      <section>
        <SectionTitle icon="Compass">Khám phá</SectionTitle>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{[
          [href.roadmap, "Route", "Lộ trình học", LESSONS.length + " bài có sandbox, bài tập, quiz"],
          [href.guides, "GraduationCap", "Kiến thức", GUIDES.length + " chủ đề viết lại bằng tiếng Việt"],
          [href.nodes, "Workflow", "Node", (cat.nodes ? cat.nodes.length.toLocaleString("vi-VN") : "4.700+") + " node · " + Object.keys(NODE_DOCS).length + " có giải thích"],
          [href.shortcuts, "Keyboard", "Phím tắt", "Bàn phím ảo và quiz phản xạ"],
        ].map(([to, ic, t, d]) => <a key={to} href={to} className="rounded-2xl bg-card border border-line p-4 hover:border-hou group"><Icon n={ic} className="w-6 h-6 text-hou mb-3" /><div className="font-semibold group-hover:text-hou">{t}</div><div className="text-xs text-mute mt-1">{d}</div></a>)}</div>
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div>
          <SectionTitle icon="History">Xem gần đây</SectionTitle>
          {st.recent.length ? <div className="grid gap-1.5">{st.recent.slice(0, 6).map(r => <a key={r.type + r.id} href={r.type === "lesson" ? href.lesson(r.id) : r.type === "guide" ? href.guide(r.id) : href.node(r.id)} className="flex items-center gap-3 rounded-xl bg-card border border-line px-3 py-2.5 hover:border-hou text-sm"><Icon n={r.type === "lesson" ? "BookOpen" : r.type === "guide" ? "GraduationCap" : "Workflow"} className="text-mute" /><span className="truncate">{r.title}</span></a>)}</div> : <Card className="p-4 text-sm text-mute">Các bài, chủ đề và node bạn mở sẽ hiện ở đây.</Card>}
        </div>
        <div>
          <SectionTitle icon="Sparkles" right={<a href={href.news} className="text-sm text-hou">Tất cả →</a>}>Điểm mới Houdini 22</SectionTitle>
          <div className="grid gap-1.5">{NEWS.filter(n => ["nw-grunge", "nw-secondary", "nw-quasi", "nw-splat"].includes(n.id)).map(n => <a key={n.id} href={href.news} className="rounded-xl bg-card border border-line px-3 py-2.5 hover:border-hou"><div className="text-xs text-hou">{n.area}</div><div className="text-sm font-medium">{n.title}</div></a>)}</div>
        </div>
      </section>
    </div>
  );
}
