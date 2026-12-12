// Trạng thái toàn app: người học, lộ trình, tiến độ, lịch sử xem. Lưu localStorage.
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";

const KEY = "houdini-hub-v2";
const OLD = "houdini-hub-v1";
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) return s;
    const o = JSON.parse(localStorage.getItem(OLD)); // chuyển dữ liệu từ bản cũ
    if (o) return { persona: o.persona, track: o.track, done: {}, onboarded: true };
  } catch (e) {}
  return {};
};

const Ctx = createContext(null);
export function StoreProvider({ children }) {
  const [s, setS] = useState(() => ({ lang: "vi", persona: "new", track: "all", done: {}, quiz: {}, steps: {}, recent: [], onboarded: false, ...load() }));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }, [s]);
  const set = useCallback(patch => setS(prev => ({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) })), []);
  const api = useMemo(() => ({
    ...s, set,
    toggleDone: id => set(p => ({ done: { ...p.done, [id]: !p.done[id] } })),
    markDone: id => set(p => ({ done: { ...p.done, [id]: true } })),
    toggleStep: (id, i) => set(p => { const cur = { ...(p.steps[id] || {}) }; cur[i] = !cur[i]; return { steps: { ...p.steps, [id]: cur } }; }),
    saveQuiz: (id, score, total) => set(p => ({ quiz: { ...p.quiz, [id]: { score, total, best: Math.max(score, (p.quiz[id] || {}).best || 0) } } })),
    visit: (type, id, title) => set(p => ({ recent: [{ type, id, title }, ...p.recent.filter(r => !(r.type === type && r.id === id))].slice(0, 8), ...(type === "lesson" ? { lastLesson: id } : {}) })),
    reset: () => setS({ lang: s.lang, navCollapsed: s.navCollapsed, persona: s.persona, track: s.track, done: {}, quiz: {}, steps: {}, recent: [], onboarded: true }),
  }), [s, set]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx);
