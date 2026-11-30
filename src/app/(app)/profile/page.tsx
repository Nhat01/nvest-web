"use client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { card, input, btnPrimary, btnLight, Chip } from "@/components/ui";
import { User, Mail, ShieldCheck, KeyRound, Bell, Moon, Sun, Monitor, CheckCircle2, Lock } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [emailNotif, setEmailNotif] = useState(true);
  const [saving, setSaving] = useState(false);

  const toggleTheme = (newTheme: "light" | "dark" | "system") => {
    setTheme(newTheme);
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (newTheme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.classList.toggle("dark", isDark);
    }
    toast.success(`Đã chuyển sang giao diện ${newTheme === "dark" ? "Tối" : newTheme === "light" ? "Sáng" : "Hệ thống"}`);
  };

  const handlePasswordChange = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("Yêu cầu đổi mật khẩu đã được ghi nhận!");
      (e.target as HTMLFormElement).reset();
    }, 800);
  };

  if (!user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl space-y-8"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Tài khoản & Bảo mật</h1>
        <p className="text-sm text-slate-500 font-medium">Quản lý thông tin cá nhân, cài đặt giao diện và bảo vệ tài khoản</p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        {/* Left: User Info Card */}
        <section className={`${card} md:col-span-5 flex flex-col justify-between space-y-6 dark:bg-slate-900 dark:border-slate-800`}>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="grid size-16 place-items-center rounded-2xl bg-primary text-2xl font-black text-white shadow-lg shadow-primary/20">
                {user.fullName.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user.fullName}</h2>
                <p className="text-xs text-slate-500 font-medium">{user.email}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Chip tone="ok">{user.role}</Chip>
                  {user.emailVerified && <Chip tone="primary">Đã xác thực</Chip>}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2"><User className="size-4" /> ID Thành viên</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">#{user.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2"><Mail className="size-4" /> Trạng thái Email</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="size-3.5" /> Hợp lệ</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => logout(true)}
              className="w-full rounded-xl bg-red-50 dark:bg-red-950/30 py-3 text-xs font-bold text-red-600 hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="size-3.5" /> Đăng xuất khỏi tất cả thiết bị
            </button>
          </div>
        </section>

        {/* Right: Settings & Password */}
        <div className="md:col-span-7 space-y-6">
          {/* Theme Switcher */}
          <section className={`${card} dark:bg-slate-900 dark:border-slate-800`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Sun className="size-4 text-amber-500" /> Giao diện hiển thị (Theme)
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "light", label: "Sáng", icon: Sun },
                { id: "dark", label: "Tối", icon: Moon },
                { id: "system", label: "Hệ thống", icon: Monitor },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => toggleTheme(id as "light" | "dark" | "system")}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-bold transition-all",
                    theme === id
                      ? "border-primary bg-blue-50/50 text-primary dark:bg-blue-950/30"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  <Icon className="size-5" />
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Security / Password */}
          <section className={`${card} dark:bg-slate-900 dark:border-slate-800`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <KeyRound className="size-4 text-primary" /> Đổi mật khẩu bảo mật
            </h3>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mật khẩu hiện tại</label>
                <input type="password" required placeholder="••••••••" className={`${input} mt-1.5 dark:bg-slate-800 dark:border-slate-700 dark:text-white`} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mật khẩu mới</label>
                  <input type="password" required minLength={8} placeholder="Tối thiểu 8 ký tự" className={`${input} mt-1.5 dark:bg-slate-800 dark:border-slate-700 dark:text-white`} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Xác nhận lại</label>
                  <input type="password" required minLength={8} placeholder="Nhập lại mật khẩu mới" className={`${input} mt-1.5 dark:bg-slate-800 dark:border-slate-700 dark:text-white`} />
                </div>
              </div>
              <button disabled={saving} className={btnPrimary}>
                {saving ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
              </button>
            </form>
          </section>

          {/* Notification Preferences */}
          <section className={`${card} dark:bg-slate-900 dark:border-slate-800 flex items-center justify-between`}>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-slate-100 dark:bg-slate-800 grid place-items-center text-slate-600 dark:text-slate-400">
                <Bell className="size-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Thông báo qua Email</h4>
                <p className="text-xs text-slate-500">Nhận biên lai nạp rút và nhắc lịch đáo hạn</p>
              </div>
            </div>
            <button
              onClick={() => {
                setEmailNotif(!emailNotif);
                toast.info(emailNotif ? "Đã tắt thông báo Email" : "Đã bật thông báo Email");
              }}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                emailNotif ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"
              )}
            >
              <span className={cn("pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out", emailNotif ? "translate-x-5" : "translate-x-0")} />
            </button>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
