// Phần tương tác của bài "tops": work item, slot chạy song song và bước chờ tất cả.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { Controls, PlayButton, random, useCanvas, useLoop } from "./demo.jsx";

const START = { count: 4, slots: 1, wait: true };
const CACHE = i => 20 + Math.round(24 * random(i, 5)), RENDER = i => 8 + Math.round(8 * random(i, 6)), MOSAIC = 6;

/** Xếp lịch: slot nào rảnh trước thì nhận việc sẵn sàng sớm nhất. */
function schedule({ count, slots, wait }) {
  const free = Array(slots).fill(0), jobs = [], ready = Array.from({ length: count }, (_, i) => ({ step: 0, i, at: 0 }));
  while (ready.length) {
    const slot = free.indexOf(Math.min(...free));
    ready.sort((a, b) => Math.max(a.at, free[slot]) - Math.max(b.at, free[slot]) || b.step - a.step || a.i - b.i);
    const job = ready.shift(), start = Math.max(job.at, free[slot]), time = job.step === 2 ? MOSAIC : (job.step ? RENDER : CACHE)(job.i);
    free[slot] = start + time;
    jobs.push({ ...job, slot, start, end: start + time });
    if (job.step === 0) ready.push({ step: 1, i: job.i, at: start + time });
    if (job.step === 1 && wait && jobs.filter(j => j.step === 1).length === count) ready.push({ step: 2, i: 0, at: Math.max(...jobs.filter(j => j.step === 1).map(j => j.end)) });
  }
  return { jobs, total: Math.max(...jobs.map(j => j.end)), work: jobs.reduce((s, j) => s + j.end - j.start, 0) };
}
const COLOR = ["#4f8fd9", "#e39a3b", "#6cc489"];

