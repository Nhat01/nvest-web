# Kế hoạch đồng bộ frontend `nvest-web` với backend `savings-platform`

> Trạng thái khảo sát: `tsc --noEmit` sạch, `vitest` 24/24 pass. Phần lớn hợp đồng API đã khớp.
> Tài liệu này liệt kê chính xác chỗ lệch, việc cần làm và thứ tự thực hiện.

## 1. Tóm tắt hiện trạng

- Stack: Next.js 15 App Router + TypeScript + Tailwind v4 + TanStack Query.
- Gọi backend qua rewrite `/api/:path*` trong `next.config.mjs` → cùng origin, không cần CORS khi chạy dev.
- Đã có: đăng nhập/đăng ký, refresh token single-flight, dashboard, sản phẩm, mở gói, chi tiết gói, đổi tùy chọn đáo hạn, rút trước hạn, ví, nạp/rút, cổng giả, thông báo, admin sản phẩm.
- **1 lỗi hợp đồng dữ liệu đang làm hỏng trang Ví**: backend trả object phân trang, frontend đang đọc mảng.
- **Thiếu màn hình cho API backend đã có**: xác thực email, quên/đặt lại mật khẩu, mô phỏng lãi, admin dashboard/users/audit, lọc + export sao kê.

## 2. Ma trận endpoint ↔ frontend

Ký hiệu: ✅ khớp · ⚠️ khớp một phần · ❌ thiếu/sai

| Nhóm | Endpoint | Backend trả | Frontend hiện tại | Trạng thái |
|---|---|---|---|---|
| Auth | `POST /api/auth/register` | 201 `UserProfile` | `register/page.tsx` | ✅ |
| Auth | `POST /api/auth/login` | 200 `TokenResponse`, 401/403 `EMAIL_NOT_VERIFIED`/429 | `login/page.tsx` | ✅ |
| Auth | `POST /api/auth/refresh` | `TokenResponse` | `lib/api.ts` | ✅ |
| Auth | `POST /api/auth/logout` | 204, body `{refreshToken, allDevices?}` | `lib/auth.tsx` (chưa gửi `allDevices`) | ⚠️ |
| Auth | `POST /api/auth/verify-email` | 204 / 400 | — | ❌ |
| Auth | `POST /api/auth/resend-verification` | 204 luôn | `components/ResendVerification.tsx` | ✅ |
| Auth | `POST /api/auth/forgot-password` | 204 luôn | — | ❌ |
| Auth | `POST /api/auth/reset-password` | 204 / 400 | — | ❌ |
| Auth | `GET /api/me` | `UserProfile` | `lib/auth.tsx` | ✅ |
| Wallet | `GET /api/wallet` | `{available, held}` | dashboard, wallet, payments, new | ✅ |
| Wallet | `GET /api/wallet/transactions` | **`TransactionHistoryPage` object** | đang đọc `StatementLine[]` | ❌ **hỏng** |
| Wallet | `GET /api/wallet/transactions/export` | CSV + `X-Export-Truncated/Rows` | — | ❌ |
| Savings | `GET /api/savings/products` | `ProductResponse[]` | dashboard, new | ✅ |
| Savings | `POST /api/savings` | 201 `SavingsAccountResponse` | `savings/new` | ✅ |
| Savings | `GET /api/savings` | `SavingsAccountResponse[]` | dashboard, savings | ✅ |
| Savings | `GET /api/savings/summary` | `SavingsSummary` | dashboard | ✅ |
| Savings | `GET /api/savings/{id}` | `SavingsAccountResponse` | `savings/[id]` | ✅ |
| Savings | `GET /api/savings/products/{code}/simulation` | `SavingsSimulationResponse` | tính tay `estimateInterest` | ⚠️ |
| Savings | `GET /api/savings/{id}/early-withdrawal-simulation` | `SavingsSimulationResponse` | tính tay 0,5% | ⚠️ |
| Savings | `PATCH /api/savings/{id}/maturity-option` | `SavingsAccountResponse` | `savings/[id]` | ✅ |
| Savings | `POST /api/savings/{id}/early-withdrawal` | `SettlementResponse` | `savings/[id]` | ✅ |
| Payments | `POST /api/deposits` | 201 `PaymentResponse` | `payments` | ✅ |
| Payments | `POST /api/withdrawals` | 200/202 `PaymentResponse` | `payments` | ✅ |
| Payments | `GET /api/payments` | `PaymentResponse[]` (page/size, không metadata) | dashboard, payments | ✅ |
| Payments | `GET /api/payments/{id}` | `PaymentResponse` | — | ❌ (chưa cần) |
| Dev | `POST /api/dev/deposits/{orderCode}/simulate` | `PaymentResponse` | `mock-gateway/pay/[orderCode]` | ✅ |
| Dev | `POST /api/dev/credit` | `BalanceResponse` | — | ❌ (tiện cho dev) |
| Notifications | `GET /api/notifications` | `NotificationResponse[]` (page/size) | bell + `/notifications` | ✅ |
| Admin | `GET /api/admin/dashboard` | `AdminDashboardResponse` | — | ❌ |
| Admin | `GET /api/admin/users` | `AdminUserPage` | — | ❌ |
| Admin | `POST /api/admin/users/{id}/lock` | `AdminUserResponse` | — | ❌ |
| Admin | `POST /api/admin/users/{id}/unlock` | `AdminUserResponse` | — | ❌ |
| Admin | `GET /api/admin/audit-logs` | `AdminAuditLogPage` | — | ❌ |
| Admin | `GET /api/admin/products` | `AdminProductResponse[]` | `/admin/products` | ✅ |
| Admin | `POST /api/admin/products` | 201 `AdminProductResponse` | `/admin/products` | ✅ |
| Admin | `PUT /api/admin/products/{code}/rate` | `AdminProductResponse` | `/admin/products` | ✅ |
| Admin | `POST /api/admin/products/{code}/stop` | `AdminProductResponse` | `/admin/products` | ✅ |

