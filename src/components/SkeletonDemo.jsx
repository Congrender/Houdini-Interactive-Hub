// Phần tương tác thứ hai của bài "apex": trong KineFX, khớp là point và quan hệ cha con là polyline.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { Controls, chip, chipOn, useCanvas } from "./demo.jsx";

const JOINTS = [["hips", [0, 1], -1], ["spine", [0, 1.9], 0], ["head", [0, 2.6], 1], ["shoulder_L", [0.45, 1.85], 1], ["elbow_L", [1.15, 1.45], 3], ["wrist_L", [1.85, 1.7], 4], ["hand_L", [2.2, 1.85], 5], ["knee_L", [0.25, 0.5], 0], ["foot_L", [0.3, 0.02], 7]].map(([name, P, parent]) => ({ name, P, parent }));
const ZERO = JOINTS.map(() => 0), START = { active: 4, mode: "rotate", angle: ZERO, move: JOINTS.map(() => [0, 0]), cut: [] };

/** Vị trí khớp: xoay truyền từ cha xuống con, còn dời @P chỉ đổi đúng một điểm. */
function solve(p) {
  const out = [];
  JOINTS.forEach((j, i) => {
    const linked = j.parent >= 0 && !p.cut.includes(i), up = linked ? out[j.parent] : null;
    if (!up) { out[i] = { at: j.P, turn: p.angle[i], parent: -1 }; return; }
    const from = JOINTS[j.parent].P, a = up.turn * Math.PI / 180, [x, y] = [j.P[0] - from[0], j.P[1] - from[1]];
    out[i] = { at: [up.at[0] + x * Math.cos(a) - y * Math.sin(a), up.at[1] + x * Math.sin(a) + y * Math.cos(a)], turn: up.turn + p.angle[i], parent: j.parent };
  });
  return out.map((o, i) => ({ ...o, at: [o.at[0] + p.move[i][0], o.at[1] + p.move[i][1]] }));
}
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export default function SkeletonDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const pose = useMemo(() => solve(p), [p]);
  const { canvas } = useCanvas((g, w, h) => {
    const k = Math.min(w / 6.4, h / 3.9), at = ([x, y]) => [w * 0.42 + x * k, h - 0.25 * k - y * k];
    g.fillStyle = "#12151c"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2b3444"; g.lineWidth = 2; g.beginPath(); g.moveTo(...at([-5, 0])); g.lineTo(...at([9, 0])); g.stroke();
    // Tư thế gốc, mờ phía sau.
    g.strokeStyle = "#3a465c"; g.lineWidth = 2; g.setLineDash([5, 5]);
    JOINTS.forEach(j => { if (j.parent >= 0) { g.beginPath(); g.moveTo(...at(JOINTS[j.parent].P)); g.lineTo(...at(j.P)); g.stroke(); } });
    g.setLineDash([]);
    pose.forEach((o, i) => {
      if (o.parent < 0) return;
      const a = at(pose[o.parent].at), b = at(o.at), [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, r = 0.09 * k, m = [a[0] + dx * 0.18, a[1] + dy * 0.18], n = [-dy / l * r, dx / l * r];
      g.fillStyle = i >= 3 && i <= 6 ? "#e2ad53" : "#8f9db8"; g.beginPath(); g.moveTo(...a); g.lineTo(m[0] + n[0], m[1] + n[1]); g.lineTo(...b); g.lineTo(m[0] - n[0], m[1] - n[1]); g.closePath(); g.fill();
    });
    g.font = `${Math.max(11, 0.15 * k)}px sans-serif`;
    pose.forEach((o, i) => { const [x, y] = at(o.at), on = i === p.active; g.fillStyle = on ? "#ff5a36" : o.parent < 0 ? "#7cc4ff" : "#fff"; g.beginPath(); g.arc(x, y, on ? 8 : 5.5, 0, 7); g.fill(); g.fillStyle = on ? "#ffb39f" : "#aab4c8"; const left = i < 3; g.textAlign = left ? "right" : "left"; g.fillText(`${i} ${JOINTS[i].name}`, x + (left ? -12 : 11), y + (left ? 4 : 17)); });
    g.textAlign = "left";
  }, [pose, p.active]);
  const pickAt = e => { const r = e.currentTarget.getBoundingClientRect(), k = Math.min(r.width / 6.4, r.height / 3.9), x = (e.clientX - r.left - r.width * 0.42) / k, y = (r.height - 0.25 * k - (e.clientY - r.top)) / k; const near = pose.map((o, i) => [gap(o.at, [x, y]), i]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < 0.4) set({ active: near[1] }); };

  const i = p.active, name = JOINTS[i].name, linked = pose[i].parent >= 0;
  const edit = (axis, v) => set({ move: p.move.map((m, k) => (k === i ? (axis ? [m[0], v] : [v, m[1]]) : m)) });
  const straight = solve({ ...p, move: START.move }), elbowOnly = gap(p.move[4], [0, 0]) >= 0.3 && gap(pose[6].at, straight[6].at) < 0.01;
  const { items, reset } = useTasks([
    { id: "raise", label: tr("Giơ bàn tay cao hơn đầu chỉ bằng cách xoay một khớp", "Raise the hand above the head by rotating a single joint"), now: pose[6].at[1] > pose[2].at[1] + 0.05 && p.angle.filter(Boolean).length === 1 && !p.cut.length && p.move.every(m => !m[0] && !m[1]) },
    { id: "point", label: tr("Dời riêng khuỷu tay ít nhất 0.3 mà cổ tay và bàn tay đứng yên", "Move only the elbow by at least 0.3 while wrist and hand stay put"), now: elbowOnly },
    { id: "cut", label: tr("Làm cổ tay không còn đi theo khi xoay khuỷu tay", "Stop the wrist from following when the elbow rotates"), now: p.cut.includes(5) && p.angle[4] !== 0 },
  ]);
  const note = p.cut.includes(5) && p.angle[4] !== 0 ? tr("Xóa đoạn polyline thì cổ tay thành khớp gốc mới. Khuỷu xoay nhưng không còn đường nào truyền chuyển động xuống bàn tay.", "With the polyline gone, the wrist becomes a new root. The elbow turns, but nothing carries the motion to the hand anymore.")
    : p.cut.length ? tr("Khớp màu xanh không còn cha: nó là gốc của một skeleton riêng, dù vẫn nằm trong cùng geometry.", "The blue joint has no parent: it is the root of its own skeleton, although it is still in the same geometry.")
      : p.mode === "move" ? tr("Sửa @P bằng Edit SOP hay Wrangle thường: chỉ điểm đó dời đi, xương hai bên dài ra. Với hình học thì khớp chỉ là một điểm như mọi điểm khác.", "Editing @P with a plain Edit SOP or Wrangle moves just that point, and the bones beside it stretch. To geometry, a joint is a point like any other.")
        : p.angle.some(Boolean) ? tr("Rig Pose xoay khớp rồi truyền xuống mọi khớp con theo chiều cha tới con, nên cả nhánh đi theo và xương giữ nguyên độ dài.", "Rig Pose turns a joint and passes it down from parent to child, so the whole branch follows and bones keep their length.")
          : tr("Mỗi chấm là một point có @name. Bấm vào một khớp rồi xoay nó.", "Every dot is a point with a @name. Click a joint, then rotate it.");
  return <Interactive
    title={tr("Bộ xương là hình học", "A skeleton is geometry")} note={note} tasks={items}
    state={`${name}, ${p.mode}, rotate ${p.angle}, move ${p.move.join(";")}, cut ${p.cut}`}
    about={tr("Nét đứt là tư thế gốc. Mô phỏng 2D, không phải Houdini thật.", "Dashed lines show the rest pose. A 2D simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <canvas ref={canvas} onClick={pickAt} role="img" aria-label={tr("Bộ xương người nhìn từ phía trước", "A human skeleton from the front")} className="block h-[280px] w-full cursor-pointer sm:h-[380px]" />
    <Controls>
      <div className="sm:col-span-2"><div className="text-sm font-semibold">{tr("Khớp đang chọn", "Selected joint")}</div><div className="mt-1 flex flex-wrap gap-1">{JOINTS.map((j, k) => <button key={j.name} type="button" aria-pressed={k === i} className={k === i ? chipOn : chip} onClick={() => set({ active: k })}>{j.name}</button>)}</div></div>
      <Seg label={tr("Sửa bằng", "Edit with")} options={[["rotate", "Rig Pose"], ["move", tr("Dời @P", "Move @P")]]} value={p.mode} onChange={mode => set({ mode })} />
      {p.mode === "rotate" ? <Range label={tr(`Xoay ${name}`, `Rotate ${name}`)} value={p.angle[i]} min={-150} max={150} step={5} unit="°" onChange={v => set({ angle: p.angle.map((a, k) => (k === i ? v : a)) })} />
        : <div className="space-y-2"><Range label={`@P.x ${name}`} value={p.move[i][0]} min={-1} max={1} step={0.05} onChange={v => edit(0, v)} /><Range label={`@P.y ${name}`} value={p.move[i][1]} min={-1} max={1} step={0.05} onChange={v => edit(1, v)} /></div>}
      {JOINTS[i].parent >= 0 && <button type="button" className={chip + " justify-self-start"} onClick={() => set({ cut: linked ? [...p.cut, i] : p.cut.filter(k => k !== i) })}>{linked ? tr(`Xóa polyline ${JOINTS[JOINTS[i].parent].name} – ${name}`, `Delete polyline ${JOINTS[JOINTS[i].parent].name} – ${name}`) : tr(`Nối lại với ${JOINTS[JOINTS[i].parent].name}`, `Connect to ${JOINTS[JOINTS[i].parent].name} again`)}</button>}
    </Controls>
    <div className="px-4 pb-4"><div className="overflow-x-auto rounded-hub border border-hub-line">
      <table className="w-full whitespace-nowrap font-mono text-[12px]"><caption className="sr-only">Geometry Spreadsheet, Points</caption>
        <thead className="bg-hub-sunken"><tr>{["ptnum", "name", "P.x", "P.y", tr("cha", "parent")].map(c => <th key={c} className="px-2 py-1 text-left">{c}</th>)}</tr></thead>
        <tbody>{pose.map((o, k) => <tr key={k} className={"border-t border-hub-line" + (k === i ? " bg-hub-accent-soft" : "")}><td className="px-2 py-1">{k}</td><td className="px-2 py-1">{JOINTS[k].name}</td><td className="px-2 py-1">{o.at[0].toFixed(2)}</td><td className="px-2 py-1">{o.at[1].toFixed(2)}</td><td className="px-2 py-1">{o.parent < 0 ? tr("không có", "none") : JOINTS[o.parent].name}</td></tr>)}</tbody></table>
    </div></div>
  </Interactive>;
}
