// Khung app: thanh bên (menu trang), thanh trên (tìm kiếm, người học, tiến độ), menu di động.
import { useEffect, useState } from "react";
import { Icon, Bar } from "./ui.jsx";
import { href } from "../lib/router.js";
import { useStore } from "../lib/store.jsx";
import { LESSONS, PERSONAS, TRACKS, lessonsFor } from "../lib/content.js";
import { usePWA } from "../lib/pwa.js";
import { useTheme } from "../lib/theme.js";
import { HUB_MAIN, HUB_PROJECT, HUB_SUPPORT } from "../lib/hub.js";
import { FeedbackDialog, FeedbackFooterButton, FeedbackIconButton } from "../../hub/Feedback.tsx";
import { tr, lx, getLang } from "../lib/i18n.js";

export { NAV } from "../lib/hub.js";

function InstallCard() {
  const pwa = usePWA(); const [tip, setTip] = useState(false);
  if (pwa.installed || (!pwa.canInstall && !pwa.ios)) return null;
  return (
    <div className="rounded-xl border border-hou/40 bg-hou/10 p-3">
      <div className="flex items-center gap-2.5"><img src="icons/icon-192.png" alt="" className="w-9 h-9" /><div className="min-w-0"><div className="text-sm font-semibold">{tr("Cài ứng dụng", "Install the app")}</div><div className="text-[11px] text-mute">{tr("Mở nhanh, học cả khi offline", "Opens fast, works offline")}</div></div></div>
      {pwa.canInstall ? <button onClick={pwa.install} className="mt-2.5 w-full min-h-[40px] rounded-lg bg-hou text-white text-sm font-semibold flex items-center justify-center gap-2"><Icon n="Download" />{tr("Cài đặt", "Install")}</button>
        : <button onClick={() => setTip(t => !t)} className="mt-2.5 w-full min-h-[40px] rounded-lg border border-hou/50 text-sm">{tr("Cách cài trên iPhone/iPad", "How to install on iPhone/iPad")}</button>}
      {tip && <p className="text-xs text-mute mt-2">{tr("Trong Safari, bấm nút Chia sẻ rồi chọn “Thêm vào MH chính”.", "In Safari, tap Share, then “Add to Home Screen”.")}</p>}
    </div>
  );
}

function StatusBar() {
  const pwa = usePWA();
  if (pwa.update) return <div className="bg-hou text-white text-sm px-4 py-2 flex items-center justify-center gap-3"><span>{tr("Đã có phiên bản mới của Buddini.", "A new version of Buddini is available.")}</span><button onClick={pwa.applyUpdate} className="underline font-semibold">{tr("Cập nhật ngay", "Update now")}</button></div>;
  if (!pwa.online) return <div className="bg-[#2a2a31] text-fg2 text-sm px-4 py-2 text-center">{tr("Bạn đang offline — các trang đã mở trước đó vẫn dùng được.", "You are offline — pages you opened before still work.")}</div>;
  return null;
}