## 3. P0 — Sửa lỗi hợp đồng đang hỏng

### 3.1. Sao kê ví (`src/app/(app)/wallet/page.tsx`)
- Backend `GET /api/wallet/transactions` trả:
  ```json
  { "items": [], "page": 0, "size": 20, "totalItems": 0,
    "totalPages": 0, "hasNext": false, "hasPrevious": false }
  ```
- Frontend đang khai báo `api<StatementLine[]>` → `data.length` là `undefined`, bảng và nút phân trang không hoạt động.
- Việc cần làm:
  - Thêm `TransactionHistoryPage` (generic `Page<T>`) vào `src/lib/types.ts`.
  - Đổi query thành `api<TransactionHistoryPage<StatementLine>>(...)`.
  - Dùng `items`, `hasNext`, `hasPrevious`, `totalItems`, `totalPages`.
  - Nút "Trang sau" dựa `hasNext`, nút trước dựa `hasPrevious`; hiển thị `Trang {page+1}/{totalPages}`.
  - Giữ `keepPreviousData` và `aria-busy`.
- Thêm `referenceType`, `referenceId` (nullable) vào `StatementLine` cho đủ DTO (không bắt buộc hiển thị).
- **Tiêu chí xong**: mở trang Ví thấy bảng, chuyển trang được, không còn đọc `.length` trên object.

### 3.2. Bổ sung type còn thiếu (`src/lib/types.ts`)
- `TransactionHistoryPage<T>` / `AdminUserPage` / `AdminAuditLogPage`.
- `SavingsSimulation`.
- `AdminDashboard` + các record con (`UserStats`, `ProductStats`, `MaturingSoon`, `SavingsStats`, `WalletStats`, `OpenPayment`, `LedgerCheck`, `HealthStats`).
- `AdminUser`, `AdminAuditLog`.
- Union type cho enum: `LedgerTxType`, `BalanceType`, `TransactionDirection`, `AdminAction`, `UserStatus`, `DashboardAlert`, `ProductStatus`.
- **Tiêu chí xong**: `tsc --noEmit` vẫn sạch; mọi response backend có type tương ứng.

