// Phần tương tác của bài "copernicus": mỗi node là một ảnh, Blend chồng chúng lên nhau.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { noise } from "../lib/mini-vex.js";
import { Controls, random, useCanvas } from "./demo.jsx";

const S = 192, START = { coverage: 0.4, softness: 0.3, edge: false, seed: 0, density: 0, trail: 0.4, mode: "over", show: "out" };
const fbm = (x, y, s) => { let v = 0, a = 0.5; for (let o = 0; o < 4; o++) { v += a * noise([x + s * 7.3, y, o * 5]); x *= 2.07; y *= 2.07; a *= 0.5; } return v / 0.9375; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };
const layer = f => { const out = new Float32Array(S * S * 3); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) out.set(f(x / S, y / S, y * S + x), (y * S + x) * 3); return out; };
const METAL = layer((u, v) => { const n = 0.52 + 0.05 * (noise([u * 260, v * 9, 1]) - 0.5) + 0.12 * (fbm(u * 3, v * 3, 2) - 0.5); return [n * 0.96, n, n * 1.05]; });
/** Các hoa văn nền không đổi khi kéo thanh trượt, nên chỉ tính một lần cho mỗi seed. */
const pattern = seed => { const big = new Float32Array(S * S), fine = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { big[y * S + x] = fbm(x / S * 5, y / S * 5, seed); fine[y * S + x] = fbm(x / S * 22, y / S * 22, seed + 3); } return { big, fine }; };

function Picture({ data, className, label }) {
  const { canvas } = useCanvas((g, w, h) => {
    const image = new ImageData(S, S);
    for (let i = 0; i < S * S; i++) { for (let k = 0; k < 3; k++) image.data[i * 4 + k] = 255 * data[i * 3 + k]; image.data[i * 4 + 3] = 255; }
    const c = document.createElement("canvas");
    c.width = c.height = S;
    c.getContext("2d").putImageData(image, 0, 0);
    g.imageSmoothingQuality = "high";
    g.drawImage(c, 0, 0, w, h);
  }, [data]);
  return <canvas ref={canvas} role="img" aria-label={label} className={className} />;
}

