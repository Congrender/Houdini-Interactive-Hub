// Phần tương tác của bài "thuoc-tinh": node trên ghi thuộc tính, node dưới đọc.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Interactive, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { Code, Controls, View3D, random } from "./demo.jsx";

const N = 9, START = { cd: "none", size: "none", n: "off", level: "point" };
const POINTS = Array.from({ length: N * N }, (_, i) => { const x = (i % N - 4) * 0.42, z = (Math.floor(i / N) - 4) * 0.42; return [x, 0.38 * Math.sin(x * 1.9) * Math.cos(z * 1.6), z]; });
const fit = (v, a, b, c, d) => c + (d - c) * Math.max(0, Math.min(1, (v - a) / (b - a)));
const CODE = {
  cd: { none: "", height: "@Cd = set(fit(@P.y, -0.4, 0.4, 0, 1), 0.3, fit(@P.y, -0.4, 0.4, 1, 0));", random: "@Cd = set(rand(@ptnum), rand(@ptnum + 7), rand(@ptnum + 13));" },
  size: { none: "", height: "f@pscale = fit(@P.y, -0.4, 0.4, 0.3, 1.5);", center: "f@pscale = fit(length(@P), 0, 2, 1.5, 0.3);" },
  n: { off: "", out: "@N = normalize(@P);" },
};
/** Tính thuộc tính của mỗi điểm. Không ghi thì thuộc tính không tồn tại. */
const write = p => POINTS.map((P, i) => {
  const h = fit(P[1], -0.4, 0.4, 0, 1), d = Math.hypot(...P);
  return { P, Cd: { none: null, height: [h, 0.3, 1 - h], random: [random(i, 1), random(i, 2), random(i, 3)] }[p.cd], pscale: { none: null, height: fit(P[1], -0.4, 0.4, 0.3, 1.5), center: fit(d, 0, 2, 1.5, 0.3) }[p.size], N: p.n === "out" ? P.map(x => x / (d || 1)) : null };
});

