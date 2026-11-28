"use client";
import Link from "next/link";
import { Busy } from "@/components/ui";
import { ResendVerification } from "@/components/ResendVerification";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const { login, user, ready } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);   // 403 EMAIL_NOT_VERIFIED (R76)
  const [blockedFor, setBlockedFor] = useState(0);                                // 429 + Retry-After
  useEffect(() => { if (ready && user) router.replace("/"); }, [ready, user, router]);   // đã đăng nhập thì không ở lại trang này
  useEffect(() => {
    if (blockedFor <= 0) return;
    const t = setTimeout(() => setBlockedFor((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [blockedFor]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    setBusy(true); setError(""); setUnverifiedEmail(null);
    try {
      await login(email, String(f.get("password")));
      router.replace("/");
    } catch (err) {
      if (!(err instanceof ApiError)) setError("Không kết nối được máy chủ");
      else if (err.status === 401) setError("Email hoặc mật khẩu chưa đúng");
      else if (err.status === 403 && err.code === "EMAIL_NOT_VERIFIED") setUnverifiedEmail(email);
      else if (err.status === 429) { setBlockedFor(err.retryAfter ?? 60); setError("Bạn đã nhập sai quá nhiều lần."); }
      else setError(err.message);
    } finally { setBusy(false); }
  }

  const blocked = blockedFor > 0;
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Đăng nhập Nvest</h1>
        <label className="block text-sm">Email
          <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-md border border-line px-3 py-2" />
        </label>
        <label className="block text-sm">Mật khẩu
          <input name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded-md border border-line px-3 py-2" />
        </label>
        <div className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="text-grow underline">Quên mật khẩu?</Link>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}{blocked && ` Thử lại sau ${blockedFor} giây.`}</p>}
        {unverifiedEmail && (
          <div role="alert" className="space-y-3 rounded-lg bg-sunbg p-3 text-sm text-[#5b3f00]">
            <p>Email <b className="break-all">{unverifiedEmail}</b> chưa được xác thực. Mở link trong thư chúng tôi đã gửi, hoặc gửi lại link mới.</p>
            <ResendVerification email={unverifiedEmail} />
          </div>
        )}
        <button disabled={busy || blocked} className="flex w-full items-center justify-center gap-2 rounded-md bg-ink py-2.5 font-medium text-white hover:bg-[#0b2422] disabled:opacity-60">
          <Busy on={busy}>{busy ? "Đang đăng nhập" : blocked ? `Thử lại sau ${blockedFor} giây` : "Đăng nhập"}</Busy>
        </button>
        <p className="text-sm text-muted">Chưa có tài khoản? <Link href="/register" className="text-grow underline">Đăng ký</Link></p>
      </form>
    </main>
  );
}
