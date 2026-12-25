// Phần tương tác thứ hai của bài "vellum": Pressure giữ thể tích, Stretch giữ độ dài cạnh.
import { useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { createBalloon } from "../lib/balloon-sim.js";
import { Controls, PlayButton, View3D, calm, chip, useLoop } from "./demo.jsx";

const START = { pressure: true, scale: 1, stretch: 4 };

export default function PressureDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const [seen, setSeen] = useState({ volume: 1, height: 1, width: 1, age: 0 });
  const sim = useRef(null), mesh = useRef(null), frame = useRef(0);
  sim.current ??= createBalloon();
  // Đổi tham số thì đợi bóng ổn định lại rồi mới chấm.
  const set = x => { setP(o => ({ ...o, ...x })); frame.current = 0; setSeen(o => ({ ...o, age: 0 })); setPlay(true); };
  const { box, stage, failed } = useStage({ camera: [1, 1.2, 3.4], target: [0, 0.5, 0], fov: 36 }, ({ T, scene }) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(sim.current.p, 3));
    g.setIndex(sim.current.tri);
    const ball = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xe0503a, roughness: 0.35, side: T.DoubleSide }));
    ball.frustumCulled = false;
    scene.add(ball);
    mesh.current = ball;
    return copy;
  }, 0);
  const copy = () => { const g = mesh.current?.geometry; if (!g) return; g.attributes.position.array.set(sim.current.p); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  const show = () => { copy(); stage.current?.render(); };
  const restart = () => { sim.current = createBalloon(); frame.current = 0; setSeen({ volume: 1, height: 1, width: 1, age: 0 }); show(); };
  useLoop(box, play, () => {
    sim.current.step(1 / 24, p);
    show();
    if (++frame.current % 6 === 0) setSeen({ ...sim.current.measure(), age: frame.current });
  });

  const settled = seen.age >= 60, round = seen.height / seen.width, percent = Math.round(seen.volume * 100);
  const { items, reset } = useTasks([
    { id: "flat", label: tr("Cho quả bóng xẹp thành tấm vải trên sàn", "Let the balloon collapse into a sheet on the floor"), now: settled && !p.pressure && seen.height < 0.3 },
    { id: "round", label: tr("Bơm to gấp đôi thể tích mà vẫn tròn", "Pump it to twice its volume and keep it round"), now: settled && p.pressure && seen.volume > 1.9 && round > 0.85 },
    { id: "puddle", label: tr("Cho bóng bẹt như bị chảy dù thể tích không đổi", "Make it slump like a puddle although its volume stays the same"), now: settled && p.pressure && p.scale === 1 && round < 0.45 },
  ]);
  const note = !p.pressure ? tr("Không có Pressure, bên trong chỉ là khoảng trống. Vải tự giữ được độ dài cạnh nhưng không giữ được hình cầu.", "Without Pressure the inside is just empty space. The cloth keeps its edge lengths but cannot keep the ball shape.")
    : p.scale < 0.7 ? tr("Rest Length Scale nhỏ: solver giữ thể tích ở mức ít hơn ban đầu, nên bóng nhăn như xì hơi.", "A small Rest Length Scale: the solver holds less volume than at the start, so the ball wrinkles as if leaking.")
      : p.stretch <= 2 ? tr(`Thể tích vẫn là ${percent}%, nhưng Stretch quá mềm nên vỏ giãn ra và cả khối chảy bẹt. Pressure giữ thể tích, không giữ hình dạng.`, `The volume is still ${percent}%, but Stretch is so soft that the skin gives way and the ball slumps. Pressure keeps volume, not shape.`)
        : p.scale > 1.8 && p.stretch >= 5 ? tr("Bóng căng: không khí muốn nở ra, vỏ cứng kéo lại. Hai ràng buộc ghì nhau nên quả bóng tròn và chắc.", "A tight balloon: the air wants to expand and the stiff skin holds it back. The two constraints fight, which makes it round and firm.")
          : tr("Pressure đo thể tích bên trong rồi đẩy mọi điểm theo pháp tuyến cho tới khi đủ. Vỏ chưa căng nên bóng hơi bẹt.", "Pressure measures the inner volume and pushes every point along its normal until it fits. The skin is not tight yet, so the ball sits a little flat.");
  return <Interactive
    title={tr("Bơm hơi bằng Pressure", "Inflate with Pressure")} note={note} tasks={items}
    state={`Pressure ${p.pressure}, Rest Length Scale ${p.scale}, Stretch 1e${p.stretch}`}
    about={tr("Solver nhỏ cùng nguyên lý với Vellum. Stiffness là số minh họa, và vỏ bóng không va vào chính nó.", "A small solver on the same principle as Vellum. Stiffness is illustrative, and the skin does not collide with itself.")}
    onReset={() => { setP(START); restart(); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Quả bóng trên sàn", "A balloon on the floor")} />
    <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} onClick={() => setPlay(!play)} />
      <button type="button" className={chip} onClick={restart}>{tr("Thả lại", "Drop again")}</button>
    </div>
    <Facts items={[[tr("Thể tích", "Volume"), `${percent}%`], [tr("Cao", "Height"), `${seen.height.toFixed(2)} m`], [tr("Rộng", "Width"), `${seen.width.toFixed(2)} m`]]} />
    <Controls>
      <Seg label="Pressure" options={[["on", tr("Bật", "On")], ["off", tr("Tắt", "Off")]]} value={p.pressure ? "on" : "off"} onChange={v => set({ pressure: v === "on" })} />
      {p.pressure && <Range label="Pressure ‣ Rest Length Scale" value={p.scale} min={0.2} max={3} step={0.1} onChange={scale => set({ scale })} />}
      <Range label="Stretch ‣ Stiffness" hint={`1e${p.stretch}`} value={p.stretch} min={1} max={6} onChange={stretch => set({ stretch })} />
    </Controls>
  </Interactive>;
}