export default function CopDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const base = useMemo(() => pattern(p.seed), [p.seed]);

  const layers = useMemo(() => {
    const mask = layer((u, v, i) => {
      const border = 1 - smooth(0, 0.22, Math.min(u, v, 1 - u, 1 - v));
      const value = base.big[i] * 0.75 + base.fine[i] * 0.25 + (p.edge ? border * 0.5 - 0.32 : 0), soft = 0.01 + p.softness * 0.2, level = 0.78 - p.coverage * 0.6;
      return Array(3).fill(smooth(level - soft, level + soft, value));
    });
    const rust = layer((u, v, i) => { const t = base.fine[i]; return [0.3 + 0.5 * t, 0.12 + 0.28 * t, 0.05 + 0.12 * t]; });
    const drips = new Float32Array(S * S);
    for (let k = 0; k < Math.round(p.density * 40); k++) {
      const x0 = random(k, p.seed + 1) * S, y0 = random(k, p.seed + 2) * S * 0.7, long = S * p.trail * (0.4 + 0.8 * random(k, p.seed + 3)), wide = 1.2 + 2.4 * random(k, p.seed + 4);
      for (let y = 0; y < long && y0 + y < S; y++) { const c = x0 + 2.5 * (noise([y * 0.05, k, 3]) - 0.5), fade = (1 - y / long) ** 0.7; for (let x = Math.max(0, Math.floor(c - wide * 2)); x < Math.min(S, c + wide * 2); x++) { const i = Math.floor(y0 + y) * S + x; drips[i] = Math.max(drips[i], fade * Math.exp(-(((x - c) / wide) ** 2))); } }
    }
    const streak = layer((u, v, i) => Array(3).fill(drips[i]));
    const out = layer((u, v, i) => {
      const m = mask[i * 3], d = drips[i] * 0.65;
      return [0, 1, 2].map(k => { const a = METAL[i * 3 + k], b = rust[i * 3 + k]; const mixed = p.mode === "multiply" ? a * (1 - m + m * b) : a * (1 - m) + b * m; return mixed * (1 - d * [0.6, 0.75, 0.85][k]); });
    });
    return { metal: METAL, rust, mask, drips: streak, out };
  }, [p, base]);
  const covered = useMemo(() => { let s = 0; for (let i = 0; i < S * S; i++) s += layers.mask[i * 3]; return s / S / S; }, [layers]);

  const { items, reset } = useTasks([
    { id: "edge", label: tr("Cho gỉ chỉ bám quanh mép tấm kim loại, phủ dưới một nửa", "Keep rust around the edges of the plate, covering less than half"), now: p.edge && covered > 0.08 && covered < 0.5 },
    { id: "drip", label: tr("Thêm vệt chảy dài hơn nửa tấm", "Add drips longer than half the plate"), now: p.density >= 0.2 && p.trail >= 0.6 },
    { id: "mask", label: tr("Bấm vào lớp mask để xem chính xác chỗ nào có gỉ", "Click the mask layer to see exactly where the rust is"), now: p.show === "mask" },
  ]);
  const NAMES = { metal: "Constant + Noise", rust: "Grunge Rust", mask: tr("Mask của gỉ", "Rust mask"), drips: "Grunge Drips", out: "Blend" };
  const note = p.show === "mask" ? tr("Trắng là phủ gỉ hoàn toàn, đen là không. Coverage và Softness chỉ đổi ảnh này, không đụng tới màu gỉ.", "White is full rust, black is none. Coverage and Softness change only this image, never the rust color.")
    : p.show !== "out" ? tr(`Bạn đang xem riêng ${NAMES[p.show]}. Trong Copernicus node nào cũng là một ảnh, nên kiểm tra từng bước rất nhanh.`, `You are looking at ${NAMES[p.show]} alone. In Copernicus every node is an image, so checking a single step is quick.`)
      : p.mode === "multiply" ? tr("Multiply nhân màu gỉ với kim loại nên chỗ gỉ tối lại và còn thấy vân bên dưới. Hợp với vết bẩn, nhưng gỉ dày thì hơi xỉn.", "Multiply darkens the metal with the rust color and keeps the grain visible. Good for stains, but thick rust looks dull.")
        : p.edge ? tr("Gỉ thật hay bắt đầu ở mép và chỗ đọng nước. Nhân mask với một ảnh đo khoảng cách tới mép là đủ để có cảm giác đó.", "Real rust starts at edges and where water collects. Combining the mask with a distance-to-edge image is enough to suggest that.")
          : covered > 0.75 ? tr("Phủ gần hết thì mất tương phản giữa kim loại và gỉ, tấm kim loại trông như đất.", "Cover nearly everything and the contrast between metal and rust is lost; the plate looks like dirt.")
            : tr("Màu gỉ và chỗ có gỉ là hai ảnh riêng. Blend dùng mask để quyết định pixel nào lấy từ ảnh nào.", "The rust color and where it appears are two separate images. Blend uses the mask to pick a source for every pixel.");
  return <Interactive
    title={tr("Chồng các lớp ảnh", "Stacking image layers")} note={note} tasks={items}
    state={`Coverage ${p.coverage}, Softness ${p.softness}, edge ${p.edge}, Seed ${p.seed}, Density ${p.density}, Primary Trailing ${p.trail}, ${p.mode}, ${p.show}`}
    about={tr("Vân ảnh tự tính trong trình duyệt, không phải kết quả của node Copernicus thật.", "The patterns are computed in your browser, not by real Copernicus nodes.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="grid bg-[#12151c] sm:grid-cols-[1fr_190px]">
      <Picture data={layers[p.show]} label={NAMES[p.show]} className="mx-auto block aspect-square w-full max-w-[400px]" />
      <div className="grid grid-cols-5 content-center gap-1 p-2 sm:grid-cols-1">
        {Object.keys(NAMES).map(k => <button key={k} type="button" aria-pressed={p.show === k} onClick={() => set({ show: k })} className={"flex flex-col items-center gap-2 rounded-hub border p-1 text-left text-[11px] leading-4 text-white sm:flex-row sm:text-[13px] " + (p.show === k ? "border-hub-accent bg-white/10" : "border-white/15 hover:border-white/50")}>
          <Picture data={layers[k]} label="" className="aspect-square w-full max-w-[52px] shrink-0 rounded" /><span className="break-words text-center sm:text-left">{NAMES[k]}</span>
        </button>)}
      </div>
    </div>
    <Controls>
      <Range label="Coverage" hint="Grunge Rust" value={p.coverage} min={0} max={1} step={0.05} onChange={coverage => set({ coverage })} />
      <Range label="Softness" hint="Grunge Rust" value={p.softness} min={0} max={1} step={0.05} onChange={softness => set({ softness })} />
      <Range label="Density" hint="Grunge Drips" value={p.density} min={0} max={1} step={0.05} onChange={density => set({ density })} />
      <Range label="Primary Trailing" hint={tr("độ dài vệt", "drip length")} value={p.trail} min={0.1} max={1} step={0.05} onChange={trail => set({ trail })} />
      <Range label="Seed" value={p.seed} min={0} max={20} onChange={seed => set({ seed })} />
      <Seg label={tr("Chỗ bám gỉ", "Where rust sits")} options={[["0", tr("Khắp tấm", "Everywhere")], ["1", tr("Dồn về mép", "Toward the edges")]]} value={p.edge ? "1" : "0"} onChange={v => set({ edge: v === "1" })} />
      <Seg label="Blend ‣ Mode" options={[["over", "Over"], ["multiply", "Multiply"]]} value={p.mode} onChange={mode => set({ mode })} />
    </Controls>
  </Interactive>;
}
