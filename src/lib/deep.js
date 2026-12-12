// Phần "Hiểu sâu" (~7 MB) tải riêng khi cần, để trang đầu mở nhanh. Ở tiếng Anh tải thêm từ điển dịch.
import { useEffect, useState } from "react";
import { getLang } from "./i18n.js";
import { makeTx, translateEntry } from "./deep-en.js";
let DEEP = null, P = null, EN = null, PE = null;
export function loadDeep() { if (!P) P = import("../content/node-deep.js").then(m => (DEEP = m.default)); return P; }
function loadEn() {
  if (!PE) PE = Promise.all([loadDeep(), import("../content/en/deep/index.js")]).then(([raw, m]) => {
    const tx = makeTx(m.default), cache = {};
    EN = new Proxy(raw, { get: (o, k) => (typeof k === "string" && o[k] ? (cache[k] ||= translateEntry(o[k], tx)) : o[k]) });
    return EN;
  });
  return PE;
}
const EMPTY = {};
export function useDeep() {
  const en = getLang() === "en";
  const [, bump] = useState(0);
  const cur = en ? EN : DEEP;
  useEffect(() => { if (!cur) (en ? loadEn() : loadDeep()).then(() => bump(x => x + 1)); }, [en, cur]);
  return cur || EMPTY;
}
export const deepReady = () => !!DEEP;
