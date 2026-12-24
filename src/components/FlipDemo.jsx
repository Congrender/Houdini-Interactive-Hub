// Phần tương tác của bài "flip": rót nước vào ly bằng một solver FLIP 2D nhỏ.
import { useEffect, useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { GLASS, ROOM, TAP, createFlip } from "../lib/flip-sim.js";
import { Controls, PlayButton, chip, chipOn, useCanvas, useLoop } from "./demo.jsx";

const START = { separation: 0.03, viscosity: 0, edge: 1.6, pour: false };

export default function FlipDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(true);
  const [seen, setSeen] = useState({ count: 0, lost: 0, level: 0 });
  const sim = useRef(null), frame = useRef(0);
  sim.current ??= createFlip(p.separation);
  const set = x => setP(o => ({ ...o, ...x }));
  const { canvas, paint } = useCanvas((g, w, h) => {
    const k = Math.min(w / ROOM.width, h / ROOM.height), ox = (w - ROOM.width * k) / 2, X = x => ox + x * k, Y = y => h - y * k;
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#262d3a"; g.fillRect(0, Y(0.02), w, h);
    const left = (ROOM.width - p.edge) / 2;
    g.setLineDash([5, 5]); g.strokeStyle = "#8f9bb3"; g.strokeRect(X(left) + 1, 1, p.edge * k - 2, h - 2); g.setLineDash([]);
    g.fillStyle = "#8d96a8"; g.fillRect(X(TAP.x - 0.055), 0, 0.11 * k, Y(TAP.y));
    const r = Math.max(1.5, p.separation * k * 0.62);
    sim.current.each((x, y, s) => { const t = Math.min(1, s / 1.8); g.fillStyle = p.viscosity ? `hsl(38 85% ${46 + t * 20}%)` : `hsl(207 80% ${46 + t * 38}%)`; g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fill(); });
    g.fillStyle = "#dbe8f866"; g.strokeStyle = "#e6effa";
    g.beginPath();
    for (const [x, y, move] of [[GLASS.left - GLASS.wall, GLASS.top, 1], [GLASS.left - GLASS.wall, 0.02], [GLASS.right + GLASS.wall, 0.02], [GLASS.right + GLASS.wall, GLASS.top], [GLASS.right, GLASS.top], [GLASS.right, GLASS.wall + 0.02], [GLASS.left, GLASS.wall + 0.02], [GLASS.left, GLASS.top]]) move ? g.moveTo(X(x), Y(y)) : g.lineTo(X(x), Y(y));
    g.closePath(); g.fill(); g.stroke();
  }, [p.edge, p.viscosity]);
  const restart = separation => { sim.current = createFlip(separation); setSeen({ count: 0, lost: 0, level: 0 }); paint(); };
  useEffect(() => { if (sim.current.count) restart(p.separation); else sim.current = createFlip(p.separation); }, [p.separation]);
  useLoop(canvas, play && (p.pour || seen.count > 0), () => {
    for (let i = 0; i < 2; i++) sim.current.step(1 / 48, { ...p, pour: p.pour && sim.current.count < 5200 });
    paint();
    if (++frame.current % 6 === 0) setSeen({ count: sim.current.count, lost: sim.current.lost, level: sim.current.level() });
  });

  const { items, reset } = useTasks([
    { id: "fill", label: tr("Rót ly đầy trên 80%", "Fill the glass past 80%"), now: seen.level > 0.8 },
    { id: "honey", label: tr("Rót một dòng đặc như mật ong", "Pour something as thick as honey"), now: p.pour && p.viscosity >= 0.05 && seen.count > 80 },
    { id: "domain", label: tr("Thu domain để nước tràn ra bị xóa, rồi đọc số hạt mất", "Shrink the domain so that spilled water is deleted, then read how many particles were lost"), now: p.edge <= 1.2 && seen.lost > 20 },
  ]);
  const per3d = Math.round((START.separation / p.separation) ** 3 * 10) / 10;
  const note = seen.lost > 20 ? tr("Hạt chạm biên domain là biến mất, nên vũng nước bên ngoài cụt ngủn. Domain phải chứa đủ chỗ cho nước tràn.", "Particles that reach the domain edge vanish, so the puddle is cut off. The domain needs room for the spill.")
    : p.viscosity >= 0.05 ? tr("Viscosity cao làm các phần chất lỏng kéo nhau, nên nó dồn thành đống rồi mới từ từ phẳng ra.", "High Viscosity makes parts of the liquid drag each other, so it piles up before it slowly levels.")
      : p.separation <= 0.02 ? tr(`Hạt nhỏ hơn cho mặt nước nét hơn. Trong 3D, mức này cần khoảng ${num(per3d)} lần số hạt của mức 0.03.`, `Smaller particles give a sharper surface. In 3D this setting needs about ${num(per3d)} times the particles of 0.03.`)
        : seen.level > 0.95 ? tr("Ly đã đầy và nước tràn qua miệng. FLIP giữ gần như nguyên thể tích, nên lượng rót vào bao nhiêu thì còn bấy nhiêu.", "The glass is full and spilling over. FLIP keeps volume almost unchanged, so what you pour in stays in.")
          : seen.count ? tr("Mỗi chấm là một hạt mang vận tốc. Lưới phía sau tính áp suất để nước không bị nén. Màu sáng là đang chảy nhanh.", "Every dot is a particle carrying velocity. A grid behind them works out the pressure so water does not compress. Bright means fast.")
            : tr("Bấm Rót để mở vòi. Đường nét đứt là domain, vùng mà solver tính.", "Press Pour to open the tap. The dashed line is the domain, the region the solver works in.");
  return <Interactive
    title={tr("Rót nước bằng hạt", "Pouring water with particles")} note={note} tasks={items}
    state={`Particle Separation ${p.separation}, Viscosity ${p.viscosity}, domain ${p.edge}, ${seen.count}`}
    about={tr("Solver FLIP 2D rút gọn trong trình duyệt. Viscosity là số minh họa, không khớp từng đơn vị với Houdini.", "A simplified 2D FLIP solver in your browser. Viscosity numbers are illustrative and do not match Houdini one to one.")}
    onReset={() => { setP(START); setPlay(true); restart(START.separation); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr(`Ly nước đầy ${Math.round(seen.level * 100)}%`, `Glass ${Math.round(seen.level * 100)}% full`)} className="block h-[280px] w-full sm:h-[400px]" />
    <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3">
      <button type="button" aria-pressed={p.pour} onClick={() => { set({ pour: !p.pour }); setPlay(true); }} className={p.pour ? chipOn : chip}>{p.pour ? tr("Khóa vòi", "Close the tap") : tr("Rót", "Pour")}</button>
      <PlayButton play={play} onClick={() => setPlay(!play)} />
      <button type="button" className={chip} onClick={() => restart(p.separation)}>{tr("Đổ hết đi", "Empty everything")}</button>
    </div>
    <Facts items={[[tr("Hạt", "Particles"), num(seen.count)], [tr("Ly đầy", "Glass filled"), `${Math.round(seen.level * 100)}%`], [tr("Hạt bị xóa ở biên", "Deleted at the edge"), num(seen.lost)]]} />
    <Controls>
      <Seg label="Particle Separation" options={[["0.04", "0.04"], ["0.03", "0.03"], ["0.02", "0.02"], ["0.015", "0.015"]]} value={String(p.separation)} onChange={v => set({ separation: +v })} />
      <Range label="Viscosity" hint="FLIP Container" value={p.viscosity} min={0} max={0.2} step={0.01} onChange={viscosity => set({ viscosity })} />
      <Range label="Size X" hint={tr("chiều rộng domain", "domain width")} value={p.edge} min={0.7} max={1.6} step={0.1} unit=" m" onChange={edge => set({ edge })} />
    </Controls>
  </Interactive>;
}