export default function AttributesDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const data = useMemo(() => write(p), [p]);
  const picture = useMemo(() => ({ data, level: p.level }), [data, p.level]);

  const { box, failed } = useStage({ camera: [3, 3, 4.6], target: [0, 0, 0], fov: 36, floor: -0.75 }, ({ T, scene }) => {
    const surface = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }));
    const cones = new T.InstancedMesh(new T.ConeGeometry(0.075, 0.26, 14).translate(0, 0.13, 0), new T.MeshStandardMaterial({ roughness: 0.5 }), N * N);
    scene.add(surface, cones);
    const m = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0), c = new T.Color();
    const GREY = [0.62, 0.64, 0.68];
    return ({ data, level }) => {
      const position = [], color = [];
      for (let r = 0; r < N - 1; r++) for (let k = 0; k < N - 1; k++) {
        const ring = [r * N + k, (r + 1) * N + k, (r + 1) * N + k + 1, r * N + k + 1], cd = i => data[i].Cd ?? GREY;
        const mean = [0, 1, 2].map(a => ring.reduce((x, i) => x + cd(i)[a], 0) / 4);
        for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...data[ring[i]].P); c.setRGB(...(level === "prim" ? mean : cd(ring[i])), T.SRGBColorSpace); color.push(c.r, c.g, c.b); }
      }
      surface.geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      surface.geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
      surface.geometry.computeVertexNormals();
      data.forEach((d, i) => {
        q.setFromUnitVectors(up, d.N ? v.set(...d.N).normalize() : up);
        cones.setMatrixAt(i, m.compose(v.set(...d.P), q, s.setScalar(d.pscale ?? 1)));
        cones.setColorAt(i, c.setRGB(...(level === "prim" ? GREY : d.Cd ?? GREY), T.SRGBColorSpace));
      });
      cones.instanceMatrix.needsUpdate = cones.instanceColor.needsUpdate = true;
    };
  }, picture);

  const { items, reset } = useTasks([
    { id: "both", label: tr("Cho nón ở chỗ cao vừa to hơn vừa khác màu", "Make cones on high ground both bigger and a different color"), now: p.cd === "height" && p.size === "height" },
    { id: "flat", label: tr("Tô mỗi mặt một màu phẳng, không chuyển màu trong lòng mặt", "Give every face one flat color with no blend inside it"), now: p.level === "prim" && p.cd !== "none" },
    { id: "turn", label: tr("Cho nón chĩa ra xa tâm mà không đụng tới node Copy to Points", "Point the cones away from the center without touching Copy to Points"), now: p.n === "out" },
  ]);
  const note = p.level === "prim" && p.cd !== "none" ? tr("Sau Attribute Promote, @Cd nằm trên mặt: mỗi mặt một màu trung bình. Nón trở lại màu xám, vì trên điểm không còn @Cd để đọc.", "After Attribute Promote, @Cd lives on faces: one average color each. The cones turn grey again, because there is no @Cd left on the points to read.")
    : p.n === "out" ? tr("Copy to Points thấy điểm có @N thì xoay bản sao theo. Bạn không chỉnh gì ở node đó, chỉ ghi thêm một thuộc tính.", "Copy to Points finds @N on the points and turns the copies to match. You changed nothing on that node, you only wrote one more attribute.")
      : p.size !== "none" ? tr("@pscale là tên Houdini hiểu sẵn: Copy to Points đọc nó làm kích thước. Đặt tên khác thì không có gì xảy ra.", "@pscale is a name Houdini knows: Copy to Points reads it as size. Use another name and nothing happens.")
        : p.cd !== "none" ? tr("@Cd nằm trên điểm nên màu chuyển mềm giữa các điểm, và nón lấy luôn màu của điểm dưới chân.", "@Cd lives on points, so color blends between them, and each cone takes the color of its point.")
          : tr("Điểm mới chỉ có @P. Không có @Cd thì hình xám, không có @pscale thì nón bằng nhau.", "The points only have @P so far. Without @Cd everything is grey; without @pscale all cones are equal.");
  const code = [CODE.cd[p.cd], CODE.size[p.size], CODE.n[p.n]].filter(Boolean).join("\n") || tr("// chưa ghi thuộc tính nào", "// no attributes written yet");
  const cell = v => (v == null ? "" : Array.isArray(v) ? v.map(x => x.toFixed(1)).join(" ") : v.toFixed(2));
  const cols = [["P", 1], ["Cd", p.cd !== "none" && p.level === "point"], ["pscale", p.size !== "none"], ["N", p.n !== "off"]].filter(c => c[1]).map(c => c[0]);
  const off = tr("Không ghi", "Not written");

  return <Interactive
    title={tr("Ghi thuộc tính, node dưới đọc", "Write attributes, let nodes below read them")} note={note} tasks={items}
    state={`Cd ${p.cd}, pscale ${p.size}, N ${p.n}, ${p.level}`}
    about={tr("Mô phỏng khái niệm, không phải Houdini thật. Bảng chỉ hiện bốn trong 81 điểm.", "A concept simulation, not real Houdini. The table shows four of the 81 points.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Mặt lưới có nón ở mỗi điểm", "Grid with a cone on every point")} />
    <Controls>
      <Seg label="@Cd" options={[["none", off], ["height", tr("Theo độ cao", "By height")], ["random", tr("Ngẫu nhiên", "Random")]]} value={p.cd} onChange={cd => set({ cd })} />
      <Seg label="@pscale" options={[["none", off], ["height", tr("Theo độ cao", "By height")], ["center", tr("To ở giữa", "Big in the middle")]]} value={p.size} onChange={size => set({ size })} />
      <Seg label="@N" options={[["off", off], ["out", tr("Hướng ra xa tâm", "Away from the center")]]} value={p.n} onChange={n => set({ n })} />
      <Seg label={tr("Attribute Promote cho @Cd ‣ New Class", "Attribute Promote on @Cd ‣ New Class")} options={[["point", tr("Để ở Point", "Stay on Point")], ["prim", "Primitive"]]} value={p.level} onChange={level => set({ level })} />
    </Controls>
    <div className="space-y-3 px-4 pb-4">
      <Code>{code}</Code>
      <div className="overflow-x-auto rounded-hub border border-hub-line">
        <table className="w-full whitespace-nowrap font-mono text-[12px]"><caption className="sr-only">Geometry Spreadsheet, Points</caption>
          <thead className="bg-hub-sunken"><tr><th className="px-2 py-1 text-left">ptnum</th>{cols.map(c => <th key={c} className="px-2 py-1 text-left">{c}</th>)}</tr></thead>
          <tbody>{[0, 20, 40, 60].map(i => <tr key={i} className="border-t border-hub-line"><td className="px-2 py-1">{i}</td>{cols.map(c => <td key={c} className="px-2 py-1">{cell(data[i][c])}</td>)}</tr>)}</tbody></table>
      </div>
    </div>
  </Interactive>;
}
