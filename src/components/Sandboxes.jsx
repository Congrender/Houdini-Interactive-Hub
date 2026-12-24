// Sandbox tương tác trong bài học + hình minh họa node. Tự viết, giả lập trực quan (không phải Houdini thật).
import { lazy, useEffect, useRef, useState } from "react";
import { Chip, Icon, NewBadge } from "./ui.jsx";
import { tr, num } from "../lib/i18n.js";

/* ============ Sandboxes ============ */
function useTicker() {
  const [t, setT] = useState(0);
  useEffect(() => { let id, last = performance.now(); const loop = now => { setT(x => x + Math.min(0.05, (now - last) / 1000)); last = now; id = requestAnimationFrame(loop); }; id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id); }, []);
  return t;
}
const SvgBox = ({ children, vb = "0 0 240 180", style }) => <svg viewBox={vb} className="w-full bg-ink rounded-xl border border-line" style={style}>{children}</svg>;
const Slider = ({ label, value, show, ...p }) => <div><label className="text-sm text-mute block">{label}: <b className="text-fg">{show !== undefined ? show : value}</b></label><input type="range" value={value} {...p} /></div>;
const Two = ({ children }) => <div className="grid sm:grid-cols-[240px_1fr] gap-4 items-center">{children}</div>;

function SandboxPoints() {
  const [n, setN] = useState(8), [closed, setClosed] = useState(true);
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return [120 + Math.cos(a) * 80, 100 + Math.sin(a) * 80]; });
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ") + (closed ? " Z" : "");
  return <Two>
    <SvgBox vb="0 0 240 200"><path d={path} fill={closed ? "#FF4E1B22" : "none"} stroke="#FF4E1B" strokeWidth="2" />{pts.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="4.5" fill="#5AA9E6" />{n <= 16 && <text x={p[0] + 7} y={p[1] - 6} fill="#9A9AA5" fontSize="9" fontFamily="JetBrains Mono">{i}</text>}</g>)}</SvgBox>
    <div className="space-y-3">
      <Slider label={tr("Circle › Divisions (số Points)", "Circle › Divisions (number of points)")} value={n} min="3" max="48" onChange={e => setN(+e.target.value)} />
      <label className="flex items-center gap-2 text-sm text-mute cursor-pointer"><input type="checkbox" checked={closed} onChange={e => setClosed(e.target.checked)} className="accent-[#FF4E1B] w-4 h-4" />{tr("Primitive kín (closed polygon)", "Closed primitive (closed polygon)")}</label>
      <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">{[["Points", n], ["Vertices", n], ["Prims", 1], ["Detail", 1]].map(([k, v]) => <div key={k} className="bg-ink rounded-lg p-2 border border-line"><div className="text-mute">{k}</div><div className="text-fg text-base">{v}</div></div>)}</div>
      <p className="text-xs text-mute">{tr(`Như Geometry Spreadsheet: một polygon có ${n} vertex, mỗi vertex trỏ tới một point.`, `As in the Geometry Spreadsheet: one polygon with ${n} vertices, each vertex pointing to a point.`)}</p>
    </div></Two>;
}
function SandboxCopy() {
  const [count, setCount] = useState(14), [seed, setSeed] = useState(3);
  const rnd = i => { const x = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  const items = Array.from({ length: count }, (_, i) => ({ x: 14 + rnd(i) * 200, z: rnd(i + 99), h: 20 + rnd(i + 50) * 70 })).sort((a, b) => a.z - b.z);
  return <Two>
    <SvgBox vb="0 0 240 170"><polygon points="0,150 240,150 210,120 30,120" fill="#1E1E22" stroke="#2C2C33" />{items.map((b, i) => { const y = 120 + b.z * 30, s = .6 + b.z * .5, w = 16 * s, h = b.h * s; return <g key={i}><rect x={b.x} y={y - h} width={w} height={h} fill="#5AA9E6" opacity={.45 + b.z * .55} /><rect x={b.x} y={y - h} width={w * .35} height={h} fill="#fff" opacity=".12" /><circle cx={b.x + w / 2} cy={y} r="1.8" fill="#FF4E1B" /></g>; })}</SvgBox>
    <div className="space-y-3">
      <Slider label="Scatter › Force Total Count" value={count} min="1" max="40" onChange={e => setCount(+e.target.value)} />
      <Slider label="Global Seed" value={seed} min="0" max="20" onChange={e => setSeed(+e.target.value)} />
      <p className="text-xs text-mute">{tr("Chấm cam là point của Scatter; mỗi tòa nhà là bản sao Box, cao thấp theo @pscale.", "Orange dots are Scatter points; each building is a copy of a Box, its height set by @pscale.")}</p>
    </div></Two>;
}
function SandboxAttrib() {
  const [mode, setMode] = useState("height");
  const g = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) g.push([i, j]);
  const col = (i, j) => { const h = (Math.sin(i * .7) + Math.cos(j * .9)) / 4 + .5; return mode === "height" ? `rgb(${Math.round(h * 255)},77,${Math.round((1 - h) * 255)})` : mode === "ptnum" ? `hsl(${(i * 6 + j) * 6},70%,55%)` : "#cfcfd6"; };
  return <Two>
    <SvgBox vb="0 0 240 150">{g.map(([i, j]) => <circle key={i + "-" + j} cx={22 + i * 22} cy={20 + j * 22 - (Math.sin(i * .7) + Math.cos(j * .9)) * 4} r="7" fill={col(i, j)} />)}</SvgBox>
    <div className="space-y-3"><div className="flex flex-wrap gap-2">{[["height", tr("@Cd theo độ cao", "@Cd by height")], ["ptnum", tr("@Cd theo @ptnum", "@Cd by @ptnum")], ["none", tr("Không có @Cd", "No @Cd")]].map(([k, l]) => <Chip key={k} active={mode === k} onClick={() => setMode(k)}>{l}</Chip>)}</div>
      <p className="text-xs text-mute">{tr("Mỗi chấm là một point mang", "Each dot is a point carrying")} <code className="text-hou">@Cd</code>. {tr("Không có @Cd thì Houdini hiện màu xám mặc định.", "Without @Cd, Houdini shows the default grey.")}</p></div></Two>;
}
function SandboxPyro() {
  const [voxel, setVoxel] = useState(.1), [diss, setDiss] = useState(.2);
  const cells = Math.round(1.6 / voxel), cost = cells ** 3;
  const puffs = Array.from({ length: Math.min(40, Math.round(cells * 1.2)) }, (_, i) => { const t = i / 40; return { x: 120 + Math.sin(i * 2.3) * (10 + t * 40), y: 160 - t * 150 - (i % 3) * 4, r: (5 + t * 22) * (voxel * 6 + .4), o: Math.max(0, .9 - t * (.4 + diss * 1.4)) }; });
  return <Two>
    <SvgBox><defs><radialGradient id="pf"><stop offset="0" stopColor="#FFB347" /><stop offset=".5" stopColor="#FF4E1B" /><stop offset="1" stopColor="#555" stopOpacity="0" /></radialGradient></defs>{puffs.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i < 8 ? "url(#pf)" : "#8a8a95"} opacity={p.o} />)}<rect x="100" y="165" width="40" height="8" rx="2" fill="#2C2C33" /></SvgBox>
    <div className="space-y-3">
      <Slider label="Voxel Size" value={voxel} show={voxel.toFixed(2)} min=".02" max=".25" step=".01" onChange={e => setVoxel(+e.target.value)} />
      <Slider label="Dissipation" value={diss} show={diss.toFixed(2)} min="0" max=".6" step=".02" onChange={e => setDiss(+e.target.value)} />
      <div className="font-mono text-xs bg-ink border border-line rounded-lg p-2">{tr("Ô lưới ước tính", "Estimated cells")}: <span className="text-fg">{num(cost)}</span> voxel {cost > 200000 && <span className="text-hou">{tr("· sẽ rất chậm!", "· this will be very slow!")}</span>}</div>
      <p className="text-xs text-mute">{tr("Giảm voxel một nửa → số ô tăng 8 lần.", "Halve the voxel size → 8 times as many cells.")}</p></div></Two>;
}
function SandboxVex() {
  const [amp, setAmp] = useState(.4), [freq, setFreq] = useState(3);
  const pts = Array.from({ length: 41 }, (_, i) => { const x = i / 40; return [10 + x * 220, 90 - Math.sin(x * Math.PI * freq) * amp * 70]; });
  return <Two>
    <SvgBox><line x1="10" y1="90" x2="230" y2="90" stroke="#2C2C33" /><polyline points={pts.map(p => p.join(",")).join(" ")} fill="none" stroke="#A78BFA" strokeWidth="2" />{pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="#5AA9E6" />)}</SvgBox>
    <div className="space-y-3">
      <Slider label="chf('amp')" value={amp} show={amp.toFixed(2)} min="0" max="1" step=".01" onChange={e => setAmp(+e.target.value)} />
      <Slider label="chf('freq')" value={freq} show={freq.toFixed(1)} min=".5" max="8" step=".1" onChange={e => setFreq(+e.target.value)} />
      <pre className="font-mono text-xs bg-ink border border-line rounded-lg p-2 overflow-x-auto text-fg2">{`@P.y += sin(@P.x * ${freq.toFixed(1)}) * ${amp.toFixed(2)};`}</pre></div></Two>;
}
function SandboxLight() {
  const [exp, setExp] = useState(0), [angle, setAngle] = useState(40);
  const k = 2 ** exp, lx = 120 + Math.cos(angle * Math.PI / 180) * 90, ly = 90 - Math.sin(angle * Math.PI / 180) * 70, lum = Math.min(1, .35 * k);
  return <Two>
    <SvgBox style={{ background: `rgb(${18 + lum * 40},${18 + lum * 40},${22 + lum * 46})` }}><defs><radialGradient id="sph" cx={(.5 + (lx - 120) / 300).toFixed(2)} cy={(.5 + (ly - 100) / 300).toFixed(2)}><stop offset="0" stopColor={`rgb(${Math.round(255 * Math.min(1, lum * 1.4))},${Math.round(200 * lum + 40)},${Math.round(170 * lum + 30)})`} /><stop offset="1" stopColor="#1a0d08" /></radialGradient></defs><ellipse cx={120 - (lx - 120) * .25} cy="150" rx="46" ry="9" fill="#000" opacity={.25 + lum * .4} /><circle cx="120" cy="105" r="44" fill="url(#sph)" /><circle cx={lx} cy={ly} r="7" fill="#FFE29A" /></SvgBox>
    <div className="space-y-3">
      <Slider label="Exposure" value={exp} show={(exp > 0 ? "+" : "") + exp + " (×" + k.toFixed(2) + ")"} min="-3" max="3" step="1" onChange={e => setExp(+e.target.value)} />
      <Slider label={tr("Góc đèn", "Light angle")} value={angle} show={angle + "°"} min="0" max="180" onChange={e => setAngle(+e.target.value)} />
      <p className="text-xs text-mute">{tr("Exposure tăng 1 stop = ánh sáng gấp đôi, như máy ảnh thật.", "+1 stop of exposure = twice the light, just like a real camera.")}</p></div></Two>;
}
function SandboxChain() {
  const steps = ["Box", "PolyExtrude", "PolyBevel", "Copy to Points", "OUT"]; const [d, setD] = useState(4);
  const shapes = [<rect x="95" y="60" width="50" height="50" fill="#5AA9E6" />, <g><rect x="95" y="60" width="50" height="50" fill="#5AA9E6" /><rect x="105" y="30" width="30" height="30" fill="#7fc0ef" /></g>, <g><rect x="95" y="60" width="50" height="50" rx="8" fill="#5AA9E6" /><rect x="105" y="30" width="30" height="30" rx="6" fill="#7fc0ef" /></g>, <g>{[30, 95, 160].map(x => <g key={x}><rect x={x} y="60" width="50" height="50" rx="8" fill="#5AA9E6" /><rect x={x + 10} y="30" width="30" height="30" rx="6" fill="#7fc0ef" /></g>)}</g>];
  return <div className="grid sm:grid-cols-[1fr_240px] gap-4 items-center">
    <div className="space-y-2">{steps.map((s, i) => <button key={s} onClick={() => setD(i)} className={"w-full flex items-center justify-between min-h-[40px] px-3 rounded-lg border text-sm font-mono " + (i <= d ? "border-line2 bg-ink text-fg" : "border-line text-mute")}><span>{s}</span><span className={"w-4 h-6 rounded-sm " + (i === d ? "bg-[#4B8BF5]" : "bg-[#2C2C33]")} /></button>)}
      <p className="text-xs text-mute">{tr("Bấm node để đặt cờ Display (phím R trong Houdini). Viewport chỉ hiện kết quả tới node đó.", "Click a node to set its Display flag (R in Houdini). The viewport shows the result up to that node.")}</p></div>
    <SvgBox vb="0 0 240 140">{shapes[Math.min(d, 3)]}<text x="8" y="132" fill="#9A9AA5" fontSize="10" fontFamily="JetBrains Mono">display: {steps[d]}</text></SvgBox></div>;
}
function SandboxPanes() {
  const [p, setP] = useState("net");
  const info = { view: tr("Scene View: xem và thao tác trực tiếp lên hình 3D (Alt + 1).", "Scene View: see and work directly on the 3D shape (Alt + 1)."), net: tr("Network Editor: nối các node — nơi bạn “lập trình” hình dạng (Alt + 2).", "Network Editor: wire nodes together — where you “program” the shape (Alt + 2)."), parm: tr("Parameters: thông số của node đang chọn (Alt + 3).", "Parameters: settings of the selected node (Alt + 3).") };
  const box = (k, x, y, w, h, l) => <g onClick={() => setP(k)} style={{ cursor: "pointer" }}><rect x={x} y={y} width={w} height={h} rx="6" fill={p === k ? "#FF4E1B22" : "#1E1E22"} stroke={p === k ? "#FF4E1B" : "#2C2C33"} strokeWidth="2" /><text x={x + 10} y={y + 20} fill={p === k ? "#fff" : "#9A9AA5"} fontSize="11">{l}</text></g>;
  return <div className="grid sm:grid-cols-[260px_1fr] gap-4 items-center"><SvgBox vb="0 0 260 170">{box("view", 8, 8, 150, 154, "Scene View")}{box("parm", 166, 8, 86, 72, "Parameters")}{box("net", 166, 88, 86, 74, "Network")}</SvgBox><p className="text-sm text-fg2">{info[p]}<br /><span className="text-xs text-mute">{tr("Bấm vào từng vùng.", "Click each area.")}</span></p></div>;
}
function SandboxVellum() {
  const [stiff, setStiff] = useState(.5), [damp, setDamp] = useState(.3), [quasi, setQuasi] = useState(false), [kick, setKick] = useState(-10);
  const t = useTicker(); const since = t - kick, amp = since >= 0 ? Math.exp(-since * (.6 + damp * 5)) : 0, k = quasi ? Math.min(1, stiff * 1.35 + .15) : stiff;
  const strands = [-60, -30, 0, 30, 60].map((ox, si) => { let x = 120 + ox * .6, y = 22, a = Math.PI / 2 + ox * .004; const pts = [[x, y]]; for (let i = 0; i < 9; i++) { a += (1 - k) * .11 * (si % 2 ? 1 : -1) + Math.sin(since * 7 + i * .6) * amp * .12 * (1 - k * .6); x += Math.cos(a) * 15; y += Math.sin(a) * 15; pts.push([x, y]); } return pts; });
  return <Two>
    <SvgBox><rect x="40" y="14" width="160" height="10" rx="4" fill="#2C2C33" />{strands.map((p, i) => <g key={i}><polyline points={p.map(q => q.map(v => v.toFixed(1)).join(",")).join(" ")} fill="none" stroke="#E5484D" strokeWidth="2.5" strokeLinecap="round" />{p.map((q, j) => <circle key={j} cx={q[0]} cy={q[1]} r="2" fill="#fff" opacity=".7" />)}</g>)}</SvgBox>
    <div className="space-y-3">
      <Slider label="Bend Stiffness" value={stiff} show={stiff.toFixed(2)} min="0" max="1" step=".01" onChange={e => setStiff(+e.target.value)} />
      <Slider label={tr("Angular Damping (mới 22)", "Angular Damping (new in 22)")} value={damp} show={damp.toFixed(2)} min="0" max="1" step=".01" onChange={e => setDamp(+e.target.value)} />
      <div className="flex flex-wrap gap-2"><Chip active={!quasi} onClick={() => setQuasi(false)}>Dynamic</Chip><Chip active={quasi} onClick={() => setQuasi(true)}>Quasistatic</Chip><button onClick={() => setKick(t)} className="min-h-[44px] px-4 rounded-xl bg-hou text-white text-sm font-semibold flex items-center gap-2"><Icon n="Wind" />{tr("Giật mạnh", "Jerk it")}</button></div>
      <p className="text-xs text-mute">{tr("Bấm “Giật mạnh” rồi tăng Angular Damping: tóc lắng nhanh hơn.", "Press “Jerk it”, then raise Angular Damping: the hair settles faster.")}</p></div></Two>;
}
const GRUNGE = { Rust: { f: "0.035", o: 4, c1: "#7a2f12", c2: "#d0702a" }, Drips: { f: "0.004 0.06", o: 3, c1: "#2b2b30", c2: "#8b8f98" }, Moisture: { f: "0.012", o: 5, c1: "#1d2a33", c2: "#6a8796" }, Mold: { f: "0.09", o: 2, c1: "#2a3a1c", c2: "#9aa86a" } };
function SandboxCop() {
  const [g, setG] = useState("Rust"), [amt, setAmt] = useState(.6), [seed, setSeed] = useState(4); const p = GRUNGE[g];
  return <Two>
    <svg viewBox="0 0 240 180" className="w-full rounded-xl border border-line"><defs><filter id="grunge" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency={p.f} numOctaves={p.o} seed={seed} result="n" /><feColorMatrix in="n" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${(amt * 9).toFixed(2)} 0 0 0 ${(-amt * 3.4).toFixed(2)}`} /></filter><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9aa0a8" /><stop offset=".5" stopColor="#c9ced4" /><stop offset="1" stopColor="#7d838b" /></linearGradient><linearGradient id="gcol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.c2} /><stop offset="1" stopColor={p.c1} /></linearGradient><mask id="gm"><rect width="240" height="180" fill="#fff" filter="url(#grunge)" /></mask></defs><rect width="240" height="180" fill="url(#metal)" /><rect width="240" height="180" fill="url(#gcol)" mask="url(#gm)" /></svg>
    <div className="space-y-3"><div className="flex flex-wrap gap-2">{Object.keys(GRUNGE).map(k => <Chip key={k} active={g === k} onClick={() => setG(k)}>{k}</Chip>)}</div>
      <Slider label="Layer Merge › Opacity" value={amt} show={amt.toFixed(2)} min=".1" max="1" step=".01" onChange={e => setAmt(+e.target.value)} />
      <Slider label="Seed" value={seed} min="1" max="30" onChange={e => setSeed(+e.target.value)} />
      <p className="text-xs text-mute">{tr("Giả lập: kim loại nền → Grunge", "Mock-up: base metal → Grunge")} {g} {tr("(mới 22)", "(new in 22)")} → Layer Merge.</p></div></Two>;
}
function SandboxApex() {
  const [a1, setA1] = useState(-20), [a2, setA2] = useState(40), [sec, setSec] = useState(true);
  const st = useRef({ d1: -20, d2: 40, v1: 0, v2: 0 }); useTicker(); const s = st.current;
  if (sec) { s.v1 = (s.v1 + (a1 - s.d1) * .08) * .86; s.v2 = (s.v2 + (a2 - s.d2) * .05) * .9; s.d1 += s.v1; s.d2 += s.v2; } else { s.d1 = a1; s.d2 = a2; s.v1 = s.v2 = 0; }
  const r = d => d * Math.PI / 180, j0 = [70, 70], j1 = [j0[0] + Math.cos(r(s.d1)) * 60, j0[1] + Math.sin(r(s.d1)) * 60], j2 = [j1[0] + Math.cos(r(s.d1 + s.d2)) * 50, j1[1] + Math.sin(r(s.d1 + s.d2)) * 50];
  const bone = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 7, ny = dx / L * 7; return `${a[0]},${a[1]} ${a[0] + dx * .2 + nx},${a[1] + dy * .2 + ny} ${b[0]},${b[1]} ${a[0] + dx * .2 - nx},${a[1] + dy * .2 - ny}`; };
  return <Two>
    <SvgBox><polygon points={bone(j0, j1)} fill="#FBBF24" opacity=".85" /><polygon points={bone(j1, j2)} fill="#FBBF24" opacity=".6" />{[j0, j1, j2].map((j, i) => <circle key={i} cx={j[0]} cy={j[1]} r={i === 2 ? 5 : 7} fill="#121214" stroke="#FBBF24" strokeWidth="2" />)}</SvgBox>
    <div className="space-y-3">
      <Slider label={tr("Control vai (FK)", "Shoulder control (FK)")} value={a1} show={a1 + "°"} min="-90" max="60" onChange={e => setA1(+e.target.value)} />
      <Slider label={tr("Control khuỷu (FK)", "Elbow control (FK)")} value={a2} show={a2 + "°"} min="0" max="140" onChange={e => setA2(+e.target.value)} />
      <label className="flex items-center gap-2 text-sm text-mute cursor-pointer"><input type="checkbox" checked={sec} onChange={e => setSec(e.target.checked)} className="accent-[#FF4E1B] w-4 h-4" />Secondary motion (lag + overshoot) <NewBadge /></label></div></Two>;
}
// Phần tương tác theo chuẩn Hub (hub/): tự có khung, dòng ghi mô phỏng và góp ý, tải khi cần.
export const HUB_SANDBOX = { curve: lazy(() => import("./CurveDemo.jsx")) };
export const SANDBOX = { points: SandboxPoints, copy: SandboxCopy, attrib: SandboxAttrib, pyro: SandboxPyro, vex: SandboxVex, light: SandboxLight, chain: SandboxChain, panes: SandboxPanes, vellum: SandboxVellum, cop: SandboxCop, apex: SandboxApex };

export function NodeDemo({ kind, color }) {
  const c = "w-full h-36 bg-ink rounded-xl border border-line";
  if (kind === "box") return <svg viewBox="0 0 240 160" className={c}><polygon points="120,30 170,55 120,80 70,55" fill={color} opacity=".9" /><polygon points="70,55 120,80 120,130 70,105" fill={color} opacity=".6" /><polygon points="170,55 120,80 120,130 170,105" fill={color} opacity=".4" /></svg>;
  if (kind === "chain") return <svg viewBox="0 0 240 160" className={c}>{["Box", "Extrude", "Copy"].map((t, i) => <g key={t}><rect x={20 + i * 75} y="60" width="58" height="28" rx="6" fill="#1E1E22" stroke={color} /><text x={49 + i * 75} y="78" fill="#fff" fontSize="10" textAnchor="middle">{t}</text>{i < 2 && <line className="wire" x1={78 + i * 75} y1="74" x2={95 + i * 75} y2="74" stroke={color} strokeWidth="2" />}</g>)}</svg>;
  if (kind === "drop") return <svg viewBox="0 0 240 160" className={c}><circle cx="120" cy="30" r="12" fill={color}><animate attributeName="cy" values="20;120;20" dur="2s" repeatCount="indefinite" keyTimes="0;.6;1" /></circle><rect x="40" y="132" width="160" height="10" rx="3" fill="#2C2C33" /></svg>;
  if (kind === "noise") return <svg viewBox="0 0 240 160" className={c}>{Array.from({ length: 12 }, (_, i) => Array.from({ length: 7 }, (_, j) => <rect key={i + "-" + j} x={12 + i * 18} y={12 + j * 20} width="16" height="18" rx="3" fill={color} opacity={(.2 + .8 * ((Math.sin(i * 1.3) * Math.cos(j * 1.7) + 1) / 2)).toFixed(2)} />))}</svg>;
  if (kind === "stage") return <svg viewBox="0 0 240 160" className={c}><circle cx="120" cy="95" r="26" fill={color} opacity=".8" /><path d="M30 20 L60 40" stroke="#FFE29A" strokeWidth="3" /><circle cx="30" cy="20" r="6" fill="#FFE29A" /><rect x="185" y="70" width="30" height="20" rx="3" fill="#9A9AA5" /><polygon points="185,80 165,70 165,90" fill="#9A9AA5" /><rect x="40" y="128" width="160" height="6" fill="#2C2C33" /></svg>;
  if (kind === "cop") return <svg viewBox="0 0 240 160" className={c}>{[0, 1, 2].map(i => <rect key={i} x={30 + i * 22} y={30 + i * 14} width="110" height="80" rx="6" fill="#1E1E22" stroke={color} opacity={.5 + i * .25} />)}<rect x="74" y="58" width="110" height="80" rx="6" fill={color} opacity=".25"><animate attributeName="opacity" values=".15;.45;.15" dur="2.4s" repeatCount="indefinite" /></rect></svg>;
  if (kind === "apex") return <svg viewBox="0 0 240 160" className={c}><line x1="120" y1="30" x2="120" y2="80" stroke={color} strokeWidth="4" /><line x1="120" y1="80" x2="95" y2="125" stroke={color} strokeWidth="4" /><line x1="120" y1="80" x2="145" y2="125" stroke={color} strokeWidth="4" /><line x1="120" y1="45" x2="85" y2="65" stroke={color} strokeWidth="4"><animateTransform attributeName="transform" type="rotate" values="0 120 45;-25 120 45;0 120 45" dur="2s" repeatCount="indefinite" /></line><line x1="120" y1="45" x2="155" y2="65" stroke={color} strokeWidth="4" /><circle cx="120" cy="22" r="10" fill="none" stroke={color} strokeWidth="3" /></svg>;
  return <svg viewBox="0 0 240 160" className={c}>{Array.from({ length: 6 }, (_, i) => <rect key={i} x={20 + i * 35} y="50" width="28" height="56" rx="3" fill={color} opacity=".2"><animate attributeName="opacity" values="0.15;1;0.15" dur="1.8s" begin={i * .25 + "s"} repeatCount="indefinite" /></rect>)}</svg>;
}

