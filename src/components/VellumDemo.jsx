// Phần tương tác của bài "vellum": tấm vải bằng ràng buộc, chạy thật trong trình duyệt.
import { useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { BALL, GRID, SPAN, createCloth } from "../lib/cloth-sim.js";
import { Controls, PlayButton, View3D, calm, chip, useLoop } from "./demo.jsx";

const START = { pin: "corners", stretch: 6, bend: 1, substeps: 1, iterations: 5, wind: 0, damping: 0 };

export default function VellumDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const [seen, setSeen] = useState({ stretch: 0, reach: 0, touch: 0, age: 0 });
  const cloth = useRef(null), mesh = useRef(null), frame = useRef(0);
  cloth.current ??= createCloth(p.pin);
  const restart = pin => { cloth.current = createCloth(pin); frame.current = 0; setSeen(o => ({ ...o, age: 0, touch: 0, reach: 0 })); show(); };
  const set = x => { setP(o => ({ ...o, ...x })); if (x.pin) restart(x.pin); };

  const { box, stage, failed } = useStage({ camera: [1.6, 1.9, 4.3], target: [0, 1, 0], fov: 36 }, ({ T, scene }) => {
    const g = new T.PlaneGeometry(SPAN, SPAN, GRID - 1, GRID - 1);
    const sheet = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.75, side: T.DoubleSide }));
    sheet.frustumCulled = false;
    const pole = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.3, 12).translate(-SPAN / 2 - 0.03, 1.15, 0), new T.MeshStandardMaterial({ color: 0xaeb6c4 }));
    const ball = new T.Mesh(new T.SphereGeometry(BALL.radius, 40, 24), new T.MeshStandardMaterial({ color: 0x5b8fc9, roughness: 0.5 }));
    ball.position.set(...BALL.center);
    scene.add(sheet, pole, ball);
    mesh.current = sheet;
    return pin => { pole.visible = pin !== "none"; ball.visible = pin === "none"; copy(); };
  }, p.pin);
  const copy = () => { const g = mesh.current?.geometry; if (!g) return; g.attributes.position.array.set(cloth.current.p); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  const show = () => { copy(); stage.current?.render(); };
  useLoop(box, play, () => {
    cloth.current.step(1 / 24, p);
    show();
    if (++frame.current % 6 === 0) setSeen({ ...cloth.current.measure(), age: frame.current });
  });

  const settled = seen.age > 48, percent = seen.stretch * 100, pinned = p.pin !== "none";
  const { items, reset } = useTasks([
    { id: "flag", label: tr("Làm lá cờ bay ngang ra khỏi cột", "Make the flag fly out sideways from the pole"), now: settled && pinned && p.wind > 0 && seen.reach > 0.82 },
    { id: "tight", label: tr("Giữ vải giãn dưới 1% khi treo, mà không đổi Stiffness của Stretch", "Keep the hanging cloth under 1% stretch without changing the Stretch Stiffness"), now: settled && pinned && p.stretch === START.stretch && percent < 1 },
    { id: "drape", label: tr("Phủ vải lên quả cầu", "Drape the cloth over the ball"), now: settled && !pinned && seen.touch > 25 },
  ]);
  const note = settled && percent > 6 ? tr("Vải đang giãn như cao su dù Stiffness cao: solver chưa kịp giải hết ràng buộc. Tăng Substeps trước, rồi tới Constraint Iterations.", "The cloth stretches like rubber even with high Stiffness: the solver has no time to satisfy the constraints. Raise Substeps first, then Constraint Iterations.")
    : !pinned ? tr("Không ghim điểm nào nên cả tấm rơi tự do rồi vắt lên vật va chạm. Giảm Bend để có nếp gấp nhỏ hơn.", "Nothing is pinned, so the sheet falls freely and rests on the collider. Lower Bend for smaller folds.")
      : p.wind ? tr("Gió đẩy từng điểm, ràng buộc kéo chúng lại với nhau. Lá cờ là kết quả của hai lực đó.", "Wind pushes every point and constraints pull them back together. The flag is the result of both.")
        : p.bend >= 3 ? tr("Bend cao: vải cứng như bìa, khó gập. Stretch và Bend là hai ràng buộc riêng, vải thật thường Stretch cao và Bend thấp.", "High Bend makes the cloth stiff like card. Stretch and Bend are separate constraints; real cloth is high in Stretch and low in Bend.")
          : tr("Mỗi sợi nối hai điểm là một ràng buộc khoảng cách. Vellum chỉnh từng sợi một, lặp lại nhiều lần trong mỗi bước.", "Every thread between two points is a distance constraint. Vellum corrects them one by one, over and over in each step.");
  return <Interactive
    title={tr("Vải làm từ ràng buộc", "Cloth made of constraints")} note={note} tasks={items}
    state={`Pin ${p.pin}, Stretch 1e${p.stretch}, Bend 1e${p.bend}, Substeps ${p.substeps}, Constraint Iterations ${p.iterations}, Wind ${p.wind}, Velocity Damping ${p.damping}`}
    about={tr("Solver nhỏ cùng nguyên lý với Vellum. Mức Stiffness là số minh họa, và vải không va vào chính nó.", "A small solver on the same principle as Vellum. Stiffness values are illustrative, and the cloth does not collide with itself.")}
    onReset={() => { setP(START); restart(START.pin); reset(); }}
  >
    <View3D box={box} failed={failed} tall label={tr("Tấm vải đang chuyển động", "Moving cloth")} />
    <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3"><PlayButton play={play} onClick={() => setPlay(!play)} /><button type="button" className={chip} onClick={() => restart(p.pin)}>{tr("Chạy lại từ khung 1", "Restart from frame 1")}</button></div>
    <Facts items={[[tr("Vải giãn trung bình", "Average stretch"), `${percent.toFixed(1)}%`], [tr("Điểm", "Points"), String(GRID * GRID)], [tr("Lượt giải mỗi khung", "Solves per frame"), String(p.substeps * p.iterations)]]} />
    <Controls>
      <Seg label="Pin Points" options={[["corners", tr("Hai góc trái", "Two left corners")], ["edge", tr("Cả cạnh trái", "Whole left edge")], ["none", tr("Không ghim", "None")]]} value={p.pin} onChange={pin => set({ pin })} />
      <Range label="Built-in Wind Speed" hint="Vellum Solver" value={p.wind} min={0} max={12} onChange={wind => set({ wind })} />
      <Range label="Substeps" hint="Vellum Solver" value={p.substeps} min={1} max={8} onChange={substeps => set({ substeps })} />
      <Range label="Constraint Iterations" hint="Vellum Solver" value={p.iterations} min={1} max={30} onChange={iterations => set({ iterations })} />
      <Range label="Stretch ‣ Stiffness" hint={tr("bậc của 10", "power of 10")} value={p.stretch} min={0} max={8} onChange={stretch => set({ stretch })} />
      <Range label="Bend ‣ Stiffness" hint={tr("bậc của 10", "power of 10")} value={p.bend} min={-2} max={5} onChange={bend => set({ bend })} />
      <Range label="Velocity Damping" value={p.damping} min={0} max={3} step={0.5} onChange={damping => set({ damping })} />
    </Controls>
  </Interactive>;
}
