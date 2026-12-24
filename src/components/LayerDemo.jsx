// Phần tương tác của bài "usd-nang-cao": nhiều layer cùng nói về một prim, layer mạnh nhất thắng.
import { useMemo, useState } from "react";
import { ArrowUpDown, Eye, EyeOff } from "lucide-react";
import { useHub } from "../../hub/context.tsx";
import { CannotDraw, Interactive, Seg, useTasks } from "../../hub/sandbox.tsx";
import { useStage } from "../../hub/stage.ts";

const COLORS = { blue: "#3f7fd6", clean: "#d9b27c", rusty: "#8a3f1d" };
const PROPS = ["color", "x", "exposure"];
const START = { order: ["shot", "set"], off: [], look: "clean" };

export default function LayerDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));

  const layers = {
    shot: { file: "shot.usd", via: "Sublayer", color: "blue", x: 1.4, exposure: 1.5 },
    set: { file: "set.usd", via: "Sublayer", x: -1.2, exposure: -1.5 },
    asset: { file: "crate.usd", via: "Reference", color: p.look, x: 0 },
  };
  const stack = [...p.order, "asset"];
  const wins = Object.fromEntries(PROPS.map(k => [k, stack.find(id => !p.off.includes(id) && layers[id][k] !== undefined)]));
  const { color: colorFrom, x: xFrom, exposure: lightFrom } = wins;
  const picture = useMemo(() => ({
    color: colorFrom ? COLORS[layers[colorFrom].color] : "#8b919c",
    x: xFrom ? layers[xFrom].x : 0,
    exposure: lightFrom ? layers[lightFrom].exposure : 0,
    exists: !p.off.includes("asset"),
  }), [colorFrom, xFrom, lightFrom, p.look, p.off]);

  const { box, failed } = useStage({ camera: [2.6, 2.3, 5], target: [0, 0.55, 0], fov: 36 }, ({ T, scene }) => {
    const lamp = scene.children.find(o => o.isDirectionalLight), sky = scene.children.find(o => o.isHemisphereLight);
    const ground = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({ color: 0x565e6d, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.005;
    scene.add(ground);
    // Thùng gỗ: một khối lõi, khung ở mọi cạnh.
    const crate = new T.Group(), core = new T.MeshStandardMaterial({ roughness: 0.8 }), frame = new T.MeshStandardMaterial({ roughness: 0.7 });
    const add = (s, at, m) => { const b = new T.Mesh(new T.BoxGeometry(...s), m); b.position.set(...at); crate.add(b); };
    add([0.92, 0.92, 0.92], [0, 0.5, 0], core);
    for (const a of [-0.44, 0.44]) for (const b of [-0.44, 0.44]) {
      add([1, 0.12, 0.12], [0, 0.5 + a, b], frame);
      add([0.12, 1, 0.12], [a, 0.5, b], frame);
      add([0.12, 0.12, 1], [a, 0.5 + b, 0], frame);
    }
    crate.rotation.y = 0.35;
    scene.add(crate);
    return ({ color, x, exposure, exists }) => {
      crate.visible = exists;
      crate.position.x = x;
      core.color.set(color).multiplyScalar(0.7);
      frame.color.set(color);
      lamp.intensity = 1.8 * 2 ** exposure;
      sky.intensity = 0.7 * 2 ** (exposure / 2);
    };
  }, picture);

  const { items, reset } = useTasks([
    { id: "look", label: tr("Cho thùng hiện màu gỉ của Variant Set “look”", "Make the crate show the rusty color from the “look” Variant Set"), now: colorFrom === "asset" && p.look === "rusty" },
    { id: "order", label: tr("Cho ánh sáng của set.usd thắng mà không tắt layer nào", "Let the light in set.usd win without muting any layer"), now: lightFrom === "set" && !p.off.length },
    { id: "home", label: tr("Đưa thùng về vị trí gốc trong file asset", "Put the crate back at its original position from the asset file"), now: xFrom === "asset" },
  ]);
  const note = p.off.includes("asset") ? tr("Tắt file asset thì thùng biến mất. Các layer phía trên vẫn còn ý kiến về vị trí và màu, nhưng không còn hình nào để áp vào.", "Mute the asset file and the crate is gone. The layers above still have opinions on its place and color, but there is no shape left to apply them to.")
    : colorFrom === "shot" ? tr("Đổi variant lúc này không thấy gì: shot.usd ghi màu trực tiếp lên thùng, mà ý kiến trực tiếp mạnh hơn variant. Khi variant “không chạy”, hãy tìm ý kiến như vậy.", "Switching the variant shows nothing now: shot.usd writes a color straight onto the crate, and a direct opinion beats a variant. When a variant “does not work”, look for one of these.")
      : p.order[0] === "set" && !p.off.length ? tr("set.usd nằm trên nên thắng ở những gì nó có nói tới. Màu thì nó không nói gì, nên vẫn lấy từ layer dưới.", "set.usd is on top, so it wins wherever it has something to say. It says nothing about color, so that still comes from a lower layer.")
        : tr("Tắt một layer không xóa gì. Ý kiến của layer yếu hơn vẫn nằm đó và hiện ra ngay.", "Muting a layer deletes nothing. The weaker opinions were there all along and show up at once.");
  const label = { color: tr("Màu thùng", "Crate color"), x: tr("Vị trí X", "Position X"), exposure: tr("Đèn, Exposure", "Light, Exposure") };
  const names = { blue: tr("xanh", "blue"), clean: tr("sạch", "clean"), rusty: tr("gỉ", "rusty") };
  const show = (k, v) => (v === undefined ? tr("không nói", "no opinion") : k === "color" ? names[v] : String(v));
  const button = "inline-flex min-h-10 items-center gap-1.5 rounded-hub border border-hub-line px-3 text-sm hover:border-hub-accent";

  return <Interactive
    title={tr("Layer nào thắng?", "Which layer wins?")} note={note} tasks={items}
    state={`${stack.join(" > ")}, muted: ${p.off.join(" ") || "none"}, look=${p.look}`}
    about={tr("Mô phỏng khái niệm, không phải Houdini thật. Trong Houdini, xem Layer Stack ở Scene Graph Details để biết ý kiến nào đang thắng.", "A concept simulation, not real Houdini. In Houdini, Layer Stack in Scene Graph Details shows which opinion is winning.")}
    onReset={() => { setP(START); reset(); }}
  >
    <div className="relative bg-[#12151c]">
      <div ref={box} role="img" aria-label={tr("Thùng hàng trong cảnh", "Crate in the scene")} className="h-[260px] w-full cursor-grab overflow-hidden sm:h-[340px]" />
      <CannotDraw show={failed} />
    </div>
    <div className="space-y-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-hub-muted">{tr("Mạnh nhất ở trên", "Strongest on top")}</span>
        <button type="button" onClick={() => set({ order: [...p.order].reverse() })} className={button}><ArrowUpDown size={16} aria-hidden />{tr("Đổi thứ tự hai Sublayer", "Swap the two sublayers")}</button>
      </div>
      {stack.map(id => {
        const off = p.off.includes(id);
        return <div key={id} data-layer={id} className="rounded-hub border border-hub-line p-3">
          <div className="flex items-center justify-between gap-3">
            <div className={off ? "opacity-50" : ""}><span className="font-mono text-sm font-semibold">{layers[id].file}</span><span className="ml-2 text-xs text-hub-muted">{layers[id].via}</span></div>
            <button type="button" aria-pressed={!off} aria-label={`${off ? tr("Bật", "Unmute") : tr("Tắt", "Mute")} ${layers[id].file}`} onClick={() => set({ off: off ? p.off.filter(x => x !== id) : [...p.off, id] })} className={button}>
              {off ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}{off ? tr("Đang tắt", "Muted") : tr("Đang bật", "On")}
            </button>
          </div>
          <dl className={"mt-2 grid grid-cols-3 gap-2 " + (off ? "opacity-50" : "")}>
            {PROPS.map(k => {
              const v = layers[id][k], win = wins[k] === id;
              return <div key={k} className={"rounded-hub border px-2 py-1.5 " + (win ? "border-hub-accent bg-hub-sunken" : "border-transparent")}>
                <dt className="text-xs text-hub-muted">{label[k]}</dt>
                <dd className={"font-mono text-[13px] " + (win ? "font-semibold" : v === undefined ? "text-hub-muted" : "text-hub-muted line-through")}>{show(k, v)}{win && <span className="sr-only"> ({tr("đang thắng", "winning")})</span>}</dd>
              </div>;
            })}
          </dl>
          {id === "asset" && <div className="mt-3"><Seg label="Variant Set “look”" options={[["clean", names.clean], ["rusty", names.rusty]]} value={p.look} onChange={look => set({ look })} /></div>}
        </div>;
      })}
    </div>
  </Interactive>;
}
