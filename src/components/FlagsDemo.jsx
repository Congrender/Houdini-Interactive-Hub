// Phần tương tác của bài "mang-node": cờ Display, Template, Bypass và những node Houdini phải tính lại.
import { useState } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";
import { View3D } from "./demo.jsx";

const NODES = ["box1", "polyextrude1", "polybevel1", "copytopoints1", "OUT"];
const START = { display: 4, template: -1, bypass: [], moved: false };
/** Kết quả đi ra khỏi node thứ `last`, sau khi bỏ qua các node bị Bypass. */
const result = (last, bypass) => { const on = i => last >= i && !bypass.includes(i); return { tower: on(1), bevel: on(2), copies: on(3) ? 5 : 1 }; };

export default function FlagsDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x, moved: true }));

  const { box, failed } = useStage({ camera: [4.6, 3.8, 7.6], target: [0, 0.6, 0], fov: 36 }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    const build = ({ tower, bevel, copies }, ghost) => {
      const parts = [[1, 0.8, 1, 0.4], ...(tower ? [[0.6, 0.7, 0.6, 1.15]] : [])];
      for (let c = 0; c < copies; c++) {
        const x = copies > 1 ? (c - 2) * 1.35 : 0;
        for (const [w, h, d, y] of parts) {
          const g = bevel ? new RoundedBoxGeometry(w, h, d, 4, 0.13) : new T.BoxGeometry(w, h, d);
          const m = ghost ? new T.LineSegments(new T.EdgesGeometry(g, 20), new T.LineBasicMaterial({ color: 0xb48cff })) : new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x6fa3da, roughness: 0.6 }));
          if (ghost) g.dispose();
          m.position.set(x, y, 0);
          group.add(m);
        }
      }
    };
    return p => { clear(group); build(result(p.display, p.bypass)); if (p.template >= 0) build(result(p.template, p.bypass), true); };
  }, p);

  const need = new Set([...Array(Math.max(p.display, p.template) + 1).keys()]);
  const cooked = [...need].filter(i => !p.bypass.includes(i)).length, r = result(p.display, p.bypass);
  const prims = (r.tower ? 11 : 6) * r.copies;
  const { items, reset } = useTasks([
    { id: "compare", label: tr("Hiện kết quả sau khi vát cạnh, kèm hình mờ của bước ngay trước nó", "Show the beveled result with a ghost of the step just before it"), now: p.display === 2 && p.template === 1 && !p.bypass.includes(2) },
    { id: "skip", label: tr("Bỏ phần tháp phía trên mà vẫn còn 5 bản sao vát cạnh", "Remove the upper tower but keep 5 beveled copies"), now: p.display >= 3 && p.bypass.join() === "1" },
    { id: "less", label: tr("Cho Houdini chỉ phải tính đúng 2 node", "Let Houdini cook exactly 2 nodes"), now: cooked === 2 },
  ]);
  const name = i => NODES[i];
  const note = p.bypass.includes(p.display) ? tr(`${name(p.display)} đang bị Bypass nên dữ liệu đi thẳng qua. Bạn thấy kết quả của node phía trên nó.`, `${name(p.display)} is bypassed, so data passes straight through. You see the result of the node above it.`)
    : p.template >= 0 ? tr(`Đường tím là kết quả ở ${name(p.template)}, hiện mờ để so với ${name(p.display)}.`, `Purple lines are the result at ${name(p.template)}, a ghost to compare with ${name(p.display)}.`)
      : p.bypass.length ? tr("Bypass tắt tác dụng của node nhưng không xóa nó. Các node phía dưới vẫn chạy trên dữ liệu đi qua.", "Bypass turns a node's effect off without deleting it. Nodes below still work on the data that passes through.")
        : p.display < 4 ? tr(`Cờ Display ở ${name(p.display)}: các node phía dưới không phải tính, vì không ai cần kết quả của chúng.`, `Display is on ${name(p.display)}: nodes below it do not cook, because nobody needs their results.`)
          : tr("Cờ Display ở OUT nên bạn thấy kết quả của cả chuỗi. Chuyển cờ lên từng node để xem từng bước.", "Display is on OUT, so you see the whole chain. Move the flag up to look at each step.");
  const flag = (on, color, label, i, onClick) => <button type="button" aria-pressed={on} aria-label={`${label} ${NODES[i]}`} onClick={onClick} className="min-h-10 flex-1 rounded-hub border px-1 text-[12px] font-semibold" style={on ? { background: color, borderColor: color, color: "#111" } : { borderColor: "var(--color-hub-line)" }}>{label}</button>;

  return <Interactive
    title={tr("Cờ trên node", "Flags on nodes")} note={note} tasks={items}
    state={`Display ${name(p.display)}, Template ${name(p.template) ?? "-"}, Bypass ${p.bypass.map(name).join(" ") || "-"}`}
    about={tr("Mô phỏng khái niệm, không phải Houdini thật. Phím trong Houdini: R Display, E Template, Q hoặc B Bypass.", "A concept simulation, not real Houdini. Keys in Houdini: R Display, E Template, Q or B Bypass.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="grid sm:grid-cols-[1.2fr_1fr]">
      <View3D box={box} failed={failed} label={tr(`Kết quả tại ${name(p.display)}`, `Result at ${name(p.display)}`)} tall />
      <div className="flex flex-col justify-center p-3">
        {NODES.map((n, i) => {
          const off = p.bypass.includes(i), idle = !need.has(i);
          return <div key={n}>
            {i > 0 && <div className="mx-auto h-2 w-0.5 bg-hub-line2" />}
            <div className={"rounded-hub border border-hub-line px-2 py-1.5 " + (idle ? "bg-hub-sunken" : "")}>
              <div className="mb-1 flex justify-between gap-2 text-[13px]"><span className={"font-mono " + (off ? "line-through" : "font-semibold")}>{n}</span><span className="text-hub-muted">{off ? tr("bỏ qua", "skipped") : idle ? tr("không tính", "not cooked") : tr("đã tính", "cooked")}</span></div>
              <div className="flex gap-1">
                {flag(p.display === i, "#6ea6ff", "Display", i, () => set({ display: i }))}
                {flag(p.template === i, "#b48cff", "Template", i, () => set({ template: p.template === i ? -1 : i }))}
                {flag(off, "#ffd257", "Bypass", i, () => set({ bypass: off ? p.bypass.filter(x => x !== i) : [...p.bypass, i].sort() }))}
              </div>
            </div>
          </div>;
        })}
      </div>
    </div>
    <Facts items={[[tr("Đang hiện", "Displayed"), name(p.display)], [tr("Node phải tính", "Nodes cooked"), `${cooked} / ${NODES.length}`], ["Primitives", tr(`khoảng ${prims}`, `about ${prims}`)]]} />
  </Interactive>;
}
