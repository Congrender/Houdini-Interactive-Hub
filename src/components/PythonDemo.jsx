// Phần tương tác của bài "python": mỗi dòng lệnh là một thao tác bằng tay, và vòng lặp làm lại nó nhiều lần.
import { useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";
import { Controls, View3D, random } from "./demo.jsx";

const START = { count: 3, height: "one", off: ["tx"], upto: 6 };
const HEIGHTS = { one: ["1", () => 1], index: ["i + 1", i => (i + 1) * 0.35], random: ["random.uniform(1, 5)", i => (1 + 4 * random(i, 2)) * 0.5] };
const LINES = [
  ["geo", () => "geo = obj.createNode('geo', f'nha_{i}')", { vi: "tạo một Geometry rỗng ở /obj", en: "creates an empty Geometry in /obj" }],
  ["tx", () => "geo.parm('tx').set(i * 1.5)", { vi: "dời nó sang phải theo số thứ tự", en: "moves it right by its number" }],
  ["box", () => "box = geo.createNode('box')", { vi: "đặt một Box bên trong", en: "puts a Box inside" }],
  ["size", h => `box.parm('sizey').set(${h})`, { vi: "đặt Size Y của Box", en: "sets the Box's Size Y" }],
  ["out", () => "out = geo.createNode('null', 'OUT')", { vi: "tạo Null tên OUT", en: "creates a Null named OUT" }],
  ["wire", () => "out.setInput(0, box)", { vi: "nối Box vào OUT", en: "wires the Box into OUT" }],
  ["flag", () => "out.setDisplayFlag(True)", { vi: "đặt cờ Display ở OUT", en: "puts the Display flag on OUT" }],
];

export default function PythonDemo() {
  const { tr, lang, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const ran = k => { const i = LINES.findIndex(l => l[0] === k); return i <= p.upto && !p.off.includes(k); };
  // Dòng nào cần biến chưa có thì script dừng ở vòng lặp đầu tiên.
  const broken = [["wire", "out"], ["flag", "out"], ["size", "box"], ["wire", "box"], ["tx", "geo"], ["box", "geo"], ["out", "geo"]].find(([a, b]) => ran(a) && !ran(b));
  const visible = ran("box") && (!ran("flag") || ran("wire"));
  const rows = broken ? 1 : p.count;

  const { box, failed } = useStage({ camera: [2.6, 3.4, 8.4], target: [0, 0.8, 0], fov: 38 }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    return ({ rows, visible, moved, height, sized }) => {
      clear(group);
      for (let i = 0; i < rows; i++) {
        const h = sized ? HEIGHTS[height][1](i) : 1, x = moved ? (i - (rows - 1) / 2) * (rows > 7 ? 0.95 : 1.15) : 0;
        if (visible) { const m = new T.Mesh(new T.BoxGeometry(0.75, h, 0.75), new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.56 + 0.05 * (i % 3), 0.5, 0.6), roughness: 0.7 })); m.position.set(x, h / 2, 0); group.add(m); }
        else { const l = new T.AxesHelper(0.35); l.position.set(x, 0.02, 0); group.add(l); }
      }
    };
  }, useStable({ rows: ran("geo") ? rows : 0, visible: visible && !broken, moved: ran("tx"), height: p.height, sized: ran("size") }));

  const per = broken ? 0 : LINES.filter(l => ran(l[0])).length, made = ["geo", "box", "out"].filter(ran).length * rows;
  const { items, reset } = useTasks([
    { id: "row", label: tr("Tạo 10 khối xếp thành hàng, khối sau cao hơn khối trước", "Make 10 blocks in a row, each taller than the one before"), now: !broken && visible && p.count === 10 && ran("tx") && ran("size") && p.height === "index" },
    { id: "empty", label: tr("Tìm dòng mà nếu bỏ đi thì node vẫn đủ nhưng viewport trống trơn", "Find the line that leaves every node in place but the viewport empty when removed"), now: !broken && ran("flag") && ran("out") && ran("box") && !ran("wire") },
    { id: "error", label: tr("Làm script báo lỗi NameError, rồi đọc xem nó thiếu gì", "Make the script fail with a NameError, then read what is missing"), now: !!broken },
  ]);
  const note = broken ? tr(`NameError: name '${broken[1]}' is not defined. Biến ${broken[1]} được tạo ở một dòng chưa chạy, nên script dừng ngay ở vòng lặp đầu.`, `NameError: name '${broken[1]}' is not defined. The variable ${broken[1]} comes from a line that did not run, so the script stops in its first loop.`)
    : !ran("geo") ? tr("Chưa có dòng nào tạo node.", "No line has created a node yet.")
      : ran("flag") && !ran("wire") ? tr("OUT đang giữ cờ Display nhưng không nhận gì từ Box, nên không có hình. Script không báo lỗi vì đúng cú pháp, chỉ sai ý.", "OUT holds the Display flag but receives nothing from the Box, so nothing shows. There is no error: the syntax is right, the intent is not.")
        : !ran("tx") && p.count > 1 ? tr(`${p.count} khối đang nằm chồng lên nhau ở gốc tọa độ. Bật dòng đặt tx để tách chúng ra.`, `${p.count} blocks sit on top of each other at the origin. Turn on the tx line to spread them out.`)
          : tr(`Mỗi dòng là một việc bạn vẫn làm bằng tay. Vòng lặp làm lại ${p.count} lần, và biến i cho mỗi lần một số khác.`, `Each line is something you would do by hand. The loop repeats it ${p.count} times, and i is a different number each time.`);

  return <Interactive
    title={tr("Mỗi dòng Python là một thao tác", "Every line of Python is one action")} note={note} tasks={items}
    state={`count ${p.count}, sizey ${p.height}, off: ${p.off.join(" ") || "-"}, upto ${p.upto}`}
    about={tr("Bỏ tích một dòng là biến nó thành chú thích. Mô phỏng khái niệm, không chạy Python thật.", "Untick a line to comment it out. A concept simulation that does not run real Python.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr(`${rows} Geometry trong cảnh`, `${rows} Geometry nodes in the scene`)} />
    <Facts items={[[tr("Node đã tạo", "Nodes created"), num(made)], [tr("Lệnh đã chạy", "Calls made"), num(per * rows)], [tr("Dòng bạn viết", "Lines you wrote"), num(LINES.length - p.off.length + 2)]]} />
    <div className="overflow-x-auto border-b border-hub-line bg-hub-sunken px-3 py-3 font-mono text-[13px] leading-7">
      <div className="whitespace-pre">obj = hou.node('/obj')</div>
      <div className="whitespace-pre">for i in range({p.count}):</div>
      {LINES.map(([k, code, what], i) => { const on = !p.off.includes(k); return <label key={k} className={"flex min-h-8 cursor-pointer items-center gap-2 whitespace-pre pl-5 " + (i > p.upto ? "opacity-40 " : "") + (broken?.[0] === k ? "text-hub-danger" : "")}>
        <input type="checkbox" checked={on} onChange={() => set({ off: on ? [...p.off, k] : p.off.filter(x => x !== k) })} className="size-4 shrink-0 accent-hub-accent" />
        <span className={on ? "" : "text-hub-muted"}>{on ? "" : "# "}{code(HEIGHTS[p.height][0])}</span><span className="hidden font-sans text-[12px] text-hub-muted lg:inline">{what[lang]}</span>
      </label>; })}
    </div>
    <Controls>
      <Range label="range()" hint={tr("số lần lặp", "how many times")} value={p.count} min={1} max={12} onChange={count => set({ count })} />
      <Range label={tr("Chạy tới dòng", "Run up to line")} hint={tr("trong vòng lặp", "inside the loop")} value={p.upto + 1} min={0} max={LINES.length} onChange={v => set({ upto: v - 1 })} />
      <Seg label="sizey" options={Object.entries(HEIGHTS).map(([k, v]) => [k, v[0]])} value={p.height} onChange={height => set({ height })} />
    </Controls>
  </Interactive>;
}
/** Giữ nguyên đối tượng khi nội dung không đổi, để cảnh 3D không dựng lại vô ích. */
function useStable(value) {
  const [kept, setKept] = useState(value);
  if (JSON.stringify(kept) !== JSON.stringify(value)) { setKept(value); return value; }
  return kept;
}
