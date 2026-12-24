// Phần tương tác của bài "apex": bạn animate control, chuyển động thứ cấp tự thêm phần trễ và đung đưa.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { Controls, PlayButton, calm, useCanvas, useLoop } from "./demo.jsx";

const LAST = 72, STOP = 40, START = { shoulder: 50, elbow: 40, effect: "none", lag: 4, spring: 40, damping: 1, blend: 1 };
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Góc của vai và khuỷu theo khung hình: giơ tay, vẫy hai nhịp rồi dừng hẳn. */
const pose = (f, p) => { const up = ease((f - 4) / 12), wave = f > 12 && f < STOP ? Math.sin((f - 12) / (STOP - 12) * Math.PI * 4) * ease((f - 12) / 5) : 0; return [-35 + (p.shoulder + 35) * up, p.elbow * up + wave * p.elbow * 0.8]; };

/** Góc bàn tay trong không gian thế giới, trước và sau hiệu ứng. */
function animate(p) {
  const input = Array.from({ length: LAST + 1 }, (_, f) => { const [a, b] = pose(f, p); return a + b; });
  let output = input;
  if (p.effect === "lag") output = input.map((_, f) => input[Math.max(0, f - p.lag)]);
  if (p.effect === "spring") {
    let x = input[0], v = 0;
    output = input.map(goal => { for (let s = 0; s < 8; s++) { v += ((goal - x) * p.spring - v * p.damping * 2) / 24 / 8 * 4; x += v / 24 / 8 * 4; } return x; });
  }
  return { input, output: output.map((x, f) => input[f] + (x - input[f]) * p.blend) };
}

