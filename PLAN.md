# Nvest web: kế hoạch

Stack: Next.js 15 (App Router) + TypeScript, Tailwind v4, TanStack Query. Proxy /api qua next.config rewrites (không cần CORS).

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 0 | Khung dự án, api client, auth, đăng nhập/đăng ký, dashboard | Xong |
| 1 | Sản phẩm + mở gói (/savings/new), danh sách + chi tiết gói, đổi tùy chọn đáo hạn, rút sớm | Xong |
| 2 | Ví: sao kê phân trang; Nạp/rút (Idempotency-Key, xử lý 202 UNKNOWN), trang cổng giả | Xong |
| 3 | Admin: sản phẩm (tạo, đổi lãi suất, ngừng bán) | Xong |
| 4 | Vitest (xong), mobile, skip link, error/loading (xong); Playwright e2e | Một phần |
| 5 | Thông báo: chuông + trang /notifications (đã đọc lưu ở trình duyệt, chờ backend có read_at) | Xong |
| 6 | Refresh token (single-flight, đa tab), logout gọi server; đăng ký chờ xác thực email; đăng nhập xử lý 403/429 | Xong |
| 7 | Trang /verify-email, /forgot-password, /reset-password; sao kê dùng TransactionHistoryPage | Xong |
| 8 | Đồng bộ backend: simulation, admin dashboard/users/audit, lọc + export CSV, đăng xuất mọi thiết bị | Xong |
