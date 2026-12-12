// Gom toàn bộ nội dung và các hàm tra cứu dùng chung.
import L1 from "../content/lessons1.js";
import L2 from "../content/lessons2.js";
import L3 from "../content/lessons3.js";
import G1 from "../content/guides1.js";
import G2 from "../content/guides2.js";
import G3 from "../content/guides3.js";
import EN_L1 from "../content/en/lessons1.en.js";
import EN_L2 from "../content/en/lessons2.en.js";
import EN_L3 from "../content/en/lessons3.en.js";
import EN_G1 from "../content/en/guides1.en.js";
import EN_G2 from "../content/en/guides2.en.js";
import EN_G3 from "../content/en/guides3.en.js";
import EN_WHAT from "../content/en/node-what.en.js";
import EN_DOCS from "../content/en/node-docs.en.js";
import N1 from "../content/nodes1.js";
import N2 from "../content/nodes2.js";
import N3 from "../content/nodes3.js";
import N4 from "../content/nodes4.js";
import N5 from "../content/nodes5.js";
import N6 from "../content/nodes6.js";
import N7 from "../content/nodes7.js";
import N8 from "../content/nodes8.js";
import PARAMS_FULL from "../content/params-full.js";
import PF_EN from "../content/en/params-full.en.js";
import { ALL } from "../content/meta.js";
export * from "../content/misc.js";
import { EN_NAMES, NODE_VI } from "../content/misc.js";
import WHAT_EXTRA from "../content/node-what-extra.js";
import { setNames, getLang } from "./i18n.js";
setNames(EN_NAMES);
export { ALL };

