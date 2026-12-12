// Làm quen lần đầu: chọn người học và lộ trình. Mở lại được ở Cài đặt.
import { useState } from "react";
import { Icon } from "./ui.jsx";
import { PERSONAS, TRACKS, lessonsFor } from "../lib/content.js";
import { useStore } from "../lib/store.jsx";
import { tr, lx } from "../lib/i18n.js";

export default function Onboarding({ onClose }) {
  const st = useStore();
  const [step, setStep] = useState(0), [persona, setPersona] = useState(st.persona), [track, setTrack] = useState(st.track);
  const finish = () => { st.set({ persona, track, onboarded: true }); onClose && onClose(); };
  return (
    <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm grid place-items-center p-4">
      <div className="w-full max-w-xl bg-card border border-line rounded-2xl shadow-2xl p-6 fade-in" role="dialog" aria-label={tr("Làm quen", "Get started")}>
        <div className="flex items-center gap-3 mb-4"><img src="icons/icon-192.png" alt="" className="w-12 h-12" /><div><div className="font-extrabold text-lg">Buddini</div><div className="text-xs text-mute">{tr("Học nhanh, hiểu sâu Houdini", "Learn fast, understand deeply")}</div></div></div>
        <div className="flex items-center gap-2 text-xs text-mute mb-4"><span className={"h-1.5 w-10 rounded-full " + (step >= 0 ? "bg-hou" : "bg-line")} /><span className={"h-1.5 w-10 rounded-full " + (step >= 1 ? "bg-hou" : "bg-line")} /><span className="ml-2">{tr("Bước", "Step")} {step + 1}/2</span></div>
        {step === 0 ? <>
          <h2 className="text-2xl font-bold">{tr("Bạn là ai?", "Who are you?")}</h2>
          <p className="text-mute text-sm mt-1 mb-4">{tr("Lựa chọn này thay đổi cách giải thích trên mọi trang, thứ tự gợi ý bài và những gì hiện ở trang Tổng quan.", "This changes how every page explains things, the order of suggested lessons and what the Overview shows.")}</p>
          <div className="grid gap-2">{PERSONAS.map(p => <button key={p.id} onClick={() => setPersona(p.id)} className={"flex items-center gap-3 text-left p-3 rounded-xl border min-h-[60px] transition " + (persona === p.id ? "border-hou bg-hou/10" : "border-line hover:border-line2")}><span className={"w-10 h-10 rounded-lg grid place-items-center shrink-0 " + (persona === p.id ? "bg-hou text-white" : "bg-ink text-mute")}><Icon n={p.icon} className="w-5 h-5" /></span><span><span className="block font-semibold text-sm">{lx(p, "label")}</span><span className="block text-xs text-mute">{lx(p, "desc")}</span></span></button>)}</div>
        </> : <>
          <h2 className="text-2xl font-bold">{tr("Bạn muốn đi theo hướng nào?", "Which direction do you want to go?")}</h2>
          <p className="text-mute text-sm mt-1 mb-4">{tr("Lộ trình lọc danh sách bài, tính tiến độ và gợi ý bài tiếp theo. Bạn đổi lại bất cứ lúc nào.", "Your path filters the lesson list, tracks progress and suggests the next lesson. You can change it any time.")}</p>
          <div className="grid sm:grid-cols-2 gap-2">{TRACKS.map(t => <button key={t.id} onClick={() => setTrack(t.id)} className={"flex items-center gap-3 text-left p-3 rounded-xl border min-h-[56px] " + (track === t.id ? "border-hou bg-hou/10" : "border-line hover:border-line2")}><Icon n={t.icon} className={"w-5 h-5 " + (track === t.id ? "text-hou" : "text-mute")} /><span><span className="block font-semibold text-sm">{lx(t, "label")}</span><span className="block text-xs text-mute">{lessonsFor(t.id).length} {tr("bài", "lessons")}</span></span></button>)}</div>
        </>}
        <div className="flex justify-between gap-3 mt-6">
          {step === 0 ? <button onClick={finish} className="min-h-[44px] px-4 text-sm text-mute hover:text-fg">{tr("Bỏ qua", "Skip")}</button> : <button onClick={() => setStep(0)} className="min-h-[44px] px-4 text-sm text-mute hover:text-fg flex items-center gap-1"><Icon n="ArrowLeft" />{tr("Quay lại", "Back")}</button>}
          {step === 0 ? <button onClick={() => setStep(1)} className="min-h-[44px] px-5 rounded-xl bg-hou text-white font-semibold flex items-center gap-2">{tr("Tiếp", "Next")}<Icon n="ArrowRight" /></button> : <button onClick={finish} className="min-h-[44px] px-5 rounded-xl bg-hou text-white font-semibold flex items-center gap-2">{tr("Bắt đầu học", "Start learning")}<Icon n="Play" /></button>}
        </div>
      </div>
    </div>
  );
}
