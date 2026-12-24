// Định tuyến bằng hash dạng #ten-trang (chỉ chữ, số, gạch ngang) để chạy được ở mọi nơi.
import { useEffect, useState } from "react";

export function parse(hash) {
  const h = (hash || "").replace(/^#/, "");
  if (!h || h === "tong-quan") return { page: "overview" };
  const fixed = { "lo-trinh": "roadmap", node: "nodes", "kien-thuc": "guides", "tai-lieu": "library", "phim-tat": "shortcuts", "moi-22": "news", "tro-giup": "help", "thuat-ngu": "glossary", "cai-dat": "settings", "do-phu": "coverage", "gop-y": "feedback" };
  if (fixed[h]) return { page: fixed[h] };
  if (h.startsWith("bai-")) return { page: "lesson", id: h.slice(4) };
  if (h.startsWith("kien-thuc-")) return { page: "guide", id: h.slice(10) };
  if (h.startsWith("node-")) return { page: "node", slug: h.slice(5) };
  return { page: "overview" };
}
export const href = {
  overview: "#tong-quan", roadmap: "#lo-trinh", nodes: "#node", guides: "#kien-thuc", library: "#tai-lieu",
  shortcuts: "#phim-tat", news: "#moi-22", help: "#tro-giup", glossary: "#thuat-ngu", settings: "#cai-dat", coverage: "#do-phu", feedback: "#gop-y",
  lesson: id => "#bai-" + id, guide: id => "#kien-thuc-" + id, node: slug => "#node-" + slug,
};
export function go(h) { if (location.hash === h) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = h; }

export function useRoute() {
  const [r, setR] = useState(() => parse(location.hash));
  useEffect(() => {
    const on = () => { setR(parse(location.hash)); window.scrollTo({ top: 0 }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}
