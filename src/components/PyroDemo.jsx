// Phần tương tác của bài "pyro": khói lửa 2D chạy thật trong trình duyệt.
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, useOnScreen, useTasks } from "../../hub/sandbox.tsx";
import { DOMAIN, createPyro } from "../lib/pyro-sim.js";

const START = { voxel: 0.08, dissipation: 0.1, cooling: 0.4, lifespan: 0.5, turbulence: 0.3 };
const DEPTH = 2; // chiều sâu giả định để ước tính số ô 3D

export default function PyroDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const [play, setPlay] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const canvas = useRef(null), sim = useRef(null), current = useRef(p);
  current.current = p;
  const visible = useOnScreen(canvas);

  const draw = () => {
    const c = canvas.current, g = c.getContext("2d"), image = g.createImageData(c.width, c.height);
    sim.current.paint(image);
    g.putImageData(image, 0, 0);
  };
  useEffect(() => {
    sim.current = createPyro(p.voxel);
    canvas.current.width = sim.current.nx;
    canvas.current.height = sim.current.ny;
    // Chạy trước hai giây để hình mở ra đã có khói.
    for (let i = 0; i < 48; i++) sim.current.step(1 / 24, current.current);
    draw();
  }, [p.voxel]);
  useEffect(() => {
    if (!play || !visible) return;
    let last = 0, id = requestAnimationFrame(function frame(ms) {
      if (ms - last > 38) { last = ms; sim.current.step(1 / 24, current.current); draw(); }
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [play, visible]);

  const cells = v => Math.round(DOMAIN.width / v) * Math.round(DOMAIN.height / v) * Math.round(DEPTH / v);
  const ratio = cells(p.voxel) / cells(START.voxel);
  const { items, reset } = useTasks([
    { id: "voxel", label: tr("Chia đôi Voxel Size và đọc số ô tăng bao nhiêu lần", "Halve Voxel Size and read how many times more voxels there are"), now: p.voxel <= START.voxel / 2 },
    { id: "fade", label: tr("Làm khói tan hết trước khi lên tới mép trên", "Make the smoke vanish before it reaches the top"), now: p.dissipation >= 0.45 },
    { id: "flame", label: tr("Kéo ngọn lửa cao lên hẳn mà không tăng lượng khói", "Make the flames much taller without adding smoke"), now: p.lifespan >= 1 },
  ]);
  const note = p.voxel >= 0.12 ? tr("Ô quá to: xoáy nhỏ không có chỗ để tồn tại, nên khói thành những mảng nhòe. Hợp để thử nhanh chuyển động chung.", "The voxels are too big for small swirls to exist, so the smoke turns into soft blobs. Good for a quick look at the overall motion.")
    : p.voxel <= 0.04 ? tr(`Chi tiết hơn hẳn, nhưng số ô gấp ${num(Math.round(ratio))} lần lúc đầu. Dáng khói cũng đổi, nên đừng chỉnh kỹ ở bản thô rồi mới giảm voxel.`, `Far more detail, but ${num(Math.round(ratio))} times the voxels you started with. The shape changes too, so do not polish the coarse version first.`)
      : p.dissipation >= 0.45 ? tr("Dissipation lấy bớt khói ở mỗi bước, nên khói mỏng dần rồi tan. Lửa không đổi vì nó là trường riêng.", "Dissipation removes some smoke at every step, so it thins out and disappears. The fire stays, because it is a separate field.")
        : p.lifespan >= 1 ? tr("Lửa sống lâu hơn nên được khí nóng mang lên cao hơn trước khi tắt.", "The flame lives longer, so hot air carries it higher before it dies.")
          : p.cooling >= 0.8 ? tr("Khí nguội nhanh thì mất lực nổi, nên khói lên chậm và quẩn lại.", "Gas that cools fast loses its lift, so the smoke rises slowly and hangs around.")
            : p.turbulence >= 0.7 ? tr("Turbulence thêm xoáy lớn làm cột khói lắc mạnh. Nhiều quá thì trông như có gió loạn.", "Turbulence adds large swirls that shake the column. Too much looks like wild wind.")
              : p.turbulence === 0 ? tr("Không có Turbulence, cột khói gần như đối xứng và trông giả.", "Without Turbulence the column is almost symmetrical and looks fake.")
                : tr("Nhiệt đẩy khí lên, khí kéo khói theo. Mỗi thanh trượt đổi một phần của chuỗi đó.", "Heat lifts the gas and the gas carries the smoke. Each slider changes one part of that chain.");
  return <Interactive
    title={tr("Khói và lửa", "Smoke and fire")} note={note} tasks={items}
    state={`Voxel Size ${p.voxel}, Dissipation ${p.dissipation}, Cooling Rate ${p.cooling}, Flame Lifespan ${p.lifespan}, Turbulence ${p.turbulence}`}
    about={tr("Mô phỏng một lát cắt 2D trong trình duyệt. Số trên thanh trượt không khớp từng đơn vị với Pyro Solver.", "A 2D slice simulated in your browser. Slider numbers do not match Pyro Solver values one to one.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="grid bg-[#12151c] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative">
        <canvas ref={canvas} role="img" aria-label={tr("Ngọn lửa và cột khói", "Flame and smoke column")} className="mx-auto block aspect-[2/3] h-[360px] sm:h-[480px]" />
        <button type="button" onClick={() => setPlay(!play)} className="absolute bottom-3 left-3 inline-flex min-h-10 items-center gap-2 rounded-hub bg-hub-accent px-3 text-sm font-semibold text-hub-on-accent">
          {play ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{play ? tr("Dừng", "Stop") : tr("Chạy", "Play")}
        </button>
      </div>
      <div className="space-y-3 border-t border-hub-line bg-hub-card p-4 sm:border-l sm:border-t-0">
        <Range label="Voxel Size" hint={tr("cỡ một ô", "size of one voxel")} value={p.voxel} min={0.03} max={0.16} step={0.01} unit=" m" onChange={voxel => set({ voxel })} />
        <Range label="Dissipation" hint={tr("khói tan nhanh hay chậm", "how fast smoke fades")} value={p.dissipation} min={0} max={1} step={0.05} onChange={dissipation => set({ dissipation })} />
        <Range label="Flame Lifespan" hint={tr("lửa sống bao lâu", "how long flames live")} value={p.lifespan} min={0.1} max={2} step={0.1} onChange={lifespan => set({ lifespan })} />
        <Range label="Cooling Rate" hint={tr("khí nguội nhanh hay chậm", "how fast gas cools")} value={p.cooling} min={0} max={1.5} step={0.1} onChange={cooling => set({ cooling })} />
        <Range label="Turbulence" hint={tr("xoáy lớn", "large swirls")} value={p.turbulence} min={0} max={1} step={0.05} onChange={turbulence => set({ turbulence })} />
      </div>
    </div>
    <Facts items={[[tr("Khối 2 × 3 × 2 m", "A 2 × 3 × 2 m box"), `${num(cells(p.voxel))} ${tr("ô", "voxels")}`], [tr("So với lúc đầu", "Compared to start"), `×${num(+ratio.toFixed(ratio < 1 ? 2 : 1))}`], [tr("Lát cắt đang chạy", "Slice running here"), `${num(Math.round(DOMAIN.width / p.voxel) * Math.round(DOMAIN.height / p.voxel))} ${tr("ô", "voxels")}`]]} />
  </Interactive>;
}
