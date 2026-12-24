import { useEffect, useState } from "react";
import Layout from "./components/Layout.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import Onboarding from "./components/Onboarding.jsx";
import HubFrame from "./components/HubFrame.jsx";
import Coverage from "./pages/Coverage.jsx";
import { FeedbackPage } from "../hub/Feedback.tsx";
import Overview from "./pages/Overview.jsx";
import Roadmap from "./pages/Roadmap.jsx";
import Lesson from "./pages/Lesson.jsx";
import { Guides, GuideDetail } from "./pages/Guides.jsx";
import { Nodes, NodeDetail } from "./pages/Nodes.jsx";
import { Shortcuts, News, Help, Glossary, Library, Settings } from "./pages/Other.jsx";
import { StoreProvider, useStore } from "./lib/store.jsx";
import { useRoute, href } from "./lib/router.js";
import { LESSONS, GUIDES } from "./lib/content.js";
import { setLang, tr, lx } from "./lib/i18n.js";

const TITLES = () => ({ coverage: tr("Độ phủ", "Coverage"), feedback: tr("Góp ý", "Feedback"), overview: tr("Tổng quan", "Overview"), roadmap: tr("Lộ trình", "Learning path"), guides: tr("Kiến thức", "Topics"), nodes: tr("Node", "Nodes"), shortcuts: tr("Phím tắt", "Shortcuts"), news: tr("Mới trong 22", "New in 22"), help: tr("Gỡ rối", "Fix it"), glossary: tr("Thuật ngữ", "Glossary"), library: tr("Tài liệu gốc", "Docs"), settings: tr("Cài đặt", "Settings") });

// Địa chỉ trang đang xem, ghi vào góp ý.
const pathOf = r => r.page === "lesson" ? href.lesson(r.id) : r.page === "guide" ? href.guide(r.id) : r.page === "node" ? href.node(r.slug) : href[r.page] || href.overview;

function Shell() {
  const route = useRoute(); const st = useStore(); const lang = st.lang || "vi"; setLang(lang);
  const [search, setSearch] = useState(false), [onboard, setOnboard] = useState(!st.onboarded);
  useEffect(() => { const h = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(s => !s); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  useEffect(() => {
    const t = route.page === "lesson" ? lx(LESSONS.find(l => l.id === route.id), "title") : route.page === "guide" ? lx(GUIDES.find(g => g.id === route.id), "title") : TITLES()[route.page];
    document.title = t ? t + " · Buddini" : tr("Buddini — Học nhanh, hiểu sâu Houdini", "Buddini — Learn Houdini fast, understand it deeply");
  }, [route, lang]);
  const openShortcut = id => { sessionStorage.setItem("hub-sc", id); location.hash = href.shortcuts; };
  let page;
  switch (route.page) {
    case "roadmap": page = <Roadmap />; break;
    case "lesson": page = <Lesson id={route.id} />; break;
    case "guides": page = <Guides />; break;
    case "guide": page = <GuideDetail id={route.id} />; break;
    case "nodes": page = <Nodes />; break;
    case "node": page = <NodeDetail slug={route.slug} />; break;
    case "shortcuts": page = <Shortcuts />; break;
    case "news": page = <News />; break;
    case "help": page = <Help />; break;
    case "glossary": page = <Glossary />; break;
    case "library": page = <Library />; break;
    case "coverage": page = <Coverage />; break;
    case "feedback": page = <FeedbackPage />; break;
    case "settings": page = <Settings onOnboard={() => setOnboard(true)} />; break;
    default: page = <Overview />;
  }
  return (
    <HubFrame key={lang} lang={lang} path={pathOf(route)}>
      <Layout route={route} onSearch={() => setSearch(true)} onShortcuts={() => { location.hash = href.shortcuts; }}>{page}</Layout>
      <CommandPalette open={search} onClose={() => setSearch(false)} onShortcut={openShortcut} />
      {onboard && <Onboarding onClose={() => setOnboard(false)} />}
    </HubFrame>
  );
}

export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