export const LESSONS = [...L1, ...L2, ...L3];
// Bản tiếng Anh: gắn obj.en từ src/content/en/*.en.js. Quiz giữ đáp án (a) của bản tiếng Việt; persona/exercise ghép từng trường.
const LEVEL_EN = { "Cơ bản": "Beginner", "Trung bình": "Intermediate", "Nâng cao": "Advanced" };
function attachEn(list, ...maps) {
  const en = Object.assign({}, ...maps);
  list.forEach(o => { const e = en[o.id]; if (!e) return; const m = { ...e };
    if (o.level && !m.level) m.level = LEVEL_EN[o.level] || o.level;
    if (o.time && !m.time) m.time = o.time.replace("phút", "min");
    if (e.persona) m.persona = { ...o.persona, ...e.persona };
    if (e.exercise) m.exercise = { ...o.exercise, ...e.exercise };
    if (e.quiz) m.quiz = e.quiz.map((q, i) => ({ ...o.quiz[i], ...q }));
    o.en = m; });
}
attachEn(LESSONS, EN_L1, EN_L2, EN_L3);
export const GUIDES = [...G1, ...G2, ...G3];
attachEn(GUIDES, EN_G1, EN_G2, EN_G3);
export const NODE_DOCS = { ...N1, ...N2, ...N3, ...N4, ...N5, ...N6, ...N7, ...N8 };
// Mô tả một dòng tiếng Anh cho node dùng trong bài học/chủ đề; phần giải thích đầy đủ vẫn chỉ có tiếng Việt.
for (const [k, what] of Object.entries(EN_WHAT)) if (NODE_DOCS[k]) NODE_DOCS[k].en = { ...NODE_DOCS[k].en, what };
for (const [k, e] of Object.entries(EN_DOCS)) if (NODE_DOCS[k]) NODE_DOCS[k].en = { ...NODE_DOCS[k].en, ...e };
for (const [k, [vi]] of Object.entries(WHAT_EXTRA)) if (!NODE_VI[k]) NODE_VI[k] = vi;
// Mô tả một dòng của node theo ngôn ngữ hiện tại (dùng cho thẻ node trong bài học và chủ đề).
export const nodeWhat = (k, en) => en ? ((NODE_DOCS[k] && NODE_DOCS[k].en && NODE_DOCS[k].en.what) || EN_WHAT[k] || "") : ((NODE_DOCS[k] && NODE_DOCS[k].what) || NODE_VI[k] || "");
// Giải thích tham số theo node: ghép phần "tham số quan trọng" với bảng đầy đủ và phần chuyên sâu.
// Ở tiếng Anh: dùng bản dịch khi có; câu chưa dịch chỉ dùng khi không có bản tiếng Anh nào khác cho tham số đó.
export function paramHelp(key, NODE_DEEP = {}) {
  const en = getLang() === "en", m = {}, d = NODE_DOCS[key] || {};
  const put = (l, vi, tx) => { const k = l.trim().toLowerCase(); if (!en) m[k] = vi; else if (tx) m[k] = tx; else if (!(k in m)) m[k] = vi; };
  for (const [l, v] of (en && d.en && d.en.params) || d.params || []) m[l.trim().toLowerCase()] = v;
  for (const [l, v] of Object.entries(PARAMS_FULL[key] || {})) put(l, v, PF_EN[v]);
  for (const g of (NODE_DEEP[key] || {}).groups || []) for (const [l, v] of Object.entries(g.params)) put(l, v, g.en && g.en[l]);
  return m;
}
export const FULL_PARAM_NODES = Object.keys(PARAMS_FULL);
export const BASE_NODE_KEYS = Object.keys({ ...N1, ...N2, ...N3, ...N4 });
export const EXTRA_NODE_KEYS = Object.keys({ ...N5, ...N6, ...N7, ...N8 });
export { default as SOFTWARE_TERMS } from "../content/software-terms.json";
// [thuật ngữ, giải nghĩa VI, giải nghĩa EN]
export const GLOSSARY = [
  ["Procedural", "Mô tả cách tạo ra kết quả bằng chuỗi bước có tham số, thay vì sửa tay kết quả. Đổi bước đầu, mọi thứ phía sau tự cập nhật.", "Building a result as a chain of steps with parameters instead of editing the result by hand. Change an early step and everything after it updates."],
  ["Node", "Một bước xử lý trong mạng; nhận dữ liệu từ input, trả kết quả ở output.", "One processing step in a network; takes data from its inputs and returns a result at its output."],
  ["Context / loại mạng", "Kiểu dữ liệu mà một mạng xử lý: OBJ, SOP, DOP, LOP, COP, VOP, CHOP, TOP, ROP.", "The kind of data a network works on: OBJ, SOP, DOP, LOP, COP, VOP, CHOP, TOP, ROP."],
  ["Cook", "Houdini tính (lại) kết quả của node khi cần.", "Houdini (re)computing a node’s result when it is needed."],
  ["Flag (cờ)", "Nút trên node: Display (R), Render (T), Template (E), Bypass (Q/B).", "Buttons on a node: Display (R), Render (T), Template (E), Bypass (Q/B)."],
  ["Point", "Một vị trí trong không gian.", "A position in space."],
  ["Vertex", "Góc của một primitive, trỏ tới một point.", "A corner of a primitive, referring to a point."],
  ["Primitive", "Một mảnh hình học: polygon, đường cong, volume, packed…", "One piece of geometry: a polygon, curve, volume, packed primitive…"],
  ["Detail", "Cấp toàn bộ geometry, lưu dữ liệu chung.", "The whole-geometry level, holding shared data."],
  ["Attribute", "Dữ liệu có tên gắn vào point/vertex/primitive/detail, ví dụ @P, @Cd, @N.", "Named data attached to points/vertices/primitives/detail, e.g. @P, @Cd, @N."],
  ["Group", "Tập con phần tử có tên, dùng để giới hạn tác dụng của node.", "A named subset of elements, used to limit what a node affects."],
  ["Packed primitive", "Primitive chứa cả một hình học bên trong; nhẹ, dùng cho instancing và RBD.", "A primitive that holds a whole piece of geometry inside; lightweight, used for instancing and RBD."],
  ["Instancing", "Hiển thị nhiều bản sao trỏ về cùng một hình gốc để tiết kiệm bộ nhớ.", "Showing many copies that all refer to one source shape, to save memory."],
  ["Volume / Voxel", "Lưới ô 3D lưu giá trị; mỗi ô là một voxel.", "A 3D grid of cells storing values; each cell is a voxel."],
  ["VDB", "Định dạng volume thưa, chỉ lưu vùng có dữ liệu.", "A sparse volume format that only stores the regions with data."],
  ["SDF", "Signed Distance Field: volume lưu khoảng cách tới bề mặt, âm bên trong.", "Signed Distance Field: a volume storing the distance to a surface, negative inside."],
  ["Heightfield", "Volume 2D lưu độ cao, dùng cho địa hình.", "A 2D volume storing height, used for terrain."],
  ["Solver", "Thuật toán tính trạng thái frame sau từ frame trước trong mô phỏng.", "The algorithm that computes the next frame from the previous one in a simulation."],
  ["Substep", "Bước nhỏ trong một frame giúp mô phỏng ổn định hơn.", "A smaller step inside a frame that makes a simulation more stable."],
  ["Constraint", "Ràng buộc giữa các phần tử (giữ khoảng cách, góc, dính nhau).", "A rule linking elements (keep distance, angle, stick together)."],
  ["Cache", "Ghi kết quả ra đĩa để không phải tính lại.", "Writing results to disk so they don’t have to be recomputed."],
  ["VEX", "Ngôn ngữ hiệu năng cao của Houdini, chạy song song trên từng phần tử.", "Houdini’s high-performance language, running in parallel over each element."],
  ["HOM", "Houdini Object Model — API Python của Houdini.", "Houdini Object Model — Houdini’s Python API."],
  ["HDA", "Houdini Digital Asset — mạng node đóng gói thành công cụ tái sử dụng.", "Houdini Digital Asset — a node network packaged as a reusable tool."],
  ["USD", "Universal Scene Description — định dạng cảnh do Pixar phát triển, nền của Solaris.", "Universal Scene Description — the scene format developed by Pixar, the basis of Solaris."],
  ["Prim (USD)", "Phần tử trong cây cảnh USD, có đường dẫn như /geo/ban.", "An element in the USD scene tree, with a path such as /geo/table."],
  ["Layer / opinion", "USD xếp nhiều layer; mỗi LOP ghi “ý kiến” lên layer, layer mạnh thắng.", "USD stacks layers; each LOP writes “opinions” to a layer, and the stronger layer wins."],
  ["Karma XPU", "Engine render dùng cả CPU và GPU.", "The render engine that uses both CPU and GPU."],
  ["MaterialX", "Chuẩn vật liệu mở, dùng cho Karma.", "An open material standard, used by Karma."],
  ["KineFX", "Bộ công cụ nhân vật coi skeleton là hình học.", "The character toolset that treats skeletons as geometry."],
  ["APEX", "Hệ rig thế hệ mới, rig là graph đóng gói cùng nhân vật.", "The new rigging system: a rig is a graph packed together with the character."],
  ["PDG / TOPs", "Hệ điều phối công việc chạy song song bằng work item.", "A task-scheduling system that runs work in parallel as work items."],
  ["Work item", "Một đơn vị việc trong PDG.", "One unit of work in PDG."],
  ["Copernicus", "Framework COP mới chạy GPU cho ảnh, texture, địa hình.", "The new GPU-based COP framework for images, textures and terrain."],
];

