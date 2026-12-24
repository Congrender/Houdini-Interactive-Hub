// Phần tương tác của bài "vex": viết VEX thật (một phần nhỏ của ngôn ngữ) và xem nó chạy trên từng điểm.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { compileVex } from "../lib/mini-vex.js";
import { PlayButton, View3D, calm, chip, chipOn, useLoop } from "./demo.jsx";

const N = 50, SIZE = 5;
const SAMPLES = {
  wave: { vi: "Sóng theo X", en: "Wave along X", code: "float amp = chf('amp');\nfloat freq = chf('freq');\n@P.y += sin(@P.x * freq) * amp;" },
  color: { vi: "Màu theo độ cao", en: "Color by height", code: "@P.y += noise(@P * 1.5) * chf('amp');\nfloat h = fit(@P.y, 0, chf('amp'), 0, 1);\n@Cd = set(h, 0.3, 1 - h);" },
  hill: { vi: "Đồi nhiễu", en: "Noise hills", code: "@P.y = noise(@P * chf('freq')) * chf('amp') - 0.5;\n@Cd = fit01(@P.y, 0.4, 1);" },
};
const START = { code: SAMPLES.wave.code, ch: { amp: 0.3, freq: 3 }, time: 0 };
const compile = code => { try { return { run: compileVex(code) }; } catch (e) { return { error: e.say ?? { vi: "Đoạn mã chưa đúng.", en: "The code is not valid." } }; } };
const one = (run, P, i, env) => { const q = { P: [...P], N: [0, 1, 0], ptnum: i }; run.run(q, env); return q; };

