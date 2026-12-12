// Song ngữ VI/EN. Ngôn ngữ lưu trong store (st.lang); App gọi setLang() mỗi lần render và dựng lại cây khi đổi ngôn ngữ,
// nên mọi nơi chỉ cần gọi tr("tiếng Việt", "English") hoặc lx(obj, "field").
let LANG = "vi";
export const getLang = () => LANG;
export function setLang(l) { LANG = l === "en" ? "en" : "vi"; if (typeof document !== "undefined") document.documentElement.lang = LANG; }
export const tr = (vi, en) => (LANG === "en" ? en : vi);
// Trường nội dung: obj.en[field] khi đang ở tiếng Anh và đã có bản dịch, không thì bản tiếng Việt.
export const lx = (o, f) => (o ? (LANG === "en" && o.en && o.en[f] != null ? o.en[f] : o[f]) : o);
export const hasEn = o => !!(o && o.en);
export const num = n => n.toLocaleString(LANG === "en" ? "en-US" : "vi-VN");
// Cả đối tượng nội dung theo ngôn ngữ đang chọn: ghép obj.en (nếu có) lên bản tiếng Việt.
export const loc = o => (o && LANG === "en" && o.en ? { ...o, ...o.en } : o);
// Tên nhóm/mục viết sẵn bằng tiếng Việt trong nội dung: tra bảng EN_NAMES (content/misc.js) khi ở tiếng Anh.
let NAMES = {};
export const setNames = m => { NAMES = m || {}; };
export const nm = s => (LANG === "en" && NAMES[s]) || s;