export default function TopsDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const [at, setAt] = useState(0), [play, setPlay] = useState(false);
  const plan = useMemo(() => schedule(p), [p]);
  const set = x => { setP(o => ({ ...o, ...x })); setAt(0); setPlay(false); };
  const time = Math.min(at, plan.total);
  const { canvas } = useCanvas((g, w, h) => {
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    const left = 58, k = (w - left - 14) / plan.total;
    // Hàng trên: thành phố của mỗi seed, hiện dần theo trạng thái.
    const cell = Math.min(70, (w - 20) / p.count), y0 = 14;
    for (let i = 0; i < p.count; i++) {
      const a = plan.jobs.find(j => j.i === i && j.step === 0), b = plan.jobs.find(j => j.i === i && j.step === 1), x = (w - cell * p.count) / 2 + i * cell, s = cell - 6;
      const state = time >= b.end ? 3 : time >= a.end ? 2 : time > a.start ? 1 : 0;
      g.fillStyle = "#1e2431"; g.fillRect(x + 3, y0, s, s);
      if (state > 1) for (let q = 0; q < 6; q++) { const t = s * (0.2 + 0.65 * random(q, i + 11)); g.fillStyle = state === 3 ? `hsl(${200 + 30 * random(q, i)} 45% ${48 + 18 * random(q, i + 3)}%)` : "#5a6478"; g.fillRect(x + 5 + q * (s - 4) / 6, y0 + s - t, (s - 4) / 6 - 1.5, t); }
      g.strokeStyle = state === 3 ? COLOR[1] : state ? COLOR[0] : "#39425a"; g.lineWidth = 1.5; g.strokeRect(x + 3, y0, s, s);
      g.fillStyle = "#c9d2e3"; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(`${i}`, x + cell / 2, y0 + s + 13);
    }
    const top = y0 + cell + 22, row = Math.min(34, (h - top - 26) / p.slots);
    g.textAlign = "left"; g.font = "12px sans-serif";
    for (let s = 0; s < p.slots; s++) { g.fillStyle = "#9aa5ba"; g.fillText(`slot ${s + 1}`, 10, top + s * row + row / 2 + 3); g.fillStyle = "#1a202c"; g.fillRect(left, top + s * row + 2, w - left - 14, row - 4); }
    for (const j of plan.jobs) {
      const x = left + j.start * k, y = top + j.slot * row + 2, width = (j.end - j.start) * k;
      g.globalAlpha = 0.28; g.fillStyle = COLOR[j.step]; g.fillRect(x, y, width - 1, row - 4);
      g.globalAlpha = 1; g.fillRect(x, y, Math.max(0, Math.min(1, (time - j.start) / (j.end - j.start))) * (width - 1), row - 4);
      if (width > 16 && row > 13) { g.fillStyle = "#fff"; g.fillText(j.step === 2 ? "✓" : `${j.i}`, x + 4, y + (row - 4) / 2 + 4); }
    }
    g.fillStyle = "#fff"; g.fillRect(left + time * k - 1, top - 4, 2, p.slots * row + 8);
  }, [plan, time]);
  useLoop(canvas, play, () => setAt(a => { if (a >= plan.total) { setPlay(false); return plan.total; } return Math.min(plan.total, a + plan.total / 130); }));

  const finished = time >= plan.total, first = plan.jobs.filter(j => j.step === 1).reduce((s, j) => Math.min(s, j.end), 1e9), idle = 1 - plan.work / plan.total / p.slots;
  const { items, reset } = useTasks([
    { id: "fast", label: tr("Chạy xong 8 phiên bản trong chưa tới 100 giây", "Finish 8 variations in under 100 seconds"), now: finished && p.count === 8 && plan.total < 100 },
    { id: "waste", label: tr("Tìm lúc thêm slot mà không nhanh hơn chút nào", "Find a case where one more slot makes nothing faster"), now: p.slots > 1 && schedule({ ...p, slots: p.slots - 1 }).total === plan.total },
    { id: "early", label: tr("Dừng thời gian ở lúc đã có ảnh render đầu tiên mà vẫn còn phiên bản chưa cache xong", "Stop time when the first render is done but some variation is still caching"), now: time >= first && plan.jobs.some(j => j.step === 0 && j.end > time) },
  ]);
  const note = p.slots > p.count ? tr("Có nhiều slot hơn phiên bản nên vài slot ngồi không. Thời gian bị chặn bởi phiên bản lâu nhất.", "There are more slots than variations, so some sit idle. The slowest variation sets the total time.")
    : p.slots === 1 ? tr("Một slot thì mọi việc nối đuôi nhau, giống bấm Save to Disk bằng tay từng lần. Tăng Total Slots để chạy song song.", "With one slot everything waits in line, like pressing Save to Disk by hand each time. Raise Total Slots to run in parallel.")
      : idle > 0.25 ? tr(`Các slot đang rảnh ${Math.round(idle * 100)}% thời gian. Thêm slot nữa cũng không giúp mấy.`, `Slots are idle ${Math.round(idle * 100)}% of the time. More of them will not help much.`)
        : p.wait ? tr("Mỗi phiên bản render ngay khi cache của riêng nó xong, không chờ bạn nó. Chỉ bước ghép ảnh mới phải chờ tất cả.", "Each variation renders as soon as its own cache is done, without waiting for the others. Only the contact sheet has to wait for all.")
          : tr("Không có Wait for All thì không có điểm nào chắc chắn mọi ảnh đã xong, nên chưa ghép được contact sheet.", "Without Wait for All there is no point where every image is known to be done, so the contact sheet cannot be built.");
  return <Interactive
    title={tr("Chia việc cho nhiều slot", "Sharing work between slots")} note={note} tasks={items}
    state={`Wedge Count ${p.count}, Total Slots ${p.slots}, Wait for All ${p.wait}, ${time.toFixed(0)} s`}
    about={tr("Thời gian là số minh họa. Mô phỏng khái niệm, không phải PDG thật; slot cũng dùng chung RAM và lõi CPU nên thực tế không tăng tốc đều như vậy.", "Times are illustrative. A concept simulation, not real PDG; slots also share memory and CPU cores, so real speedups are less even.")}
    onReset={() => { set(START); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr(`Lịch chạy ${plan.jobs.length} work item trên ${p.slots} slot`, `Schedule of ${plan.jobs.length} work items on ${p.slots} slots`)} className="block h-[320px] w-full" />
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 bg-hub-sunken px-4 py-2 text-[13px]">{["ROP Fetch: cache", "ROP Fetch: render", tr("Ghép contact sheet", "Contact sheet")].slice(0, p.wait ? 3 : 2).map((t, i) => <span key={t} className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: COLOR[i] }} />{t}</span>)}</div>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} label="Cook" onClick={() => { if (!play && finished) setAt(0); setPlay(!play); }} />
      <div className="grow basis-52"><Range label={tr("Thời gian", "Time")} value={Math.round(time)} min={0} max={plan.total} unit=" s" onChange={v => { setPlay(false); setAt(v); }} /></div>
    </div>
    <Facts items={[[tr("Tổng công việc", "Total work"), `${plan.work} s`], [tr("Chờ tới lúc xong", "Time until done"), `${plan.total} s`], [tr("Nhanh hơn một slot", "Faster than one slot"), `×${(plan.work / plan.total).toFixed(1)}`]]} />
    <Controls>
      <Range label="Wedge Count" hint={tr("số phiên bản", "variations")} value={p.count} min={2} max={12} onChange={count => set({ count })} />
      <Range label="Total Slots" hint="Local Scheduler" value={p.slots} min={1} max={8} onChange={slots => set({ slots })} />
      <Seg label="Wait for All" options={[["1", tr("Có, rồi ghép ảnh", "Yes, then build the sheet")], ["0", tr("Không", "No")]]} value={p.wait ? "1" : "0"} onChange={v => set({ wait: v === "1" })} />
    </Controls>
  </Interactive>;
}
