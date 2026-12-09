// Build cục bộ không cần Vite (dùng cho bản xem trước artifact & kiểm thử). Bản chính thức: npm run build.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const esbuild = require('esbuild'); const tw = require('tailwindcss');
const ROOT = path.resolve(process.argv[2] || '.'); const OUT = path.resolve(process.argv[3] || 'dist-local'); const MODE = process.argv[4] || 'artifact';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT + '/assets', { recursive: true }); fs.mkdirSync(OUT + '/data', { recursive: true });
// shim lucide-react: tải bản UMD từ CDN khi chạy, vẽ chỗ trống trong lúc chờ
const ui = fs.readFileSync(ROOT + '/src/components/ui.jsx', 'utf8');
const names = [...new Set(ui.match(/import \{([^}]+)\} from "lucide-react"/)[1].split(',').map(s => s.trim()).filter(Boolean))];
const shim = `import React, { useEffect, useState } from "react";
window.React = window.React || React;
let ready = !!window.LucideReact; const subs = new Set();
if (!ready && typeof document !== "undefined" && ${MODE === 'artifact'}) { const s = document.createElement("script"); s.src = "https://unpkg.com/lucide-react@0.460.0/dist/umd/lucide-react.min.js"; s.onload = () => { ready = true; subs.forEach(f => f()); }; document.head.appendChild(s); }
function make(n) { return function I(p) { const [, f] = useState(0); useEffect(() => { if (!ready) { const cb = () => f(x => x + 1); subs.add(cb); return () => subs.delete(cb); } }, []); const C = window.LucideReact && window.LucideReact[n]; return C ? React.createElement(C, p) : React.createElement("span", { className: (p.className || "") + " inline-block", "aria-hidden": true }); }; }
${names.map(n => `export const ${n} = make(${JSON.stringify(n)});`).join('\n')}`;
fs.writeFileSync('/tmp/lucide-shim.js', shim);
await esbuild.build({ entryPoints: [ROOT + '/src/main.jsx'], bundle: true, outfile: OUT + '/assets/app.js', format: 'iife', minify: true, jsx: 'automatic', loader: { '.js': 'jsx' },
  nodePaths: ['/opt/npm-tools/node_modules'], alias: { 'lucide-react': '/tmp/lucide-shim.js' }, define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'css-skip', setup(b) { b.onResolve({ filter: /\.css$/ }, a => ({ path: a.path, namespace: 'skip' })); b.onLoad({ filter: /.*/, namespace: 'skip' }, () => ({ contents: '' })); } }] });
// Tailwind 4: quét class trong mã nguồn
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.(jsx?|html)$/.test(f) && files.push(p); } })(ROOT + '/src');
const cand = new Set(); for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/[A-Za-z0-9_\-:/.\[\]#%()!,]+/g)) cand.add(m[0]);
const twDir = path.dirname(require.resolve('tailwindcss/package.json'));
const compiler = await tw.compile(fs.readFileSync(ROOT + '/src/styles.css', 'utf8'), { base: ROOT, loadStylesheet: async (id, base) => { const p = id === 'tailwindcss' ? path.join(twDir, 'index.css') : path.resolve(base, id); return { path: p, base: path.dirname(p), content: fs.readFileSync(p, 'utf8') }; } });
fs.writeFileSync(OUT + '/assets/app.css', compiler.build([...cand]));
fs.cpSync(ROOT + '/public', OUT, { recursive: true });
const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Buddini — Học Houdini nhanh hơn, hiểu sâu hơn</title>
<meta name="claude:search" content="Buddini — Học Houdini nhanh hơn, hiểu sâu hơn. Ứng dụng nhiều trang tự học Houdini 22.0 bằng tiếng Việt: trang Tổng quan, lộ trình 28 bài có sandbox, bài tập và quiz, 44 trang kiến thức chủ đề, tra cứu hơn 4.700 node với 236 trang giải thích, phím tắt có bàn phím ảo và quiz, tính năng mới Houdini 22, trợ giúp và từ điển. Giao diện tối kiểu phần mềm 3D, màu nhấn cam, cá nhân hóa theo người học và lộ trình, tìm kiếm Ctrl+K.">
<meta name="theme-color" content="#121214">
<script>try{var p=localStorage.getItem("houdini-hub-theme")||"system";var t=p==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;document.documentElement.dataset.theme=t;}catch(e){}</script>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Buddini">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/app.css">
</head>
<body>
<div id="root"><div style="min-height:100vh;display:grid;place-items:center;color:#9A9AA5;font:15px system-ui;background:#121214"><div style="text-align:center"><img src="icons/icon-192.png" width="72" height="72" alt="" style="display:block;margin:0 auto 14px">Đang tải Buddini…</div></div></div>
<script src="assets/app.js"></script>
</body>
</html>`;
fs.writeFileSync(OUT + '/index.html', html);
console.log('built', OUT, fs.statSync(OUT + '/assets/app.js').size, 'js', fs.statSync(OUT + '/assets/app.css').size, 'css');
