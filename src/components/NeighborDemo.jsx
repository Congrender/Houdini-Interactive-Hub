// Phần tương tác thứ hai của bài "vex": một điểm tìm hàng xóm ở input thứ hai bằng nearpoint() hoặc pcfind().
import { useMemo, useRef, useState } from "react";
import { useHub } from "../../hub/context.tsx";
import { Facts, Interactive, Range, Seg, useTasks } from "../../hub/sandbox.tsx";
import { Code, Controls, useCanvas } from "./demo.jsx";

const [W, H] = [6.4, 3.6], COLS = 48, ROWS = 27, START = { call: "pcfind", radius: 0.5, max: 8, probe: [2.3, 1.5] };
const SOURCES = [[0.7, 0.7, "#ff5a36"], [2.1, 0.5, "#ffd23f"], [3.7, 0.8, "#5fd68a"], [5.6, 0.6, "#3fa7ff"], [1.2, 2.1, "#b58cff"], [2.9, 1.9, "#ff8fc0"], [4.6, 2, "#4fe0d0"], [0.6, 3.1, "#8bdc3a"], [2.2, 3.1, "#3f6bff"], [3.9, 3, "#ff9d3c"], [5.8, 2.9, "#f04f7a"]].map(([x, y, c]) => ({ x, y, rgb: [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) }));

/** Các điểm nguồn tìm được, gần trước. */
function find(p, x, y) {
  const all = SOURCES.map((s, i) => ({ i, d: Math.hypot(s.x - x, s.y - y) })).sort((a, b) => a.d - b.d);
  return p.call === "nearpoint" ? all.slice(0, 1) : all.filter(q => q.d <= p.radius).slice(0, p.max);
}
const mix = list => [0, 1, 2].map(k => (list.length ? list.reduce((s, { i }) => s + SOURCES[i].rgb[k], 0) / list.length : 0));

