// Phần tương tác của bài "nhom": một biểu thức chọn primitive, rồi PolyExtrude chỉ tác động lên nhóm đó.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";

const RULES = {
  normal: { name: "@N.y", min: -1, max: 1, step: 0.05, start: 0, code: v => `@N.y > ${v}`, test: (f, v) => f.normal[1] > v },
  height: { name: "@P.y", min: -1, max: 1, step: 0.05, start: 0, code: v => `@P.y > ${v}`, test: (f, v) => f.center[1] > v },
  random: { name: "rand()", min: 0, max: 1, step: 0.05, start: 0.5, code: v => `rand(@primnum) < ${v}`, test: (f, v) => f.random < v },
  every: { name: "@primnum %", min: 2, max: 8, step: 1, start: 2, code: v => `@primnum % ${v} == 0`, test: (f, v) => f.number % v === 0 },
};
const START = { shape: "sphere", rule: "normal", value: 0, invert: false, distance: 0 };

/** Các mặt tứ giác của một mặt tròn xoay, kèm tâm và pháp tuyến. */
function faces(shape) {
  const [rows, cols] = shape === "sphere" ? [12, 24] : [14, 28];
  const at = (r, c) => {
    const u = (c / cols) * Math.PI * 2;
    if (shape === "sphere") { const v = (r / rows) * Math.PI; return [Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u)]; }
    const v = (r / rows) * Math.PI * 2, d = 0.85 - 0.38 * Math.cos(v);
    return [d * Math.sin(u), 0.38 * Math.sin(v), d * Math.cos(u)];
  };
  return Array.from({ length: rows * cols }, (_, number) => {
    const r = Math.floor(number / cols), c = number % cols;
    const points = [at(r, c), at(r + 1, c), at(r + 1, c + 1), at(r, c + 1)];
    const center = [0, 1, 2].map(k => points.reduce((s, p) => s + p[k], 0) / 4);
    const [a, b] = [[0, 2], [1, 3]].map(([i, j]) => points[j].map((x, k) => x - points[i][k]));
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = Math.hypot(...n);
    const noise = Math.sin(number * 12.9898 + 4.1) * 43758.5453;
    return { number, points, center, normal: n.map(x => x / size), random: noise - Math.floor(noise) };
  });
}

