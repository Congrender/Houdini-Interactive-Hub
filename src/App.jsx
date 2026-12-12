import { useEffect, useState } from "react";
import Layout from "./components/Layout.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import Onboarding from "./components/Onboarding.jsx";
import Overview from "./pages/Overview.jsx";
import Roadmap from "./pages/Roadmap.jsx";
import Lesson from "./pages/Lesson.jsx";
import { Guides, GuideDetail } from "./pages/Guides.jsx";
import { Nodes, NodeDetail } from "./pages/Nodes.jsx";
import { Shortcuts, News, Help, Glossary, Library, Settings } from "./pages/Other.jsx";
import { StoreProvider, useStore } from "./lib/store.jsx";
import { useRoute, href } from "./lib/router.js";
import { LESSONS, GUIDES } from "./lib/content.js";

const TITLES = { overview: "Tổng quan", roadmap: "Lộ trình", guides: "Kiến thức", nodes: "Node", shortcuts: "Phím tắt", news: "Mới trong 22", help: "Gỡ rối", glossary: "Thuật ngữ", library: "Tài liệu gốc", settings: "Cài đặt" };

function Shell() {
  const route = useRoute(); const st = useStore();
  const [search, setSearch] = useState(false), [onboard, setOnboard] = useState(!st.onboarded);
  useEffect(() => { const h = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(s => !s); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  useEffect(() => {
    const t = route.page === "lesson" ? (LESSONS.find(l => l.id === route.id) || {}).title : route.page === "guide" ? (GUIDES.find(g => g.id === route.id) || {}).title : TITLES[route.page];
    document.title = t ? t + " · Buddini" : "Buddini — Học nhanh, hiểu sâu Houdini";
  }, [route]);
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
    case "settings": page = <Settings onOnboard={() => setOnboard(true)} />; break;
    default: page = <Overview />;
  }
  return (
    <>
      <Layout route={route} onSearch={() => setSearch(true)} onShortcuts={() => { location.hash = href.shortcuts; }}>{page}</Layout>
      <CommandPalette open={search} onClose={() => setSearch(false)} onShortcut={openShortcut} />
      {onboard && <Onboarding onClose={() => setOnboard(false)} />}
    </>
  );
}

export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