// Thanh bên theo khung Hub: 6 mục chính + nhóm Hỗ trợ. `collapsed` (chỉ màn hình rộng) chỉ hiện biểu tượng.
function Sidebar({ route, onNav, collapsed }) {
  const st = useStore();
  const list = lessonsFor(st.track); const done = list.filter(l => st.done[l.id]).length; const pct = list.length ? Math.round(done / list.length * 100) : 0;
  const persona = PERSONAS.find(p => p.id === st.persona); const track = TRACKS.find(t => t.id === st.track);
  const item = n => { const label = n.label[getLang()]; const on = route.page === n.page || (n.match || []).includes(route.page); return (
    <li key={n.id}><a href={n.to} onClick={onNav} aria-current={on ? "page" : undefined} title={collapsed ? label : undefined} className={"flex items-center gap-3 min-h-[44px] rounded-xl text-[15px] transition " + (collapsed ? "justify-center px-0 " : "px-3 ") + (on ? "bg-hou/15 text-fg font-semibold" : "text-fg2 hover:bg-card hover:text-fg")}>
      <Icon n={n.icon} className={"w-5 h-5 shrink-0 " + (on ? "text-hou" : "text-mute")} />{collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
    </a></li>); };
  return (
    <div className="flex flex-col h-full">
      <a href={href.overview} onClick={onNav} aria-label="Buddini" className={"flex items-center gap-2.5 h-16 shrink-0 border-b border-line " + (collapsed ? "justify-center" : "px-4")}>
        <img src="icons/logo-96.png" alt="" width="40" height="40" className="w-10 h-10 shrink-0 drop-shadow-[0_4px_10px_rgba(255,78,27,.35)]" />
        {!collapsed && <span className="leading-tight"><span className="block font-extrabold text-[17px] tracking-tight">Buddini</span><span className="block text-[11px] leading-snug text-mute font-medium">{tr("Học nhanh, hiểu sâu Houdini", "Learn fast, understand deeply")}</span></span>}
      </a>
      <nav aria-label={tr("Menu chính", "Main menu")} className={"flex-1 overflow-y-auto thin " + (collapsed ? "p-2" : "p-3")}>
        <ul className="space-y-0.5">{HUB_MAIN.map(item)}</ul>
        {[[tr("Dự án", "Project"), HUB_PROJECT], [tr("Hỗ trợ", "Support"), HUB_SUPPORT]].map(([title, items]) => <div key={title}>
          {collapsed ? <hr className="mx-2 my-3 border-line" /> : <p className="px-3 mt-5 mb-1 text-[11px] font-semibold uppercase tracking-wide text-mute">{title}</p>}
          <ul className="space-y-0.5">{items.map(item)}</ul>
        </div>)}
      </nav>
      <div className={"border-t border-line space-y-2 " + (collapsed ? "p-2" : "p-3")}>
        {!collapsed && <InstallCard />}
        {collapsed ? <a href={href.settings} onClick={onNav} title={`${tr("Cài đặt · Lộ trình", "Settings · Path")} ${lx(track, "short")} ${pct}%`} className={"flex items-center justify-center min-h-[44px] rounded-xl hover:bg-card " + (route.page === "settings" ? "bg-hou/15 text-hou" : "text-mute hover:text-fg")}><Icon n="Settings" className="w-5 h-5" /><span className="sr-only">{tr("Cài đặt", "Settings")}</span></a>
          : <a href={href.settings} onClick={onNav} className="block rounded-xl bg-card border border-line p-3 hover:border-hou">
          <div className="flex items-center justify-between text-xs text-mute mb-1.5"><span>{tr("Lộ trình", "Path")}: <b className="text-fg">{lx(track, "short")}</b></span><span className="font-mono text-fg">{pct}%</span></div>
          <Bar pct={pct} />
          <div className="flex items-center gap-2 mt-2.5 text-xs text-mute"><Icon n={persona.icon} className="w-3.5 h-3.5 text-hou" /><span className="truncate">{lx(persona, "label")}</span><Icon n="Settings" className="w-3.5 h-3.5 ml-auto" /></div>
        </a>}
        {!onNav && <button type="button" onClick={() => st.set({ navCollapsed: !collapsed })} title={collapsed ? tr("Mở rộng thanh bên", "Expand sidebar") : undefined} aria-label={collapsed ? tr("Mở rộng thanh bên", "Expand sidebar") : tr("Thu gọn thanh bên", "Collapse sidebar")} className={"w-full flex items-center gap-3 min-h-[40px] rounded-xl text-sm text-mute hover:bg-card hover:text-fg " + (collapsed ? "justify-center" : "px-3")}>
          <Icon n={collapsed ? "PanelLeftOpen" : "PanelLeftClose"} className="w-5 h-5" />{!collapsed && tr("Thu gọn", "Collapse")}
        </button>}
      </div>
    </div>
  );
}

export default function Layout({ route, children, onSearch, onShortcuts }) {
  const [open, setOpen] = useState(false); const th = useTheme(); const st = useStore(); const collapsed = !!st.navCollapsed; const en = getLang() === "en";
  useEffect(() => setOpen(false), [route]);
  return (
    <div className={"min-h-screen lg:grid " + (collapsed ? "lg:grid-cols-[72px_minmax(0,1fr)]" : "lg:grid-cols-[264px_minmax(0,1fr)]")}>
      <aside className="hidden lg:block sticky top-0 h-screen border-r border-line bg-side"><Sidebar route={route} collapsed={collapsed} /></aside>
      {open && <div className="lg:hidden fixed inset-0 z-50 flex"><div className="w-[280px] max-w-[85vw] h-full bg-side border-r border-line fade-in"><Sidebar route={route} onNav={() => setOpen(false)} /></div><button className="flex-1 bg-black/60" aria-label={tr("Đóng menu", "Close menu")} onClick={() => setOpen(false)} /></div>}
      <div className="min-w-0">
        <header className="sticky top-0 z-40 bg-ink/90 backdrop-blur border-b border-line">
          <StatusBar />
          <div className="max-w-[1180px] mx-auto px-4 h-16 flex items-center gap-3">
            <button className="lg:hidden w-11 h-11 -ml-2 grid place-items-center rounded-xl hover:bg-card" onClick={() => setOpen(true)} aria-label={tr("Mở menu", "Open menu")}><Icon n="Menu" className="w-5 h-5" /></button>
            <button onClick={onSearch} className="flex-1 max-w-xl h-11 px-4 rounded-xl bg-card border border-line flex items-center gap-3 text-mute hover:border-line2 text-sm"><Icon n="Search" /><span className="flex-1 text-left truncate">{tr("Tìm bài học, node, chủ đề, phím tắt…", "Search lessons, nodes, topics, shortcuts…")}</span><kbd className="hidden sm:inline">Ctrl K</kbd></button>
            <FeedbackIconButton />
            <button onClick={() => st.set({ lang: en ? "vi" : "en" })} className="h-11 px-3 rounded-xl bg-card border border-line grid place-items-center hover:border-hou shrink-0 text-sm font-semibold" title={en ? "Chuyển sang tiếng Việt" : "Switch to English"} aria-label={en ? "Chuyển sang tiếng Việt" : "Switch to English"} lang={en ? "vi" : "en"}>{en ? "VI" : "EN"}</button>
            <button onClick={th.toggle} className="h-11 w-11 rounded-xl bg-card border border-line grid place-items-center hover:border-hou shrink-0" title={th.theme === "dark" ? tr("Chuyển sang giao diện sáng", "Switch to light theme") : tr("Chuyển sang giao diện tối", "Switch to dark theme")} aria-label={tr("Đổi giao diện sáng/tối", "Toggle light/dark theme")}><Icon n={th.theme === "dark" ? "Sun" : "Moon"} className="w-5 h-5 text-hou" /></button>
            <button onClick={onShortcuts} className="h-11 px-3 rounded-xl bg-card border border-line flex items-center gap-2 text-sm hover:border-hou shrink-0" title={tr("Tra phím tắt nhanh", "Quick shortcut lookup")} aria-label={tr("Phím tắt", "Shortcuts")}><Icon n="Keyboard" className="w-5 h-5 text-hou" /></button>
          </div>
        </header>
        <main id="main" className="max-w-[1180px] mx-auto px-4 py-8 fade-in" key={route.page + (route.id || route.slug || "")}>{children}<div className="mt-14"><FeedbackFooterButton /></div></main>
        <footer className="max-w-[1180px] mx-auto px-4 pb-10 pt-6 border-t border-line text-xs text-mute space-y-1">
          <p>{tr("Nội dung bài học, trang kiến thức và giải thích node do Buddini biên soạn bằng tiếng Việt. Danh mục node, tham số và mục lục trang được trích từ tài liệu Houdini 22.0.459; nội dung đầy đủ thuộc bản quyền SideFX và mở tại trang gốc.", "Lessons, topic pages and node explanations are written by Buddini. Node, parameter and page lists are taken from the Houdini 22.0.459 documentation; the full documentation is copyright SideFX and opens on the original site.")}</p>
          <p>{tr("Tiến độ học được lưu trên trình duyệt này. Buddini là dự án độc lập, không liên kết với SideFX; Houdini là thương hiệu của Side Effects Software Inc.", "Your progress is saved in this browser. Buddini is an independent project, not affiliated with SideFX; Houdini is a trademark of Side Effects Software Inc.")}</p>
        </footer>
      </div>
      <FeedbackDialog />
    </div>
  );
}
