// Phần tương tác của bài "dam-dong": trạng thái, điều kiện chuyển và lực tránh nhau của một đám đông.
import { useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { Controls, PlayButton, View3D, calm, chip, random, useLoop } from "./demo.jsx";

const MAX = 400, HALF = 7, RADIUS = 0.75, START = { count: 120, distance: 1, output: "stand", avoid: 0, delay: 0.5 };
const born = count => Array.from({ length: count }, (_, i) => { const a = random(i, 1) * Math.PI * 2, r = 2.8 + random(i, 2) * (HALF - 2.8); return { x: Math.cos(a) * r, z: Math.sin(a) * r, dir: random(i, 3) * 7, goal: random(i, 4) * 7, pace: 0.85 + 0.3 * random(i, 5), phase: random(i, 6) * 7, state: "walk", wait: -1, mix: 0 }; });

function step(agents, p, dt) {
  const cells = new Map(), key = (x, z) => Math.floor(x / 0.6) * 1000 + Math.floor(z / 0.6);
  agents.forEach(a => { const k = key(a.x, a.z); cells.set(k, [...(cells.get(k) ?? []), a]); });
  let bumps = 0;
  for (const a of agents) {
    const far = Math.hypot(a.x, a.z), hit = far < p.distance;
    if (hit && a.state === "walk") { if (a.wait < 0) a.wait = p.delay * random(a.phase * 100, 8); a.wait -= dt; if (a.wait < 0) a.state = p.output; }
    if (!hit && a.state !== "walk" && far > p.distance + (a.state === "run" ? 1.8 : 0.4)) { a.state = "walk"; a.wait = -1; a.goal = Math.atan2(a.z, a.x) + (random(a.phase * 99 + far, 2) - 0.5) * 2; }
    let gx = 0, gz = 0;
    if (a.state === "walk") {
      // Đi về phía đài phun nước nhưng mỗi người lệch một chút.
      const to = Math.atan2(-a.z, -a.x) + Math.sin(a.phase + a.goal) * 0.5; gx = Math.cos(to); gz = Math.sin(to);
      if (far < RADIUS + 0.45) { gx = -a.z / far + a.x / far * 0.6; gz = a.x / far + a.z / far * 0.6; }
    } else if (a.state === "run") { gx = a.x / far * 2.4; gz = a.z / far * 2.4; }
    let px = 0, pz = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of cells.get(key(a.x + i * 0.6, a.z + j * 0.6)) ?? []) {
      if (b === a) continue;
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.001;
      if (d < 0.22) bumps++;
      if (d < 0.55) { px += dx / d * (0.55 - d); pz += dz / d * (0.55 - d); }
    }
    const f = p.avoid * 3.2, vx = (gx * a.pace * 0.75 + px * f), vz = (gz * a.pace * 0.75 + pz * f), speed = Math.min(2.2, Math.hypot(vx, vz));
    const angle = Math.atan2(vz, vx);
    if (speed > 0.12) { let turn = angle - a.dir; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); a.dir += turn * Math.min(1, dt * 7); a.x += Math.cos(a.dir) * speed * dt; a.z += Math.sin(a.dir) * speed * dt; }
    a.mix += (Math.min(1.5, speed) - a.mix) * Math.min(1, dt * 6);
    a.phase += dt * (3 + speed * 5) * (speed > 0.12 ? 1 : 0);
    const r = Math.hypot(a.x, a.z);
    if (r < RADIUS + 0.15) { a.x *= (RADIUS + 0.15) / r; a.z *= (RADIUS + 0.15) / r; }
    if (r > HALF) { a.x *= HALF / r; a.z *= HALF / r; }
  }
  return Math.round(bumps / 2);
}