export default function VexDemo() {
  const { tr, lang, num } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(() => !calm());
  const { run, error } = useMemo(() => compile(p.code), [p.code]);
  const [good, setGood] = useState(() => run);
  if (run && good !== run) setGood(() => run);
  // Đang gõ dở thì giữ hình của lần chạy được gần nhất, như khi node báo lỗi.
  const active = run ?? good;
  const env = { Time: p.time, Frame: Math.round(p.time * 24) + 1, numpt: N * N, ch: p.ch };
  const points = useMemo(() => Array.from({ length: N * N }, (_, i) => one(active, [((i % N) / (N - 1) - 0.5) * SIZE, 0, (Math.floor(i / N) / (N - 1) - 0.5) * SIZE], i, env)), [active, p.ch, p.time]);

  const { box, failed } = useStage({ camera: [3.6, 3.7, 6], target: [0, 0, 0], fov: 38, floor: -1.6 }, ({ T, scene }) => {
    const mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: T.DoubleSide }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    const c = new T.Color();
    return points => {
      const position = new Float32Array(N * N * 3), color = new Float32Array(N * N * 3), index = [];
      points.forEach((q, i) => { position.set(q.P.map(x => (Number.isFinite(x) ? Math.max(-20, Math.min(20, x)) : 0)), i * 3); c.setRGB(...(q.Cd ?? [0.62, 0.66, 0.74]).map(x => Math.max(0, Math.min(1, x || 0))), T.SRGBColorSpace); color.set([c.r, c.g, c.b], i * 3); });
      for (let z = 0; z < N - 1; z++) for (let x = 0; x < N - 1; x++) { const a = z * N + x, q = [a, a + N, a + 1, a + N + 1]; if (!q.some(i => points[i].removed)) index.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
      const g = mesh.geometry;
      g.setAttribute("position", new T.BufferAttribute(position, 3));
      g.setAttribute("color", new T.BufferAttribute(color, 3));
      g.setIndex(index);
      g.computeVertexNormals();
    };
  }, points);
  const moves = /@(Time|Frame)\b/.test(p.code);
  useLoop(box, play && moves, () => setP(o => ({ ...o, time: (o.time + 1 / 24) % 20 })));

  // Chấm bằng cách chạy đoạn mã trên vài điểm thử, nên viết kiểu nào cũng được.
  const check = useMemo(() => {
    if (!run) return {};
    const at = (x, z, t = p.time) => one(run, [x, 0, z], 5, { ...env, Time: t, Frame: t * 24 + 1 }), y = (...a) => at(...a).P[1];
    const rings = [0.5, 1, 1.4, 1.9], same = rings.every(r => Math.abs(y(r, 0) - y(0, r)) < 1e-4 && Math.abs(y(r, 0) - y(-r * 0.6, r * 0.8)) < 1e-4);
    const heights = Array.from({ length: 40 }, (_, i) => y(i * 0.06, 0)), turns = heights.filter((h, i) => i > 0 && i < 39 && (h - heights[i - 1]) * (heights[i + 1] - h) < 0).length;
    const gone = points.filter(q => q.removed).length;
    return { ripple: same && turns >= 2, moving: rings.some(r => Math.abs(y(r, 0.3, 1) - y(r, 0.3, 1.4)) > 0.01), cut: gone > N * N * 0.1 && gone < N * N * 0.9 && points.every(q => q.removed || q.P[1] >= -1e-6) };
  }, [run, p.ch, points]);
  const { items, reset } = useTasks([
    { id: "ripple", label: tr("Đổi sóng thẳng thành gợn tròn lan từ tâm. Gợi ý: length(@P)", "Turn the straight wave into rings from the center. Hint: length(@P)"), now: !!check.ripple },
    { id: "move", label: tr("Cho sóng chạy theo thời gian bằng @Time", "Make the wave travel over time with @Time"), now: !!check.moving },
    { id: "cut", label: tr("Xóa mọi điểm nằm dưới mặt phẳng y = 0 bằng removepoint", "Delete every point below y = 0 with removepoint"), now: !!check.cut },
  ]);
  const removed = points.filter(q => q.removed).length, ys = points.filter(q => !q.removed).map(q => q.P[1]);
  const note = error ? tr(`Lỗi: ${error.vi} Hình vẫn giữ kết quả của lần chạy đúng gần nhất.`, `Error: ${error.en} The picture keeps the last result that worked.`)
    : check.cut ? tr(`removepoint đã xóa ${num(removed)} điểm. Mặt nào mất một điểm thì mất luôn cả mặt.`, `removepoint deleted ${num(removed)} points. A face that loses a point is gone too.`)
      : check.ripple ? tr("length(@P) là khoảng cách tới tâm. Mọi điểm cách tâm như nhau nhận cùng một độ cao, nên thành vòng tròn.", "length(@P) is the distance to the center. Points at the same distance get the same height, so you see rings.")
        : check.moving ? tr("@Time tăng dần nên cùng một công thức cho kết quả khác ở mỗi khung hình.", "@Time keeps growing, so the same formula gives a new result on every frame.")
          : active.written.includes("Cd") ? tr("Mã chạy riêng cho từng điểm, nên mỗi điểm tự tính @Cd của nó từ @P của chính nó.", "The code runs once per point, so each point works out its own @Cd from its own @P.")
            : tr(`Đoạn mã này chạy ${num(N * N)} lần, mỗi điểm một lần. @P là vị trí của điểm đang chạy.`, `This code runs ${num(N * N)} times, once per point. @P is the position of the point being run.`);
  const lines = p.code.split("\n").length;
  return <Interactive
    title={tr("Viết VEX cho từng điểm", "Write VEX for every point")} note={note} tasks={items}
    state={`${p.code.replace(/\n/g, " ")} | ${JSON.stringify(p.ch)}`}
    about={tr("Chỉ hiểu một phần nhỏ của VEX: phép tính, if, float, vector, chf và khoảng 20 hàm thường dùng. Không phải Houdini thật.", "Understands a small part of VEX: arithmetic, if, float, vector, chf and about 20 common functions. Not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Lưới 50 × 50 điểm sau khi chạy mã", "Grid of 50 × 50 points after the code runs")} />
    <Facts items={[[tr("Điểm", "Points"), num(N * N - removed)], [tr("@P.y thấp nhất", "Lowest @P.y"), ys.length ? Math.min(...ys).toFixed(2) : "-"], [tr("@P.y cao nhất", "Highest @P.y"), ys.length ? Math.max(...ys).toFixed(2) : "-"]]} />
    <div className="grid gap-4 p-4 sm:grid-cols-[1.5fr_1fr]">
      <div>
        <label htmlFor="vexpression" className="text-sm font-semibold">Attribute Wrangle ‣ VEXpression</label>
        <textarea id="vexpression" value={p.code} rows={Math.max(5, Math.min(12, lines + 1))} spellCheck={false} autoCapitalize="off" autoCorrect="off" onChange={e => setP(o => ({ ...o, code: e.target.value }))} aria-invalid={!!error}
          className={"mt-1 block w-full resize-y rounded-hub border bg-hub-sunken px-3 py-2 font-mono text-[14px] leading-6 " + (error ? "border-hub-danger" : "border-hub-line")} />
      </div>
      <div className="space-y-3">
        <div><div className="text-sm font-semibold">{tr("Đoạn mẫu", "Samples")}</div><div className="mt-1 flex flex-wrap gap-1">{Object.entries(SAMPLES).map(([k, s]) => <button key={k} type="button" aria-pressed={p.code === s.code} className={p.code === s.code ? chipOn : chip} onClick={() => setP(o => ({ ...o, code: s.code }))}>{s[lang]}</button>)}</div></div>
        {active.channels.map(c => <Range key={c} label={`chf('${c}')`} value={p.ch[c] ?? 0} min={0} max={/amp|scale/i.test(c) ? 2 : 10} step={0.05} onChange={v => setP(o => ({ ...o, ch: { ...o.ch, [c]: v } }))} />)}
        {moves && <PlayButton play={play} onClick={() => setPlay(!play)} />}
      </div>
    </div>
  </Interactive>;
}
