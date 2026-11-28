"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { Busy, btnDark } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true); setError("");
    try {
      // Backend luôn trả 204 để không tiết lộ email có tồn tại hay không (R79).
      await api("/api/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch {
      setError("Không kết nối được máy chủ. Kiểm tra kết nối rồi thử lại.");
    } finally { setBusy(false); }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Quên mật khẩu</h1>
        {sent ? (
          <div role="status" className="space-y-3 text-sm leading-relaxed">
            <p>Nếu email này đã đăng ký, chúng tôi đã gửi link đặt lại mật khẩu. Link có hiệu lực 30 phút.</p>
            <p className="text-xs text-muted">Không thấy thư? Kiểm tra mục thư rác, hoặc thử lại sau ít phút.</p>
            <Link href="/login" className={`${btnDark} w-full`}>Về trang đăng nhập</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-sm text-muted">Nhập email đã đăng ký, chúng tôi sẽ gửi link để đặt mật khẩu mới.</p>
            <label className="block text-sm">Email
              <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" />
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button disabled={busy} className={`${btnDark} w-full !py-2.5`}><Busy on={busy}>{busy ? "Đang gửi" : "Gửi link đặt lại"}</Busy></button>
            <p className="text-sm text-muted">Nhớ ra rồi? <Link href="/login" className="text-grow underline">Đăng nhập</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}