export default function CrowdDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const [seen, setSeen] = useState({ walk: START.count, other: 0, bumps: 0, age: 0 });
  const agents = useRef(null), draw = useRef(null), frame = useRef(0);
  agents.current ??= born(p.count);
  const set = x => { setP(o => ({ ...o, ...x })); if (x.count) agents.current = born(x.count); if (x.output) agents.current.forEach(a => { a.state = "walk"; a.wait = -1; }); frame.current = 0; setSeen(o => ({ ...o, age: 0 })); };

  const { box, stage, failed } = useStage({ camera: [5.6, 6.4, 9.2], target: [0, 0, 0], fov: 40, floor: null }, ({ T, scene }) => {
    const plane = new T.Mesh(new T.CircleGeometry(HALF + 0.4, 64), new T.MeshStandardMaterial({ color: 0x3a4252, roughness: 1 }));
    plane.rotation.x = -Math.PI / 2;
    const basin = new T.Mesh(new T.CylinderGeometry(RADIUS, RADIUS * 1.05, 0.28, 40), new T.MeshStandardMaterial({ color: 0xaab3c2 })), water = new T.Mesh(new T.CylinderGeometry(RADIUS * 0.85, RADIUS * 0.85, 0.3, 40), new T.MeshStandardMaterial({ color: 0x4aa3e0, roughness: 0.2 })), jet = new T.Mesh(new T.ConeGeometry(0.12, 0.9, 16), new T.MeshStandardMaterial({ color: 0xbfe4fb, transparent: true, opacity: 0.8 }));
    basin.position.y = 0.14; water.position.y = 0.15; jet.position.y = 0.7;
    const ring = new T.Mesh(new T.RingGeometry(0.985, 1, 96), new T.MeshBasicMaterial({ color: 0xffc65c, side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015;
    const part = g => { const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.8 }), MAX); m.frustumCulled = false; m.setColorAt(0, new T.Color()); scene.add(m); return m; };
    const body = part(new T.CapsuleGeometry(0.085, 0.2, 3, 8).translate(0, 0.37, 0)), head = part(new T.SphereGeometry(0.07, 10, 8).translate(0, 0.62, 0)), legs = [1, -1].map(s => part(new T.BoxGeometry(0.06, 0.24, 0.06).translate(0, -0.12, 0.045 * s)));
    scene.add(plane, basin, water, jet, ring);
    const root = new T.Matrix4(), local = new T.Matrix4(), turn = new T.Matrix4(), color = new T.Color(), TONE = { walk: 0x6fa6dd, stand: 0xffc65c, run: 0xff6b4a };
    draw.current = () => {
      const list = agents.current;
      for (const m of [body, head, ...legs]) m.count = list.length;
      list.forEach((a, i) => {
        root.makeRotationY(-a.dir).setPosition(a.x, 0, a.z);
        color.setHex(TONE[a.state]);
        body.setMatrixAt(i, root); body.setColorAt(i, color); head.setMatrixAt(i, root); head.setColorAt(i, color.setHSL(0.07, 0.4, 0.45 + 0.3 * random(i, 9)));
        legs.forEach((m, k) => { turn.makeRotationZ(Math.sin(a.phase + k * Math.PI) * 0.6 * Math.min(1, a.mix)); local.makeTranslation(0, 0.25, 0).multiply(turn).premultiply(root); m.setMatrixAt(i, local); m.setColorAt(i, color.setHex(0x2a3040)); });
      });
      for (const m of [body, head, ...legs]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    };
    return ({ distance }) => { ring.scale.setScalar(distance); draw.current(); };
  }, p);
  useLoop(box, play, () => {
    const bumps = step(agents.current, p, 1 / 24);
    draw.current?.();
    stage.current?.render();
    if (++frame.current % 8 === 0) { const walk = agents.current.filter(a => a.state === "walk").length; setSeen({ walk, other: agents.current.length - walk, bumps, age: frame.current }); }
  });

  const ready = seen.age > 240, tight = seen.bumps / p.count;
  const { items, reset } = useTasks([
    { id: "ring", label: tr("Cho hơn 70% đám đông dừng lại quanh đài phun nước mà gần như không ai đè lên ai", "Get more than 70% of the crowd to stop around the fountain with almost nobody overlapping"), now: ready && p.output === "stand" && seen.other > p.count * 0.7 && tight < 0.05 },
    { id: "flee", label: tr("Cho mọi người lại gần rồi chạy bật ra xa", "Make people approach and then run away"), now: p.output === "run" && seen.age > 120 && seen.other > 5 && p.distance >= 2 },
    { id: "big", label: tr("Chạy 400 người mà vẫn còn lối đi giữa họ", "Run 400 agents and still leave gaps between them"), now: ready && p.count === 400 && tight < 0.12 },
  ]);
  const name = p.output === "run" ? "run" : "stand";
  const note = tight > 0.4 ? tr("Nhiều người đang đứng chồng lên nhau, vì trạng thái không biết gì về hàng xóm. Tăng Force Scale của Avoid.", "Many people stand inside each other, because states know nothing about neighbors. Raise the Avoid Force Scale.")
    : p.distance <= RADIUS + 0.2 ? tr("Vòng điều kiện còn nhỏ hơn đài phun nước nên không ai chạm tới nó, và không ai đổi trạng thái.", "The trigger ring is smaller than the fountain, so nobody reaches it and nobody changes state.")
      : p.output === "run" ? tr("Chạm vòng vàng thì chuyển từ walk sang run; ra đủ xa lại về walk. Bạn chỉ viết điều kiện, còn đường đi của từng người tự sinh ra.", "Crossing the yellow ring switches walk to run; far enough away they walk again. You write the condition and each path works itself out.")
        : p.delay === 0 ? tr("Max Random Delay bằng 0 nên ai chạm vòng cũng dừng ngay lập tức, nhìn như có vạch kẻ vô hình.", "With Max Random Delay at 0 everyone stops the moment they touch the ring, as if at an invisible line.")
          : tr("Mỗi người là một agent với một trạng thái. Trigger kiểm tra khoảng cách, Transition đổi trạng thái sau một khoảng trễ ngẫu nhiên.", "Each person is an agent with one state. The trigger checks distance, and the transition changes the state after a random delay.");
  return <Interactive
    title={tr("Trạng thái và điều kiện chuyển", "States and triggers")} note={note} tasks={items}
    state={`Number of Agents ${p.count}, Comparison Distance ${p.distance}, walk -> ${name}, Max Random Delay ${p.delay}, Avoid Force Scale ${p.avoid}`}
    about={tr("Xanh là walk, vàng là stand, đỏ là run. Mô phỏng rút gọn, không phải Crowd Solver.", "Blue is walk, yellow is stand, red is run. A simplified simulation, not the Crowd Solver.")}
    onReset={() => { setP(START); agents.current = born(START.count); frame.current = 0; setSeen({ walk: START.count, other: 0, bumps: 0, age: 0 }); reset(); }}
  >
    <View3D box={box} failed={failed} tall label={tr(`${p.count} người quanh đài phun nước`, `${p.count} people around a fountain`)} />
    <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3"><PlayButton play={play} onClick={() => setPlay(!play)} /><button type="button" className={chip} onClick={() => { agents.current = born(p.count); frame.current = 0; draw.current?.(); stage.current?.render(); }}>{tr("Chạy lại từ đầu", "Restart")}</button></div>
    <Facts items={[["walk", num(seen.walk)], [name, num(seen.other)], [tr("Cặp đè lên nhau", "Overlapping pairs"), num(seen.bumps)]]} />
    <Controls>
      <Range label="Comparison Distance" hint="Crowd Trigger" value={p.distance} min={0.5} max={5} step={0.25} unit=" m" onChange={distance => set({ distance })} />
      <Seg label="Output State (Crowd Transition)" options={[["stand", "stand"], ["run", "run"]]} value={p.output} onChange={output => set({ output })} />
      <Range label="Force Scale" hint="POP Steer Avoid" value={p.avoid} min={0} max={3} step={0.25} onChange={avoid => set({ avoid })} />
      <Range label="Max Random Delay" hint="Crowd Transition" value={p.delay} min={0} max={2} step={0.1} unit=" s" onChange={delay => set({ delay })} />
      <Range label="Number of Agents" hint="Crowd Source" value={p.count} min={20} max={MAX} step={20} onChange={count => set({ count })} />
    </Controls>
  </Interactive>;
}
