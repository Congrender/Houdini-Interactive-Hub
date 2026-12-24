// Mảnh dùng lại giữa các phần tương tác của Buddini: khung vẽ 3D, nút chạy, vòng lặp hình, ô mã.
import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { useHub } from "../../hub/context.tsx";
import { CannotDraw, useOnScreen } from "../../hub/sandbox.tsx";

export function View3D({ box, failed, label, tall }) {
  return <div className="relative bg-[#12151c]">
    <div ref={box} role="img" aria-label={label} className={"w-full cursor-grab overflow-hidden " + (tall ? "h-[320px] sm:h-[420px]" : "h-[280px] sm:h-[360px]")} />
    <CannotDraw show={failed} />
  </div>;
}

export function PlayButton({ play, onClick, label }) {
  const { tr } = useHub();
  return <button type="button" onClick={onClick} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-hub bg-hub-accent px-4 text-sm font-semibold text-hub-on-accent">
    {play ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{play ? tr("Dừng", "Stop") : label ?? tr("Chạy", "Play")}
  </button>;
}

/** Gọi `step` 24 lần mỗi giây khi `play` bật và `ref` đang ở trên màn hình. */
export function useLoop(ref, play, step) {
  const visible = useOnScreen(ref), latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!play || !visible) return;
    let last = 0, id = requestAnimationFrame(function frame(ms) {
      if (ms - last > 38) { last = ms; latest.current(); }
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [play, visible]);
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const random = (i, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };

export const Controls = ({ children }) => <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">{children}</div>;
export const Code = ({ children, className = "" }) => <pre className={"overflow-x-auto whitespace-pre rounded-hub border border-hub-line bg-hub-sunken px-3 py-2 font-mono text-[13px] leading-6 " + className}>{children}</pre>;
export const chip = "inline-flex min-h-10 items-center gap-1.5 rounded-hub border border-hub-line px-3 text-[13px] hover:border-hub-line2";
export const chipOn = "inline-flex min-h-10 items-center gap-1.5 rounded-hub border border-hub-accent bg-hub-accent-soft px-3 text-[13px] font-semibold";
/** Canvas 2D nét trên màn hình mật độ cao, tự vẽ lại khi đổi cỡ. `draw(g, w, h)` */
export function useCanvas(draw, deps) {
  const canvas = useRef(null), latest = useRef(draw);
  latest.current = draw;
  const paint = () => {
    const c = canvas.current;
    if (!c) return;
    const k = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const g = c.getContext("2d");
    g.setTransform(k, 0, 0, k, 0, 0);
    latest.current(g, w, h);
  };
  useEffect(() => { const o = new ResizeObserver(paint); o.observe(canvas.current); return () => o.disconnect(); }, []);
  useEffect(paint, deps);
  return { canvas, paint };
}
