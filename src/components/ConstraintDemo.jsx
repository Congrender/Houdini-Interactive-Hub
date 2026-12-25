// Phần tương tác thứ hai của bài "rbd": cùng một cây cầu, ba loại ràng buộc glue, soft, hard.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { BALL, DECK, FRAMES, WIDTH, simulate } from "../lib/bridge-sim.js";
import { Controls, PlayButton, useCanvas, useLoop } from "./demo.jsx";

const START = { type: "hard", strength: 20, stiffness: 9000, mass: 12, height: 1.2 };

export default function ConstraintDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const [frame, setFrame] = useState(0), [play, setPlay] = useState(false);
  const set = x => setP(o => ({ ...o, ...x }));
  const sim = useMemo(() => simulate(p), [p]);
  const { canvas } = useCanvas((g, w, h) => {
    const k = Math.min(w / 8, h / 5.6), at = ([x, y]) => [w / 2 + x * k, h - 0.2 * k - y * k], now = sim.frames[frame];
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    // Hai vách đá giữ hai đầu cầu.
    g.fillStyle = "#39435a";
    for (const s of [-1, 1]) { const [x, y] = at([s * WIDTH / 2, DECK + 0.09]); g.fillRect(s < 0 ? 0 : x, y, s < 0 ? x : w - x, h); }
    g.lineCap = "butt";
    now.planks.forEach(([a, b, c, d], i) => { g.strokeStyle = i % 2 ? "#c79a5b" : "#e2b878"; g.lineWidth = 0.17 * k; g.beginPath(); g.moveTo(...at([a, b])); g.lineTo(...at([c, d])); g.stroke(); });
    // Mối nối: xanh là còn, đỏ là đứt.
    g.lineCap = "round";
    for (let i = 0; i <= now.planks.length; i++) {
      const a = i ? now.planks[i - 1].slice(2) : [-WIDTH / 2, DECK], b = i < now.planks.length ? now.planks[i].slice(0, 2) : [WIDTH / 2, DECK], cut = now.broken.includes(i);
      if (cut) continue;
      g.strokeStyle = g.fillStyle = { glue: "#ffd23f", soft: "#5fd68a", hard: "#7cc4ff" }[p.type];
      g.lineWidth = 3; g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke();
      g.beginPath(); g.arc(...at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), 0.06 * k, 0, 7); g.fill();
    }
    g.fillStyle = "#ff5a36"; g.beginPath(); g.arc(...at(now.ball), BALL * k, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.font = `600 ${Math.max(11, 0.2 * k)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`${p.mass} kg`, ...at(now.ball)); g.textAlign = "start"; g.textBaseline = "alphabetic";
  }, [sim, frame, p.type, p.mass]);
  useLoop(canvas, play, () => setFrame(f => { if (f >= FRAMES) { setPlay(false); return f; } return f + 1; }));

  const seen = frame >= sim.impact + 14;
  const { items, reset } = useTasks([
    { id: "plank", label: tr("Cho đúng tấm ván giữa gãy rơi, phần còn lại của cầu vẫn thẳng", "Make only the middle plank break out while the rest of the bridge stays straight"), now: seen && p.type === "glue" && sim.fallen === 1 },
    { id: "firm", label: tr("Đỡ quả tạ mà cầu không võng chút nào", "Catch the weight without the bridge sagging at all"), now: seen && p.type === "glue" && !sim.broken },
    { id: "stretch", label: tr("Cho các tấm ván bị kéo rời nhau hơn 10 cm rồi co lại, không đứt mối nào", "Let the planks pull more than 10 cm apart and come back, without breaking a joint"), now: seen && p.type === "soft" && sim.gap > 0.1 },
  ]);
  const cm = v => `${num(Math.round(v * 100))} cm`;
  const note = !seen ? tr("Bấm Thả tạ. Màu của chấm giữa các tấm ván cho biết loại ràng buộc.", "Press Drop the weight. The color of the dots between planks shows the constraint type.")
    : p.type === "hard" ? tr("Hard giữ hai đầu ván dính vào nhau tuyệt đối nhưng cho xoay, nên cầu trễ xuống như dây xích ngay cả khi chưa có tạ. Nó không có Strength để đứt.", "Hard keeps the plank ends together exactly but lets them turn, so the bridge hangs like a chain even before the weight lands. It has no glue Strength to give way.")
      : p.type === "soft" ? tr(`Soft là lò xo: khe giữa hai ván hở tới ${cm(sim.gap)} rồi kéo lại. Stiffness càng nhỏ càng nhún.`, `Soft is a spring: gaps open up to ${cm(sim.gap)} and pull back. The lower the Stiffness, the bouncier.`)
        : !sim.broken ? tr("Glue còn nguyên thì cả cầu là một khối cứng: không võng, không hở. Quả tạ nảy lên rồi nằm yên.", "While the glue holds, the whole bridge is one rigid object: no sag, no gaps. The weight bounces and rests.")
          : sim.fallen > 1 ? tr(`Strength quá thấp nên ${sim.broken} mối đứt cùng lúc và ${sim.fallen} tấm ván rơi. Mối đã đứt thì không dính lại.`, `Strength is too low: ${sim.broken} joints break at once and ${sim.fallen} planks fall. A broken joint does not stick again.`)
            : tr("Chỉ hai mối sát chỗ va vượt Strength. Các mối xa hơn nhận lực nhỏ nên phần còn lại vẫn cứng như cũ.", "Only the two joints next to the impact exceed Strength. The others feel less, so the rest stays as rigid as before.");
  return <Interactive
    title={tr("Glue, soft hay hard", "Glue, soft or hard")} note={note} tasks={items}
    state={`${p.type}, Strength ${p.strength}, Stiffness ${p.stiffness}, ${p.mass} kg, ${p.height} m, frame ${frame}`}
    about={tr("Mô phỏng 2D rút gọn, không phải Bullet Solver. Strength và Stiffness là số minh họa.", "A simplified 2D simulation, not Bullet Solver. Strength and Stiffness are illustrative numbers.")}
    onReset={() => { setP(START); setFrame(0); setPlay(false); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr("Cây cầu ván và quả tạ", "A plank bridge and a weight")} className="block h-[260px] w-full sm:h-[380px]" />
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} label={tr("Thả tạ", "Drop the weight")} onClick={() => { if (!play && frame >= FRAMES) setFrame(0); setPlay(!play); }} />
      <div className="grow basis-52"><Range label={tr("Khung hình", "Frame")} value={frame} min={0} max={FRAMES} onChange={f => { setPlay(false); setFrame(f); }} /></div>
    </div>
    <Facts items={[[tr("Mối bị đứt", "Joints broken"), seen ? String(sim.broken) : "0"], [tr("Khe hở lớn nhất", "Largest gap"), seen ? cm(sim.gap) : "0 cm"], [tr("Võng nhiều nhất", "Deepest sag"), seen ? cm(sim.sag) : "0 cm"]]} />
    <Controls>
      <Seg label={tr("Loại ràng buộc", "Constraint type")} options={[["glue", "Glue"], ["soft", "Soft"], ["hard", "Hard"]]} value={p.type} onChange={type => { set({ type }); setFrame(0); }} />
      {p.type === "glue" && <Range label="Strength" hint={tr("xung lực chịu được", "impulse it can take")} value={p.strength} min={5} max={150} step={5} onChange={strength => set({ strength })} />}
      {p.type === "soft" && <Range label="Stiffness" value={p.stiffness} min={2000} max={30000} step={1000} onChange={stiffness => set({ stiffness })} />}
      <Range label={tr("Quả tạ", "Weight")} value={p.mass} min={2} max={30} unit=" kg" onChange={mass => set({ mass })} />
      <Range label={tr("Thả từ độ cao", "Drop height")} value={p.height} min={0.2} max={1.8} step={0.1} unit=" m" onChange={height => set({ height })} />
    </Controls>
  </Interactive>;
}
