// Trang Độ phủ. Số liệu do tools/build-coverage.mjs đếm trước mỗi lần build.
import { useEffect, useState } from "react";
import { CoveragePage } from "../../hub/Coverage.tsx";
import { tr } from "../lib/i18n.js";

const load = async name => { const r = await fetch(`data/coverage/${name}.json`); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
const loadRows = (book, chapter) => load(book + "-" + chapter);

export default function Coverage() {
  const [data, setData] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => { let live = true; load("index").then(d => live && setData(d), () => live && setFailed(true)); return () => { live = false; }; }, []);
  if (failed) return <p className="text-mute">{tr("Không tải được số liệu. Hãy thử tải lại trang.", "The numbers could not be loaded. Try reloading the page.")}</p>;
  return data ? <CoveragePage data={data} loadRows={loadRows} /> : <div className="h-96" aria-busy="true" />;
}
