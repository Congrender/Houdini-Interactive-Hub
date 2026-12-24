// Phần tương tác của bài "tham-so-bieu-thuc": gõ biểu thức thật vào ô tham số.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";
import { compileParm } from "../lib/mini-vex.js";
import { Controls, PlayButton, View3D, chip, useLoop } from "./demo.jsx";

const REF = "../box1/sizey", START = { ty: "1.5", ry: "0", size: 1, F: 1 };
const read = text => { try { return { run: compileParm(text, [REF]) }; } catch (e) { return { error: e.say ?? { vi: "Biểu thức chưa đúng.", en: "The expression is not valid." } }; } };
const near = (a, b) => Math.abs(a - b) < 0.01;

export default function ExpressionDemo() {
  const { tr, lang } = useHub();
  const [p, setP] = useState(START);
  const [play, setPlay] = useState(false);
  const [field, setField] = useState("ty");
  const set = x => setP(o => ({ ...o, ...x }));
  const ty = useMemo(() => read(p.ty), [p.ty]), ry = useMemo(() => read(p.ry), [p.ry]);
  const at = (x, size, F) => { const v = x.run?.({ F, ch: { [REF]: size } }); return Number.isFinite(v) ? v : 0; };
  const y = at(ty, p.size, p.F), turn = at(ry, p.size, p.F);
  const picture = useMemo(() => ({ y, turn, size: p.size }), [y, turn, p.size]);

  const { box, failed } = useStage({ camera: [3, 2.2, 5.2], target: [0, 0.7, 0], fov: 38, floor: -1.6 }, ({ T, scene }) => {
    const block = new T.Mesh(new T.BoxGeometry(1.3, 1, 1.3), new T.MeshStandardMaterial({ color: 0x6fa3da, roughness: 0.6 }));
    const ball = new T.Mesh(new T.SphereGeometry(0.5, 32, 20), new T.MeshStandardMaterial({ color: 0xe9a558, roughness: 0.5 }));
    scene.add(block, ball);
    return ({ y, turn, size }) => { block.scale.y = size; block.rotation.y = (turn * Math.PI) / 180; ball.position.y = Math.max(-4, Math.min(6, y)); };
  }, picture);
  useLoop(box, play, () => setP(o => ({ ...o, F: o.F >= 96 ? 1 : o.F + 1 })));

  const sits = !!ty.run && [0.4, 1, 2.3].every(s => near(at(ty, s, 1), s / 2 + 0.5) && near(at(ty, s, 30), s / 2 + 0.5));
  const { items, reset } = useTasks([
    { id: "sit", label: tr("Cho quả cầu (bán kính 0.5) luôn nằm đúng trên mặt hộp, kể cả khi đổi Size Y", "Keep the ball (radius 0.5) exactly on top of the box, even when Size Y changes"), now: sits },
    { id: "spin", label: tr("Cho hộp quay đúng một vòng sau mỗi 48 khung hình", "Turn the box exactly once every 48 frames"), now: !!ry.run && [3, 20, 41].every(f => near(at(ry, 1, f + 48) - at(ry, 1, f), 360) && near(at(ry, 1, f + 12) - at(ry, 1, f), 90)) },
    { id: "wave", label: tr("Cho quả cầu lên xuống theo thời gian bằng sin()", "Make the ball move up and down over time with sin()"), now: !!ty.run && /sin\s*\(/.test(p.ty) && Math.abs(at(ty, 1, 10) - at(ty, 1, 25)) > 0.05 },
  ]);
  const gap = y - (p.size / 2 + 0.5), error = ty.error ?? ry.error;
  const note = error ? tr(`Lỗi trong ${ty.error ? "Translate Y" : "Rotate Y"}: ${error.vi} Houdini cũng tô đỏ ô như vậy và báo lỗi trên node.`, `Error in ${ty.error ? "Translate Y" : "Rotate Y"}: ${error.en} Houdini also turns the field red and reports it on the node.`)
    : sits ? tr("Đúng rồi: đổi Size Y bao nhiêu thì quả cầu vẫn nằm trên hộp. Tham chiếu giữ quan hệ, không phải con số.", "That is it: whatever Size Y is, the ball stays on the box. A reference keeps the relationship, not the number.")
      : /sin/.test(p.ty) ? tr("Trong biểu thức HScript, sin() nhận góc bằng độ, nên sin($F) mất 360 khung hình mới hết một nhịp. Nhân $F lên để nhanh hơn.", "In HScript expressions sin() takes degrees, so sin($F) needs 360 frames for one wave. Multiply $F to speed it up.")
        : p.ty.includes("ch(") ? tr(`Ô này đang đọc Size Y của hộp. Quả cầu lệch ${gap.toFixed(2)} so với mặt hộp.`, `This field now reads the Size Y of the box. The ball is off by ${gap.toFixed(2)} from the top of the box.`)
          : p.ry.includes("$F") ? tr("$F là số khung hình hiện tại, nên giá trị đổi theo thời gian mà không cần keyframe.", "$F is the current frame number, so the value changes over time without keyframes.")
            : near(gap, 0) ? tr("Quả cầu đang nằm đúng chỗ, nhưng chỉ là trùng số. Kéo Size Y để thấy nó lệch.", "The ball sits right now, but only by coincidence. Drag Size Y and see it come off.")
              : tr("Số cố định không biết hộp cao bao nhiêu. Hãy thay nó bằng một tham chiếu.", "A fixed number does not know how tall the box is. Replace it with a reference.");
  const insert = text => setP(o => ({ ...o, [field]: /^\s*0?\s*$/.test(o[field]) ? text : /[-+*/(]\s*$/.test(o[field]) ? o[field] + text : `${o[field]} + ${text}` }));
  const input = (key, label, result, value) => <div>
    <label className="flex items-baseline justify-between gap-2 text-sm" htmlFor={`parm-${key}`}><b className="font-semibold">{label}</b><span className="font-mono text-[13px]">= {result.error ? tr("lỗi", "error") : value.toFixed(2)}</span></label>
    <input id={`parm-${key}`} value={p[key]} spellCheck={false} autoCapitalize="off" autoComplete="off" onFocus={() => setField(key)} onChange={e => set({ [key]: e.target.value })} aria-invalid={!!result.error}
      className={"mt-1 h-10 w-full rounded-hub border bg-hub-sunken px-3 font-mono text-[14px] " + (result.error ? "border-hub-danger text-hub-danger" : /[$(]/.test(p[key]) ? "border-hub-ok" : "border-hub-line")} />
  </div>;

  return <Interactive
    title={tr("Gõ biểu thức vào ô tham số", "Type an expression into a parameter")} note={note} tasks={items}
    state={`Translate Y "${p.ty}", Rotate Y "${p.ry}", Size Y ${p.size}, $F ${p.F}, ${lang}`}
    about={tr("Hiểu một phần nhỏ của HScript: $F, $T, ch(), sin, cos, fit, min, max và các phép tính. Không phải Houdini thật.", "Understands a small part of HScript: $F, $T, ch(), sin, cos, fit, min, max and arithmetic. Not real Houdini.")}
    onReset={() => { setP(START); setPlay(false); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Quả cầu và cái hộp", "Ball and box")} />
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-hub-line px-4 py-3">
      <PlayButton play={play} onClick={() => setPlay(!play)} />
      <div className="grow basis-52"><Range label="$F" hint={tr("khung hình", "frame")} value={p.F} min={1} max={96} onChange={F => { setPlay(false); set({ F }); }} /></div>
    </div>
    <Facts items={[[tr("Mặt trên của hộp", "Top of the box"), (p.size / 2).toFixed(2)], [tr("Đáy quả cầu", "Bottom of the ball"), (y - 0.5).toFixed(2)], [tr("Hở hoặc lún", "Gap or overlap"), gap.toFixed(2)]]} />
    <Controls>
      {input("ty", tr("Quả cầu ‣ Translate Y", "Ball ‣ Translate Y"), ty, y)}
      {input("ry", tr("Hộp ‣ Rotate Y", "Box ‣ Rotate Y"), ry, turn)}
      <Range label={tr("Hộp ‣ Size Y", "Box ‣ Size Y")} value={p.size} min={0.4} max={2.6} step={0.1} onChange={size => set({ size })} />
      <div><div className="text-sm font-semibold">{tr(`Chèn vào ${field === "ty" ? "Translate Y" : "Rotate Y"}`, `Insert into ${field === "ty" ? "Translate Y" : "Rotate Y"}`)}</div>
        <div className="mt-1 flex flex-wrap gap-1">{[`ch("${REF}")`, "$F", "sin($F * 10)"].map(x => <button key={x} type="button" onClick={() => insert(x)} className={chip + " font-mono"}>{x}</button>)}</div></div>
    </Controls>
  </Interactive>;
}