export default function NeighborDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = x => setP(o => ({ ...o, ...x }));
  const held = useRef(false);
  const grid = useMemo(() => Array.from({ length: COLS * ROWS }, (_, i) => { const x = ((i % COLS) + 0.5) / COLS * W, y = (Math.floor(i / COLS) + 0.5) / ROWS * H, list = find(p, x, y); return { x, y, n: list.length, rgb: mix(list) }; }), [p.call, p.radius, p.max]);
  const found = find(p, ...p.probe);
  const { canvas } = useCanvas((g, w, h) => {
    const k = w / W;
    g.fillStyle = "#0c0e13"; g.fillRect(0, 0, w, h);
    for (const q of grid) { g.fillStyle = `rgb(${q.rgb.map(Math.round)})`; g.fillRect((q.x - W / COLS / 2) * k + 0.5, (q.y - H / ROWS / 2) * k + 0.5, W / COLS * k - 1, H / ROWS * k - 1); }
    for (const s of SOURCES) { g.fillStyle = `rgb(${s.rgb})`; g.strokeStyle = "#0c0e13"; g.lineWidth = 3; g.beginPath(); g.arc(s.x * k, s.y * k, 8, 0, 7); g.fill(); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.arc(s.x * k, s.y * k, 9.5, 0, 7); g.stroke(); }
    const [x, y] = p.probe.map(v => v * k), ink = (width, color) => { g.lineWidth = width; g.strokeStyle = color; };
    if (p.call === "pcfind") for (const [a, b] of [[5, "#0c0e13"], [2, "#fff"]]) { ink(a, b); g.setLineDash([7, 5]); g.beginPath(); g.arc(x, y, p.radius * k, 0, 7); g.stroke(); g.setLineDash([]); }
    for (const [a, b] of [[6, "#0c0e13"], [2.5, "#fff"]]) for (const { i } of found) { ink(a, b); g.beginPath(); g.moveTo(x, y); g.lineTo(SOURCES[i].x * k, SOURCES[i].y * k); g.stroke(); }
    g.fillStyle = "#fff"; g.strokeStyle = "#0c0e13"; g.lineWidth = 3; g.beginPath(); g.rect(x - 8, y - 8, 16, 16); g.fill(); g.stroke();
  }, [grid, p]);
  const place = (x, y) => set({ probe: [Math.max(0.1, Math.min(W - 0.1, x)), Math.max(0.1, Math.min(H - 0.1, y))] });
  const drag = e => { if (!held.current) return; const r = e.currentTarget.getBoundingClientRect(); place((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); };
  const key = e => { const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (d) { e.preventDefault(); place(p.probe[0] + d[0], p.probe[1] + d[1]); } };

  const least = grid.reduce((a, q) => Math.min(a, q.n), 99), black = grid.filter(q => !q.n).length, percent = Math.round(black / grid.length * 100);
  const { items, reset } = useTasks([
    { id: "near", label: tr("Cho mỗi điểm lấy màu của đúng một điểm nguồn gần nhất bằng nearpoint()", "Give each point the color of its single nearest source with nearpoint()"), now: p.call === "nearpoint" },
    { id: "blend", label: tr("Dùng pcfind() để màu trộn mềm và không còn ô nào đen", "Use pcfind() to blend colors with no black cell left"), now: p.call === "pcfind" && least >= 1 && p.max >= 3 },
    { id: "cap", label: tr("Làm pcfind() cho ra hình y hệt nearpoint() dù bán kính lớn", "Make pcfind() look exactly like nearpoint() despite a large radius"), now: p.call === "pcfind" && p.max === 1 && !black },
  ]);
  const note = p.call === "nearpoint" ? tr("nearpoint() trả về số của một điểm, nên màu chia thành từng mảng với ranh giới sắc.", "nearpoint() returns one point number, so the colors split into patches with sharp borders.")
    : black ? tr(`${percent}% số ô bị đen: trong bán kính của chúng không có điểm nguồn nào, pcfind() trả về mảng rỗng. Tăng radius.`, `${percent}% of the cells are black: no source lies within their radius, so pcfind() returns an empty array. Raise radius.`)
      : p.max === 1 ? tr("maxpts bằng 1 nên dù bán kính rộng, mỗi điểm vẫn chỉ lấy điểm gần nhất. Đây là lỗi dễ gặp khi pcfind() không trộn màu.", "With maxpts at 1 each point still takes only the nearest source, however large the radius. A common reason why pcfind() does not blend.")
        : p.radius > 3 && p.max > 7 ? tr("Bán kính quá rộng: điểm nào cũng thấy gần hết nguồn, nên mọi màu ngả về một màu xám. Với hàng triệu điểm, nó còn rất chậm.", "The radius is too large: every point sees almost all sources, so everything drifts to one greyish color. With millions of points it is also very slow.")
          : tr("pcfind() trả về một mảng, gần trước xa sau. Lấy trung bình màu của mảng đó thì được vùng chuyển mềm hơn.", "pcfind() returns an array, nearest first. Averaging the colors in it gives softer transitions.");
  const code = p.call === "nearpoint" ? "int n = nearpoint(1, @P);\n@Cd = point(1, 'Cd', n);" : `int pts[] = pcfind(1, 'P', @P, ${p.radius}, ${p.max});\nvector sum = 0;\nforeach (int n; pts)\n    sum += vector(point(1, 'Cd', n));\n@Cd = sum / max(len(pts), 1);`;
  return <Interactive
    title={tr("Hỏi điểm hàng xóm", "Ask the neighbors")} note={note} tasks={items}
    state={`${p.call}, radius ${p.radius}, maxpts ${p.max}`}
    about={tr("Chấm tròn là điểm của input thứ hai. Kéo ô vuông trắng để xem một điểm tìm thấy ai. Mô phỏng khái niệm, không phải Houdini thật.", "Dots are the points of the second input. Drag the white square to see what one point finds. A concept simulation, not real Houdini.")}
    onReset={() => { setP(START); reset(); }}
  >
    <canvas ref={canvas} tabIndex={0} role="application" aria-label={tr("Lưới điểm. Phím mũi tên dời điểm đang hỏi.", "Grid of points. Arrow keys move the asking point.")} style={{ aspectRatio: `${W} / ${H}` }} className="block w-full cursor-crosshair touch-none"
      onPointerDown={e => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }} onKeyDown={key} />
    <Facts items={[[tr("Ô vuông trắng tìm thấy", "White square finds"), tr(`${found.length} điểm`, `${found.length} points`)], [tr("Gần nhất", "Nearest"), found[0] ? `ptnum ${found[0].i}` : "-"], [tr("Ô không tìm thấy gì", "Cells that find nothing"), `${percent}%`]]} />
    <Controls>
      <Seg label={tr("Hàm", "Function")} options={[["nearpoint", "nearpoint()"], ["pcfind", "pcfind()"]]} value={p.call} onChange={call => set({ call })} />
      {p.call === "pcfind" && <Range label="radius" value={p.radius} min={0.2} max={4} step={0.1} onChange={radius => set({ radius })} />}
      {p.call === "pcfind" && <Range label="maxpts" value={p.max} min={1} max={11} onChange={max => set({ max })} />}
    </Controls>
    <div className="px-4 pb-4"><Code>{code}</Code></div>
  </Interactive>;
}
