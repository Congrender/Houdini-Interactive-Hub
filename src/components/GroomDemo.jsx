// Phần tương tác của bài "toc-long": vài guide điều khiển hàng nghìn sợi.
import { useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { Controls, View3D, random } from "./demo.jsx";

const START = { guides: 60, hairs: 1500, length: 0.5, mask: false, frizz: 0, frequency: 6, clump: 0, tight: 0.7, show: "guides" }, SEG = 9;
/** Điểm rải đều trên mặt cầu, trừ phần cổ ở dưới. */
const roots = (n, salt) => Array.from({ length: n }, (_, i) => { const y = 1 - 1.62 * ((i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.399963 + salt + (random(i, salt) - 0.5) * 0.3; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const FACE = [0.25, 0.05, 0.97], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Guide mọc ra theo pháp tuyến rồi rũ xuống. `bend` là hướng chải riêng của từng guide. */
function guide(root, i, p) {
  const near = Math.max(0, Math.min(1, (dot(root, FACE) - 0.55) / 0.3)), long = p.length * (p.mask ? 1 - 0.88 * near : 1), side = [random(i, 21) - 0.5, 0, random(i, 22) - 0.5];
  return Array.from({ length: SEG }, (_, s) => { const t = s / (SEG - 1), d = t * long; return [root[0] * d + side[0] * d * t * 0.8, root[1] * d - d * t * (0.35 + 0.5 * p.length), root[2] * d + side[2] * d * t * 0.8]; });
}

export default function GroomDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const hair = p.show !== "guides";

  const { box, failed } = useStage({ camera: [1.5, 0.7, 4.1], target: [0, -0.12, 0], fov: 40, floor: null }, ({ T, scene }) => {
    const skin = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshStandardMaterial({ color: 0xb98d68, roughness: 0.9 }));
    const strands = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ vertexColors: true })), lines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x4fd3ff }));
    strands.frustumCulled = lines.frustumCulled = false;
    const eye = x => { const m = new T.Mesh(new T.SphereGeometry(0.075, 16, 12), new T.MeshStandardMaterial({ color: 0x14161b, roughness: 0.2 })); const d = [FACE[0] + x, 0.2, FACE[2] - x * 0.26], l = Math.hypot(...d); m.position.set(...d.map(v => v / l * 1.02)); return m; };
    scene.add(skin, strands, lines, eye(-0.26), eye(0.26));
    const put = (g, position, color) => { g.setAttribute("position", new T.Float32BufferAttribute(position, 3)); if (color) g.setAttribute("color", new T.Float32BufferAttribute(color, 3)); };
    return p => {
      const seeds = roots(p.guides, 0.4), guides = seeds.map((r, i) => guide(r, i, p));
      const segments = (root, shape, out) => { for (let s = 1; s < SEG; s++) for (const q of [shape[s - 1], shape[s]]) out.push(root[0] + q[0], root[1] + q[1], root[2] + q[2]); };
      const drawn = [];
      if (p.show !== "hair") seeds.forEach((r, i) => segments(r, guides[i], drawn));
      put(lines.geometry, drawn);
      const position = [], color = [];
      if (p.show !== "guides") {
        const base = roots(p.hairs, 1.7), centers = p.clump ? roots(Math.round(420 / (p.clump * 10) ** 1.1), 3.1) : [];
        const nearest = (root, list) => { let best = [[-2, 0], [-2, 0], [-2, 0]]; list.forEach((g, i) => { const d = dot(root, g); if (d > best[2][0]) { best[2] = [d, i]; best.sort((a, b) => b[0] - a[0]); } }); return best; };
        // Mỗi sợi trộn hình của ba guide gần nhất.
        const grow = root => { const near = nearest(root, seeds).map(([d, i]) => [1 / (1.0005 - Math.min(1, d)) ** 1.5, i]), sum = near.reduce((s, n) => s + n[0], 0); return Array.from({ length: SEG }, (_, s) => [0, 1, 2].map(k => near.reduce((v, [w, i]) => v + guides[i][s][k] * w / sum, 0))); };
        const cores = centers.map(grow);
        base.forEach((root, h) => {
          const shape = grow(root);
          if (p.clump) { const c = nearest(root, centers)[0][1]; shape.forEach((q, s) => { const t = (s / (SEG - 1)) ** 0.7 * p.tight; for (let k = 0; k < 3; k++) q[k] += (centers[c][k] + cores[c][s][k] - root[k] - q[k]) * t; }); }
          if (p.frizz) shape.forEach((q, s) => { const t = s / (SEG - 1); for (let k = 0; k < 3; k++) q[k] += Math.sin(t * p.frequency * 2 + random(h, k + 30) * 7) * p.frizz * t * 0.22; });
          segments(root, shape, position);
          const tone = 0.7 + 0.5 * random(h, 12);
          for (let s = 1; s < SEG; s++) for (const j of [s - 1, s]) { const t = (0.35 + 0.65 * j / (SEG - 1)) * tone * (0.75 + 0.35 * root[1]); color.push(0.56 * t, 0.3 * t, 0.12 * t); }
        });
      }
      put(strands.geometry, position, color);
    };
  }, p);

  const { items, reset } = useTasks([
    { id: "few", label: tr("Mọc hơn 3.000 sợi mà chỉ dùng tối đa 40 guide", "Grow more than 3,000 hairs from no more than 40 guides"), now: hair && p.hairs > 3000 && p.guides <= 40 },
    { id: "wet", label: tr("Làm lông bết thành từng túm như bị ướt", "Make the fur stick together in clumps as if wet"), now: hair && p.clump >= 0.3 && p.tight >= 0.8 },
    { id: "face", label: tr("Để lông mặt ngắn mà lông thân vẫn dài từ 0.5 trở lên", "Keep face fur short while body fur stays 0.5 or longer"), now: hair && p.mask && p.length >= 0.5 },
  ]);
  const note = !hair ? tr("Bạn chỉ chải và mô phỏng những đường xanh này. Chuyển sang Hair Generate để thấy sợi thật mọc giữa chúng.", "These blue curves are all you comb and simulate. Switch to Hair Generate to see real hairs grow between them.")
    : p.guides < 20 ? tr("Quá ít guide: mỗi sợi phải trộn hình của những guide ở rất xa, nên bộ lông mất kiểu riêng từng vùng.", "Too few guides: each hair blends guides that are far away, so the groom loses its local shape.")
      : p.clump >= 0.3 && p.tight >= 0.8 ? tr("Tightness cao kéo ngọn mọi sợi trong túm về một điểm, và da bắt đầu lộ ra giữa các túm.", "High Tightness pulls every tip in a clump to one point, and skin starts to show between clumps.")
        : p.frizz >= 0.5 ? tr("Frizz lệch mỗi sợi theo một pha riêng, nên lông xù lên. Nó chỉ mạnh dần về ngọn, gốc vẫn nằm yên trên da.", "Frizz offsets each hair by its own phase, so the fur puffs up. It grows toward the tips and leaves roots on the skin.")
          : p.mask ? tr("Một thuộc tính trên da nhân vào Length. Vẽ nó bằng Attribute Paint là bạn tỉa được từng vùng mà không đụng tới guide.", "An attribute on the skin multiplies Length. Paint it with Attribute Paint and you trim regions without touching the guides.")
            : tr(`Mỗi sợi trộn hình của ba guide gần nhất. ${num(p.hairs)} sợi nhưng chỉ có ${p.guides} đường phải mô phỏng.`, `Each hair blends its three nearest guides. ${num(p.hairs)} hairs, yet only ${p.guides} curves to simulate.`);
  return <Interactive
    title={tr("Guide và sợi thật", "Guides and real hair")} note={note} tasks={items}
    state={`guides ${p.guides}, Total Count ${p.hairs}, Length ${p.length}, override ${p.mask}, Frizz ${p.frizz}/${p.frequency}, Clump Size ${p.clump}, Tightness ${p.tight}, ${p.show}`}
    about={tr("Kéo chuột trên hình để xoay. Mô phỏng khái niệm, không phải Houdini thật; sợi ở đây dày bằng nhau.", "Drag the picture to turn it. A concept simulation, not real Houdini; hairs here all have the same thickness.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} tall label={tr("Đầu gấu bông có lông", "Furry teddy head")} />
    <Facts items={[["Guide", num(p.guides)], [tr("Sợi đang hiện", "Hairs shown"), num(hair ? p.hairs : 0)], [tr("Sợi trên mỗi guide", "Hairs per guide"), hair ? num(Math.round(p.hairs / p.guides)) : "-"]]} />
    <Controls>
      <Seg label={tr("Đang xem", "Showing")} options={[["guides", "Guide"], ["hair", "Hair Generate"], ["both", tr("Cả hai", "Both")]]} value={p.show} onChange={show => set({ show })} />
      <Range label={tr("Số guide", "Number of guides")} value={p.guides} min={10} max={200} step={10} onChange={guides => set({ guides })} />
      <Range label="Total Count" hint="Hair Generate" value={p.hairs} min={500} max={6000} step={500} onChange={hairs => set({ hairs })} />
      <Range label="Length" hint="Guide Process, Set Length" value={p.length} min={0.1} max={1} step={0.05} onChange={length => set({ length })} />
      <Seg label="Length Override" options={[["0", "No Override"], ["1", tr("Skin Attribute (mặt ngắn)", "Skin Attribute (short face)")]]} value={p.mask ? "1" : "0"} onChange={v => set({ mask: v === "1" })} />
      <Range label="Amplitude" hint="Frizz" value={p.frizz} min={0} max={1} step={0.05} onChange={frizz => set({ frizz })} />
      <Range label="Frequency" hint="Frizz" value={p.frequency} min={1} max={12} onChange={frequency => set({ frequency })} />
      <Range label="Clump Size" hint="Hair Clump" value={p.clump} min={0} max={1} step={0.1} onChange={clump => set({ clump })} />
      <Range label="Tightness" hint="Hair Clump" value={p.tight} min={0} max={1} step={0.1} onChange={tight => set({ tight })} />
    </Controls>
  </Interactive>;
}
