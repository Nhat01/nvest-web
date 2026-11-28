# Deploy frontend `nvest-web`

## Trạng thái hiện tại

- **Frontend production**: <https://nvest-web.vercel.app>
- **Backend**: <https://savings-platform-gk01.onrender.com>
- **Proxy**: `/api/*` trên Vercel → backend Render (đã kiểm chứng qua header `X-Render-Origin-Server: Render`).
- **Auto deploy**: repo GitHub `Nhat01/nvest-web` đã nối với Vercel; push lên `main` là tự build.
- **Không cần biến môi trường**: `next.config.mjs` tự dùng backend Render khi chạy trên Vercel (`process.env.VERCEL`).

## Khuyến nghị: Vercel (Hobby, miễn phí)

Vercel là lựa chọn lý tưởng nhất cho Next.js 15:

- Không cần cấu hình build/start, tự nhận diện App Router.
- CDN + HTTPS miễn phí, không cold start cho trang tĩnh.
- Rewrite `/api/*` sang backend Render hoạt động sẵn.
- Preview deployment cho mỗi pull request.

Các lựa chọn khác:

| Nơi | Ưu | Nhược |
|---|---|---|
| **Vercel** | Tốt nhất cho Next.js, nhanh, free | Hobby giới hạn thời gian function (cold start backend có thể 504 lần đầu) |
| **Netlify** | Free, có Next.js runtime | Cấu hình plugin, ít mượt hơn Vercel |
| **Render** | Cùng nhà với backend | Web service free bị sleep, chậm hơn |
| **Cloudflare Pages** | CDN mạnh | Cần `@cloudflare/next-on-pages`/OpenNext, nhiều ràng buộc |

## 1. Deploy lên Vercel

### Cách A — qua dashboard (khuyến nghị)

1. Vào <https://vercel.com/new>, chọn **Import Git Repository**.
2. Chọn repo `Nhat01/nvest-web`.
3. Framework Preset: **Next.js** (mặc định). Root Directory: `./`.
4. Build Command: `npm run build`. Output: `.next` (mặc định).
5. Environment Variables (Production + Preview + Development):
   ```
   BACKEND_URL = https://savings-platform-gk01.onrender.com
   ```
   Biến này không bí mật. Nếu bỏ trống, `next.config.mjs` tự dùng backend Render khi chạy trên Vercel.
6. Bấm **Deploy**. Lấy domain dạng `https://nvest-web.vercel.app`.

### Cách B — qua CLI

```bash
cd "C:\My Project\nvest-web"
npx vercel login
npx vercel --prod
# Khi được hỏi, đặt env BACKEND_URL=https://savings-platform-gk01.onrender.com
```

## 2. Cấu hình backend Render (bắt buộc)

Trong **Render → savings-platform → Environment**, đặt các biến sau rồi **Save + Manual Deploy**:

```
NVEST_CHECKOUT_BASE_URL=https://savings-platform-gk01.onrender.com
NVEST_VERIFICATION_LINK=https://nvest-web.vercel.app/verify-email?token=
NVEST_RESET_LINK=https://nvest-web.vercel.app/reset-password?token=
NVEST_CORS_ALLOWED_ORIGINS=https://nvest-web.vercel.app
```

- `NVEST_CHECKOUT_BASE_URL` **phải trỏ về chính backend**, không phải domain Vercel. Backend tự phục vụ trang cổng giả công khai tại `/mock-gateway/pay/{orderCode}` (không cần profile `dev`). Trang Next `(app)/mock-gateway/...` chỉ dùng được khi backend chạy profile `dev` (endpoint `/api/dev/...`), nên không dùng trên production.
- `NVEST_VERIFICATION_LINK` / `NVEST_RESET_LINK`: nếu để mặc định, email sẽ link về `localhost:3000`, người dùng thật không xác thực được.
- `NVEST_CORS_ALLOWED_ORIGINS`: không bắt buộc khi dùng proxy `/api`, nhưng nên đặt để gọi trực tiếp cũng được.
- Nếu demo bằng cổng giả: `NVEST_PAYMENT_PROVIDER=mock` (mặc định). Với VNPay: điền `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `NVEST_VNPAY_RETURN_URL`.
- Để đăng ký tài khoản hoạt động, cần bật gửi mail: `NVEST_MAIL_ENABLED=true`, `NVEST_MAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `NVEST_MAIL_FROM` (sender đã xác minh trong Brevo). Nếu tắt mail, tài khoản mới sẽ không nhận được link xác thực và không đăng nhập được (R76).

## 3. Kiểm tra sau deploy

1. `https://nvest-web.vercel.app/api/savings/products` → **401** là đúng (Spring Security chặn vì chưa đăng nhập; response có header `X-Render-Origin-Server: Render`). Nếu **404** nghĩa là rewrite/proxy sai.
2. Đăng ký → mở email → link xác thực phải trỏ về `https://nvest-web.vercel.app/verify-email?token=...`.
3. Quên mật khẩu → link reset phải trỏ về `https://nvest-web.vercel.app/reset-password?token=...`.
4. Nạp tiền → `checkoutUrl` phải là `https://savings-platform-gk01.onrender.com/mock-gateway/pay/...` (backend tự phục vụ trang cổng giả).
5. Đăng nhập admin → `/admin/dashboard` tải được số liệu.

## 4. Lưu ý cold start của Render free

Render free sleep sau ~15 phút không có request. Request đầu tiên có thể mất 30–60 giây; Vercel Hobby có thể trả 504 trước khi backend tỉnh.

Cách giảm:

- Repo đã có `.github/workflows/keep-alive.yml`, tự ping `/actuator/health` mỗi 10 phút (GitHub Actions miễn phí cho repo public). Có thể chạy tay ở tab **Actions → keep-alive → Run workflow**.
- Hoặc dùng UptimeRobot ping cùng URL mỗi 10–14 phút.
- Hoặc nâng Render lên gói trả phí.
- Hoặc gọi thẳng backend từ trình duyệt bằng `NEXT_PUBLIC_API_URL` + CORS (cần sửa `src/lib/api.ts` và cấu hình CORS), đổi lại được bỏ giới hạn proxy của Vercel.

## 5. Biến môi trường local

Tạo `.env.local` khi chạy local:

```
BACKEND_URL=http://localhost:8080
```

Không commit `.env.local` (đã nằm trong `.gitignore`).