## 4. P1 — Màn hình backend đã có nhưng frontend chưa có

### 4.1. Luồng email / mật khẩu (ưu tiên cao, đang thiếu hoàn toàn)
- `src/app/verify-email/page.tsx`
  - Đọc `?token=` bằng `useSearchParams` (bọc `Suspense`).
  - `POST /api/auth/verify-email {token}` → 204: hiện thành công + link đăng nhập.
  - 400/không có token: hiện lỗi, gợi ý gửi lại (dùng `ResendVerification` nếu biết email — nếu không, chỉ link đăng nhập).
- `src/app/forgot-password/page.tsx`
  - Form email → `POST /api/auth/forgot-password` (luôn 204) → thông báo trung tính "Nếu email tồn tại, link đã được gửi".
- `src/app/reset-password/page.tsx`
  - Đọc `?token=`, form mật khẩu mới + xác nhận (8–72 ký tự, ≤72 byte UTF-8).
  - `POST /api/auth/reset-password {token,newPassword}` → 204 → chuyển `/login` kèm thông báo.
  - 400: token sai/hết hạn/đã dùng → hiện lỗi chung, link xin link mới.
- `src/app/login/page.tsx`: thêm link "Quên mật khẩu?".
- `src/app/(app)/layout.tsx`: thêm breadcrumb cho 3 route mới (hoặc để trống).
- **Lưu ý**: 3 route này nằm ngoài `(app)` để không bị layout yêu cầu đăng nhập.
- **Tiêu chí xong**: đi hết luồng đăng ký → verify → login; quên → reset → login bằng mật khẩu mới.

### 4.2. Mô phỏng lãi bằng backend (bỏ công thức trùng lặp)
- `src/app/(app)/savings/new/page.tsx`
  - Khi đã chọn sản phẩm + số tiền hợp lệ, gọi `GET /api/savings/products/{code}/simulation?amount=...&startDate=...` (debounce ~300ms, `enabled` khi đủ điều kiện).
  - Hiển thị `maturityInterest`, `maturityPayout`, `demandRatePercent`, `daysHeld`, `daysRemaining`, `earlyWithdrawalPayout`, `interestLoss` từ response.
  - Giữ `estimateInterest` chỉ làm fallback hiển thị tức thì nếu muốn.
- `src/app/(app)/savings/[id]/page.tsx`
  - Gọi `GET /api/savings/{id}/early-withdrawal-simulation` khi `status === ACTIVE`.
  - Dùng `earlyWithdrawalInterest/Payout`, `interestLoss`, `demandRatePercent` thay cho `estimateInterest(principal, 0.5, held)`.
  - 409 (không còn ACTIVE) → ẩn khối rút trước hạn, hiện thông báo.
- Thêm `SavingsSimulation` type.
- **Tiêu chí xong**: số liệu trên UI khớp 100% backend; không còn hằng số 0,5% trong page.

### 4.3. Admin mở rộng
- `src/app/(app)/admin/dashboard/page.tsx`
  - `GET /api/admin/dashboard`: KPI users/savings/wallets, `alerts` (chip cảnh báo), `openPayments`, `health`.
  - `refetchInterval` 30–60s; hiển thị `generatedAt`, `businessDate`.
- `src/app/(app)/admin/users/page.tsx`
  - `GET /api/admin/users?page&size&q&status`; ô tìm email, filter `ACTIVE|LOCKED`, phân trang theo `AdminUserPage`.
  - Nút khóa/mở khóa → `POST .../lock|unlock`, body `{reason?}` (có thể hỏi lý do bằng prompt nhỏ).
  - Invalidate list + audit sau thao tác.
