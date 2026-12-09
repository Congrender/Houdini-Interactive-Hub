import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" để chạy được cả trên GitHub Pages (thư mục con) lẫn mở file cục bộ.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
