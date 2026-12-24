// Phần tương tác của bài "hat-pop": tia lửa, mỗi hạt có tuổi, vận tốc và tự chết.
import { useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { noise } from "../lib/mini-vex.js";
import { Controls, PlayButton, calm, random, useCanvas, useLoop } from "./demo.jsx";

const START = { rate: 200, life: 1, variance: 0.3, speed: 6, force: 0, drag: 0, amplitude: 0, bounce: 0, color: "age" };
const DT = 1 / 24, VIEW = 3.2;

function step(s, p) {
  s.debt += p.rate * DT;
  for (; s.debt >= 1; s.debt--) {
    const id = s.next++, a = (random(id, 1) - 0.5) * 1.3, v = p.speed * (0.7 + 0.5 * random(id, 2));
    s.list.push({ id, x: 0, y: 0.9, vx: Math.sin(a) * v, vy: Math.cos(a) * v * 0.8, age: 0, life: Math.max(0.08, p.life + (random(id, 3) * 2 - 1) * p.variance), hits: 0, trail: [] });
  }
  s.time += DT;
  for (const q of s.list) {
    const n = k => p.amplitude * 6 * (noise([q.x * 1.3 + k, q.y * 1.3, s.time * 0.8 + k]) - 0.5) * 2;
    q.vx += (p.force + n(3)) * DT; q.vy += (-9.81 + n(40)) * DT;
    const f = Math.exp(-p.drag * DT); q.vx *= f; q.vy *= f;
    q.trail.push([q.x, q.y]); if (q.trail.length > 3) q.trail.shift();
    q.x += q.vx * DT; q.y += q.vy * DT;
    if (q.y < 0) { q.y = 0; q.hits++; if (q.id >= s.since) { s.best = Math.max(s.best, q.vy < -1 ? q.hits : 0); if (q.hits === 1) s.landed++; } q.vy *= -p.bounce; q.vx *= 0.7; }
    q.age += DT;
  }
  s.done += s.list.filter(q => q.age > q.life && q.id >= s.since).length;
  s.list = s.list.filter(q => q.age <= q.life);
}
const fresh = () => ({ list: [], debt: 0, next: 0, time: 0, best: 0, landed: 0, done: 0, since: 0 });
const heat = t => `hsl(${50 - 45 * t} 100% ${78 - 48 * t}%)`;

export default function PopDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const [seen, setSeen] = useState({ alive: 0, best: 0, landed: 0, done: 0 });
  const sim = useRef(null), frame = useRef(0);
  if (!sim.current) { sim.current = fresh(); for (let i = 0; i < 24; i++) step(sim.current, p); }
  const { canvas, paint } = useCanvas((g, w, h) => {
    const k = h / VIEW, X = x => w / 2 + x * k, Y = y => h - 26 - y * k * 0.92;
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#232a37"; g.fillRect(0, Y(0), w, h);
    g.fillStyle = "#6b7488"; g.fillRect(X(-0.06), Y(0.9), 0.12 * k, 0.9 * k * 0.92);
    g.lineCap = "round"; g.globalCompositeOperation = "lighter";
    for (const q of sim.current.list) {
      const t = q.age / q.life, [x, y] = q.trail[0] ?? [q.x, q.y];
      g.strokeStyle = p.color === "age" ? heat(t) : `hsl(${360 * random(q.id, 9)} 85% 62%)`;
      g.globalAlpha = p.color === "age" ? 1 - t * 0.6 : 0.95; g.lineWidth = p.color === "age" ? 3 - 2 * t : 2.5;
      g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(q.x), Y(q.y)); g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }, [p.color]);
  const set = x => { setP(o => ({ ...o, ...x })); if (!("color" in x)) Object.assign(sim.current, { best: 0, landed: 0, done: 0, since: sim.current.next }); };
  useLoop(canvas, play, () => { step(sim.current, p); paint(); if (++frame.current % 8 === 0) { const { list, best, landed, done } = sim.current; setSeen({ alive: list.length, best, landed, done }); } });

  const { items, reset } = useTasks([
    { id: "bounce", label: tr("Cho tia lửa nảy trên đất ít nhất ba lần rồi mới tắt", "Let sparks bounce at least three times before they die"), now: seen.best >= 3 },
    { id: "air", label: tr("Cho mọi hạt tắt giữa không trung, không hạt nào chạm đất", "Make every particle die in mid-air, none reaching the ground"), now: seen.done > 120 && seen.landed === 0 && p.rate > 0 },
    { id: "many", label: tr("Giữ hơn 1.500 hạt sống cùng lúc mà không tăng Const. Birth Rate quá 500", "Keep more than 1,500 particles alive without raising Const. Birth Rate above 500"), now: p.rate <= 500 && seen.alive > 1500 },
  ]);
  const note = p.life + p.variance < 0.5 ? tr("Đời quá ngắn: hạt tắt trước khi trọng lực kịp kéo xuống. Hợp với tia hàn, không hợp với pháo hoa.", "Life is very short: particles die before gravity pulls them down. Good for welding sparks, not for fireworks.")
    : p.drag >= 2 ? tr("Air Resistance cao: hạt mất đà rất nhanh rồi rơi đều, giống tro hoặc bụi hơn là tia lửa.", "High Air Resistance: particles lose speed quickly and then drift down, more like ash or dust than sparks.")
      : p.amplitude >= 1 ? tr("Amplitude thêm nhiễu vào lực, nên các hạt gần nhau bị đẩy cùng hướng và tạo thành cuộn.", "Amplitude adds noise to the force, so nearby particles are pushed the same way and form swirls.")
        : p.color === "id" ? tr("Màu lấy từ @id nên mỗi hạt giữ một màu tới lúc chết. Nếu dùng @ptnum, màu sẽ nhảy mỗi khi có hạt khác biến mất.", "Color comes from @id, so each particle keeps it until it dies. With @ptnum, colors would jump whenever another particle disappears.")
          : p.bounce >= 0.5 ? tr("Mỗi lần chạm đất hạt giữ lại một phần vận tốc. Bounce bằng 1 thì nảy mãi, trông không thật.", "Each hit keeps part of the speed. With Bounce at 1 they never settle, which looks unreal.")
            : tr(`Số hạt sống xấp xỉ Birth Rate nhân với tuổi thọ: ${num(p.rate)} × ${p.life} = ${num(Math.round(p.rate * p.life))}.`, `Live particles are roughly Birth Rate times life: ${num(p.rate)} × ${p.life} = ${num(Math.round(p.rate * p.life))}.`);
  return <Interactive
    title={tr("Đời của một hạt", "The life of a particle")} note={note} tasks={items}
    state={`Const. Birth Rate ${p.rate}, Life Expectancy ${p.life}, Life Variance ${p.variance}, Velocity ${p.speed}, Wind ${p.force}, Air Resistance ${p.drag}, Amplitude ${p.amplitude}, Bounce ${p.bounce}, ${p.color}`}
    about={tr("Mô phỏng 2D trong trình duyệt, không phải POP Solver thật.", "A 2D simulation in your browser, not the real POP Solver.")}
    onReset={() => { setP(START); sim.current = fresh(); setSeen({ alive: 0, best: 0, landed: 0, done: 0 }); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr("Tia lửa phun lên từ vòi", "Sparks shooting up from a nozzle")} className="block h-[280px] w-full sm:h-[380px]" />
    <div className="border-t border-hub-line px-4 py-3"><PlayButton play={play} onClick={() => setPlay(!play)} /></div>
    <Facts items={[[tr("Hạt đang sống", "Alive now"), num(seen.alive)], [tr("Hạt đã chết", "Died"), num(seen.done)], [tr("Đã chạm đất", "Reached the ground"), num(seen.landed)]]} />
    <Controls>
      <Range label="Const. Birth Rate" hint={tr("hạt mỗi giây", "particles per second")} value={p.rate} min={0} max={1000} step={50} onChange={rate => set({ rate })} />
      <Range label="Life Expectancy" hint={tr("tuổi thọ", "average life")} value={p.life} min={0.2} max={5} step={0.1} unit=" s" onChange={life => set({ life })} />
      <Range label="Life Variance" value={p.variance} min={0} max={1} step={0.1} unit=" s" onChange={variance => set({ variance })} />
      <Range label="Velocity" hint={tr("lúc sinh ra", "at birth")} value={p.speed} min={1} max={9} step={0.5} unit=" m/s" onChange={speed => set({ speed })} />
      <Range label="Force X" hint="POP Force" value={p.force} min={-10} max={10} onChange={force => set({ force })} />
      <Range label="Amplitude" hint={tr("POP Force, nhiễu", "POP Force, noise")} value={p.amplitude} min={0} max={5} step={0.5} onChange={amplitude => set({ amplitude })} />
      <Range label="Air Resistance" hint="POP Drag" value={p.drag} min={0} max={5} step={0.5} onChange={drag => set({ drag })} />
      <Range label="Bounce" hint={tr("độ nảy", "how much it bounces")} value={p.bounce} min={0} max={1} step={0.1} onChange={bounce => set({ bounce })} />
      <Seg label={tr("Màu theo", "Color by")} options={[["age", "@age / @life"], ["id", "@id"]]} value={p.color} onChange={color => set({ color })} />
    </Controls>
  </Interactive>;
}
