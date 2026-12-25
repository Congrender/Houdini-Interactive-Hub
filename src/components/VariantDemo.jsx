// Phần tương tác thứ hai của bài "thanh-pho-copy": Piece Attribute ghép điểm với mẫu, Pack and Instance giữ cảnh nhẹ.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { Code, Controls, View3D, random } from "./demo.jsx";

const START = { piece: false, rule: "random", n: 2, side: 9, pack: false };
/** Số mặt của ba mẫu: 0 nhà mái dốc, 1 tháp, 2 cây. */
const FACES = [9, 18, 26];
const pick = (p, i, far) => (p.rule === "random" ? Math.floor(random(i, 5) * p.n) : far < 0.36 ? 1 : far < 0.8 ? 0 : 2);

export default function VariantDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const points = useMemo(() => Array.from({ length: p.side ** 2 }, (_, i) => { const at = v => ((v + 0.5) / p.side - 0.5) * 6, [x, z] = [at(i % p.side), at(Math.floor(i / p.side))]; return { x, z, variant: pick(p, i, Math.max(Math.abs(x), Math.abs(z)) / 3) }; }), [p]);
  const picture = useMemo(() => ({ points, p }), [points, p]);

  const { box, failed } = useStage({ camera: [4.2, 4.6, 6.2], target: [0, 0.1, 0], fov: 38 }, ({ T, scene }) => {
    const MAX = 400, mat = color => new T.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true });
    const box = (w, h, d, y) => new T.BoxGeometry(w, h, d).translate(0, y + h / 2, 0);
    const kinds = [
      [[box(0.5, 0.35, 0.42, 0), 0xe0b36a], [new T.CylinderGeometry(0.24, 0.24, 0.52, 3).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.45, 0), 0xc4553a]],
      [[box(0.36, 1.1, 0.36, 0), 0x6d9bd6], [box(0.24, 0.45, 0.24, 1.1), 0x8fb6e6]],
      [[new T.CylinderGeometry(0.04, 0.05, 0.25, 6).translate(0, 0.12, 0), 0x7a5638], [new T.ConeGeometry(0.22, 0.6, 9).translate(0, 0.5, 0), 0x5fae55]],
    ].map(list => list.map(([g, c]) => { const m = new T.InstancedMesh(g, mat(c), MAX); m.frustumCulled = false; scene.add(m); return m; }));
    const dots = new T.InstancedMesh(new T.SphereGeometry(0.04, 8, 6), new T.MeshBasicMaterial({ color: 0xff7a45 }), MAX);
    dots.frustumCulled = false;
    scene.add(dots);
    const m = new T.Matrix4(), v = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion();
    return ({ points, p }) => {
      const used = [0, 0, 0], size = Math.min(1, 6.4 / p.side);
      points.forEach(({ x, z, variant }, i) => {
        dots.setMatrixAt(i, m.compose(v.set(x, 0.03, z), q, s.setScalar(1)));
        for (const k of p.piece ? [variant] : [0, 1, 2]) if (kinds[k]) { m.compose(v.set(x, 0, z), q, s.setScalar(size)); kinds[k].forEach(b => b.setMatrixAt(used[k], m)); used[k]++; }
      });
      dots.count = points.length;
      dots.instanceMatrix.needsUpdate = true;
      kinds.forEach((list, k) => list.forEach(b => { b.count = used[k]; b.instanceMatrix.needsUpdate = true; }));
    };
  }, picture);

  const count = [0, 1, 2, 3].map(k => points.filter(q => q.variant === k).length), empty = p.piece ? count[3] : 0;
  const copies = p.piece ? points.length - empty : points.length;
  const prims = p.pack ? copies * (p.piece ? 1 : 3) : p.piece ? FACES.reduce((s, f, k) => s + f * count[k], 0) : points.length * FACES.reduce((a, b) => a + b);
  const whole = p.piece && !empty && count.slice(0, 3).every(Boolean);
  const { items, reset } = useTasks([
    { id: "one", label: tr("Cho mỗi điểm nhận đúng một mẫu, và cả ba mẫu đều xuất hiện", "Give each point exactly one sample, with all three samples in use"), now: whole },
    { id: "zones", label: tr("Dồn tháp vào trung tâm và đẩy cây ra rìa", "Gather towers in the center and push trees to the edge"), now: whole && p.rule === "zones" },
    { id: "light", label: tr("Đặt ít nhất 200 bản sao mà tổng số primitive vẫn dưới 300", "Place at least 200 copies with fewer than 300 primitives in total"), now: copies >= 200 && prims < 300 },
  ]);
  const note = !p.piece ? tr("Chưa đặt Piece Attribute nên mỗi điểm nhận cả ba mẫu chồng lên nhau: nhà, tháp và cây mọc xuyên qua nhau.", "Without a Piece Attribute every point gets all three samples at once: house, tower and tree grow through each other.")
    : empty ? tr(`${empty} điểm có @variant = 3, nhưng không mẫu nào mang số 3, nên ở đó trống. Ba mẫu thì nhân với 3.`, `${empty} points have @variant = 3, but no sample carries number 3, so nothing appears there. For three samples, multiply by 3.`)
      : p.rule === "random" && p.n < 3 ? tr(`int(rand() * ${p.n}) chỉ cho ra ${p.n === 1 ? "số 0" : "0 và 1"}, nên ${p.n === 1 ? "mới có nhà" : "không bao giờ có cây"}.`, `int(rand() * ${p.n}) only gives ${p.n === 1 ? "0, so you only get houses" : "0 and 1, so trees never show up"}.`)
        : p.pack ? tr(`Mỗi bản sao giờ là một packed primitive trỏ về mẫu gốc: ${num(prims)} thay vì hàng nghìn.`, `Each copy is now one packed primitive that points to its sample: ${num(prims)} instead of thousands.`)
          : p.rule === "zones" ? tr("@variant không cần ngẫu nhiên. Ở đây nó được tính từ khoảng cách tới tâm, và Copy to Points chỉ việc đọc.", "@variant need not be random. Here it comes from the distance to the center, and Copy to Points just reads it.")
            : tr("Điểm có @variant = 1 nhận mẫu có @variant = 1. Hai bên khớp số là đủ.", "A point with @variant = 1 gets the sample with @variant = 1. Matching numbers is all it takes.");
  return <Interactive
    title={tr("Điểm nào nhận mẫu nào", "Which point gets which sample")} note={note} tasks={items}
    state={`Piece Attribute ${p.piece ? "variant" : "-"}, ${p.rule} ${p.n}, ${points.length} points, Pack and Instance ${p.pack}`}
    about={tr("Mẫu 0 là nhà, 1 là tháp, 2 là cây. Mô phỏng khái niệm, không phải Houdini thật.", "Sample 0 is a house, 1 a tower, 2 a tree. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Khu phố có nhà, tháp và cây", "A district with houses, towers and trees")} />
    <Facts items={[[tr("Điểm đích", "Target points"), num(points.length)], ["Primitives", num(prims)], [tr("Nhà / tháp / cây", "Houses / towers / trees"), p.piece ? count.slice(0, 3).join(" / ") : tr("chồng nhau", "overlapping")]]} />
    <Controls>
      <Seg label="Copy to Points ‣ Piece Attribute" options={[["off", tr("Tắt", "Off")], ["on", "variant"]]} value={p.piece ? "on" : "off"} onChange={v => set({ piece: v === "on" })} />
      <Seg label="Copy to Points ‣ Pack and Instance" options={[["off", tr("Tắt", "Off")], ["on", tr("Bật", "On")]]} value={p.pack ? "on" : "off"} onChange={v => set({ pack: v === "on" })} />
      <Seg label={tr("@variant trên điểm", "@variant on the points")} options={[["random", tr("Ngẫu nhiên", "Random")], ["zones", tr("Theo khoảng cách tới tâm", "By distance to the center")]]} value={p.rule} onChange={rule => set({ rule })} />
      {p.rule === "random" && <Range label={tr("Nhân với", "Multiply by")} value={p.n} min={1} max={4} onChange={n => set({ n })} />}
      <Range label={tr("Điểm mỗi cạnh", "Points per side")} value={p.side} min={4} max={18} onChange={side => set({ side })} />
    </Controls>
    <div className="px-4 pb-4"><Code>{p.rule === "random" ? `i@variant = int(rand(@ptnum) * ${p.n});` : "float d = max(abs(@P.x), abs(@P.z)) / 30;\ni@variant = d < 0.36 ? 1 : d < 0.8 ? 0 : 2;"}</Code></div>
  </Interactive>;
}
