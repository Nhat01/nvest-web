"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Busy, Spinner, btnDark } from "@/components/ui";

/** BCrypt chỉ xét 72 byte đầu; backend cũng chặn theo byte (R61). */
const byteLength = (s: string) => new TextEncoder().encode(s).length;

function ResetPasswordInner() {
  const token = useSearchParams().get("token");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    const confirm = String(f.get("confirm") ?? "");
    if (password.length < 8 || password.length > 72 || byteLength(password) > 72) {
      setError("Mật khẩu phải từ 8 đến 72 ký tự (và không quá 72 byte UTF-8).");
      return;
    }
    if (password !== confirm) { setError("Hai lần nhập mật khẩu chưa khớp."); return; }
    setBusy(true); setError("");
    try {
      await api("/api/auth/reset-password", { method: "POST", body: { token, newPassword: password } });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 400
        ? "Link đặt lại không hợp lệ, đã hết hạn hoặc đã được dùng. Hãy yêu cầu link mới."
        : err instanceof ApiError ? err.message : "Không kết nối được máy chủ.");
    } finally { setBusy(false); }
  }

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="w-full max-w-sm space-y-3 rounded-xl border border-line bg-surface p-6">
          <h1 className="text-2xl font-semibold">Đặt lại mật khẩu</h1>
          <p role="alert" className="text-sm text-danger">Link không hợp lệ: thiếu mã đặt lại.</p>
          <Link href="/forgot-password" className={`${btnDark} w-full`}>Yêu cầu link mới</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Đặt lại mật khẩu</h1>
        {done ? (
          <div role="status" className="space-y-3 text-sm leading-relaxed">
            <p>Mật khẩu đã được đổi. Đăng nhập bằng mật khẩu mới để tiếp tục.</p>
            <Link href="/login" className={`${btnDark} w-full`}>Đăng nhập</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block text-sm">Mật khẩu mới
              <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="mt-1 w-full rounded-md border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">Nhập lại mật khẩu
              <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="mt-1 w-full rounded-md border border-line px-3 py-2" />
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button disabled={busy} className={`${btnDark} w-full !py-2.5`}><Busy on={busy}>{busy ? "Đang lưu" : "Đặt lại mật khẩu"}</Busy></button>
            <p className="text-sm text-muted"><Link href="/login" className="text-grow underline">Về trang đăng nhập</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center px-4"><Spinner className="size-6 text-grow" /></main>}>
      <ResetPasswordInner />
    </Suspense>
  );
}