export const PHASES = [
  { n: 1, title: "Nền tảng", desc: "Hiểu Houdini nghĩ thế nào trước khi bấm nút.", en: { title: "Foundations", desc: "Understand how Houdini thinks before you press buttons." } },
  { n: 2, title: "Thực hành Mini Project", desc: "Làm ra sản phẩm nhỏ theo hướng bạn chọn.", en: { title: "Mini projects", desc: "Build small finished pieces in the direction you chose." } },
  { n: 3, title: "Chuyên sâu", desc: "Lập trình, pipeline, nhân vật và mô phỏng nâng cao.", en: { title: "Going deeper", desc: "Scripting, pipeline, characters and advanced simulation." } },
];
export const TRACKS = [
  { id: "all", label: "Tất cả", short: "Tất cả", icon: "LayoutGrid", en: { label: "Everything", short: "All" } },
  { id: "model", label: "Procedural Modeling", short: "Modeling", icon: "Box", en: { label: "Procedural Modeling", short: "Modeling" } },
  { id: "fx", label: "FX – mô phỏng", short: "FX", icon: "Flame", en: { label: "FX – simulation", short: "FX" } },
  { id: "render", label: "Solaris/Karma", short: "Render", icon: "Aperture" },
  { id: "char", label: "Nhân vật – APEX", short: "Nhân vật", icon: "PersonStanding", en: { label: "Characters – APEX", short: "Characters" } },
  { id: "tech", label: "Kỹ thuật – VEX/Python", short: "Kỹ thuật", icon: "Code2", en: { label: "Technical – VEX/Python", short: "Technical" } },
];
export const PERSONAS = [
  { id: "new", label: "Mới tinh về 3D", icon: "Sprout", desc: "Giải thích từ gốc, gợi ý bắt đầu chậm và chắc.", box: "Hiểu từ gốc", en: { label: "New to 3D", desc: "Explained from first principles; start slow and solid.", box: "From the ground up" } },
  { id: "switch", label: "Chuyển từ Blender/Maya/C4D", icon: "Repeat", desc: "So sánh với công cụ bạn đã quen ở mọi bài.", box: "So sánh công cụ", en: { label: "Coming from Blender/Maya/C4D", desc: "Every lesson compares with the tools you already know.", box: "Tool comparison" } },
  { id: "tech", label: "Lập trình viên / TD", icon: "Code2", desc: "Hiện code VEX/Python, tên tham số nội bộ, ưu tiên bài kỹ thuật.", box: "Gợi ý VEX / Python", en: { label: "Programmer / TD", desc: "Shows VEX/Python code and internal parameter names; technical lessons first.", box: "VEX / Python tips" } },
];

