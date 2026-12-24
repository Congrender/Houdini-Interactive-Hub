// Phần tương tác của bài "vong-lap": cùng một Transform, chạy một lần, chạy trên từng mảnh, hoặc lặp trên kết quả cũ.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { fracture } from "../lib/rbd-sim.js";
import { Code, Controls, View3D, random } from "./demo.jsx";

const PIECES = fracture(50, false).map(f => ({ ring: f.poly.map(v => [v.at[0], v.at[1] - 1.1]), center: [f.center[0], f.center[1] - 1.1] }));
const START = { mode: "none", scale: 1, turn: 0, vary: false, times: 3, single: false, pass: 0 };

export default function LoopDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const each = p.mode === "each", feedback = p.mode === "feedback";
  const passes = each ? PIECES.length : feedback ? p.times : 1;

  const { box, failed } = useStage({ camera: [0.8, 0.5, 5.6], target: [0, 0, 0], fov: 34, floor: -1.25 }, ({ T, scene }) => {
    const meshes = PIECES.map(({ ring, center }, i) => {
      const shape = new T.Shape(ring.map(([x, y]) => new T.Vector2(x - center[0], y - center[1])));
      const g = new T.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.09 + 0.5 * random(i, 3), 0.25, 0.55), roughness: 0.85 }));
      m.add(new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0x1a1f29 })));
      scene.add(m);
      return m;
    });
    return p => meshes.forEach((m, i) => {
      const { center } = PIECES[i], each = p.mode === "each";
      const amount = p.vary && each ? 2 * random(i, 5) : 1, n = p.mode === "feedback" ? p.times : 1;
      const s = Math.max(0.02, (1 + (p.scale - 1) * amount) ** n), a = (p.turn * amount * n * Math.PI) / 180;
      m.visible = !(each && p.single && i !== p.pass);
      m.scale.set(s, s, each ? 1 : s);
      m.rotation.z = a;
      // Chạy trên cả tường thì tâm mảnh cũng bị dời; chạy từng mảnh thì nó đứng yên.
      m.position.set(...(each ? center : [(center[0] * Math.cos(a) - center[1] * Math.sin(a)) * s, (center[0] * Math.sin(a) + center[1] * Math.cos(a)) * s]), -0.11);
    });
  }, p);

  const { items, reset } = useTasks([
    { id: "gaps", label: tr("Tạo khe hở giữa mọi mảnh mà cả bức tường vẫn giữ cỡ cũ", "Open gaps between all pieces while the wall keeps its size"), now: each && !p.single && p.scale <= 0.9 },
    { id: "half", label: tr("Chỉ dùng Uniform Scale 0.9 mà thu tường nhỏ hơn 60%", "Using only Uniform Scale 0.9, shrink the wall below 60%"), now: feedback && p.scale === 0.9 && 0.9 ** p.times < 0.6 },
    { id: "debug", label: tr("Xem riêng lượt lặp số 12 để kiểm tra một mảnh", "Look at loop pass 12 alone to check one piece"), now: each && p.single && p.pass === 12 },
  ]);
  const same = p.scale === 1 && !p.turn;
  const note = same ? tr("Transform đang chưa làm gì. Giảm Uniform Scale rồi đổi cách lặp để thấy khác nhau ở đâu.", "The Transform does nothing yet. Lower Uniform Scale, then switch the loop method to see what changes.")
    : each && p.single ? tr("Do Single Pass chỉ chạy một lượt, nên bạn thấy đúng mảnh mà các node trong vòng đang nhận. Nhớ tắt khi xong.", "Do Single Pass runs one pass, so you see exactly the piece the nodes inside receive. Remember to turn it off.")
      : each ? tr("Các node trong vòng lặp chỉ thấy một mảnh mỗi lượt, nên tâm là tâm của mảnh đó. Tường giữ nguyên cỡ, chỉ từng mảnh đổi.", "Nodes inside the loop see one piece per pass, so the pivot is that piece's center. The wall keeps its size and only the pieces change.")
        : feedback ? tr(`Kết quả lượt trước thành đầu vào lượt sau: ${p.scale} nhân với chính nó ${p.times} lần còn ${(p.scale ** p.times * 100).toFixed(0)}%.`, `Each pass starts from the previous result: ${p.scale} multiplied ${p.times} times leaves ${(p.scale ** p.times * 100).toFixed(0)}%.`)
          : tr("Không có vòng lặp, Transform thấy cả bức tường là một khối và biến đổi quanh tâm chung.", "With no loop, the Transform sees the wall as one object and works around its common center.");
  const inside = `Transform: Uniform Scale ${p.scale}, Rotate Z ${p.turn}°`;
  const code = each ? `Block Begin  (Extract Piece or Point)\n    ${inside}${p.vary ? tr("  × ngẫu nhiên theo iteration", "  × random per iteration") : ""}\nBlock End    (Merge Each Iteration)` : feedback ? `Block Begin  (Fetch Feedback)\n    ${inside}\nBlock End    (Feedback Each Iteration, Iterations ${p.times})` : inside;

  return <Interactive
    title={tr("Vòng lặp chạy trên cái gì?", "What does the loop run on?")} note={note} tasks={items}
    state={`${p.mode}, scale ${p.scale}, rotate ${p.turn}, vary ${p.vary}, iterations ${p.times}, single ${p.single ? p.pass : "off"}`}
    about={tr("Pivot của Transform đặt ở tâm hình đi vào node. Mô phỏng khái niệm, không phải Houdini thật.", "The Transform pivot sits at the center of whatever enters the node. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Bức tường 50 mảnh", "Wall of 50 pieces")} />
    <Facts items={[[tr("Mỗi lượt nhận", "Each pass receives"), each ? tr("1 mảnh", "1 piece") : tr("50 mảnh", "50 pieces")], [tr("Số lượt chạy", "Passes"), num(each && p.single ? 1 : passes)], [tr("Cỡ bức tường", "Wall size"), `${each ? 100 : Math.round(p.scale ** passes * 100)}%`]]} />
    <Controls>
      <Seg label={tr("Cách chạy", "How it runs")} options={[["none", tr("Không lặp", "No loop")], ["each", "For-Each Named Primitive"], ["feedback", "Repeat with Feedback"]]} value={p.mode} onChange={mode => set({ mode, single: false })} />
      <Code>{code}</Code>
      <Range label="Uniform Scale" hint="Transform" value={p.scale} min={0.6} max={1} step={0.05} onChange={scale => set({ scale })} />
      <Range label="Rotate Z" hint="Transform" value={p.turn} min={-20} max={20} step={2} unit="°" onChange={turn => set({ turn })} />
      {feedback && <Range label="Iterations" hint="Block End" value={p.times} min={1} max={10} onChange={times => set({ times })} />}
      {each && <Seg label={tr("Mức biến đổi", "Amount")} options={[["0", tr("Như nhau", "The same")], ["1", tr("Ngẫu nhiên theo iteration", "Random per iteration")]]} value={p.vary ? "1" : "0"} onChange={v => set({ vary: v === "1" })} />}
      {each && <Seg label="Do Single Pass" hint="Block End" options={[["0", tr("Tắt", "Off")], ["1", tr("Bật", "On")]]} value={p.single ? "1" : "0"} onChange={v => set({ single: v === "1" })} />}
      {each && p.single && <Range label="Single Pass" hint={tr("lượt được chạy", "the pass that runs")} value={p.pass} min={0} max={PIECES.length - 1} onChange={pass => set({ pass })} />}
    </Controls>
  </Interactive>;
}
