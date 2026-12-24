// Phần tương tác của bài "mpm": cùng một quả bóng, đổi vật liệu thì hành vi khác hẳn. Solver 2D chạy thật.
import { useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { createMpm } from "../lib/mpm-sim.js";
import { Controls, PlayButton, calm, chip, useCanvas, useLoop } from "./demo.jsx";

const START = { material: "snow", stiffness: 1 }, COLOR = { snow: "#e9f0fb", jello: "#ef6a8a", water: "#4fa3ea", soil: "#a8784a" }, LENGTH = 130;
const NONE = { width: 0.26, height: 0.26, frame: 0, squash: 0 };

export default function MpmDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const [seen, setSeen] = useState(NONE);
  const sim = useRef(null), frame = useRef(0), squash = useRef(0);
  sim.current ??= createMpm(p.material, p.stiffness);
  const { canvas, paint } = useCanvas((g, w, h) => {
    const { x, v, n, G } = sim.current, k = Math.min(w, h * 1.25), X = a => (w - k) / 2 + a * k, Y = a => h - 10 - (a - 0.045) * k;
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b3342"; g.fillRect(0, Y(3 / G), w, h); g.fillRect(X(46 / G), Y(13 / G), k * (1 - 46 / G) + (w - k) / 2, h);
    const r = Math.max(1.5, k * 0.0042);
    g.fillStyle = COLOR[p.material];
    for (let i = 0; i < n; i++) { g.globalAlpha = 0.6 + Math.min(0.4, Math.hypot(v[i * 2], v[i * 2 + 1]) * 0.2); g.beginPath(); g.arc(X(x[i * 2]), Y(x[i * 2 + 1]), r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }, [p.material]);
  const restart = q => { sim.current = createMpm(q.material, q.stiffness); frame.current = squash.current = 0; setSeen(NONE); paint(); };
  const set = x => { const q = { ...p, ...x }; setP(q); restart(q); setPlay(true); };
  useLoop(canvas, play, () => {
    if (frame.current >= LENGTH) return setPlay(false);
    sim.current.frame();
    paint();
    if (++frame.current % 5 === 0) { const m = sim.current.measure(); squash.current = Math.max(squash.current, Math.abs(m.width / m.height - 1)); setSeen({ ...m, frame: frame.current, squash: squash.current }); }
  });

  const landed = seen.frame >= 50, over = seen.frame >= 100;
  const { items, reset } = useTasks([
    { id: "wobble", label: tr("Cho thạch méo ít nhất 25% khi va rồi vẫn trở lại tròn", "Make the jello deform by at least 25% on impact yet return to round"), now: p.material === "jello" && landed && seen.squash > 0.25 },
    { id: "split", label: tr("Cho quả cầu tuyết vỡ thành mảng cứng thay vì bẹp xuống", "Make the snowball break into hard chunks instead of squashing"), now: p.material === "snow" && p.stiffness >= 2.5 && over },
    { id: "pile", label: tr("Tìm vật liệu rơi xuống thì thành đống tơi, không nảy và không chảy lan", "Find the material that lands as a loose pile, neither bouncing nor spreading out"), now: p.material === "soil" && over },
  ]);
  const note = !landed ? tr("Quả cầu nào cũng gồm 2.000 hạt như nhau. Khác nhau ở chỗ mỗi hạt nhớ mình đã bị ép và kéo bao nhiêu.", "Every ball is made of the same 2,000 particles. What differs is how each one remembers being squeezed and stretched.")
    : p.material === "jello" ? tr("Thạch nhớ hình ban đầu và luôn kéo về đó, nên nó nảy. Stiffness thấp thì méo nhiều hơn trước khi về lại.", "Jello remembers its original shape and pulls back to it, so it bounces. Lower Stiffness lets it bend further first.")
      : p.material === "water" ? tr("Nước chỉ chống bị nén, không giữ hình. Nếu cả cảnh là nước thì FLIP thường hợp hơn.", "Water only resists being compressed and keeps no shape. If the whole scene is water, FLIP usually fits better.")
        : p.material === "soil" ? tr("Đất bị ép quá giới hạn thì biến dạng luôn, không trở lại. Nó giữ được dốc nhờ ma sát giữa các hạt.", "Soil pushed past its limit deforms for good. Friction between the grains lets it hold a slope.")
          : p.stiffness >= 2.5 ? tr("Tuyết cứng: chỗ nào bị kéo quá giới hạn thì nứt, phần còn lại vẫn là tảng.", "Stiff snow: it cracks where it is pulled past its limit, and the rest stays in chunks.")
            : tr("Tuyết nén thì cứng lại, kéo thì rời ra. Vì vậy nó vừa dính thành khối vừa vỡ vụn ở mép.", "Snow hardens when compressed and falls apart when pulled, so it packs together yet crumbles at the edges.");
  return <Interactive
    title={tr("Một solver, nhiều vật liệu", "One solver, many materials")} note={note} tasks={items}
    state={`Material Preset ${p.material}, Stiffness ×${p.stiffness}, frame ${seen.frame}`}
    about={tr("Solver MPM 2D rút gọn trong trình duyệt. Stiffness là hệ số nhân minh họa, không phải đơn vị của Houdini.", "A simplified 2D MPM solver in your browser. Stiffness is an illustrative multiplier, not a Houdini unit.")}
    onReset={() => { set(START); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr("Quả cầu rơi xuống và va vào bậc", "Ball falling and hitting a step")} className="block h-[280px] w-full sm:h-[400px]" />
    <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} onClick={() => { if (!play && frame.current >= LENGTH) restart(p); setPlay(!play); }} />
      <button type="button" className={chip} onClick={() => { restart(p); setPlay(true); }}>{tr("Thả lại", "Drop again")}</button>
    </div>
    <Facts items={[[tr("Khung hình", "Frame"), `${seen.frame} / ${LENGTH}`], [tr("Rộng so với lúc đầu", "Width vs start"), `${Math.round(seen.width / 0.26 * 100)}%`], [tr("Méo nhiều nhất", "Most deformed"), `${Math.round(seen.squash * 100)}%`]]} />
    <Controls>
      <Seg label="Material Preset" options={[["snow", "Snow"], ["jello", "Jello"], ["soil", "Soil"], ["water", "Water"]]} value={p.material} onChange={material => set({ material })} />
      <Range label="Stiffness" hint={tr("nhân với preset", "times the preset")} value={p.stiffness} min={0.1} max={4} step={0.1} unit="×" onChange={stiffness => set({ stiffness })} />
    </Controls>
  </Interactive>;
}