export default function GroupDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const rule = RULES[p.rule];
  const all = useMemo(() => faces(p.shape), [p.shape]);
  const picture = useMemo(() => ({ all, grouped: all.map(f => rule.test(f, p.value)), invert: p.invert, distance: p.distance }), [all, rule, p.value, p.invert, p.distance]);
  const size = picture.grouped.filter(Boolean).length;

  const { box, failed } = useStage({ camera: [2.2, 1.9, 3.6], fov: 34, floor: -1.05 }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    return ({ all, grouped, invert, distance }) => {
      clear(group);
      const position = [], color = [], edges = [];
      const colors = { in: [0.95, 0.62, 0.08], out: [0.42, 0.47, 0.56] };
      const quad = (q, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...q[i]); color.push(...c); } q.forEach((v, i) => edges.push(...v, ...q[(i + 1) % 4])); };
      all.forEach((f, i) => {
        const c = grouped[i] ? colors.in : colors.out;
        if (!distance || grouped[i] === invert) return quad(f.points, c);
        const top = f.points.map(v => v.map((x, k) => x + f.normal[k] * distance));
        quad(top, c);
        f.points.forEach((v, k) => quad([v, f.points[(k + 1) % 4], top[(k + 1) % 4], top[k]], c.map(x => x * 0.7)));
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
      g.computeVertexNormals();
      const lines = new T.BufferGeometry();
      lines.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
      group.add(
        new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })),
        new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x12151c })),
      );
    };
  }, picture);

  const { items, reset } = useTasks([
    { id: "up", label: tr("Chọn các mặt hướng lên với N.y lớn hơn 0.5, rồi đùn chúng ra 0.2", "Select the faces pointing up, with N.y above 0.5, and extrude them by 0.2"), now: p.rule === "normal" && p.value === 0.5 && p.distance === 0.2 && !p.invert },
    { id: "differ", label: tr("Tìm hình mà “hướng lên” và “nằm phía trên” cho hai nhóm khác nhau", "Find the shape where “pointing up” and “being on top” give different groups"), now: p.shape === "torus" && p.rule === "height" },
    { id: "except", label: tr("Đùn mọi mặt trừ nhóm, mà không sửa biểu thức", "Extrude every face except the group, without changing the expression"), now: p.invert && p.distance > 0 && size > 0 && size < all.length },
  ]);
  const note = !size ? tr("Nhóm đang rỗng. Trong Houdini, một node nhận nhóm rỗng thường không làm gì, nên hãy kiểm tra số phần tử trước.", "The group is empty. In Houdini a node given an empty group usually does nothing, so check the count first.")
    : p.invert ? tr("Dấu ^ loại nhóm ra: bắt đầu từ mọi mặt (*), rồi bỏ các mặt màu vàng. Biểu thức tạo nhóm vẫn giữ nguyên.", "The ^ sign takes the group out: start with every face (*), then drop the yellow ones. The expression itself stays the same.")
      : p.rule === "random" ? tr("rand(@primnum) cho mỗi mặt một số cố định từ 0 tới 1, nên kéo ngưỡng thì nhóm lớn dần chứ không nhảy lung tung.", "rand(@primnum) gives each face a fixed number from 0 to 1, so moving the threshold grows the group instead of reshuffling it.")
        : p.rule === "every" ? tr("Chọn theo số thứ tự. Nhanh, nhưng nếu hình đổi số mặt thì nhóm cũng đổi theo.", "Selecting by number. Quick, but if the shape gets a different number of faces, the group changes too.")
          : p.shape === "sphere" ? tr("Trên quả cầu, mặt nằm trên cao cũng là mặt hướng lên, nên @N.y và @P.y cho kết quả gần như nhau. Thử đổi hình.", "On a sphere, faces high up also point up, so @N.y and @P.y give nearly the same result. Try the other shape.")
            : p.rule === "normal" ? tr("@N.y đo hướng của mặt: nửa trên của ống được chọn cả ở phía trong lẫn phía ngoài.", "@N.y measures which way a face points: the top half of the tube is selected, inside and outside.")
              : tr("@P.y đo vị trí của mặt, không quan tâm nó quay về đâu.", "@P.y measures where a face is, whatever way it points.");
  const name = tr("chon", "picked");
  const line = "overflow-x-auto whitespace-pre rounded-hub border border-hub-line bg-hub-sunken px-3 py-2 font-mono text-[13px]";

  return <Interactive
    title={tr("Chọn nhóm bằng biểu thức", "Selecting a group with an expression")} note={note} tasks={items}
    state={`${p.shape}, ${rule.code(p.value)}, Group ${p.invert ? "* ^chon" : "chon"}, Distance ${p.distance}`}
    about={tr("Màu vàng là mặt trong nhóm. Mô phỏng khái niệm, không phải Houdini thật.", "Yellow faces are in the group. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="relative bg-[#12151c]">
      <div ref={box} role="img" aria-label={tr(`${size} trên ${all.length} mặt trong nhóm`, `${size} of ${all.length} faces in the group`)} className="h-[300px] w-full cursor-grab overflow-hidden sm:h-[380px]" />
      <CannotDraw show={failed} />
    </div>
    <Facts items={[[tr("Trong nhóm", "In the group"), num(size)], [tr("Tất cả", "All faces"), num(all.length)], [tr("Bị đùn", "Extruded"), num(p.distance ? (p.invert ? all.length - size : size) : 0)]]} />
    <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
      <div className="space-y-3">
        <div><div className="text-sm font-semibold">Group Expression ‣ VEXpression</div><div className={`mt-1 ${line}`}>{rule.code(p.value)}</div></div>
        <Seg label={tr("Điều kiện", "Condition")} options={Object.entries(RULES).map(([k, r]) => [k, r.name])} value={p.rule} onChange={k => set({ rule: k, value: RULES[k].start })} />
        <Range label={tr("Ngưỡng", "Threshold")} value={p.value} min={rule.min} max={rule.max} step={rule.step} onChange={value => set({ value })} />
      </div>
      <div className="space-y-3">
        <div><div className="text-sm font-semibold">PolyExtrude ‣ Group</div><div className={`mt-1 ${line}`}>{p.invert ? `* ^${name}` : name}</div></div>
        <Seg label={tr("Tác động lên", "Applies to")} options={[["0", tr("Nhóm", "The group")], ["1", tr("Mọi mặt trừ nhóm", "All but the group")]]} value={p.invert ? "1" : "0"} onChange={v => set({ invert: v === "1" })} />
        <Range label="Distance" hint="PolyExtrude" value={p.distance} min={0} max={0.5} step={0.05} onChange={distance => set({ distance })} />
      </div>
      <Seg label={tr("Hình", "Shape")} options={[["sphere", "Sphere"], ["torus", "Torus"]]} value={p.shape} onChange={shape => set({ shape })} />
    </div>
  </Interactive>;
}
