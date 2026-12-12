// Khung "Hub" dùng chung cho mọi app tự học (TabTab cho Blender, Buddini cho Houdini…):
// 6 mục chính cố định thứ tự + nhóm Hỗ trợ. Chỉ nhãn mục Danh mục đổi theo phần mềm (Houdini: "Node").
// Xem spec: "Hub spec: khung học + tra cứu dùng chung", mục 2.
import { href } from "./router.js";

export const HUB_MAIN = [
  { id: "overview", page: "overview", label: "Tổng quan", icon: "LayoutDashboard", to: href.overview },
  { id: "path", page: "roadmap", label: "Lộ trình", icon: "Route", to: href.roadmap, match: ["lesson"] },
  { id: "topics", page: "guides", label: "Kiến thức", icon: "GraduationCap", to: href.guides, match: ["guide"] },
  { id: "catalog", page: "nodes", label: "Node", icon: "Workflow", to: href.nodes, match: ["node"] },
  { id: "shortcuts", page: "shortcuts", label: "Phím tắt", icon: "Keyboard", to: href.shortcuts },
  { id: "manual", page: "library", label: "Tài liệu gốc", icon: "Library", to: href.library },
];

export const HUB_SUPPORT = [
  { id: "whats-new", page: "news", label: "Mới trong 22", icon: "Sparkles", to: href.news },
  { id: "glossary", page: "glossary", label: "Thuật ngữ", icon: "Languages", to: href.glossary },
  { id: "help", page: "help", label: "Gỡ rối", icon: "LifeBuoy", to: href.help },
];

export const NAV = [...HUB_MAIN, ...HUB_SUPPORT];
