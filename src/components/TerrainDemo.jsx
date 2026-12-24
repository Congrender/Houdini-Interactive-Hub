// Phần tương tác của bài "dia-hinh": nhiễu, xói mòn, mask theo độ dốc rồi rải cây.
import { useDeferredValue, useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { SIZE, terrain } from "../lib/terrain-sim.js";
import { Controls, View3D, random } from "./demo.jsx";

const START = { spacing: 20, amplitude: 300, element: 1000, frames: 0, angle: 90, trees: 0 }, SCALE = 4.4 / SIZE, MAX = 4000;

export default function TerrainDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const late = useDeferredValue(p);
  const land = useMemo(() => terrain(late), [late.spacing, late.amplitude, late.element, late.frames]);
  const forest = useMemo(() => {
    const { n, slope, h } = land, out = [];
    for (let i = 0; i < late.trees; i++) {
      const x = Math.floor(random(i, 1) * n), z = Math.floor(random(i, 2) * n), k = z * n + x;
      if (slope[k] <= late.angle) out.push([x, z, h[k]]);
    }
    return out;
  }, [land, late.angle, late.trees]);
  const picture = useMemo(() => ({ land, forest, angle: late.angle }), [land, forest, late.angle]);

  const { box, failed } = useStage({ camera: [3.2, 2.9, 4.6], target: [0, 0.2, 0], fov: 38, floor: null }, ({ T, scene }) => {
    const ground = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    const trees = new T.InstancedMesh(new T.ConeGeometry(0.014, 0.06, 5).translate(0, 0.03, 0), new T.MeshStandardMaterial({ color: 0x1f6b3a, roughness: 1 }), MAX);
    trees.frustumCulled = false;
    scene.add(ground, trees);
    const m = new T.Matrix4();
    let shown = 0;
    return ({ land: { n, h, slope, cut }, forest, angle }) => {
      const at = (x, z) => [(x / (n - 1) - 0.5) * 4.4, h[z * n + x] * SCALE, (z / (n - 1) - 0.5) * 4.4];
      const position = new Float32Array(n * n * 3), color = new Float32Array(n * n * 3);
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
        const k = z * n + x, worn = Math.max(-1, Math.min(1, cut[k] / 25));
        position.set(at(x, z), k * 3);
        const rock = [0.3 - worn * 0.08, 0.27 - worn * 0.08, 0.24 - worn * 0.07];
        color.set(angle < 90 && slope[k] <= angle ? [0.2, 0.38, 0.13] : rock, k * 3);
      }
      const g = ground.geometry;
      if (shown !== n) {
        shown = n;
        const index = [];
        for (let z = 0; z < n - 1; z++) for (let x = 0; x < n - 1; x++) { const a = z * n + x; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
        g.setIndex(index);
      }
      g.setAttribute("position", new T.BufferAttribute(position, 3));
      g.setAttribute("color", new T.BufferAttribute(color, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      trees.count = forest.length;
      forest.forEach(([x, z], i) => trees.setMatrixAt(i, m.makeTranslation(...at(x, z))));
      trees.instanceMatrix.needsUpdate = true;
    };
  }, picture);

  const { n, slope } = land, gentle = slope.reduce((s, v) => s + (v <= p.angle), 0) / slope.length;
  const steep = Math.max(0, ...forest.map(([x, z]) => slope[z * n + x]));
  const { items, reset } = useTasks([
    { id: "erode", label: tr("Cho nước bào núi tới khi thấy rõ khe rãnh (ít nhất 40 khung hình)", "Let water carve the mountains until gullies show (at least 40 frames)"), now: p.frames >= 40 },
    { id: "trees", label: tr("Rải cây mà không cây nào mọc trên sườn dốc quá 25°", "Scatter trees with none on slopes steeper than 25°"), now: p.trees > 100 && forest.length > 100 && steep <= 25 },
    { id: "fine", label: tr("Giảm Grid Spacing một nửa và đọc xem số ô tăng mấy lần", "Halve Grid Spacing and read how many times more cells you get"), now: p.spacing === 10 },
  ]);
  const note = p.spacing === 10 && p.frames ? tr("Lưới mịn hơn cho rãnh nhỏ và nhiều hơn, chứ không phải cùng dáng núi nét hơn. Hãy chốt Grid Spacing trước khi tinh chỉnh xói mòn.", "A finer grid gives smaller and more numerous gullies, not the same mountain in higher detail. Settle Grid Spacing before you fine-tune erosion.")
    : p.trees && steep > 45 ? tr("Cây đang mọc cả trên vách đá. Hạ Max Slope Angle để mask chỉ còn vùng thoải.", "Trees grow on cliffs. Lower Max Slope Angle so the mask keeps only gentle ground.")
      : p.angle < 90 ? tr(`Mask (màu xanh) phủ ${Math.round(gentle * 100)}% địa hình. Các node sau chỉ tác động trong vùng này.`, `The mask (green) covers ${Math.round(gentle * 100)}% of the terrain. Later nodes act only inside it.`)
        : p.frames ? tr("Nước chảy theo chỗ dốc nhất, bào ở sườn và bồi ở chỗ phẳng. Chỗ sẫm bị bào, chỗ sáng được bồi.", "Water follows the steepest way, carving slopes and filling flats. Dark areas were carved, light ones filled.")
          : p.element >= 1500 ? tr("Element Size lớn cho vài khối núi to. Nhỏ lại thì thành nhiều đồi lặt vặt.", "A large Element Size gives a few big mountains. A smaller one gives many little hills.")
            : tr("Đây mới là nhiễu: đỉnh nào cũng na ná nhau. Xói mòn sẽ làm nó giống núi thật.", "This is only noise: every peak looks alike. Erosion is what makes it look like real mountains.");
  return <Interactive
    title={tr("Từ nhiễu tới núi", "From noise to mountains")} note={note} tasks={items}
    state={`Grid Spacing ${p.spacing}, Amplitude ${p.amplitude}, Element Size ${p.element}, Freeze at Frame ${p.frames}, Max Slope Angle ${p.angle}, points ${p.trees}`}
    about={tr("Mô phỏng xói mòn rút gọn trong trình duyệt, không phải HeightField Erode thật.", "A simplified erosion simulation in your browser, not the real HeightField Erode.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} tall label={tr(`Địa hình ${n} × ${n} ô`, `Terrain of ${n} × ${n} cells`)} />
    <Facts items={[[tr("Số ô", "Cells"), num(n * n)], [tr("Vùng trong mask", "Inside the mask"), `${Math.round(gentle * 100)}%`], [tr("Cây", "Trees"), num(forest.length)]]} />
    <Controls>
      <Range label="Amplitude" hint="HeightField Noise" value={p.amplitude} min={50} max={600} step={50} unit=" m" onChange={amplitude => set({ amplitude })} />
      <Range label="Element Size" hint="HeightField Noise" value={p.element} min={300} max={2000} step={100} unit=" m" onChange={element => set({ element })} />
      <Range label="Freeze at Frame" hint="HeightField Erode" value={p.frames} min={0} max={60} step={5} onChange={frames => set({ frames })} />
      <Range label="Max Slope Angle" hint="Mask by Feature" value={p.angle} min={5} max={90} step={5} unit="°" onChange={angle => set({ angle })} />
      <Range label="Total Point Count" hint="HeightField Scatter" value={p.trees} min={0} max={MAX} step={200} onChange={trees => set({ trees })} />
      <Seg label="Grid Spacing (HeightField)" options={[["40", "40 m"], ["20", "20 m"], ["10", "10 m"]]} value={String(p.spacing)} onChange={v => set({ spacing: +v })} />
    </Controls>
  </Interactive>;
}
