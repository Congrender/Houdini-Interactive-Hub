# Buddini

**Học nhanh, hiểu sâu Houdini.**

Buddini là ứng dụng web tự học **Houdini 22.0** bằng tiếng Việt (có giao diện tiếng Anh, nút VI/EN ở thanh trên) — làm mới hoàn toàn từ bộ tài liệu khô khan của SideFX thành lộ trình học trực quan, có tương tác.

## Có gì bên trong

| Trang | Nội dung |
|---|---|
| **Tổng quan** | Học tiếp từ chỗ dừng, tiến độ theo lộ trình/giai đoạn, gợi ý bài kế tiếp theo người học, mới xem gần đây |
| **Lộ trình** | 28 bài trong 3 giai đoạn; mỗi bài: mục tiêu, khái niệm, góc nhìn theo người học, sandbox, các bước làm, bài tập, quiz, bài tiếp theo |
| **Kiến thức** | 44 trang chủ đề (Geometry, Vellum, Pyro, Solaris, APEX, VEX, TOPs…): khái niệm, quy trình, node chính, lỗi hay gặp |
| **Node** | Bản đồ hệ sinh thái + danh mục 4.742 node; 669 node có trang giải thích tiếng Việt (43 node cốt lõi giải thích đủ từng tham số, rê chuột vào tên tham số để xem); mọi node đều có giải thích chuyên sâu song ngữ cho từng tham số, kèm tên, kiểu và mặc định |
| **Phím tắt** | Bàn phím ảo (Viewport/Network), danh sách đầy đủ, quiz bắt phím thật |
| **Tài liệu gốc** | Mục lục 5.608 trang tài liệu SideFX, mở thẳng trang gốc |
| *Hỗ trợ:* **Mới trong 22** | Tóm tắt thay đổi của Houdini 22 theo mảng |
| *Hỗ trợ:* **Thuật ngữ** | Giải nghĩa thuật ngữ, bảng Quy đổi Houdini/Blender/C4D/Maya (dùng chung với TabTab, `src/content/software-terms.json`), tên công cụ tương đương |
| *Hỗ trợ:* **Gỡ rối** | Lỗi người mới hay gặp và cách sửa |

Cá nhân hóa: chọn **người học** (mới tinh / chuyển từ phần mềm khác / lập trình viên) và **lộ trình** (Modeling, FX, Render, Nhân vật, Kỹ thuật) — áp dụng trên mọi trang. Thanh bên theo khung Hub dùng chung với TabTab (6 mục chính + nhóm Hỗ trợ), thu gọn được còn biểu tượng. Tìm kiếm toàn app bằng `Ctrl + K`. Tiến độ lưu trong trình duyệt (localStorage).

## Chạy trên máy

```bash
npm install
npm run dev      # chạy thử tại http://localhost:5173
npm run build    # xuất bản tĩnh vào dist/
```

## Đăng lên GitHub Pages

Repo có sẵn workflow `.github/workflows/deploy.yml`. Vào **Settings › Pages › Build and deployment › Source: GitHub Actions**. Mỗi lần push lên nhánh `main`, GitHub tự build và đăng trang.

## Cấu trúc

```
src/
  content/   nội dung tiếng Việt: lessons*.js, guides*.js, nodes*.js, misc.js
  lib/       i18n.js (VI/EN: tr(vi, en), lx(obj, field), loc(obj) ghép obj.en), hub.js (menu theo khung Hub), content.js (tra cứu), store.jsx (tiến độ), router.js (#hash), data.js (tải danh mục)
  components/ Layout, CommandPalette, Onboarding, Sandboxes, ui
  pages/     Overview, Roadmap, Lesson, Guides, Nodes, Other
public/data/ nodes.json, pages.json — danh mục trích từ tài liệu Houdini 22.0.459
hub/         bộ dùng chung cho mọi app Hub, bản gốc ở repo tabtab (xem hub/README.md)
tools/       build-local.mjs — build không cần Vite (dùng nội bộ)
```

Định tuyến dùng hash (`#bai-vex`, `#node-sop-polyextrude`, `#kien-thuc-pyro`) nên chạy được trên mọi host tĩnh.

## Thêm nội dung

- Bài học: thêm object vào `src/content/lessons*.js` (xem các bài có sẵn làm mẫu).
- Trang node: thêm khóa `"context/tên_nội_bộ"` vào `src/content/nodes*.js`; nhãn tham số phải trùng nhãn trong Houdini.
- Cập nhật danh mục khi có bản Houdini mới: trích lại `public/data/*.json` từ thư mục help của bản cài đặt.

## Bản quyền

Bài học, trang kiến thức và giải thích node do dự án tự biên soạn bằng tiếng Việt. Danh mục node, tên tham số và mục lục trang được trích từ tài liệu Houdini 22.0; nội dung tài liệu đầy đủ thuộc bản quyền **SideFX** và được liên kết tới trang gốc. Houdini là thương hiệu của Side Effects Software Inc. Buddini là dự án độc lập, không liên kết với SideFX.

## PWA (cài như ứng dụng)

App có `manifest.webmanifest`, bộ icon (`public/icons/`) và service worker (`public/sw.js`):
- **Cài đặt:** Chrome/Edge hiện nút “Cài ứng dụng” ở thanh bên; trên iPhone/iPad dùng Safari › Chia sẻ › Thêm vào MH chính.
- **Offline:** trang và dữ liệu đã mở được lưu lại, dùng được khi mất mạng.
- **Cập nhật:** khi có bản mới, app hiện thanh “Cập nhật ngay”. Khi sửa `sw.js`, tăng `VERSION` để xóa bộ nhớ đệm cũ.
