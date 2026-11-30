"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { NotificationBell } from "@/components/NotificationBell";
import { TopProgress } from "@/components/TopProgress";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { LayoutDashboard, PiggyBank, Wallet, ArrowLeftRight, ShieldAlert, LogOut, User, Bell } from "lucide-react";

import { Logo } from "@/components/Logo";

const nav = [
  ["/", "Tổng quan", LayoutDashboard],
  ["/savings", "Tiết kiệm", PiggyBank],
  ["/wallet", "Ví", Wallet],
  ["/payments", "Nạp & Rút", ArrowLeftRight],
  ["/profile", "Tài khoản", User],
] as const;

const adminItem = ["/admin/dashboard", "Quản trị", ShieldAlert] as const;

const crumbs: Record<string, string> = {
  "/": "Tổng quan tài sản",
  "/savings": "Danh mục tiết kiệm",
  "/savings/new": "Mở gói tiết kiệm mới",
  "/wallet": "Ví điện tử & Số dư",
  "/payments": "Lịch sử Nạp & Rút tiền",
  "/notifications": "Trung tâm thông báo",
  "/profile": "Tài khoản & Bảo mật",
  "/admin/dashboard": "Quản trị hệ thống",
  "/admin/users": "Quản lý người dùng",
  "/admin/audit": "Nhật ký kiểm toán",
  "/admin/products": "Cấu hình gói tiết kiệm",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50" role="status" aria-label="Đang tải">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="size-8 text-primary" />
          <p className="text-sm font-medium text-slate-500">Đang tải nền tảng NVest...</p>
        </div>
      </div>
    );
  }

  const items = user.role === "ADMIN" ? [...nav, adminItem] : nav;
  const active = (href: string) =>
    href === "/" ? path === "/" : href === "/admin/dashboard" ? path.startsWith("/admin") : path.startsWith(href);
  const initials = user.fullName.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();

  return (
    <div className="mx-auto flex h-screen max-w-[1600px] flex-col md:flex-row bg-slate-50 text-slate-900 overflow-hidden">
      <TopProgress />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-white">Bỏ qua điều hướng</a>

      {/* Mobile Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 shadow-xs md:hidden">
        <Logo className="size-8" />
        <div className="flex items-center gap-3">
          <NotificationBell userId={user.id} />
          <button
            onClick={() => { logout(); router.replace("/login"); }}
            className="flex items-center gap-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            title="Đăng xuất"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-slate-200 bg-white p-6 md:flex md:w-64 md:flex-col shadow-xs">
        <div className="px-2 py-1 mb-8">
          <Logo className="h-9 w-auto" />
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Điều hướng chính">
          {items.map(([href, label, Icon]) => {
            const isActive = active(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-white shadow-md shadow-primary/20 font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className={`size-5 ${isActive ? "text-white" : "text-slate-500"}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-5">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="grid size-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white shadow-xs">
              {initials}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="flex flex-col gap-1 px-2">
            <button
              onClick={() => { logout(); router.replace("/login"); }}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors text-left w-full"
            >
              <LogOut className="size-4" /> Đăng xuất phiên này
            </button>
            <button
              onClick={() => { logout(true); router.replace("/login"); }}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors text-left w-full"
            >
              <ShieldAlert className="size-4" /> Đăng xuất mọi thiết bị
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main id="main" className="flex-1 space-y-6 p-4 pb-28 md:p-8 overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200/60 pb-4">
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-0.5">Trang chủ</p>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{crumbs[path] ?? "Nền tảng tiết kiệm"}</h2>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 shadow-xs text-xs font-medium text-slate-600">
              <span>📅</span>
              {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}
            </div>
            <NotificationBell userId={user.id} />
          </div>
        </div>

        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav aria-label="Điều hướng di động" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white/95 backdrop-blur-md px-3 py-2 md:hidden shadow-lg">
        {items.map(([href, label, Icon]) => {
          const isActive = active(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                isActive ? "text-primary font-bold bg-primary/5" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className={`size-5 ${isActive ? "text-primary" : "text-slate-500"}`} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
