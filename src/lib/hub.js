// Khung "Hub" dùng chung cho mọi app tự học (TabTab cho Blender, Buddini cho Houdini…):
// 6 mục chính cố định thứ tự + nhóm Dự án + nhóm Hỗ trợ. Chỉ nhãn mục Danh mục đổi theo phần mềm (Houdini: "Node").
// Xem spec: "Hub spec: khung học + tra cứu dùng chung", mục 2.
import { href } from "./router.js";

export const HUB_MAIN = [
  { id: "overview", page: "overview", label: { vi: "Tổng quan", en: "Overview" }, icon: "LayoutDashboard", to: href.overview },
  { id: "path", page: "roadmap", label: { vi: "Lộ trình", en: "Learning path" }, icon: "Route", to: href.roadmap, match: ["lesson"] },
  { id: "topics", page: "guides", label: { vi: "Kiến thức", en: "Topics" }, icon: "GraduationCap", to: href.guides, match: ["guide"] },
  { id: "catalog", page: "nodes", label: { vi: "Node", en: "Nodes" }, icon: "Workflow", to: href.nodes, match: ["node"] },
  { id: "shortcuts", page: "shortcuts", label: { vi: "Phím tắt", en: "Shortcuts" }, icon: "Keyboard", to: href.shortcuts },
  { id: "manual", page: "library", label: { vi: "Tài liệu gốc", en: "Docs" }, icon: "Library", to: href.library },
];

// App đã làm được tới đâu, và chỗ báo lỗi.
export const HUB_PROJECT = [
  { id: "coverage", page: "coverage", label: { vi: "Độ phủ", en: "Coverage" }, icon: "ChartNoAxesColumn", to: href.coverage },
  { id: "feedback", page: "feedback", label: { vi: "Góp ý", en: "Feedback" }, icon: "MessageSquareText", to: href.feedback },
];

export const HUB_SUPPORT = [
  { id: "whats-new", page: "news", label: { vi: "Mới trong 22", en: "New in 22" }, icon: "Sparkles", to: href.news },
  { id: "glossary", page: "glossary", label: { vi: "Thuật ngữ", en: "Glossary" }, icon: "Languages", to: href.glossary },
  { id: "help", page: "help", label: { vi: "Gỡ rối", en: "Fix it" }, icon: "LifeBuoy", to: href.help },
];

export const NAV = [...HUB_MAIN, ...HUB_PROJECT, ...HUB_SUPPORT];
