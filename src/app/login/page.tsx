"use client";
import Link from "next/link";
import { Busy, btnPrimary, input, ErrorNote } from "@/components/ui";
import { ResendVerification } from "@/components/ResendVerification";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Mail, ShieldCheck, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { PasswordInput } from "@/components/PasswordField";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login, user, ready } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [blockedFor, setBlockedFor] = useState(0);

  const emailError = touched.email && !EMAIL_RE.test(email.trim())
    ? "Vui lòng nhập đúng định dạng email."
    : "";
  const passwordError = touched.password && password.length < 1
    ? "Vui lòng nhập mật khẩu."
    : "";

  useEffect(() => {
    if (ready && user) router.replace("/");
  }, [ready, user, router]);

  useEffect(() => {
    if (blockedFor <= 0) return;
    const t = setTimeout(() => setBlockedFor((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [blockedFor]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail) || !password) return;

    setBusy(true);
    setError("");
    setUnverifiedEmail(null);
    try {
      await login(trimmedEmail, password);
      router.replace("/");
    } catch (err) {
      if (!(err instanceof ApiError)) setError("Không kết nối được máy chủ.");
      else if (err.status === 401) setError("Email hoặc mật khẩu chưa chính xác.");
      else if (err.status === 403 && err.code === "EMAIL_NOT_VERIFIED") setUnverifiedEmail(trimmedEmail);
      else if (err.status === 429) {
        setBlockedFor(err.retryAfter ?? 60);
        setError("Bạn đã nhập sai quá nhiều lần.");
      } else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const blocked = blockedFor > 0;

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-slate-900 p-12 flex-col justify-between text-white">
        <div className="relative z-10 flex items-center gap-3">
          <Logo className="h-10 w-auto invert brightness-0" />
          <span className="text-xl font-bold tracking-tight">NVest</span>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md border border-white/5">
            <Sparkles className="size-3.5" /> Nền tảng tiết kiệm thông minh 4.0
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight">
            Tích lũy thông minh, <br />
            <span className="text-emerald-400">Tăng trưởng bền vững.</span>
          </h1>
          <div className="space-y-4 max-w-md">
            <div className="flex items-center gap-3 text-slate-300 font-medium">
              <CheckCircle2 className="size-5 text-emerald-400" /> <span>Lãi suất tiết kiệm cạnh tranh nhất</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300 font-medium">
              <CheckCircle2 className="size-5 text-emerald-400" /> <span>Nạp rút tức thì, minh bạch 24/7</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300 font-medium">
              <CheckCircle2 className="size-5 text-emerald-400" /> <span>Bảo mật chuẩn ngân hàng thế giới</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400 font-medium pt-8 border-t border-white/10">
          <ShieldCheck className="size-4 text-emerald-400" />
          <span>© 2026 NVest Platform. Xác thực chuẩn PCI DSS.</span>
        </div>

        {/* Decorative Background */}
        <div className="absolute -right-20 -top-20 size-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 size-96 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 bg-slate-50">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y-8 rounded-3xl bg-white p-8 sm:p-10 shadow-xl shadow-slate-200/60 border border-slate-100"
        >
          <div className="space-y-2 text-center lg:text-left">
            <div className="lg:hidden flex justify-center lg:justify-start mb-6">
              <Logo className="h-10 w-auto" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Chào mừng trở lại</h2>
            <p className="text-sm text-slate-500 font-medium">Đăng nhập vào tài khoản NVest của bạn để tiếp tục</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Địa chỉ Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched(t => ({ ...t, email: true }))}
                  className={cn(
                    input,
                    "pl-10 py-3",
                    emailError && "border-red-300 bg-red-50/30 focus:border-red-400 focus:ring-red-200"
                  )}
                />
              </div>
              {emailError && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mt-1">{emailError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Mật khẩu</label>
                <Link href="/forgot-password" className="text-xs font-bold text-primary hover:underline">
                  Quên mật khẩu?
                </Link>
              </div>
              <PasswordInput
                name="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, password: true }))}
                hasError={!!passwordError}
              />
              {passwordError && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mt-1">{passwordError}</p>
              )}
            </div>

            {error && (
              <ErrorNote error={new Error(`${error}${blocked ? ` Thử lại sau ${blockedFor} giây.` : ""}`)} />
            )}

            {unverifiedEmail && (
              <div role="alert" className="space-y-3 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
                <p>Email <b className="break-all">{unverifiedEmail}</b> chưa được xác thực. Vui lòng kiểm tra hộp thư hoặc yêu cầu gửi lại link kích hoạt.</p>
                <ResendVerification email={unverifiedEmail} />
              </div>
            )}

            <button
              disabled={busy || blocked}
              className={cn(btnPrimary, "w-full py-3.5 text-base shadow-lg shadow-primary/25")}
            >
              <Busy on={busy}>
                {busy ? "Đang xác thực..." : blocked ? `Thử lại sau ${blockedFor}s` : (
                  <span className="flex items-center gap-2">Đăng nhập <ArrowRight className="size-4" /></span>
                )}
              </Busy>
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 font-medium pt-2 border-t border-slate-100">
            Chưa có tài khoản NVest?{" "}
            <Link href="/register" className="font-bold text-primary hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}