- `src/app/(app)/admin/audit/page.tsx`
  - `GET /api/admin/audit-logs?page&size&action&target`; filter action, target; bảng old/new value.
- `src/app/(app)/layout.tsx`: đổi `adminItem` thành nhóm nav admin (Tổng quan, Người dùng, Nhật ký, Sản phẩm) khi `role === ADMIN`.
- **Tiêu chí xong**: admin thấy số liệu, khóa/mở khóa user, xem nhật ký; user thường bị chặn.

## 5. P2 — Hoàn thiện & tiện ích

### 5.1. Lọc + export sao kê (`wallet/page.tsx` + `lib/api.ts`)
- Thêm form lọc: `type`, `balanceType`, `direction`, `from`, `to`, `minAmount`, `maxAmount`, `q`.
- Gửi đúng query param; reset về trang 0 khi đổi filter.
- Nút "Xuất CSV" gọi `/api/wallet/transactions/export` cùng filter.
- `lib/api.ts`: thêm hàm `download(path)` trả `{ blob, filename, truncated, rows }`, đọc `Content-Disposition`, `X-Export-Truncated`, `X-Export-Rows`; xử lý lỗi JSON problem như `api`.
- **Tiêu chí xong**: tải CSV mở được bằng Excel, đúng filter; báo khi dữ liệu bị cắt.

### 5.2. Nhỏ nhưng nên làm
- `lib/auth.tsx`: `logout(allDevices = false)` gửi `{refreshToken, allDevices}`; thêm menu "Đăng xuất mọi thiết bị" (tùy chọn).
- `lib/labels.ts`: thêm nhãn `SavingsMaturityReminder` cho thông báo; nhãn `AdminAction`, `DashboardAlert`, `UserStatus`.
- Trang `/payments`: poll `GET /api/payments/{id}` khi trạng thái `PENDING|UNKNOWN` (tùy chọn), hiện rõ 501 khi cổng không hỗ trợ rút.
- Dev: nút "Nạp tiền ảo" gọi `POST /api/dev/credit` (chỉ hiện khi `NODE_ENV=development`) để test nhanh.
- `formatDate`: parse date-only `yyyy-MM-dd` theo lịch, tránh lệch ngày nếu đổi timezone.

## 6. Thứ tự thực hiện đề xuất

| Phase | Nội dung | File chính | Ước lượng |
|---|---|---|---|
| A (P0) | Sửa hợp đồng sao kê + type nền | `lib/types.ts`, `wallet/page.tsx` | 0,5 ngày |
| B (P1) | Verify / forgot / reset password + link login | `app/verify-email`, `app/forgot-password`, `app/reset-password`, `login/page.tsx` | 1 ngày |
| C (P1) | Tích hợp simulation backend | `savings/new/page.tsx`, `savings/[id]/page.tsx`, `lib/types.ts` | 1 ngày |
| D (P1) | Admin dashboard/users/audit + nav | `app/(app)/admin/*`, `(app)/layout.tsx` | 1,5–2 ngày |
| E (P2) | Lọc + export CSV sao kê | `wallet/page.tsx`, `lib/api.ts` | 1 ngày |
| F (P2) | Polish: logout allDevices, labels, dev credit, polling | nhiều file nhỏ | 0,5 ngày |

## 7. Quy ước kỹ thuật khi làm

