"use client";
import Link from "next/link";
import { Busy, btnPrimary, input, ErrorNote } from "@/components/ui";
import { ResendVerification } from "@/components/ResendVerification";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { User, Mail, ShieldCheck, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { PasswordInput, PasswordStrengthMeter, getPasswordScore } from "@/components/PasswordField";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ fullName?: boolean; email?: boolean; password?: boolean }>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const fullNameError = touched.fullName && !fullName.trim() ? "Vui lòng nhập họ và tên." : "";
  const emailError = touched.email && !EMAIL_RE.test(email.trim()) ? "Vui lòng nhập đúng định dạng email." : "";
  const { score, byteOk } = getPasswordScore(password);
  const passwordError = touched.password && (password.length < 8 || !byteOk) ? "Mật khẩu phải từ 8 đến 72 ký tự." : "";

  useEffect(() => {
    if (ready && user) router.replace("/");
  }, [ready, user, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched({ fullName: true, email: true, password: true });
    if (!fullName.trim() || !EMAIL_RE.test(email.trim()) || password.length < 8 || !byteOk) return;

    setBusy(true);
    setErrors({});
    try {
      await api("/api/auth/register", { method: "POST", body: { fullName: fullName.trim(), email: email.trim(), password } });
      setRegisteredEmail(email.trim());
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {
          form: err.status === 409
            ? "Email này đã tồn tại trên hệ thống. Vui lòng đăng nhập hoặc dùng chức năng quên mật khẩu."
            : err.message
        });
      } else {
        setErrors({ form: "Không thể kết nối đến máy chủ. Vui lòng thử lại sau." });
      }
    } finally {
      setBusy(false);
    }
  }

  if (registeredEmail) {
    return (
      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
        <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-slate-900 p-12 flex-col justify-between text-white">
          <div className="relative z-10 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-primary text-white font-bold text-lg">N</div>
            <span className="text-xl font-bold tracking-tight">NVest</span>
          </div>
          <div className="relative z-10 space-y-6">
            <h1 className="text-4xl font-black leading-tight tracking-tight">Kích hoạt tài khoản <br /><span className="text-emerald-400">của bạn ngay.</span></h1>
            <p className="text-slate-400 text-base max-w-md italic">"Tiền tiết kiệm hôm nay là sự tự do của ngày mai."</p>
          </div>
          <div className="absolute -right-20 -top-20 size-96 rounded-full bg-primary/20 blur-3xl" />
        </div>

        <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 bg-slate-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md space-y-8 rounded-3xl bg-white p-8 sm:p-10 shadow-xl shadow-slate-200/60 border border-slate-100 text-center"
          >
            <div className="mx-auto size-16 rounded-full bg-emerald-50 text-emerald-500 grid place-items-center mb-4">
              <CheckCircle2 className="size-10" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kiểm tra hộp thư!</h1>
              <p className="text-sm text-slate-500 font-medium">
                Chúng tôi đã gửi link kích hoạt đến <b className="text-slate-900 break-all">{registeredEmail}</b>
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 text-xs text-slate-600 leading-relaxed text-left space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-slate-900">
                <Sparkles className="size-3.5 text-amber-500" /> Hướng dẫn xác thực:
              </p>
              <ul className="list-disc pl-4 space-y-1 font-medium">
                <li>Mở email và nhấp vào link kích hoạt (hiệu lực trong 24h).</li>
                <li>Kiểm tra mục Thư rác (Spam) nếu không thấy trong Hộp thư đến.</li>
                <li>Sau khi kích hoạt, bạn có thể đăng nhập ngay để bắt đầu tích lũy.</li>
              </ul>
            </div>

            <ResendVerification email={registeredEmail} initialWait={60} />

            <Link href="/login" className={cn(btnPrimary, "w-full py-3.5")}>
              Quay lại Đăng nhập
            </Link>
          </motion.div>
        </div>
      </main>
    );
  }

  const field = (name: string, label: string, icon: React.ReactNode, type = "text", hint?: string) => (
    <div className="space-y-1.5">
      <label className="text-xs font-bold uppercase tracking-wider text-slate-600">{label}</label>
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </div>
        <input
          name={name}
          type={type}
          required
          placeholder={label}
          className={cn(input, "pl-10 py-3", errors[name] && "border-red-300 bg-red-50/30")}
        />
      </div>
      {(errors[name] || hint) && (
        <span className={cn("mt-1 block text-[10px] font-bold uppercase tracking-wider", errors[name] ? "text-red-500" : "text-slate-400")}>
          {errors[name] ?? hint}
        </span>
      )}
    </div>
  );

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-slate-900 p-12 flex-col justify-between text-white">
        <div className="relative z-10 flex items-center gap-3">
          <Logo className="h-10 w-auto invert brightness-0" />
          <span className="text-xl font-bold tracking-tight">NVest</span>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl font-black leading-tight tracking-tight">Bắt đầu hành trình <br /><span className="text-emerald-400">tài chính thịnh vượng.</span></h1>
          <div className="space-y-4">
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
          <span>Xác thực SSL 256-bit chuẩn PCI DSS.</span>
        </div>

        <div className="absolute -right-20 -top-20 size-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 size-96 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Right Register Form */}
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
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Tạo tài khoản mới</h2>
            <p className="text-sm text-slate-500 font-medium">Chỉ mất 30 giây để bắt đầu tiết kiệm cùng NVest</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Họ và tên người dùng</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  name="fullName"
                  type="text"
                  required
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onBlur={() => setTouched(t => ({ ...t, fullName: true }))}
                  className={cn(input, "pl-10 py-3", fullNameError && "border-red-300 bg-red-50/30")}
                />
              </div>
              {fullNameError && <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mt-1">{fullNameError}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Địa chỉ Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched(t => ({ ...t, email: true }))}
                  className={cn(input, "pl-10 py-3", emailError && "border-red-300 bg-red-50/30")}
                />
              </div>
              {emailError ? (
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mt-1">{emailError}</p>
              ) : (
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Dùng để nhận mã kích hoạt tài khoản</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Thiết lập mật khẩu</label>
              <PasswordInput
                name="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, password: true }))}
                hasError={!!passwordError}
              />
              <PasswordStrengthMeter password={password} />
              {passwordError && <p className="text-[10px] font-bold uppercase tracking-wider text-red-500 mt-1">{passwordError}</p>}
            </div>

            {errors.form && <ErrorNote error={new Error(errors.form)} />}

            <button
              disabled={busy}
              className={cn(btnPrimary, "w-full py-3.5 text-base shadow-lg shadow-primary/25 mt-4")}
            >
              <Busy on={busy}>
                {busy ? "Đang xử lý đăng ký..." : <span className="flex items-center gap-2">Đăng ký tài khoản <ArrowRight className="size-4" /></span>}
              </Busy>
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 font-medium pt-4 border-t border-slate-100">
            Đã có tài khoản thành viên?{" "}
            <Link href="/login" className="font-bold text-primary hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </motion.div>
      </div>
    </main>
  );
}