export const lessonById = id => LESSONS.find(l => l.id === id);
export const guideById = id => GUIDES.find(g => g.id === id);
export const inTrack = (l, track) => track === "all" || l.track.includes(track);
export const lessonsFor = track => LESSONS.filter(l => inTrack(l, track));

// Thứ tự gợi ý theo người học: lập trình viên được đẩy bài kỹ thuật lên sớm
export function recommended(track, persona, done) {
  let list = lessonsFor(track).filter(l => !done[l.id]);
  if (persona === "tech") list = [...list.filter(l => l.track.includes("tech")), ...list.filter(l => !l.track.includes("tech"))];
  if (persona === "new") list = [...list].sort((a, b) => a.phase - b.phase);
  return list;
}

// Slug cho địa chỉ trang node: chỉ chữ, số, gạch ngang
export const nodeSlug = key => key.replace(/[^a-zA-Z0-9]/g, "-");
export const DOCS = "https://www.sidefx.com/docs/houdini/";
export const docUrl = p => DOCS + p + ".html";
export const nodeUrl = key => DOCS + "nodes/" + key + ".html";
export const norm = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

// Chỉ mục ngược: node → bài học/trang chủ đề có nhắc tới
export const NODE_REFS = (() => {
  const m = {};
  LESSONS.forEach(l => l.nodes.forEach(k => { (m[k] = m[k] || { lessons: [], guides: [] }).lessons.push(l.id); }));
  GUIDES.forEach(g => g.nodes.forEach(k => { (m[k] = m[k] || { lessons: [], guides: [] }).guides.push(g.id); }));
  return m;
})();
export const LESSONS_OF_GUIDE = id => LESSONS.filter(l => l.guide === id);
