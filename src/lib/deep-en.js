// Bản tiếng Anh cho phần "Hiểu sâu": từ điển câu tiếng Việt → tiếng Anh, tra bằng mã băm của câu.
// Chỉ tải khi giao diện ở tiếng Anh. Câu chưa dịch giữ nguyên tiếng Việt.
export function hashVi(s) {
  let a = 0x811c9dc5, b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
// Câu không có chữ Việt (tên tham số, biểu thức…) giữ nguyên.
const VI_WORD = /(?:^|[^A-Za-z])(?:hay|theo|ra|trong|cho|sau|nhanh|xoay|sai|song|cha|cao|da|tay|ghi|chung|tia|sang|khi|con|ngang|bao|xong|khung|keo|che|xem|xe|trung|tra|thay|thang|tham|sao|quanh|qua|pha|ngay|khe|dung|gia|tinh|mau|va|cac|mot|len|xuong|nhom|lop|kieu|ten|tao|bat|tat|la|nhu|voi|phai|trai|giua|tu|nen|goc|hinh|dong|tim|nho|lon|quay|cot|nut|giay|chay|sinh|xanh|vang|trang|bo|hien|doi|gop|ket|noi|tach|chieu|anh|nhan|khoang|lay|gan|giu|bien|chon|cua|lam|duoc|khong|mat|nhieu|it|moi|vung|diem|canh|mien|gom|bung|ghim|chia|co)(?![A-Za-z])/i;
export const isEn = s => !/[À-ỹĐđ]/.test(s) && !VI_WORD.test(s);
const E = "([^\\n]+?)"; // phần tên tiếng Anh, phải không chứa chữ Việt
// [mẫu, bản dịch]; $1, $2… chỉ được thay khi phần đó là tiếng Anh.
const T = [
  ["Mở đồ thị APEX \\(APEX Edit Graph SOP hoặc APEX Script SOP\\), nhấn Tab và gõ §\\.", "Open an APEX graph (APEX Edit Graph SOP or APEX Script SOP), press Tab and type $1."],
  ["§ đa kiểu: mỗi kiểu dữ liệu \\(Float, Int, Vector3, Matrix4\\.\\.\\.\\) là một phiên bản riêng, ví dụ §\\.", "Polymorphic node: each data type (Float, Int, Vector3, Matrix4...) is a separate version, e.g. $2."],
  ["Nối dữ liệu vào cổng §\\.", "Feed data into input(s): $1."],
  ["Lấy kết quả ở cổng §\\.", "Read the result from output(s): $1."],
  ["Bật để dùng §\\.", "Turn on to use $1."],
  ["Bật để ghi đè §\\.", "Turn on to override $1."],
  ["Bật để đặt riêng giá trị \"§\"; tắt thì dùng mặc định\\.", "Turn on to set the \"$1\" value explicitly; off uses the default."],
  ["Tên kênh (\\d+)\\.", "Channel name $1."],
  ["Tên kênh cho map §\\.", "Channel name for the $1 map."],
  ["Tên kênh/hậu tố file cho map §\\.", "Channel name/file suffix for the $1 map."],
  ["Giá trị kênh §\\.", "Value of channel $1."],
  ["Tên biến stamp thứ § \\(đọc bằng stamp\\(\\) trong node phía trên\\)\\.", "Name of stamp variable $1 (read with stamp() in the nodes above)."],
  ["Giá trị của biến § cho từng bản sao \\(thường là expression theo \\$CY\\)\\.", "Value of variable $1 for each copy (usually an expression using $$CY)."],
  ["Biến nội bộ của vòng tính chiếu sáng PBR \\(§\\); thường để mặc định — Mantra tự truyền vào\\.", "Internal variable of the PBR lighting loop ($1); usually left at default, Mantra passes it in."],
  ["Tên biến của đầu (ra|vào) §\\.", "Variable name of $1 $2."],
  ["Nhãn hiển thị của đầu (ra|vào) §\\.", "Display label of $1 $2."],
  ["Kiểu của đầu (ra|vào) §\\.", "Type of $1 $2."],
  ["Bake kênh § \\(theo vật liệu §\\)\\.", "Bake the $1 channel (per the $2 material)."],
  ["Ramp ánh xạ lại giá trị § từ nguồn ghi đè\\.", "Ramp remapping the $1 value from the override source."],
  ["Menu cách ghi thuộc tính USD § \\(đặt giá trị, chặn hay giữ nguyên\\)\\.", "How the USD attribute $1 is written (set, block or leave unchanged)."],
  ["Ô điều khiển cho thuộc tính USD §: Set \\(ghi giá trị\\), Do Nothing, Block hay Remove\\.", "Control for the USD attribute $1: Set (write the value), Do Nothing, Block or Remove."],
  ["Phần tử hàng §, cột §\\.", "Element at row $1, column $2."],
  ["Độ lợi dải §\\.", "Gain of the $1 band."],
  ["Giới hạn trên của §\\.", "Upper limit of $1."],
  ["Giới hạn dưới của §\\.", "Lower limit of $1."],
  ["Ngược với §\\.", "The opposite of $1."],
  ["Đi với §\\.", "Goes with $1."],
  ["§ \\(OBJ\\) — đèn RenderMan dạng object, dùng khi render bằng RenderMan\\.", "$1 (OBJ): a RenderMan light as an object, used when rendering with RenderMan."],
  ["(Xoay|Dịch chuyển|Co giãn) điều khiển §( bên trái| bên phải|)\\.", "$1 the $2 control$3."],
  ["Điều khiển “§”( bên trái| bên phải|) của rig; kéo để tạo tư thế/biểu cảm tương ứng\\.", "The rig's “$1” control$2; drag to create the matching pose/expression."],
  ["Thuộc tính dùng cho §\\.", "Attribute used for $1."],
  ["Tên thuộc tính dùng làm nguồn cho §\\.", "Attribute name used as the source for $1."],
  ["Công cụ vẽ/sửa curve tích hợp: § \\(giống Curve SOP\\)\\.", "Built-in curve drawing/editing tool: $1 (like the Curve SOP)."],
  ["Hệ số nhân tương đối cho § \\(dùng khi Mode = Relative\\)\\.", "Relative multiplier for $1 (used when Mode = Relative)."],
  ["Nguồn ghi đè giá trị §: không, thuộc tính (guide/clump|guide|clump), thuộc tính da, texture hay texture primitive\\.", "Override source for the $1 value: none, $2 attribute, skin attribute, texture or texture primitive."],
  ["Cách ánh xạ giá trị § lấy từ nguồn ghi đè: Fit \\(co giãn khoảng\\) hay Ramp\\.", "How the $1 value from the override source is mapped: Fit (rescale the range) or Ramp."],
  ["Nguồn giá trị cho §: đặt đều, thay đổi ngẫu nhiên hay lấy từ thuộc tính\\.", "Value source for $1: uniform, randomized or from an attribute."],
  ["Cách đặt §: cố định cho tất cả, biến thiên ngẫu nhiên quanh giá trị, hoặc lấy từ thuộc tính\\.", "How $1 is set: constant for all, randomly varied around the value, or from an attribute."],
  ["Nguồn ghi đè cho §: No Override, (Guide Attribute, )?Skin Attribute, Texture(?: \\(hoặc Texture Primitive\\)|, Texture Primitive) — (?:để giá trị )?thay đổi theo vùng(?: da)?\\.", "Override source for $1: No Override, $2Skin Attribute, Texture or Texture Primitive, varying by region."],
  ["Fit \\(ánh xạ tuyến tính bằng In/Out Range\\) hoặc Ramp khi đọc giá trị ghi đè cho §\\.", "Fit (linear mapping with In/Out Range) or Ramp when reading the override value for $1."],
  ["Ramp ánh xạ giá trị ghi đè của §\\.", "Ramp mapping the override value of $1."],
  ["Tùy chọn ánh xạ \\(Fit\\) giá trị thuộc tính/texture vào khoảng của §\\.", "Options for fitting the attribute/texture value into the range of $1."],
  ["Thuộc tính \\(trên guide hoặc da\\) điều khiển §\\.", "Attribute (on guides or skin) controlling $1."],
  ["(Thuộc tính|Texture) trên da điều khiển §\\.", "Skin $1 controlling $2."],
  ["Texture điều khiển §\\.", "Texture controlling $1."],
  ["§ hoặc §\\.", "$1 or $2."], ["§ hay §\\.", "$1 or $2."], ["§ và §\\.", "$1 and $2."],
  ["Bật §\\.", "Turn on $1."], ["Tắt §\\.", "Turn off $1."], ["Đặt §\\.", "Set $1."], ["Chỉnh §\\.", "Adjust $1."],
  ["Chọn §\\.", "Choose $1."], ["Dùng §\\.", "Use $1."], ["Tạo §\\.", "Create $1."], ["Thêm §\\.", "Add $1."],
  ["Xuất §\\.", "Output $1."], ["Hiện §\\.", "Show $1."], ["Lưu §\\.", "Save $1."], ["Nạp §\\.", "Load $1."], ["Gán §\\.", "Assign $1."],
  ["Màu §\\.", "$1 color."], ["Tên §\\.", "$1 name."], ["Đường dẫn §\\.", "$1 path."], ["Thuộc tính §\\.", "$1 attribute."],
  ["Nhóm §\\.", "$1 group."], ["Kiểu §\\.", "$1 type."], ["Giá trị §\\.", "$1 value."], ["Kênh §\\.", "$1 channel."],
  ["Thư mục §\\.", "$1 folder."], ["Bán kính §\\.", "$1 radius."], ["Ngưỡng §\\.", "$1 threshold."], ["Chỉ số §\\.", "$1 index."],
].map(([p, r]) => [new RegExp("^" + p.split("§").join(E) + "$"), r]);
const TR = { "ra": "output", "vào": "input", " bên trái": " on the left", " bên phải": " on the right", "Xoay": "Rotate", "Dịch chuyển": "Translate", "Co giãn": "Scale", "Thuộc tính": "attribute", "Texture": "texture" };
const tr = x => x == null ? "" : (TR[x] ?? x);
const RULES = [
  [/^(.+?) \(phiên bản cũ\): vẫn có trong Houdini 22 để mở file cũ; file mới nên dùng bản mới nhất\.$/, m => `${m[1]} (old version): still in Houdini 22 so old files open; new files should use the latest version.`],
  [/^Dạng gọn$/, () => "Compact form"],
  [/^Dạng gọn: (.+)$/, (m, tx) => { const r = tx(m[1]); return r == null ? null : "Compact form: " + r; }],
];
export function makeTx(dict) {
  const tx = s => {
    if (typeof s !== "string" || !s) return s;
    const h = dict[hashVi(s)]; if (h != null) return h;
    for (const [re, f] of RULES) { const m = s.match(re); if (m) { const r = f(m, tx); if (r != null) return r; } }
    if (isEn(s)) return s;
    for (const [re, r] of T) { const m = s.match(re); if (m && m.slice(1).every(x => x == null || /^(ra|vào| bên trái| bên phải|Xoay|Dịch chuyển|Co giãn|Thuộc tính|Texture)$/.test(x) || isEn(x))) { const o = r.replace(/\$(\$|\d)/g, (_, k) => k === "$" ? "$" : tr(m[+k])); return o[0].toUpperCase() + o.slice(1); } }
    // "Tên: mô tả" — tên giữ nguyên, dịch phần mô tả.
    const i = s.indexOf(": ");
    if (i > 0 && i < 80 && !/[À-ỹ]/.test(s.slice(0, i))) { const r = tx(s.slice(i + 2)); if (r != null) return s.slice(0, i) + ": " + r; }
    return null;
  };
  return tx;
}
// Dịch một mục NODE_DEEP; __en = true khi mọi câu đều đã có bản tiếng Anh.
export function translateEntry(D, tx) {
  let all = true; const t = s => { const r = tx(s); if (r == null) { all = false; return s; } return r; };
  const out = {
    overview: D.overview.map(t),
    terms: D.terms && D.terms.map(([a, b]) => [t(a), t(b)]),
    howto: D.howto && D.howto.map(h => ({ t: t(h.t), steps: h.steps.map(t) })),
    groups: D.groups.map(g => { const en = {}; for (const [l, v] of Object.entries(g.params)) { const r = tx(v); if (r != null) en[l] = r; else all = false; } return { t: t(g.t), note: g.note && t(g.note), params: g.params, en }; }),
  };
  out.__en = all; return out;
}
