"use client";
import Link from "next/link";
import { Busy } from "@/components/ui";
import { ResendVerification } from "@/components/ResendVerification";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  useEffect(() => { if (ready && user) router.replace("/"); }, [ready, user, router]);   // đã đăng nhập thì không ở lại trang này

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true); setErrors({});
    try {
      // R75, R76: tài khoản mới CHƯA xác thực email nên chưa đăng nhập được. Không gọi login ở đây.
      await api("/api/auth/register", { method: "POST", body: f });
      setRegisteredEmail(f.email.trim());
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fields ?? { form: err.status === 409 ? "Email này đã được đăng ký. Nếu đó là email của bạn, hãy đăng nhập hoặc dùng chức năng quên mật khẩu." : err.message });
      else setErrors({ form: "Không kết nối được máy chủ" });
    } finally { setBusy(false); }
  }

  if (registeredEmail) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
          <h1 className="text-2xl font-semibold">Kiểm tra email của bạn</h1>
          <p role="status" className="text-sm leading-relaxed">
            Chúng tôi đã gửi link xác thực tới <b className="break-all">{registeredEmail}</b>. Mở link trong thư (có hiệu lực 24 giờ) để kích hoạt tài khoản, sau đó đăng nhập.
          </p>
          <p className="text-xs text-muted">Không thấy thư? Kiểm tra mục thư rác, hoặc gửi lại bên dưới.</p>
          <ResendVerification email={registeredEmail} initialWait={60} />
          <Link href="/login" className="block text-center text-sm text-grow underline">Đến trang đăng nhập</Link>
        </div>
      </main>
    );
  }

  const field = (name: string, label: string, type = "text", hint?: string) => (
    <label className="block text-sm">{label}
      <input name={name} type={type} required className="mt-1 w-full rounded-md border border-line px-3 py-2" />
      {(errors[name] || hint) && <span className={`mt-1 block text-xs ${errors[name] ? "text-danger" : "text-muted"}`}>{errors[name] ?? hint}</span>}
    </label>
  );

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Tạo tài khoản</h1>
        {field("fullName", "Họ và tên")}
        {field("email", "Email", "email", "Link xác thực sẽ được gửi tới email này")}
        {field("password", "Mật khẩu", "password", "Từ 8 đến 72 ký tự")}
        {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-md bg-ink py-2.5 font-medium text-white hover:bg-[#0b2422] disabled:opacity-60">
          <Busy on={busy}>{busy ? "Đang tạo" : "Tạo tài khoản"}</Busy>
        </button>
        <p className="text-sm text-muted">Đã có tài khoản? <Link href="/login" className="text-grow underline">Đăng nhập</Link></p>
      </form>
    </main>
  );
}
