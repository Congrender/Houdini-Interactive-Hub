// Gộp các phần từ điển dịch "Hiểu sâu" (mã băm câu tiếng Việt → câu tiếng Anh).
const parts = import.meta.glob("./d*.js", { eager: true, import: "default" });
export default Object.assign({}, ...Object.values(parts));
