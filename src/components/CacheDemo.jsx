// Phần tương tác của bài "cache-io": File Cache tiết kiệm thời gian chờ thế nào, và khi nào nó cho bạn xem bản cũ.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { Controls, chip, random, useCanvas } from "./demo.jsx";

const LAST = 60, COST = 2, READ = 0.05;
const START = { bounce: 0.4, seed: 1, frame: 1, memory: 1, version: 1, load: false, files: {}, size: 1, wait: 0, did: "", reopened: false };
const second = s => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : `${s < 1 ? s.toFixed(2) : Math.round(s)} s`);
/** Bóng rơi và nảy: đủ để hai bản cache trông khác nhau. */
function balls({ bounce, seed }, frame) {
  return Array.from({ length: 36 }, (_, i) => {
    let x = -1 + 2 * random(i, seed), y = 1.3 + random(i, seed + 9) * 0.9, vx = (random(i, seed + 5) - 0.5) * 1.2, vy = 0;
    for (let f = 1; f < frame; f++) for (let s = 0; s < 3; s++) { vy -= 5 / 72; x += vx / 72; y += vy / 72; if (y < 0) { y = 0; vy *= -bounce; vx *= 0.92; } if (Math.abs(x) > 1.5) { vx *= -1; x = Math.sign(x) * 1.5; } }
    return [x, y, i];
  });
}

