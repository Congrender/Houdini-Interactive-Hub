// Phần tương tác của bài "thanh-phan-hinh-hoc": point dùng chung, vertex riêng cho từng mặt.
import { useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";
import { Controls, View3D } from "./demo.jsx";

const START = { rows: 3, unique: false, show: "points", lift: 0 };
const COLOR = { points: 0x5aa9e6, vertices: 0xffb84d, primitives: 0x7ee08f };

function badge(T, text, color) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = c.height = 64;
  g.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();
  g.fillStyle = "#10131a"; g.font = `bold ${text.length > 2 ? 27 : 34}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 32, 35);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false }));
  s.scale.setScalar(0.21);
  return s;
}

export default function ComponentsDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const cells = (p.rows - 1) ** 2, points = p.unique ? cells * 4 : p.rows ** 2;

  const { box, failed } = useStage({ camera: [2.1, 3, 3.7], target: [0, 0.2, 0], fov: 36, floor: -0.6 }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    return ({ rows, unique, show, lift }) => {
      group.traverse(o => o.material?.map?.dispose());
      clear(group);
      const n = rows - 1, middle = Math.floor(n / 2), size = 2.4 / n;
      const at = (r, c) => [(c - n / 2) * size, 0, (r - n / 2) * size];
      const position = [], edges = [], labels = [];
      let moved = false;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const corners = [[r, c], [r + 1, c], [r + 1, c + 1], [r, c + 1]], number = r * n + c;
        const q = corners.map(([a, b], k) => {
          const v = at(a, b), chosen = a === middle && b === middle && (!unique || !moved);
          if (a === middle && b === middle && unique && !moved) moved = true;
          if (chosen) v[1] += lift;
          if (show === "points" && (unique || (k === 0) || (k === 1 && r === n - 1) || (k === 3 && c === n - 1) || (k === 2 && r === n - 1 && c === n - 1))) labels.push([v, unique ? number * 4 + k : a * rows + b, k]);
          return v;
        });
        const center = [0, 1, 2].map(k => q.reduce((s, v) => s + v[k], 0) / 4);
        const near = f => v => v.map((x, k) => x + (center[k] - x) * f);
        // Point tách riêng nằm đè lên nhau, nên kéo nhẹ mỗi mặt vào trong cho dễ nhìn.
        const face = unique ? q.map(near(0.05)) : q;
        for (const i of [0, 1, 2, 0, 2, 3]) position.push(...face[i]);
        face.forEach((v, k) => edges.push(...v, ...face[(k + 1) % 4]));
        if (show === "vertices") q.map(near(0.24)).forEach((v, k) => labels.push([v, k]));
        if (show === "primitives") labels.push([center, number]);
        if (show === "points" && unique) labels.slice(-4).forEach((l, k) => { l[0] = near(0.12)(q[k]); });
      }
      const g = new T.BufferGeometry(), l = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.computeVertexNormals();
      l.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
      group.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x66738a, roughness: 0.8, side: T.DoubleSide, flatShading: true })), new T.LineSegments(l, new T.LineBasicMaterial({ color: 0xdfe6f2 })));
      for (const [v, text] of labels) { const s = badge(T, String(text), COLOR[show]); s.position.set(v[0], v[1] + 0.03, v[2]); if (rows > 4) s.scale.setScalar(0.15); group.add(s); }
    };
  }, p);

  const { items, reset } = useTasks([
    { id: "crack", label: tr("Nâng một point mà chỉ một mặt đi theo", "Lift one point so that only one face follows"), now: p.unique && p.lift >= 0.3 },
    { id: "sixteen", label: tr("Dựng lưới có đúng 16 primitive", "Build a grid with exactly 16 primitives"), now: cells === 16 },
    { id: "same", label: tr("Tìm trường hợp số point bằng số vertex, rồi xem số thứ tự của vertex", "Find the case where points and vertices are equal in number, then look at the vertex numbers"), now: p.unique && p.show === "vertices" },
  ]);
  const note = p.unique && p.lift ? tr("Mỗi mặt có point riêng nên hình bị hở. Đó cũng là lý do một mô hình trông liền mà kéo ra lại rách: dùng Fuse để gộp point trùng nhau.", "Each face has its own points, so the surface tears. That is why a model can look closed yet split when moved: use Fuse to merge the overlapping points.")
    : p.unique ? tr("Sau Unique Points, số point bằng số vertex: không mặt nào dùng chung point với mặt khác nữa.", "After Unique Points there are as many points as vertices: no face shares a point with another.")
      : p.lift ? tr("Bốn mặt quanh đó cùng đi theo, vì chúng có bốn vertex khác nhau nhưng trỏ tới cùng một point.", "The four faces around it all follow, because they have four different vertices that refer to one point.")
        : p.show === "vertices" ? tr("Vertex đánh số lại từ 0 trong mỗi mặt. Ở chỗ bốn mặt gặp nhau có bốn vertex, nhưng chỉ một point.", "Vertex numbers start at 0 in every face. Where four faces meet there are four vertices but only one point.")
          : p.show === "primitives" ? tr("Mỗi ô là một primitive. Nó không giữ vị trí, chỉ giữ danh sách vertex.", "Each cell is a primitive. It holds no positions, only a list of vertices.")
            : tr("Point giữ vị trí. Xem tiếp Vertices để thấy các mặt dùng chung point thế nào.", "Points hold positions. Look at Vertices next to see how faces share them.");
  return <Interactive
    title={tr("Point, vertex và primitive", "Points, vertices and primitives")} note={note} tasks={items}
    state={`Grid ${p.rows}x${p.rows}, Unique Points ${p.unique}, ${p.show}, ${p.lift}`}
    about={tr("Kéo chuột trên hình để xoay. Mô phỏng khái niệm, không phải Houdini thật.", "Drag the picture to turn it. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr(`Lưới ${cells} mặt`, `Grid of ${cells} faces`)} />
    <Facts items={[["Points", num(points)], ["Vertices", num(cells * 4)], ["Primitives", num(cells)]]} />
    <Controls>
      <Seg label={tr("Hiện số thứ tự của", "Show numbers of")} options={[["points", "Points"], ["vertices", "Vertices"], ["primitives", "Primitives"]]} value={p.show} onChange={show => set({ show })} />
      <Seg label="Facet ‣ Unique Points" options={[["0", tr("Tắt", "Off")], ["1", tr("Bật", "On")]]} value={p.unique ? "1" : "0"} onChange={v => set({ unique: v === "1" })} />
      <Range label={tr("Nâng một point ở giữa", "Lift one middle point")} value={p.lift} min={0} max={0.8} step={0.1} onChange={lift => set({ lift })} />
      <Range label="Rows, Columns" hint="Grid" value={p.rows} min={3} max={6} onChange={rows => set({ rows })} />
    </Controls>
  </Interactive>;
}
