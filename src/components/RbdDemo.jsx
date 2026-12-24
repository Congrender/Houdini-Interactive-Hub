// Phần tương tác của bài "rbd": chia mảnh trước, rồi keo giữa các mảnh quyết định chỗ nào vỡ.
import { useEffect, useMemo, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useHub } from "../../hub/context.tsx";
import { CannotDraw, Facts, Interactive, Range, Seg, useOnScreen, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";
import { FRAMES, WALL, simulate } from "../lib/rbd-sim.js";

const START = { count: 60, dense: false, strength: 0.5, vary: 0, speed: 10 };

/** Hình lăng trụ của mọi mảnh trong một cụm, tính từ trọng tâm của cụm. */
function chunk(T, sim, body) {
  const position = [], color = [], lines = [], d = WALL.depth / 2, tint = new T.Color();
  body.members.forEach(i => {
    const ring = sim.pieces[i].poly.map(({ at }) => [at[0] - body.com[0], at[1] - body.com[1]]);
    tint.setHSL(0.09, 0.08, 0.5 + 0.16 * ((i * 0.618) % 1));
    const face = (points, shade) => points.forEach(p => { position.push(...p); color.push(tint.r * shade, tint.g * shade, tint.b * shade); });
    ring.forEach((a, k) => {
      const b = ring[(k + 1) % ring.length];
      if (k > 0 && k < ring.length - 1) { face([[...ring[0], d], [...a, d], [...b, d]], 1); face([[...ring[0], -d], [...b, -d], [...a, -d]], 1); }
      face([[...a, d], [...a, -d], [...b, -d], [...a, d], [...b, -d], [...b, d]], 0.75);
      lines.push(...a, d + 0.002, ...b, d + 0.002, ...a, -d - 0.002, ...b, -d - 0.002);
    });
  });
  const g = new T.BufferGeometry(), l = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  l.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  mesh.add(new T.LineSegments(l, new T.LineBasicMaterial({ color: 0x2a2d33 })));
  return mesh;
}

export default function RbdDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const [frame, setFrame] = useState(0);
  const [play, setPlay] = useState(false);
  const set = x => setP(o => ({ ...o, ...x }));
  const sim = useMemo(() => simulate(p), [p]);
  const picture = useMemo(() => ({ sim, frame }), [sim, frame]);

  const { box, failed } = useStage({ camera: [3.6, 2.5, 5], target: [0, 0.85, -0.6], fov: 40 }, ({ T, scene }) => {
    const wall = new T.Group();
    const ball = new T.Mesh(new T.SphereGeometry(0.22, 32, 20), new T.MeshStandardMaterial({ color: 0xff4e1b, roughness: 0.4 }));
    scene.add(wall, ball);
    let shown;
    return ({ sim, frame }) => {
      if (shown !== sim) { shown = sim; clear(wall); wall.add(...sim.bodies.map(b => chunk(T, sim, b))); }
      wall.children.forEach((m, i) => { m.position.fromArray(sim.track[i], frame * 7); m.quaternion.fromArray(sim.track[i], frame * 7 + 3); });
      ball.position.fromArray(sim.ball[frame]);
    };
  }, picture);
  const visible = useOnScreen(box);
  useEffect(() => {
    if (!play || !visible) return;
    if (frame >= FRAMES) return setPlay(false);
    const id = setTimeout(() => setFrame(f => Math.min(FRAMES, f + 1)), 1000 / 24);
    return () => clearTimeout(id);
  }, [play, visible, frame]);

  const hit = frame >= 10;
  const seen = frame >= 40, hole = sim.fallen > 0.02 && sim.fallen <= 0.4;
  const { items, reset } = useTasks([
    { id: "hole", label: tr("Bắn thủng một lỗ ở giữa mà hơn nửa bức tường vẫn đứng", "Shoot a hole in the middle while more than half the wall stands"), now: seen && hole },
    { id: "hold", label: tr("Bắn ở tốc độ 15 m/s trở lên mà không mảnh nào rơi", "Shoot at 15 m/s or faster without a single piece falling"), now: seen && p.speed >= 15 && !sim.loose },
    { id: "fine", label: tr("Cho giữa tường vỡ vụn thành ít nhất 30 mảnh rời, còn rìa vẫn đứng", "Shatter the middle into at least 30 loose pieces while the edges stand"), now: seen && hole && p.dense && sim.loose >= 30 },
  ]);
  const note = !hit ? tr("Các đường nứt đã có sẵn trước khi bắn. Keo giữa các mảnh sẽ quyết định đường nứt nào mở ra. Bấm Bắn.", "The cracks are already there before the shot. The glue between pieces decides which of them open. Press Shoot.")
    : !sim.loose ? tr("Lực ở mọi chỗ đều thấp hơn Strength nên không mối keo nào giữ mảnh bị đứt hết. Quả cầu bật lại.", "No spot gets enough force to free a piece from its glue, so the ball bounces off.")
      : sim.fallen > 0.95 ? tr("Strength thấp hơn cả lực rung truyền tới rìa, nên mọi mối keo đứt cùng lúc và tường sụp hết. Đây là lỗi hay gặp nhất.", "Strength is below even the small shock that reaches the edges, so every bond breaks at once and the wall collapses. This is the most common mistake.")
        : p.dense ? tr("Mảnh nhỏ tập trung quanh chỗ va, mảnh to ở rìa. Vỡ hai lớp như vậy vừa chi tiết đúng chỗ vừa ít mảnh phải tính.", "Small pieces sit around the impact, large ones at the edges. Fracturing in two passes puts detail where it shows and keeps the count low.")
          : p.vary >= 0.4 ? tr("Mỗi mối keo có độ bền riêng, nên mép lỗ lởm chởm và có vài mảng dính nhau rơi xuống.", "Each bond has its own strength, so the edge of the hole is ragged and some pieces fall as clumps.")
            : tr("Lực giảm dần khi ra xa chỗ va. Nơi lực lớn hơn Strength thì keo đứt, nên Strength quyết định lỗ rộng hay hẹp.", "Force drops with distance from the impact. Where it beats Strength the glue breaks, so Strength sets how wide the hole gets.");

  return <Interactive
    title={tr("Keo giữ mảnh vỡ", "Glue holding the pieces")} note={note} tasks={items}
    state={`Scatter Points ${p.count}, ${p.dense ? "dense" : "even"}, Strength ${p.strength}, Randomize ${p.vary}, ${p.speed} m/s, frame ${frame}`}
    about={tr("Mô phỏng rút gọn, không phải Bullet Solver: các mảnh rơi xuống đất nhưng không va vào nhau. Strength ở đây là số minh họa, trong Houdini thường lớn hơn nhiều.", "A simplified simulation, not Bullet Solver: pieces hit the ground but not each other. Strength uses illustrative numbers; Houdini values are usually much larger.")}
    onReset={() => { setP(START); setFrame(0); setPlay(false); reset(); }}
  >
    <div className="relative bg-[#12151c]">
      <div ref={box} role="img" aria-label={tr(`Bức tường ${sim.pieces.length} mảnh ở khung hình ${frame}`, `Wall of ${sim.pieces.length} pieces at frame ${frame}`)} className="h-[300px] w-full cursor-grab overflow-hidden sm:h-[400px]" />
      <CannotDraw show={failed} />
    </div>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hub-line px-4 py-3">
      <button type="button" onClick={() => { if (!play && frame >= FRAMES) setFrame(0); setPlay(!play); }} className="inline-flex min-h-10 items-center gap-2 rounded-hub bg-hub-accent px-4 text-sm font-semibold text-hub-on-accent">
        {play ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{play ? tr("Dừng", "Stop") : tr("Bắn", "Shoot")}
      </button>
      <div className="grow basis-52"><Range label={tr("Khung hình", "Frame")} value={frame} min={0} max={FRAMES} onChange={f => { setPlay(false); setFrame(f); }} /></div>
    </div>
    <Facts items={[[tr("Mối keo đứt", "Bonds broken"), `${num(hit ? sim.broken : 0)} / ${num(sim.bonds)}`], [tr("Mảnh rời", "Loose pieces"), `${num(hit ? sim.loose : 0)} / ${num(sim.pieces.length)}`], [tr("Tường còn đứng", "Wall standing"), `${num(hit ? Math.round((1 - sim.fallen) * 100) : 100)}%`]]} />
    <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
      <Range label="Strength" hint={tr("độ bền của keo", "how strong the glue is")} value={p.strength} min={0} max={20} step={0.5} onChange={strength => set({ strength })} />
      <Range label="Randomize Strength" hint={tr("chênh lệch giữa các mối", "difference between bonds")} value={p.vary} min={0} max={0.9} step={0.1} onChange={vary => set({ vary })} />
      <Range label="Scatter Points" hint={tr("số mảnh", "number of pieces")} value={p.count} min={20} max={140} step={10} onChange={count => set({ count })} />
      <Range label={tr("Tốc độ cầu", "Ball speed")} value={p.speed} min={2} max={20} unit=" m/s" onChange={speed => set({ speed })} />
      <Seg label={tr("Mảnh nhỏ nằm ở đâu", "Where small pieces go")} options={[["even", tr("Rải đều", "Everywhere")], ["dense", tr("Dày ở chỗ va", "Around the impact")]]} value={p.dense ? "dense" : "even"} onChange={v => set({ dense: v === "dense" })} />
    </div>
  </Interactive>;
}
