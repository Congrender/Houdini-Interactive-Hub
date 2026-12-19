// Thẻ "Tra tài liệu gốc" ở góc phải trên cùng bài học: mở ngăn kéo bên phải để xem nhanh các trang nguồn SideFX
// ngay cạnh bài, không phải rời bài. Giấy phép SideFX không cho chép nguyên văn, nên ngăn kéo chỉ hiện
// tóm tắt Buddini tự viết + mục lục (tên các mục) + liên kết mở trang đầy đủ trên sidefx.com.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./ui.jsx";
import { useCatalog } from "../lib/data.js";
import { tr } from "../lib/i18n.js";
import { docUrl } from "../lib/content.js";
import SUMMARY from "../content/doc-summaries.js";

export const docSummary = p => { const s = SUMMARY[p]; return s ? tr(s[0], s[1]) : null; };

// primary (tùy chọn): trang nguồn không nằm trong pages.json (ví dụ trang node), gồm { path, title, summary, sections, sectionsLabel }.
export default function DocDrawer({ docs, primary, className = "" }) {
  const cat = useCatalog();
  const [cur, setCur] = useState(null);
  const closeBtn = useRef(null); const scroller = useRef(null);
  const list = primary ? [primary.path, ...(docs || []).filter(d => d !== primary.path)] : docs;
  const isP = p => !!primary && p === primary.path;
  const page = p => (cat.pages && cat.pages.find(x => x[0] === p)) || null;
  const title = p => isP(p) ? primary.title : (cat.pageTitle && cat.pageTitle[p]) || p;

  useEffect(() => {
    if (cur == null) return;
    closeBtn.current?.focus(); scroller.current?.scrollTo(0, 0);
    const onKey = e => e.key === "Escape" && setCur(null);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [cur]);
  if (!list || !list.length) return null;

  const i = cur == null ? -1 : list.indexOf(cur); const pg = cur && !isP(cur) && page(cur); const sum = cur && (isP(cur) ? primary.summary : docSummary(cur));
  const secs = cur && (isP(cur) ? primary.sections : pg && pg[2]); const secLabel = cur && isP(cur) && primary.sectionsLabel || tr("Các mục trong trang (tên gốc tiếng Anh)", "Sections on the page");
  return (
    <>
      <button type="button" onClick={() => setCur(list[0])} className={"w-full text-left flex items-center gap-3 rounded-2xl border border-line bg-card p-4 hover:border-hou transition " + className}>
        <span className="w-10 h-10 rounded-xl bg-hou/10 grid place-items-center shrink-0"><Icon n="BookOpenText" className="w-5 h-5 text-hou" /></span>
        <span className="min-w-0">
          <span className="block font-semibold">{tr("Tra tài liệu gốc", "Source docs")}</span>
          <span className="block text-sm text-mute">{tr(`Xem ${list.length} trang nguồn ngay cạnh bài`, `Check the ${list.length} source pages beside the lesson`)}</span>
        </span>
      </button>
      {cur != null && createPortal(
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label={tr("Tra tài liệu gốc", "Source docs")}>
          <button type="button" aria-label={tr("Đóng", "Close")} className="hidden md:block flex-1 bg-black/50" onClick={() => setCur(null)} />
          <div className="w-full max-w-xl h-full flex flex-col bg-side border-l border-line shadow-2xl fade-in">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              <Icon n="BookOpenText" className="w-5 h-5 text-hou shrink-0 ml-1" />
              <select value={cur} onChange={e => setCur(e.target.value)} aria-label={tr("Chọn trang nguồn", "Choose a source page")} className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-ink px-2 text-sm text-fg">
                {list.map((d, k) => <option key={d} value={d}>{k + 1}. {title(d)}</option>)}
              </select>
              <button ref={closeBtn} type="button" onClick={() => setCur(null)} className="w-10 h-10 grid place-items-center rounded-lg hover:bg-card" aria-label={tr("Đóng", "Close")}><Icon n="X" className="w-5 h-5" /></button>
            </div>
            <div ref={scroller} className="flex-1 overflow-y-auto thin px-5 py-5 space-y-5">
              <div>
                <div className="text-xs text-hou font-semibold">{tr("Tài liệu gốc SideFX · Houdini 22", "SideFX docs · Houdini 22")}</div>
                <h2 className="text-[22px] font-bold leading-tight mt-1">{title(cur)}</h2>
                <div className="text-xs text-mute font-mono mt-1 break-all">docs/houdini/{cur}.html</div>
              </div>
              {sum && <div className="rounded-2xl bg-card border border-line p-4"><div className="text-xs font-semibold text-mute mb-1.5 flex items-center gap-1.5"><Icon n="Lightbulb" className="w-3.5 h-3.5 text-hou" />{tr("Trang này nói về", "What this page covers")}</div><p className="text-[15px] leading-relaxed text-fg2">{sum}</p></div>}
              {secs && secs.length > 0 && <div>
                <div className="text-xs font-semibold text-mute mb-2">{secLabel}</div>
                <ol className="grid gap-1 text-sm">{secs.map((h, k) => <li key={k} className="flex gap-2 rounded-lg px-3 py-1.5 bg-ink border border-line"><span className="text-hou font-mono text-xs mt-0.5 w-5 shrink-0">{k + 1}</span><span>{h}</span></li>)}</ol>
              </div>}
              {!cat.pages && !cat.error && !isP(cur) && <p className="text-sm text-mute">{tr("Đang tải mục lục…", "Loading contents…")}</p>}
              <a href={docUrl(cur)} target="_blank" rel="noopener" className="min-h-[44px] w-full rounded-xl bg-hou text-white font-semibold flex items-center justify-center gap-2 px-4">{tr("Đọc trang đầy đủ trên sidefx.com", "Read the full page on sidefx.com")}<Icon n="ExternalLink" /></a>
              <div className="grid grid-cols-2 gap-2">
                {i > 0 ? <button type="button" onClick={() => setCur(list[i - 1])} className="text-left rounded-xl border border-line p-3 hover:border-hou"><div className="text-xs text-mute flex items-center gap-1"><Icon n="ArrowLeft" className="w-3 h-3" />{tr("Trang trước", "Previous")}</div><div className="text-sm font-medium truncate">{title(list[i - 1])}</div></button> : <span />}
                {i < list.length - 1 && <button type="button" onClick={() => setCur(list[i + 1])} className="text-right rounded-xl border border-line p-3 hover:border-hou"><div className="text-xs text-mute flex items-center gap-1 justify-end">{tr("Trang tiếp", "Next")}<Icon n="ArrowRight" className="w-3 h-3" /></div><div className="text-sm font-medium truncate">{title(list[i + 1])}</div></button>}
              </div>
              <p className="text-[12px] leading-[18px] text-mute">{tr("Tóm tắt do Buddini tự viết để bạn biết nên đọc trang nào. Nội dung gốc thuộc bản quyền SideFX, đọc đầy đủ trên sidefx.com.", "Summaries are written by Buddini to help you pick the right page. The original content is © SideFX; read it in full on sidefx.com.")}</p>
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}
