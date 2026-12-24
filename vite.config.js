import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Ngày và mã commit của bản đang chạy, để góp ý ghi đúng phiên bản.
const git = args => { try { return execSync("git " + args, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } };
const build = [git("log -1 --format=%cs"), git("rev-parse --short=7 HEAD")].filter(Boolean).join(" · ") || "dev";

// base "./" để chạy được cả trên GitHub Pages (thư mục con) lẫn mở file cục bộ.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  define: { __BUILD__: JSON.stringify(build) },
});
