// Giao diện Sáng / Tối / Theo hệ thống. Lưu riêng để áp dụng ngay khi tải trang (không nháy màu).
import { useEffect, useState } from "react";

const KEY = "houdini-hub-theme";
const mq = () => window.matchMedia ? matchMedia("(prefers-color-scheme: light)") : null;
export const getPref = () => { try { return localStorage.getItem(KEY) || "system"; } catch (e) { return "system"; } };
const resolve = pref => pref === "system" ? (mq() && mq().matches ? "light" : "dark") : pref;
export function apply(pref) {
  const t = resolve(pref); const root = document.documentElement;
  root.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", t === "light" ? "#F4F3EF" : "#121214");
  return t;
}
const subs = new Set();
export function useTheme() {
  const [pref, setPref] = useState(getPref); const [theme, setTheme] = useState(() => resolve(getPref()));
  useEffect(() => {
    const f = p => { setPref(p); setTheme(apply(p)); }; subs.add(f);
    const m = mq(); const on = () => { if (getPref() === "system") setTheme(apply("system")); };
    m && m.addEventListener && m.addEventListener("change", on);
    return () => { subs.delete(f); m && m.removeEventListener && m.removeEventListener("change", on); };
  }, []);
  const set = p => { try { localStorage.setItem(KEY, p); } catch (e) {} subs.forEach(f => f(p)); };
  return { pref, theme, set, toggle: () => set(theme === "dark" ? "light" : "dark") };
}
if (typeof document !== "undefined") apply(getPref());
