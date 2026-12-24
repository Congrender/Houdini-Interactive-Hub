// Phần tương tác của bài "hda": một định nghĩa, nhiều bản dùng, và chỉ tham số được đưa ra ngoài mới chỉnh được.
import { useMemo, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, useTasks } from "../../hub/sandbox.tsx";
import { clear, useStage } from "../../hub/stage.ts";
import { View3D, chip, chipOn, random } from "./demo.jsx";

const PARMS = {
  floors: { node: "copy1", label: { vi: "Số tầng", en: "Floors" }, min: 1, max: 12, step: 1, value: 5 },
  width: { node: "box1", label: { vi: "Bề rộng", en: "Width" }, min: 0.6, max: 1.6, step: 0.1, value: 1 },
  taper: { node: "ramp1", label: { vi: "Thu nhỏ lên đỉnh", en: "Taper" }, min: 0, max: 0.8, step: 0.1, value: 0 },
  seed: { node: "windows1", label: { vi: "Seed cửa sổ", en: "Window seed" }, min: 0, max: 20, step: 1, value: 0 },
};
const KEYS = Object.keys(PARMS), START = { inside: Object.fromEntries(KEYS.map(k => [k, PARMS[k].value])), promoted: [], copies: [{}, {}, {}], pick: 0 };

