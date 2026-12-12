// Phần "Hiểu sâu" (~8 MB) tải riêng khi cần, để trang đầu mở nhanh.
import { useEffect, useState } from "react";
let DEEP = null, P = null;
export function loadDeep() { if (!P) P = import("../content/node-deep.js").then(m => (DEEP = m.default)); return P; }
const EMPTY = {};
export function useDeep() {
  const [d, setD] = useState(DEEP);
  useEffect(() => { if (!DEEP) loadDeep().then(setD); }, []);
  return d || EMPTY;
}
export const deepReady = () => !!DEEP;