export default function RigDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const [frame, setFrame] = useState(20), [play, setPlay] = useState(() => !calm());
  const set = x => setP(o => ({ ...o, ...x }));
  const curves = useMemo(() => animate(p), [p]);
  const { canvas } = useCanvas((g, w, h) => {
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    const small = w < 560, W = small ? w : w * 0.48, H = small ? h * 0.6 : h, k = Math.min(W * 1.3, H) / 4.8;
    const rad = a => (a * Math.PI) / 180, base = [W * 0.38, H * 0.63], ends = (from, angle, l) => [from[0] + Math.cos(rad(angle)) * l * k, from[1] - Math.sin(rad(angle)) * l * k];
    const bone = (a, b, color, width) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, m = [a[0] + dx * 0.2, a[1] + dy * 0.2], o = [-dy / l * width, dx / l * width]; g.fillStyle = color; g.beginPath(); g.moveTo(...a); g.lineTo(m[0] + o[0], m[1] + o[1]); g.lineTo(...b); g.lineTo(m[0] - o[0], m[1] - o[1]); g.closePath(); g.fill(); g.strokeStyle = "#0d1016"; g.stroke(); };
    // Thân người mờ cho dễ hình dung.
    g.fillStyle = "#262e3d"; g.beginPath(); g.roundRect(base[0] - 0.75 * k, base[1] - 0.15 * k, 0.75 * k, 1.9 * k, 0.25 * k); g.fill(); g.beginPath(); g.arc(base[0] - 0.4 * k, base[1] - 0.62 * k, 0.38 * k, 0, 7); g.fill();
    const [a, b] = pose(frame, p), elbow = ends(base, a, 1.1), wrist = ends(elbow, a + b, 1), ghost = ends(wrist, curves.input[frame], 0.85), hand = ends(wrist, curves.output[frame], 0.85);
    bone(base, elbow, "#e2ad53", 0.13 * k); bone(elbow, wrist, "#e2ad53", 0.11 * k);
    if (p.effect !== "none") { g.setLineDash([4, 4]); g.strokeStyle = "#8f9db8"; g.lineWidth = 2; g.beginPath(); g.moveTo(...wrist); g.lineTo(...ghost); g.stroke(); g.setLineDash([]); g.lineWidth = 1; }
    bone(wrist, hand, "#ff6b3d", 0.1 * k);
    for (const [q, t] of [[base, "shoulder"], [elbow, "elbow"], [wrist, "hand"]]) { g.strokeStyle = "#7cc4ff"; g.lineWidth = 2; g.beginPath(); g.arc(...q, 0.15 * k, 0, 7); g.stroke(); g.fillStyle = "#bcd9f2"; g.font = "11px sans-serif"; g.fillText(t, q[0] + 0.2 * k, q[1] + 0.3 * k); }
    // Đồ thị góc bàn tay.
    const x0 = small ? 34 : w * 0.54, x1 = w - 14, y0 = small ? h * 0.64 : 34, y1 = h - 24, all = [...curves.input, ...curves.output], lo = Math.min(...all) - 8, hi = Math.max(...all) + 8;
    const X = f => x0 + (x1 - x0) * f / LAST, Y = v => y1 - (y1 - y0) * (v - lo) / (hi - lo);
    g.strokeStyle = "#2b3444"; g.lineWidth = 1; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = "#aab4c8"; g.fillText(tr("góc bàn tay", "hand angle"), x0 + 4, y0 - 6); g.fillText(tr("control dừng", "control stops"), X(STOP) + 4, y1 - 6); g.fillText("1", x0, y1 + 14); g.fillText(String(LAST), x1 - 12, y1 + 14);
    g.beginPath(); g.setLineDash([3, 4]); g.moveTo(X(STOP), y0); g.lineTo(X(STOP), y1); g.stroke(); g.setLineDash([]);
    for (const [list, color, width] of [[curves.input, "#7f8ca6", 2], [curves.output, "#ff6b3d", 2.5]]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); list.forEach((v, f) => (f ? g.lineTo(X(f), Y(v)) : g.moveTo(X(f), Y(v)))); g.stroke(); }
    g.fillStyle = "#fff"; g.beginPath(); g.arc(X(frame), Y(curves.output[frame]), 4, 0, 7); g.fill();
  }, [frame, curves, p]);
  useLoop(canvas, play, () => setFrame(f => (f >= LAST ? 0 : f + 1)));

  const after = curves.output.slice(STOP + 1).map((v, i) => v - curves.input[STOP + 1 + i]);
  let swings = 0, sign = 0;
  after.forEach(d => { if (Math.abs(d) > 1.5 && Math.sign(d) !== sign) { swings++; sign = Math.sign(d); } });
  const loose = [...after].reverse().findIndex(d => Math.abs(d) > 2), settle = loose < 0 ? 0 : after.length - loose, late = Math.max(...curves.output.map((v, f) => Math.abs(v - curves.input[f])));
  const { items, reset } = useTasks([
    { id: "swing", label: tr("Cho bàn tay còn đung đưa hơn 20 khung hình sau khi cánh tay đã dừng", "Let the hand keep swinging for more than 20 frames after the arm stops"), now: p.effect === "spring" && p.blend >= 0.8 && settle > 20 && swings >= 3 },
    { id: "calm", label: tr("Vẫn dùng Spring nhưng bàn tay đứng yên trong vòng 5 khung hình sau khi dừng, dù trước đó có trễ", "Still with Spring, have the hand settle within 5 frames of the stop, after trailing before it"), now: p.effect === "spring" && p.blend >= 0.8 && late > 5 && settle <= 5 },
    { id: "lag", label: tr("Cho bàn tay trễ đúng 6 khung hình so với control", "Make the hand trail the control by exactly 6 frames"), now: p.effect === "lag" && p.lag === 6 && p.blend === 1 },
  ]);
  const note = p.effect === "none" ? tr("Bàn tay đi cứng theo cẳng tay. Mọi khớp dừng cùng một lúc nên trông như robot.", "The hand follows the forearm rigidly. Every joint stops at the same moment, so it looks like a robot.")
    : p.blend === 0 ? tr("Effect Multiplier bằng 0: hiệu ứng vẫn tính nhưng không được trộn vào.", "Effect Multiplier is 0: the effect is computed but not mixed in.")
      : p.effect === "lag" ? tr(`Lag lấy lại góc của ${p.lag} khung hình trước. Có độ trễ, nhưng bàn tay vẫn dừng khựng vì nó chép nguyên chuyển động cũ.`, `Lag reuses the angle from ${p.lag} frames ago. You get the delay, but the hand still stops dead because it copies the same motion.`)
        : settle > 20 ? tr("Damping thấp nên lò xo lắc qua lại lâu. Hợp với tai thỏ hay ăng-ten, hơi quá với bàn tay.", "Low Damping keeps the spring swinging. Good for rabbit ears or an antenna, a bit much for a hand.")
          : tr("Lò xo kéo bàn tay về góc của control. Nó tới trễ, vượt qua một chút rồi mới dừng.", "A spring pulls the hand toward the control's angle. It arrives late, passes it slightly, then rests.");
  return <Interactive
    title={tr("Chuyển động thứ cấp", "Secondary motion")} note={note} tasks={items}
    state={`shoulder ${p.shoulder}, elbow ${p.elbow}, Effect ${p.effect}, Lag ${p.lag}, Spring Constant ${p.spring}, Damping ${p.damping}, Effect Multiplier ${p.blend}, frame ${frame}`}
    about={tr("Đường xám là control bạn animate, màu cam là kết quả. Mô phỏng 2D; các số không khớp từng đơn vị với Secondary Motion.", "Grey is the control you animate, orange is the result. A 2D simulation; numbers do not match Secondary Motion one to one.")}
    onReset={() => { setP(START); reset(); }}
  >
    <canvas ref={canvas} role="img" aria-label={tr("Cánh tay vẫy và đồ thị góc bàn tay", "Waving arm and a graph of the hand angle")} className="block h-[460px] w-full sm:h-[380px]" />
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} onClick={() => setPlay(!play)} />
      <div className="grow basis-52"><Range label={tr("Khung hình", "Frame")} value={frame} min={0} max={LAST} onChange={f => { setPlay(false); setFrame(f); }} /></div>
    </div>
    <Facts items={[[tr("Lệch nhiều nhất", "Largest offset"), `${late.toFixed(0)}°`], [tr("Đung đưa sau khi dừng", "Swings after stop"), String(swings)], [tr("Đứng yên sau", "Settles in"), tr(`${settle} khung hình`, `${settle} frames`)]]} />
    <Controls>
      <Seg label="Effect" options={[["none", tr("Tắt", "Off")], ["lag", "Lag"], ["spring", "Spring"]]} value={p.effect} onChange={effect => set({ effect })} />
      <Range label="Effect Multiplier" value={p.blend} min={0} max={1} step={0.1} onChange={blend => set({ blend })} />
      {p.effect === "lag" && <Range label="Lag" hint={tr("khung hình", "frames")} value={p.lag} min={0} max={12} onChange={lag => set({ lag })} />}
      {p.effect === "spring" && <Range label="Spring Constant" hint={tr("lò xo cứng tới đâu", "how stiff the spring is")} value={p.spring} min={5} max={120} step={5} onChange={spring => set({ spring })} />}
      {p.effect === "spring" && <Range label="Damping" hint={tr("tắt dần nhanh tới đâu", "how fast it dies down")} value={p.damping} min={0} max={10} step={0.5} onChange={damping => set({ damping })} />}
      <Range label={tr("Control vai", "Shoulder control")} value={p.shoulder} min={-40} max={80} unit="°" onChange={shoulder => set({ shoulder })} />
      <Range label={tr("Control khuỷu", "Elbow control")} value={p.elbow} min={0} max={90} unit="°" onChange={elbow => set({ elbow })} />
    </Controls>
  </Interactive>;
}