- **Một nguồn type**: mọi response khai báo trong `src/lib/types.ts`, không khai báo inline trong page.
- **Query key**: theo mẫu hiện có (`["wallet"]`, `["savings"]`, `["savings", id]`, `["payments", size]`); filter sao kê thêm vào key để cache đúng.
- **Lỗi**: dùng `ApiError` (`status`, `code`, `fields`, `retryAfter`). 422 = nghiệp vụ, 409 = xung đột/đã đổi trạng thái, 501 = cổng không hỗ trợ.
- **Idempotency**: giữ `newIdempotencyKey()` gắn với nội dung form (đã đúng ở savings/new, payments).
- **Tiền/lãi**: VND nguyên; lãi suất %/năm; không tự làm tròn khác backend — ưu tiên số từ simulation.
- **Ngày**: `LocalDate` backend là `yyyy-MM-dd`; hiển thị qua `formatDate`; "hôm nay" theo `Asia/Ho_Chi_Minh` (`todayVn`).
- **Test**: thêm test cho helper query-string/parse CSV; giữ 24 test hiện có xanh.

## 8. Cách kiểm thử end-to-end

1. Backend: chạy profile `dev` + provider `mock` (mặc định), `NVEST_CHECKOUT_BASE_URL=http://localhost:3000`.
2. Frontend: `npm run dev` với `BACKEND_URL=http://localhost:8080`.
3. Luồng bắt buộc:
   - Đăng ký → nhận mail (Mailpit/log) → `/verify-email?token=...` → đăng nhập.
   - Quên mật khẩu → `/reset-password?token=...` → đăng nhập mật khẩu mới.
   - Nạp tiền → cổng giả `/mock-gateway/pay/{orderCode}` → ví tăng.
   - Mở gói → xem chi tiết → đổi tùy chọn → mô phỏng rút trước hạn → rút.
   - Ví: phân trang, lọc, export CSV.
   - Admin: dashboard, khóa/mở user, audit, sản phẩm.
4. `npx tsc --noEmit` và `npm test` trước khi kết thúc mỗi phase.

## 9. Rủi ro / lưu ý

- **Checkout URL**: `nvest.payment.mock.checkout-base-url` mặc định `http://localhost:3000` nên cổng giả nằm ở frontend. Nếu đổi sang `:8080`, trình duyệt sẽ rời app sang trang HTML của Spring. Giữ `:3000` khi dev, hoặc thêm rewrite `/mock-gateway` (fallback) nếu muốn same-origin.
- **CORS**: chỉ cần khi gọi thẳng backend (không qua rewrite); khi đó set `NVEST_CORS_ALLOWED_ORIGINS`.
- **Phân trang payments/notifications**: backend trả mảng thuần, không có `total/hasNext`. "Xem thêm" hiện dựa vào `length >= size`; nếu muốn chính xác cần backend bổ sung metadata (không thuộc phạm vi frontend).
- **Thông báo đã đọc**: backend chưa có `read_at`, tiếp tục lưu mốc trong `localStorage` như hiện tại; khi backend thêm thì chuyển sang API.
- **Timezone**: `new Date("yyyy-MM-dd")` là UTC; với VN (+7) không lệch ngày, nhưng nên parse date-only thủ công để an toàn.

## 10. Trạng thái thực hiện

- [x] **Phase A** — `TransactionHistoryPage`, `StatementLine` đủ trường, trang Ví dùng `items/hasNext/hasPrevious`.
- [x] **Phase B** — `/verify-email`, `/forgot-password`, `/reset-password`, link "Quên mật khẩu?".
- [x] **Phase C** — mô phỏng lãi từ backend cho mở gói và rút trước hạn; bỏ hardcode 0,5%.
- [x] **Phase D** — admin dashboard, người dùng (khóa/mở khóa + lý do), nhật ký, layout tab quản trị.
- [x] **Phase E** — lọc sao kê (loại/ngăn/hướng/ngày/số tiền/từ khoá) + xuất CSV có xử lý cắt bớt.
- [x] **Phase F** — đăng xuất mọi thiết bị, nhãn `SavingsMaturityReminder`, nạp tiền ảo dev, poll lệnh rút PENDING/UNKNOWN, `formatDate` theo lịch.
- Kiểm chứng: `npx tsc --noEmit` sạch, `npm test` 24/24, `npm run build` thành công (18 route).
