// Bản tiếng Anh cho phần "Hiểu sâu": từ điển câu tiếng Việt → tiếng Anh, tra bằng mã băm của câu.
// Chỉ tải khi giao diện ở tiếng Anh. Câu chưa dịch giữ nguyên tiếng Việt.
export function hashVi(s) {
  let a = 0x811c9dc5, b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const RULES = [
  [/^(.+?) \(phiên bản cũ\): vẫn có trong Houdini 22 để mở file cũ; file mới nên dùng bản mới nhất\.$/, m => `${m[1]} (old version): still in Houdini 22 so old files open; new files should use the latest version.`],
];
export function makeTx(dict) {
  const tx = s => {
    if (typeof s !== "string" || !s) return s;
    const h = dict[hashVi(s)]; if (h != null) return h;
    for (const [re, f] of RULES) { const m = s.match(re); if (m) return f(m, tx); }
    // "Tên: mô tả" — tên giữ nguyên, dịch phần mô tả.
    const i = s.indexOf(": ");
    if (i > 0 && i < 80 && !/[À-ỹ]/.test(s.slice(0, i))) { const r = tx(s.slice(i + 2)); if (r != null) return s.slice(0, i) + ": " + r; }
    return null;
  };
  return tx;
}
// Dịch một mục NODE_DEEP; __en = true khi mọi câu đều đã có bản tiếng Anh.
export function translateEntry(D, tx) {
  let all = true; const t = s => { const r = tx(s); if (r == null) { all = false; return s; } return r; };
  const out = {
    overview: D.overview.map(t),
    terms: D.terms && D.terms.map(([a, b]) => [t(a), t(b)]),
    howto: D.howto && D.howto.map(h => ({ t: t(h.t), steps: h.steps.map(t) })),
    groups: D.groups.map(g => { const en = {}; for (const [l, v] of Object.entries(g.params)) { const r = tx(v); if (r != null) en[l] = r; else all = false; } return { t: t(g.t), note: g.note && t(g.note), params: g.params, en }; }),
  };
  out.__en = all; return out;
}
