// Phần tương tác của bài "giao-dien": mọi pane nhìn vào cùng một cảnh, và pane nào cũng đổi loại được.
import { useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Interactive, Range, useTasks } from "../../hub/sandbox.tsx";

const KINDS = { view: "Scene View", net: "Network Editor", parm: "Parameters", tree: "Tree View" };
const START = { panes: ["view", "parm", "net"], node: "box1", box: 1, tube: 1, active: 0, from: "" };

/** Hộp và ống vẽ theo phối cảnh trục đo. */
function Shape({ box, tube, node }) {
  const at = (x, y, z) => [100 + (x - z) * 38, 118 + (x + z) * 19 - y * 34].join(",");
  const line = id => ({ stroke: node === id ? "#ffcf6b" : "#12151c", strokeWidth: node === id ? 2.5 : 1 });
  const s = 1, h = box, top = h + tube, [cx, cy] = at(0, h, 0).split(",").map(Number), up = tube * 34;
  return <svg viewBox="0 0 200 180" className="h-full w-full" aria-hidden>
    {[-2, -1, 0, 1, 2].map(i => <g key={i} stroke="#2b3140"><polyline points={`${at(i, 0, -2)} ${at(i, 0, 2)}`} /><polyline points={`${at(-2, 0, i)} ${at(2, 0, i)}`} /></g>)}
    <g {...line("box1")}><polygon points={[at(-s, 0, s), at(s, 0, s), at(s, h, s), at(-s, h, s)].join(" ")} fill="#4d7fb5" /><polygon points={[at(s, 0, s), at(s, 0, -s), at(s, h, -s), at(s, h, s)].join(" ")} fill="#39628f" /><polygon points={[at(-s, h, s), at(s, h, s), at(s, h, -s), at(-s, h, -s)].join(" ")} fill="#7fb0e0" /></g>
    <g {...line("tube1")}><path d={`M${cx - 16} ${cy} v${-up} a16 8 0 0 1 32 0 v${up} a16 8 0 0 1 -32 0`} fill="#c98b3d" /><ellipse cx={cx} cy={cy - up} rx="16" ry="8" fill="#eab36a" /></g>
    <text x="6" y="172" fontSize="9" fill="#9aa3b5">{top.toFixed(1)} m</text>
  </svg>;
}

export default function PanesDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const turn = (i, kind) => set({ panes: p.panes.map((k, j) => (j === i ? kind : k)), active: i });
  const pick = (node, from) => set({ node, from });
  const height = p.node === "box1" ? p.box : p.tube;
  const { items, reset } = useTasks([
    { id: "tube", label: tr("Làm cái ống cao hơn 1.5 m bằng bảng Parameters", "Make the tube taller than 1.5 m with the Parameters pane"), now: p.tube > 1.5 },
    { id: "tree", label: tr("Đổi một pane thành Tree View, rồi chọn node từ đó", "Turn a pane into a Tree View and select a node from it"), now: p.from === "tree" },
    { id: "two", label: tr("Cho hai pane cùng hiện Scene View", "Show Scene View in two panes at once"), now: p.panes.filter(k => k === "view").length > 1 },
  ]);
  const count = k => p.panes.filter(x => x === k).length;
  const note = !count("view") ? tr("Không còn Scene View nào, nhưng cảnh vẫn nguyên. Pane chỉ là cửa sổ để nhìn, đóng hay đổi loại không xóa gì cả.", "No Scene View is left, yet the scene is intact. Panes are only windows; changing or closing one deletes nothing.")
    : count("view") > 1 ? tr("Hai Scene View nhìn cùng một cảnh. Ở Houdini, mỗi cái có thể đặt một góc nhìn riêng.", "Two Scene Views look at the same scene. In Houdini each can have its own angle.")
      : !count("parm") ? tr("Không có bảng Parameters thì bạn không sửa được số. Trỏ vào một pane rồi đổi nó về Parameters.", "With no Parameters pane you cannot edit numbers. Pick a pane and turn it back into Parameters.")
        : tr(`Parameters đang hiện ${p.node}, vì đó là node được chọn. Chọn node khác thì bảng này đổi theo.`, `Parameters shows ${p.node} because that node is selected. Select another node and it follows.`);
  const nodeButton = (id, from) => <button key={id} type="button" aria-pressed={p.node === id} onClick={() => pick(id, from)} className={"min-h-10 w-full rounded-hub border px-2 text-left font-mono text-[13px] " + (p.node === id ? "border-[#ffcf6b] bg-[#ffcf6b22]" : "border-white/20 hover:border-white/50")}>{id}</button>;
  const body = {
    view: () => <Shape {...p} />,
    net: () => <div className="flex h-full flex-col justify-center gap-1 p-2 text-white">{nodeButton("box1", "net")}{nodeButton("tube1", "net")}<div className="mx-auto h-3 w-px bg-white/40" /><div className="rounded-hub border border-dashed border-white/30 px-2 py-1 text-center font-mono text-[12px] text-white/70">merge1</div></div>,
    tree: () => <div className="space-y-1 p-2 font-mono text-[13px] text-white"><div className="text-white/70">/obj/ghe</div><div className="space-y-1 pl-3">{nodeButton("box1", "tree")}{nodeButton("tube1", "tree")}</div></div>,
    parm: () => <div className="bg-hub-card p-3"><div className="mb-1 font-mono text-[13px]">{p.node}</div><Range label={p.node === "box1" ? "Size Y" : "Height"} value={height} min={0.3} max={2.4} step={0.1} unit=" m" onChange={v => set(p.node === "box1" ? { box: v } : { tube: v })} /></div>,
  };

  return <Interactive
    title={tr("Ba pane, một cảnh", "Three panes, one scene")} note={note} tasks={items}
    state={`${p.panes.map(k => KINDS[k]).join(" | ")}, ${p.node}, box ${p.box}, tube ${p.tube}`}
    about={tr("Chọn một pane rồi bấm Alt + 1, 2, 3 hoặc 4 như trong Houdini. Mô phỏng khái niệm, không phải Houdini thật.", "Select a pane and press Alt + 1, 2, 3 or 4 as in Houdini. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="grid grid-cols-2 grid-rows-[190px_190px] gap-1 bg-hub-line p-1 sm:grid-cols-[3fr_2fr] sm:grid-rows-[200px_200px]">
      {p.panes.map((kind, i) => <section
        key={i} data-pane={i} tabIndex={0} aria-label={`Pane ${i + 1}: ${KINDS[kind]}`} onFocus={() => p.active !== i && set({ active: i })}
        onKeyDown={e => { const k = e.altKey && ["view", "net", "parm", "tree"][+e.code.replace("Digit", "") - 1]; if (k) { e.preventDefault(); turn(i, k); } }}
        className={"flex flex-col overflow-hidden rounded-hub bg-[#12151c] outline-none " + (i ? "" : "row-span-2 ") + (p.active === i ? "ring-2 ring-hub-accent" : "")}
      >
        <select aria-label={tr(`Loại của pane ${i + 1}`, `Type of pane ${i + 1}`)} value={kind} onChange={e => turn(i, e.target.value)} className="h-9 w-full shrink-0 border-b border-hub-line bg-hub-sunken px-2 text-[13px] text-hub-fg">
          {Object.entries(KINDS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
        <div className="min-h-0 flex-1 overflow-auto">{body[kind]()}</div>
      </section>)}
    </div>
  </Interactive>;
}
