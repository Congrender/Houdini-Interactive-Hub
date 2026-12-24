// Phần tương tác của bài "thanh-pho-copy": Scatter tạo điểm đích, thuộc tính trên điểm điều khiển bản sao.
import { useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";

const SIDE = 6; // cạnh khu phố trong mô phỏng; một đơn vị ứng với 10 m
const START = { count: 150, seed: 0, relax: 0, min: 0.6, max: 1.6, center: 0, show: "copies" };
const random = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };

/** Rải điểm rồi đẩy các điểm gần nhau ra xa, như Relax Iterations của Scatter. */
function scatter(count, seed, relax) {
  const points = Array.from({ length: count }, (_, i) => [(random(i, seed + 1) - 0.5) * SIDE, (random(i, seed + 41) - 0.5) * SIDE]);
  const reach = SIDE / Math.sqrt(count);
  const clamp = v => Math.max(-SIDE / 2, Math.min(SIDE / 2, v));
  for (let step = 0; step < relax; step++) {
    const cells = new Map();
    const cell = v => Math.floor((v + SIDE / 2) / reach);
    points.forEach((p, i) => { const k = `${cell(p[0])},${cell(p[1])}`; cells.set(k, [...(cells.get(k) ?? []), i]); });
    const moves = points.map(([x, z], i) => {
      let mx = 0, mz = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(`${cell(x) + a},${cell(z) + b}`) ?? []) {
        if (j === i) continue;
        const dx = x - points[j][0], dz = z - points[j][1], d = Math.hypot(dx, dz) || 1e-4;
        if (d < reach) { const push = (reach - d) / d * 0.25; mx += dx * push; mz += dz * push; }
      }
      return [mx, mz];
    });
    points.forEach((p, i) => { p[0] = clamp(p[0] + moves[i][0]); p[1] = clamp(p[1] + moves[i][1]); });
  }
  return points;
}

