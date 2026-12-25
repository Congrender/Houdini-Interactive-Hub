// Phần tương tác trong bài học (theo chuẩn Hub, tải khi cần) và hình minh họa node.
import { lazy } from "react";

export const HUB_SANDBOX = {
  curve: lazy(() => import("./CurveDemo.jsx")),
  city: lazy(() => import("./CityDemo.jsx")),
  group: lazy(() => import("./GroupDemo.jsx")),
  layers: lazy(() => import("./LayerDemo.jsx")),
  materialx: lazy(() => import("./MaterialXDemo.jsx")),
  pyro: lazy(() => import("./PyroDemo.jsx")),
  rbd: lazy(() => import("./RbdDemo.jsx")),
  solaris: lazy(() => import("./SolarisDemo.jsx")),
  panes: lazy(() => import("./PanesDemo.jsx")),
  flags: lazy(() => import("./FlagsDemo.jsx")),
  components: lazy(() => import("./ComponentsDemo.jsx")),
  attributes: lazy(() => import("./AttributesDemo.jsx")),
  expression: lazy(() => import("./ExpressionDemo.jsx")),
  loop: lazy(() => import("./LoopDemo.jsx")),
  terrain: lazy(() => import("./TerrainDemo.jsx")),
  cop: lazy(() => import("./CopDemo.jsx")),
  vellum: lazy(() => import("./VellumDemo.jsx")),
  flip: lazy(() => import("./FlipDemo.jsx")),
  pop: lazy(() => import("./PopDemo.jsx")),
  vex: lazy(() => import("./VexDemo.jsx")),
  python: lazy(() => import("./PythonDemo.jsx")),
  hda: lazy(() => import("./HdaDemo.jsx")),
  tops: lazy(() => import("./TopsDemo.jsx")),
  mpm: lazy(() => import("./MpmDemo.jsx")),
  apex: lazy(() => import("./RigDemo.jsx")),
  crowd: lazy(() => import("./CrowdDemo.jsx")),
  groom: lazy(() => import("./GroomDemo.jsx")),
  cache: lazy(() => import("./CacheDemo.jsx")),
  // Phần thứ hai của sáu bài, nằm dưới phần đầu.
  orient: lazy(() => import("./OrientDemo.jsx")),
  variant: lazy(() => import("./VariantDemo.jsx")),
  constraints: lazy(() => import("./ConstraintDemo.jsx")),
  pressure: lazy(() => import("./PressureDemo.jsx")),
  neighbors: lazy(() => import("./NeighborDemo.jsx")),
  skeleton: lazy(() => import("./SkeletonDemo.jsx")),
};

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