export default function CacheDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const file = p.files[p.version], reading = p.load && !!file, shown = reading ? file : p;
  const stale = reading && (file.bounce !== p.bounce || file.seed !== p.seed);
  // Đi tới một khung hình: đọc file thì gần như tức thì, không thì phải mô phỏng nốt các khung còn thiếu.
  const go = (o, frame) => { const f = o.files[o.version]; if (o.load && f) return { frame, wait: READ }; const need = Math.max(0, frame - o.memory); return { frame, memory: Math.max(o.memory, frame), wait: need * COST }; };
  const act = (did, change) => setP(o => { const next = { ...o, ...change(o), did }; return next; });
  const upstream = change => act("sim", o => { const next = { ...o, ...change, memory: 1 }; return { ...change, memory: 1, ...go(next, o.frame) }; });

  const spots = useMemo(() => balls(shown, p.frame), [shown.bounce, shown.seed, p.frame]);
  const { canvas } = useCanvas((g, w, h) => {
    const floor = h - 46, k = Math.min(w / 3.4, floor / 2.35);
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h); g.fillStyle = "#262e3c"; g.fillRect(0, floor, w, 6);
    for (const [x, y, i] of spots) { g.fillStyle = `hsl(${reading ? 28 : 208} 75% ${52 + 20 * random(i, 4)}%)`; g.beginPath(); g.arc(w / 2 + x * k, floor - (y + 0.07 * p.size) * k, 0.07 * p.size * k, 0, 7); g.fill(); }
    // Thanh khung hình: xanh là còn trong bộ nhớ, cam là đã có trên đĩa.
    const cell = (w - 20) / LAST;
    for (let f = 1; f <= LAST; f++) { g.fillStyle = reading ? "#e08a3c" : f <= p.memory ? "#4f94dd" : "#2c3546"; g.fillRect(10 + (f - 1) * cell, h - 26, cell - 1, 12); }
    g.fillStyle = "#fff"; g.fillRect(10 + (p.frame - 1) * cell, h - 31, Math.max(2, cell - 1), 22);
    g.font = "12px sans-serif"; g.fillText(reading ? tr(`đọc từ đĩa, v${p.version}`, `read from disk, v${p.version}`) : tr("mô phỏng trực tiếp", "live simulation"), 12, 20);
  }, [spots, p, reading]);

  const both = p.files[1] && p.files[2] && (p.files[1].bounce !== p.files[2].bounce || p.files[1].seed !== p.files[2].seed);
  const { items, reset } = useTasks([
    { id: "reopen", label: tr("Mở lại file cảnh rồi tới khung 60 mà chờ dưới 1 giây", "Reopen the scene file, then reach frame 60 in under 1 second"), now: p.reopened && p.frame === LAST && reading },
    { id: "two", label: tr("Lưu hai phiên bản khác nhau để đổi qua lại mà không mô phỏng lại", "Save two different versions so you can switch without simulating again"), now: !!both && reading },
    { id: "stale", label: tr("Làm viewport hiện kết quả cũ dù bạn vừa đổi Bounce", "Make the viewport show an old result although you just changed Bounce"), now: stale },
  ]);
  const note = stale ? tr(`Bạn đã đổi tham số nhưng hình không đổi: node đang đọc v${p.version} từ đĩa. Đây là lỗi hay gặp nhất với File Cache. Tắt Load from Disk hoặc lưu lại.`, `You changed a parameter but the picture did not: the node is reading v${p.version} from disk. This is the most common File Cache mistake. Turn off Load from Disk or save again.`)
    : p.load && !file ? tr(`Chưa có file nào cho v${p.version}. Trong Houdini node sẽ báo lỗi hoặc cảnh báo; ở đây hình vẫn lấy từ mô phỏng.`, `There is no file for v${p.version} yet. Houdini would show an error or a warning; here the picture still comes from the simulation.`)
      : p.did === "save" ? tr("Đã ghi 60 khung hình và tự bật Load from Disk. Từ giờ mọi thứ phía trên File Cache không phải tính nữa.", "Wrote 60 frames and turned on Load from Disk. From now on nothing above the File Cache has to cook.")
        : p.did === "size" ? tr("Cỡ hạt nằm sau File Cache nên đổi nó không đụng tới mô phỏng. Đặt cache ngay sau bước nặng nhất.", "Particle size comes after the File Cache, so changing it never touches the simulation. Put the cache right after the heaviest step.")
          : p.wait >= 60 ? tr(`Phải chờ ${second(p.wait)}: khung ${p.frame} chỉ tính được sau khi đã tính mọi khung trước nó.`, `You wait ${second(p.wait)}: frame ${p.frame} can only be computed after every frame before it.`)
            : p.reopened && !reading && p.memory < 5 ? tr("Mở lại file là bộ nhớ trống, mô phỏng phải chạy lại từ khung 1.", "Reopening the file empties the memory, so the simulation starts again from frame 1.")
              : tr("Thử kéo tới khung 60 và xem phải chờ bao lâu, rồi lưu cache và làm lại.", "Drag to frame 60 and see how long you wait, then save a cache and try again.");
  return <Interactive
    title={tr("Tính một lần, đọc nhiều lần", "Cook once, read many times")} note={note} tasks={items}
    state={`frame ${p.frame}, bounce ${p.bounce}, seed ${p.seed}, v${p.version}, load ${p.load}, files ${JSON.stringify(p.files)}, memory ${p.memory}`}
    about={tr("Thời gian chờ là giả định 2 giây mỗi khung hình, không phải bạn phải chờ thật. Mô phỏng khái niệm, không phải Houdini thật.", "Waiting times assume 2 seconds per frame; you do not really wait. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr("Các quả bóng nảy và thanh khung hình", "Bouncing balls and a frame bar")} className="block h-[280px] w-full sm:h-[340px]" />
    <Facts items={[[tr("Lần vừa rồi phải chờ", "Last action took"), second(p.wait)], [tr("Hình lấy từ", "Picture comes from"), reading ? tr(`đĩa, v${p.version}`, `disk, v${p.version}`) : tr("mô phỏng", "simulation")], [tr("Phiên bản đã lưu", "Saved versions"), Object.keys(p.files).map(v => `v${v}`).join(", ") || "-"]]} />
    <div className="flex flex-wrap gap-2 px-4 pt-4">
      <button type="button" className="inline-flex min-h-10 items-center rounded-hub bg-hub-accent px-4 text-sm font-semibold text-hub-on-accent" onClick={() => act("save", o => ({ files: { ...o.files, [o.version]: { bounce: o.bounce, seed: o.seed } }, load: true, memory: LAST, wait: (LAST - o.memory) * COST + 3 }))}>Save to Disk</button>
      <button type="button" className={chip} onClick={() => act("open", o => ({ reopened: true, memory: 1, frame: 1, wait: 0 }))}>{tr("Đóng rồi mở lại cảnh", "Close and reopen the scene")}</button>
    </div>
    <Controls>
      <Range label={tr("Khung hình", "Frame")} value={p.frame} min={1} max={LAST} onChange={f => act("frame", o => go(o, f))} />
      <Seg label="Load from Disk" options={[["0", tr("Tắt", "Off")], ["1", tr("Bật", "On")]]} value={p.load ? "1" : "0"} onChange={v => act("load", o => { const next = { ...o, load: v === "1" }; return { load: next.load, ...go(next, o.frame) }; })} />
      <Seg label="Version" options={[["1", "v1"], ["2", "v2"]]} value={String(p.version)} onChange={v => act("version", o => { const next = { ...o, version: +v }; return { version: +v, ...go(next, o.frame) }; })} />
      <Range label="Bounce" hint={tr("trước File Cache", "above the File Cache")} value={p.bounce} min={0} max={0.9} step={0.1} onChange={bounce => upstream({ bounce })} />
      <Range label="Seed" hint={tr("trước File Cache", "above the File Cache")} value={p.seed} min={1} max={9} onChange={seed => upstream({ seed })} />
      <Range label="@pscale" hint={tr("sau File Cache", "below the File Cache")} value={p.size} min={0.5} max={2} step={0.1} onChange={size => act("size", () => ({ size, wait: READ }))} />
    </Controls>
  </Interactive>;
}