export default function CityDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));

  const { box, failed } = useStage({ camera: [5.2, 5.6, 7.4], target: [0, 0.3, 0], fov: 38 }, ({ T, scene }) => {
    const MAX = 2000;
    const ground = new T.Mesh(new T.PlaneGeometry(SIDE + 0.4, SIDE + 0.4), new T.MeshStandardMaterial({ color: 0x232a37, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.002;
    scene.add(ground);
    // Ba mẫu nhà, chân đế ở y = 0.
    const shapes = [[1, 1, 1], [0.8, 1.35, 0.8], [1.25, 0.75, 0.75]].map(s => new T.BoxGeometry(...s).translate(0, s[1] / 2, 0));
    const houses = shapes.map((g, i) => {
      const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: [0x6d9bd6, 0xe0b36a, 0x9fb3ad][i], roughness: 0.65 }), MAX);
      m.frustumCulled = false;
      return m;
    });
    const dots = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshBasicMaterial({ color: 0xff7a45 }), MAX);
    dots.frustumCulled = false;
    scene.add(dots, ...houses);
    const m = new T.Matrix4(), v = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion();
    return p => {
      const used = [0, 0, 0];
      scatter(p.count, p.seed, p.relax).forEach(([x, z], i) => {
        v.set(x, 0.02, z);
        dots.setMatrixAt(i, m.compose(v, q, s.setScalar(1)));
        const pscale = p.min + (Math.max(p.max, p.min) - p.min) * random(i, 7);
        const far = Math.min(1, Math.hypot(x, z) / (SIDE / 2));
        const height = (1 - p.center) * (1 + 5 * random(i, 13)) + p.center * (6 - 5 * far);
        const kind = Math.floor(random(i, 23) * 3), size = 0.11 * pscale;
        houses[kind].setMatrixAt(used[kind]++, m.compose(v, q, s.set(size, size * height, size)));
      });
      dots.count = p.count;
      dots.instanceMatrix.needsUpdate = true;
      houses.forEach((h, k) => { h.count = p.show === "copies" ? used[k] : 0; h.instanceMatrix.needsUpdate = true; });
    };
  }, p);

  const { items, reset } = useTasks([
    { id: "many", label: tr("Dựng thành phố ít nhất 1.500 tòa nhà mà không tăng số mẫu nhà", "Build a city of at least 1,500 buildings without adding sample buildings"), now: p.count >= 1500 },
    { id: "center", label: tr("Cho nhà cao nhất ở trung tâm, thấp dần ra ngoài", "Make the tallest buildings stand in the center and drop toward the edge"), now: p.center >= 0.8 },
    { id: "even", label: tr("Cho các nhà cách nhau đều hơn, không còn cụm chồng lên nhau", "Space the buildings evenly, with no overlapping clumps"), now: p.relax >= 8 },
  ]);
  const note = p.show === "points" ? tr("Đây là tất cả những gì Scatter tạo ra: các điểm. Copy to Points đặt một mẫu nhà lên mỗi điểm này.", "This is all that Scatter makes: points. Copy to Points places one sample building on each of them.")
    : p.min >= p.max ? tr("Min Value bằng hoặc lớn hơn Max Value nên mọi nhà có cùng @pscale. Cần một khoảng thì mới có ngẫu nhiên.", "Min Value reaches Max Value, so every building has the same @pscale. Randomness needs a range.")
      : p.center >= 0.8 ? tr("Chiều cao không còn ngẫu nhiên mà theo khoảng cách tới tâm, tức là một quy tắc viết vào @scale.y của từng điểm.", "Height is no longer random: it follows the distance to the center, a rule written into each point's @scale.y.")
        : p.count >= 1500 ? tr(`${num(p.count)} tòa nhà nhưng chỉ có ba hình gốc. Mỗi bản sao đóng gói là một primitive, nên viewport vẫn nhẹ.`, `${num(p.count)} buildings, but only three original shapes. Each packed copy is a single primitive, so the viewport stays light.`)
          : p.relax >= 8 ? tr("Relax đẩy các điểm gần nhau ra xa, nên nhà cách đều hơn mà vẫn không thẳng hàng.", "Relax pushes close points apart, so buildings space out without lining up.")
            : tr("Mỗi tòa nhà lấy vị trí, cỡ và chiều cao từ điểm dưới chân nó. Đổi thuộc tính trên điểm là cả thành phố đổi.", "Every building takes its place, size and height from the point beneath it. Change the point attributes and the whole city changes.");

  return <Interactive
    title={tr("Điểm đích và bản sao", "Target points and copies")} note={note} tasks={items}
    state={`Force Total Count ${p.count}, Global Seed ${p.seed}, Relax Iterations ${p.relax}, pscale ${p.min}-${p.max}, ${p.center}, ${p.show}`}
    about={tr("Kéo chuột trên hình để xoay. Mô phỏng khái niệm, không phải Houdini thật.", "Drag the picture to turn it. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="relative bg-[#12151c]">
      <div ref={box} role="img" aria-label={tr(`Thành phố ${p.count} tòa nhà`, `City of ${p.count} buildings`)} className="h-[300px] w-full cursor-grab overflow-hidden sm:h-[400px]" />
      <CannotDraw show={failed} />
    </div>
    <Facts items={[[tr("Điểm đích", "Target points"), num(p.count)], [tr("Khi đóng gói", "When packed"), `${num(p.count)} prim`], [tr("Không đóng gói", "Not packed"), `${num(p.count * 6)} prim`]]} />
    <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
      <Range label="Force Total Count" hint="Scatter" value={p.count} min={10} max={2000} step={10} onChange={count => set({ count })} />
      <Range label="Relax Iterations" hint="Scatter" value={p.relax} min={0} max={20} onChange={relax => set({ relax })} />
      <Range label="Min Value" hint="@pscale, Attribute Randomize" value={p.min} min={0.2} max={2} step={0.1} onChange={min => set({ min })} />
      <Range label="Max Value" hint="@pscale, Attribute Randomize" value={p.max} min={0.2} max={2} step={0.1} onChange={max => set({ max })} />
      <Range label="Global Seed" hint="Scatter" value={p.seed} min={0} max={20} onChange={seed => set({ seed })} />
      <Range label="@scale.y" hint={tr("0 ngẫu nhiên, 1 theo khoảng cách tới tâm", "0 random, 1 by distance to the center")} value={p.center} min={0} max={1} step={0.05} onChange={center => set({ center })} />
      <Seg label={tr("Đang xem", "Showing")} options={[["points", tr("Chỉ điểm (Scatter)", "Points only (Scatter)")], ["copies", "Copy to Points"]]} value={p.show} onChange={show => set({ show })} />
    </div>
  </Interactive>;
}