export default function HdaDemo() {
  const { tr, lang } = useHub();
  const [p, setP] = useState(START);
  const [tab, setTab] = useState("inside");
  const set = x => setP(o => ({ ...o, ...x }));
  // Bản nào chưa đổi một tham số thì vẫn dùng giá trị mặc định trong định nghĩa.
  const buildings = useMemo(() => p.copies.map(c => Object.fromEntries(KEYS.map(k => [k, p.promoted.includes(k) ? c[k] ?? p.inside[k] : p.inside[k]]))), [p]);
  const picture = useMemo(() => ({ buildings, pick: p.pick }), [buildings, p.pick]);

  const { box, failed } = useStage({ camera: [2.4, 2.9, 6.6], target: [0, 1, 0], fov: 38 }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    return ({ buildings, pick }) => {
      clear(group);
      buildings.forEach(({ floors, width, taper, seed }, b) => {
        const x = (b - 1) * 2, tone = [0x7296bf, 0xbf9a72, 0x86ab8d][b];
        for (let f = 0; f < floors; f++) {
          const w = width * (1 - taper * (f / 12)), y = f * 0.26 + 0.12;
          const slab = new T.Mesh(new T.BoxGeometry(w, 0.22, w), new T.MeshStandardMaterial({ color: tone, roughness: 0.8 }));
          slab.position.set(x, y, 0);
          group.add(slab);
          for (let k = 0; k < 4; k++) for (const side of [0, 1]) {
            const lit = random(f * 8 + k * 2 + side, seed * 3 + 1) > 0.5;
            const pane = new T.Mesh(new T.BoxGeometry(w * 0.15, 0.11, 0.01), new T.MeshBasicMaterial({ color: lit ? 0xffdf8f : 0x1c2430 }));
            const off = (k - 1.5) * w * 0.23;
            side ? (pane.position.set(x + w / 2 + 0.003, y, off), pane.rotation.y = Math.PI / 2) : pane.position.set(x + off, y, w / 2 + 0.003);
            group.add(pane);
          }
        }
        if (b === pick) { const ring = new T.Mesh(new T.RingGeometry(1.12 * 0.9, 1.12 * 0.95, 48), new T.MeshBasicMaterial({ color: 0xff7a45, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.01, 0); group.add(ring); }
      });
    };
  }, picture);

  const unlike = new Set(buildings.map(b => JSON.stringify(b))).size, changed = KEYS.filter(k => p.inside[k] !== PARMS[k].value);
  const { items, reset } = useTasks([
    { id: "three", label: tr("Làm ba tòa nhà khác nhau từ cùng một asset", "Make three different buildings from one asset"), now: unlike === 3 },
    { id: "all", label: tr("Sửa một lần mà cả ba tòa nhà cùng đổi", "Change all three buildings with a single edit"), now: changed.some(k => p.copies.every(c => c[k] === undefined || !p.promoted.includes(k))) },
    { id: "hide", label: tr("Đưa ra đúng hai tham số và giữ hai cái còn lại bên trong", "Promote exactly two parameters and keep the other two inside"), now: p.promoted.length === 2 },
  ]);
  const note = !p.promoted.length ? tr("Chưa có tham số nào ở ngoài. Người dùng asset chỉ đặt được nó vào cảnh, không chỉnh được gì.", "No parameter is outside yet. People using the asset can place it, but not adjust anything.")
    : unlike > 1 ? tr("Định nghĩa vẫn chỉ có một. Mỗi bản chỉ nhớ những giá trị bạn đã đổi trên nó.", "There is still only one definition. Each copy remembers only the values you changed on it.")
      : p.promoted.length === 4 ? tr("Đưa hết ra ngoài thì asset linh hoạt nhưng khó dùng. Hãy chỉ để lại những gì người khác thật sự cần.", "Promoting everything makes the asset flexible but harder to use. Leave out only what others really need.")
        : tr("Tham số đã đưa ra ngoài hiện trên từng bản. Chọn một tòa nhà rồi chỉnh riêng nó.", "Promoted parameters now appear on each copy. Select a building and change just that one.");
  const row = (k, value, onChange, extra) => <div key={k}>{extra}<Range label={PARMS[k].label[lang]} hint={tab === "inside" ? PARMS[k].node : undefined} value={value} min={PARMS[k].min} max={PARMS[k].max} step={PARMS[k].step} onChange={onChange} /></div>;
  return <Interactive
    title={tr("Đóng gói một công cụ", "Packaging a tool")} note={note} tasks={items}
    state={`inside ${JSON.stringify(p.inside)}, promoted ${p.promoted.join(" ") || "-"}, copies ${JSON.stringify(p.copies)}`}
    about={tr("Mô phỏng khái niệm, không phải Houdini thật. Phần “Bên trong” ứng với việc mở khóa asset, sửa rồi lưu định nghĩa.", "A concept simulation, not real Houdini. “Inside” stands for unlocking the asset, editing it and saving the definition.")}
    onReset={() => { setP(START); setTab("inside"); reset(); }}
  >
    <View3D box={box} failed={failed} label={tr("Ba tòa nhà dùng chung một asset", "Three buildings using one asset")} />
    <Facts items={[[tr("Định nghĩa", "Definitions"), "1"], [tr("Bản đang dùng", "Copies in use"), "3"], [tr("Tham số ở ngoài", "Promoted parameters"), `${p.promoted.length} / 4`]]} />
    <div className="p-4">
      <div role="group" aria-label={tr("Đang chỉnh ở đâu", "Where you are editing")} className="mb-4 flex flex-wrap gap-1">
        <button type="button" aria-pressed={tab === "inside"} className={tab === "inside" ? chipOn : chip} onClick={() => setTab("inside")}>{tr("Bên trong asset", "Inside the asset")}</button>
        {[0, 1, 2].map(i => <button key={i} type="button" aria-pressed={tab === i} className={tab === i ? chipOn : chip} onClick={() => { setTab(i); set({ pick: i }); }}>building{i + 1}</button>)}
      </div>
      {tab === "inside" ? <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{KEYS.map(k => row(k, p.inside[k], v => set({ inside: { ...p.inside, [k]: v } }),
        <label className="float-right ml-3 flex min-h-8 cursor-pointer items-center gap-1.5 text-[13px]"><input type="checkbox" checked={p.promoted.includes(k)} onChange={() => set({ promoted: p.promoted.includes(k) ? p.promoted.filter(x => x !== k) : [...p.promoted, k] })} className="size-4 accent-hub-accent" />{tr("đưa ra ngoài", "promote")}</label>))}</div>
        : p.promoted.length ? <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{KEYS.filter(k => p.promoted.includes(k)).map(k => row(k, p.copies[tab][k] ?? p.inside[k], v => set({ copies: p.copies.map((c, i) => (i === tab ? { ...c, [k]: v } : c)) })))}</div>
          : <p className="text-sm text-hub-muted">{tr("Bảng tham số trống. Quay lại “Bên trong asset” và đưa vài tham số ra ngoài.", "The parameter panel is empty. Go back to “Inside the asset” and promote a few parameters.")}</p>}
    </div>
  </Interactive>;
}
