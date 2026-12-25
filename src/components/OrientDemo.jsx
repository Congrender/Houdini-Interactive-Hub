// Phần tương tác thứ hai của bài "thuoc-tinh": @N chỉ hướng mũi, @up giữ cho đứng thẳng, @orient quyết định hết.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { Code, Controls, View3D } from "./demo.jsx";

const COUNT = 14, START = { n: "off", up: "off", orient: "off", roll: 0 };
const PATH = Array.from({ length: COUNT }, (_, i) => {
  const at = t => [2 * Math.cos(t), 0.9 + 0.55 * Math.sin(t * 2), 1.5 * Math.sin(t)], t = (i / COUNT) * Math.PI * 2, a = at(t - 0.01), b = at(t + 0.01), d = b.map((x, k) => x - a[k]), l = Math.hypot(...d);
  return { P: at(t), N: d.map(x => x / l) };
});

export default function OrientDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const { box, failed } = useStage({ camera: [1.7, 2.9, 4.6], target: [0, 0.75, 0], fov: 36, floor: -0.35 }, ({ T, scene }) => {
    // Máy bay: mũi theo +Z, vây đuôi theo +Y, cánh trái và phải khác màu để thấy lúc bị lật.
    const part = (geometry, color) => { const m = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.6, side: T.DoubleSide }), COUNT); m.frustumCulled = false; return m; };
    const wing = side => new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0, 0, 0.12, side * 0.34, 0, -0.12, 0, 0, -0.1], 3));
    const wings = [wing(-1), wing(1)];
    wings.forEach(g => g.computeVertexNormals());
    const parts = [part(new T.ConeGeometry(0.07, 0.5, 14).rotateX(Math.PI / 2), 0xe8ecf4), part(wings[0], 0xff5a36), part(wings[1], 0x3fa7ff), part(new T.BoxGeometry(0.025, 0.2, 0.13).translate(0, 0.13, -0.18), 0xffd23f)];
    const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(PATH.map(q => new T.Vector3(...q.P))), new T.LineBasicMaterial({ color: 0x50607a }));
    scene.add(line, ...parts);
    const m = new T.Matrix4(), q = new T.Quaternion(), spin = new T.Quaternion(), z = new T.Vector3(0, 0, 1), one = new T.Vector3(1.5, 1.5, 1.5), n = new T.Vector3(), up = new T.Vector3(), x = new T.Vector3(), v = new T.Vector3();
    return p => {
      PATH.forEach(({ P, N }, i) => {
        q.identity();
        n.set(...N);
        const aim = () => { x.crossVectors(up.set(0, 1, 0), n).normalize(); up.crossVectors(n, x); q.setFromRotationMatrix(m.makeBasis(x, up, n)); };
        if (p.orient === "off" && p.n === "on") { if (p.up === "on") aim(); else q.setFromUnitVectors(z, n); }
        if (p.orient === "roll") { aim(); q.multiply(spin.setFromAxisAngle(z, (p.roll * Math.PI) / 180)); }
        m.compose(v.set(...P), q, one);
        parts.forEach(b => b.setMatrixAt(i, m));
      });
      parts.forEach(b => { b.instanceMatrix.needsUpdate = true; });
    };
  }, p);

  const { items, reset } = useTasks([
    { id: "aim", label: tr("Cho mọi máy bay chĩa mũi theo đường bay", "Point every plane along the path"), now: p.orient === "roll" || (p.orient === "off" && p.n === "on") },
    { id: "up", label: tr("Giữ cho không chiếc nào bị lật hay nghiêng lung tung", "Keep every plane upright, with no random roll"), now: p.orient === "off" && p.n === "on" && p.up === "on" },
    { id: "bank", label: tr("Cho cả đàn nghiêng cánh ít nhất 30° mà mũi vẫn theo đường bay", "Bank the whole flock by at least 30° while still following the path"), now: p.orient === "roll" && Math.abs(p.roll) >= 30 },
  ]);
  const note = p.orient === "same" ? tr("@orient thắng @N và @up. Mọi điểm có cùng một quaternion nên cả đàn quay về một hướng, dù bạn có ghi @N.", "@orient beats @N and @up. Every point holds the same quaternion, so the flock faces one way even if you write @N.")
    : p.orient === "roll" ? tr("@orient chứa trọn cả hướng mũi lẫn độ nghiêng. Lúc này đổi @N hay @up bên ngoài không còn tác dụng.", "@orient holds both the heading and the roll. Changing @N or @up afterwards has no effect anymore.")
      : p.n === "off" ? p.up === "on" ? tr("Chỉ có @up thì Copy to Points chưa biết phải chĩa mũi đi đâu.", "With @up alone, Copy to Points does not know where to point the nose.") : tr("Điểm không có @N lẫn @orient, nên mọi bản sao giữ nguyên hướng gốc: mũi theo trục +Z.", "The points have neither @N nor @orient, so every copy keeps its original heading: nose along +Z.")
        : p.up === "off" ? tr("Mũi đã đúng hướng, nhưng nhiều chiếc nghiêng lệch, vây vàng không còn thẳng đứng. @N chỉ cho biết một hướng, còn xoay quanh hướng đó thế nào thì chưa ai quyết định.", "The noses are right, but many planes are rolled and their yellow fins no longer point up. @N gives one direction only; nothing decides the rotation around it.")
          : tr("@N chỉ hướng mũi (+Z), @up chỉ hướng lưng (+Y). Hai hướng là đủ để cố định một vật.", "@N gives the nose (+Z), @up gives the back (+Y). Two directions are enough to pin an object down.");
  const code = useMemo(() => [
    p.n === "on" && tr("v@N = normalize(point(0, 'P', (@ptnum + 1) % @numpt) - @P);", "v@N = normalize(point(0, 'P', (@ptnum + 1) % @numpt) - @P);"),
    p.up === "on" && "v@up = {0, 1, 0};",
    p.orient === "same" && "p@orient = {0, 0, 0, 1};",
    p.orient === "roll" && `matrix3 m = maketransform(v@N, v@up);\np@orient = qmultiply(quaternion(m),\n    quaternion(radians(${p.roll}), {0, 0, 1}));`,
  ].filter(Boolean).join("\n") || tr("// chưa ghi thuộc tính hướng nào", "// no direction written yet"), [p]); // eslint-disable-line
  const off = tr("Không ghi", "Not written");
  return <Interactive
    title={tr("Bản sao quay về đâu", "Which way copies face")} note={note} tasks={items}
    state={`N ${p.n}, up ${p.up}, orient ${p.orient}, roll ${p.roll}`}
    about={tr("Cánh đỏ là trái, cánh xanh là phải, vây vàng ở trên lưng. Mô phỏng khái niệm, không phải Houdini thật.", "Red wing is left, blue is right, the yellow fin is on the back. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Đàn máy bay trên một đường lượn", "A flock of planes on a curved path")} />
    <Controls>
      <Seg label="@N" options={[["off", off], ["on", tr("Theo đường bay", "Along the path")]]} value={p.n} onChange={n => set({ n })} />
      <Seg label="@up" options={[["off", off], ["on", "{0, 1, 0}"]]} value={p.up} onChange={up => set({ up })} />
      <Seg label="@orient" options={[["off", off], ["same", "{0, 0, 0, 1}"], ["roll", tr("Từ @N, @up + nghiêng", "From @N, @up + roll")]]} value={p.orient} onChange={orient => set({ orient, ...(orient === "roll" && { n: "on", up: "on" }) })} />
      {p.orient === "roll" && <Range label={tr("Độ nghiêng quanh mũi", "Roll around the nose")} value={p.roll} min={-90} max={90} step={5} unit="°" onChange={roll => set({ roll })} />}
    </Controls>
    <div className="px-4 pb-4"><Code>{code}</Code></div>
  </Interactive>;
}
