# DIENTUVN — Mô phỏng mạch điện & thủy lực (Offline PWA)

Ứng dụng web mô phỏng mạch điện DC/AC, điều khiển công nghiệp, lập trình PLC trực quan (Blockly / Structured Text) và hệ thống bơm — bồn — ống nước hoạt động **100% cục bộ (local-first, offline-first)**.

- **Tác giả ứng dụng:** Bùi Trung Tín (`f5tc5t87`)
- **Thương hiệu / Đơn vị:** DIENTUVN
- **Kiến trúc:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Zustand + SVG + Google Blockly + `vite-plugin-pwa`

## Tính năng chính

- **Mô phỏng điện DC & AC thực tế:** Giải mạch MNA phức cho nguồn 1 pha (220V~) / 3 pha (380V~), tính sụt áp trên đường dây AC theo chiều dài và tiết diện đồng (`R = 0.0175 · L / A`), kiểm tra nhiệt độ nguồn theo tổn hao nội trở (`I² · R_int`), bảo vệ CB, RCCB, rơ-le nhiệt và cảnh báo quá tải / cháy dây.
- **Mô phỏng thủy lực hoàn chỉnh:** Bể nước ngầm (trữ lượng vô cực, chỉ có cổng `OUT`), máy bơm có cổng hút `IN` / đẩy `OUT` rõ ràng, bồn chứa theo thể tích & độ cao, van điện từ, béc phun, phao điện chống tràn/chống cạn, tính áp lực theo công suất bơm, tổn thất ma sát Darcy-Weisbach theo chiều dài ống và cảnh báo vỡ ống / sụt áp cao.
- **Khung tên bản vẽ kỹ thuật (Engineering Title Block):** Chỉnh sửa trực tiếp đơn vị (`DIENTUVN`), tên bản vẽ/dự án, mã bản vẽ, phiên bản, ngày lập, tác giả ứng dụng (`Bùi Trung Tín (f5tc5t87)`), người thiết kế và ghi chú kỹ thuật; hiển thị trực tiếp trên bản xem trước và xuất SVG / PNG (kèm mã QR nhúng JSON) / In PDF / BOM.
- **Xuất báo cáo vật tư (BOM) tách bạch:** Tự động thống kê linh kiện, tách riêng **dây dẫn điện** và **đường ống nước** kèm tổng chiều dài (mét) ra định dạng `.CSV`, `.JSON` và `.MD`.
- **Nhập số trực tiếp + Thanh trượt:** Các tham số chính (điện áp, công suất, chiều dài dây/ống, thể tích bồn, độ cao, béc phun, ngưỡng phao, rơ-le nhiệt, timer, nhiệt độ, độ sáng...) đều cho phép kéo slider hoặc gõ số chính xác.
- **Lập trình & mạch mẫu:** Hỗ trợ nạp nhanh 12 mạch mẫu có ảnh thu nhỏ, kéo thả lập trình PLC bằng Blockly và sinh mã ST, lưu trọn gói dự án vào `localStorage` hoặc tệp `.json` / `.png` có nhúng dữ liệu.

## Cấu trúc thư mục chính

```text
├── .github/workflows/deploy.yml   # Tự động build & triển khai GitHub Pages
├── public/                        # Logo và tài nguyên PWA cục bộ
├── src/
│   ├── components/
│   │   ├── canvas/                # Vùng vẽ SVG, dây dẫn/ống nước, cảnh báo
│   │   ├── parts/                 # Biểu tượng SVG của 91 loại linh kiện
│   │   └── ui/                    # Thanh công cụ, Inspector, ExportModal, ErrorBoundary, RangeNumberInput
│   ├── engine/                    # Bộ giải mạch DC/AC, thủy lực, vật lý, mạch mẫu & unit test
│   ├── store/                     # Zustand store, Undo/Redo, lưu localStorage & snapshot dự án
│   └── utils/                     # Xuất bản vẽ CAD/BOM, mã hóa PNG+QR, lưu trữ JSON
└── vite.config.ts                 # Cấu hình Vite & PWA offline
```

## Chạy cục bộ & Kiểm thử

Yêu cầu: Node.js >= 20.

```bash
# Cài đặt phụ thuộc
npm install --legacy-peer-deps

# Chạy môi trường phát triển
npm run dev

# Chạy bộ kiểm thử engine
npx tsx --test src/engine/*.test.ts

# Kiểm tra TypeScript & build bản phát hành
npm run build
```

## Triển khai GitHub Pages

Dự án đi kèm workflow tại `.github/workflows/deploy.yml`:

1. Bật **Settings → Pages → Source: GitHub Actions** trên repository.
2. Đẩy mã nguồn lên nhánh `main` (hoặc chạy thủ công workflow).
3. Quy trình tự động đặt `VITE_BASE_PATH=/<ten-repo>/` và `GITHUB_PAGES=true`, ưu tiên `npm ci --legacy-peer-deps` và build tĩnh toàn bộ PWA để chạy ngoại tuyến trên trình duyệt.

## Nguyên tắc quyền riêng tư & Offline

- Không gửi dữ liệu mạch ra máy chủ bên ngoài; toàn bộ mô phỏng, lưu trữ, mã hóa QR và xuất bản vẽ diễn ra ngay trên trình duyệt.
- Không phụ thuộc CDN bên ngoài khi ứng dụng đã được lưu cache qua Service Worker.
