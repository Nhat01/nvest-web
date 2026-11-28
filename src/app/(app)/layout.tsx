"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { NotificationBell } from "@/components/NotificationBell";
import { TopProgress } from "@/components/TopProgress";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const I = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={d} /></svg>;
const nav = [
  ["/", "Tổng quan", "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"],
  ["/savings", "Tiết kiệm", "M4 18V9l8-5 8 5v9zM9 18v-5h6v5"],
  ["/wallet", "Ví", "M3 6h18v13H3zM16 12h5"],
  ["/payments", "Nạp và rút", "M7 4v14m0 0l-3-3m3 3l3-3M17 20V6m0 0l-3 3m3-3l3 3"],
] as const;
const adminItem = ["/admin/dashboard", "Quản trị", "M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"] as const;
const crumbs: Record<string, string> = {
  "/": "Tổng quan", "/savings": "Tiết kiệm", "/savings/new": "Tiết kiệm / Mở gói mới", "/wallet": "Ví",
  "/payments": "Nạp và rút", "/notifications": "Thông báo",
  "/admin/dashboard": "Quản trị / Tổng quan", "/admin/users": "Quản trị / Người dùng",
  "/admin/audit": "Quản trị / Nhật ký", "/admin/products": "Quản trị / Sản phẩm",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready || !user) return <div className="grid min-h-screen place-items-center" role="status" aria-label="Đang tải"><Spinner className="size-6 text-grow" /></div>;
  const items = user.role === "ADMIN" ? [...nav, adminItem] : nav;
  const active = (href: string) =>
    href === "/" ? path === "/" : href === "/admin/dashboard" ? path.startsWith("/admin") : path.startsWith(href);
  const initials = user.fullName.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase();

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col md:flex-row">
      <TopProgress />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white">Bỏ qua điều hướng</a>
      <header className="flex items-center justify-between border-b border-line bg-surface px-5 py-3.5 md:hidden">
        <strong className="text-xl">Nvest</strong>
        <NotificationBell userId={user.id} />
        <button onClick={() => { logout(); router.replace("/login"); }} className="flex items-center gap-2 text-sm text-muted">
          <span className="grid size-8 place-items-center rounded-full bg-ink text-xs font-semibold text-white">{initials}</span>Đăng xuất</button>
      </header>
      <aside className="hidden items-stretch gap-6 border-r border-line bg-surface p-5 md:flex md:w-60 md:flex-col">
        <strong className="px-3 text-xl">Nvest</strong>
        <nav className="flex flex-col gap-1" aria-label="Điều hướng chính">
          {items.map(([href, label, d]) => (
            <Link key={href} href={href} className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm ${active(href) ? "bg-wash font-semibold" : "text-muted hover:text-ink"}`}>{I(d)}{label}</Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 px-3">
          <div className="grid size-9 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{initials}</div>
          <div className="text-[13px] leading-snug"><b className="font-semibold">{user.fullName}</b><br />
            <button onClick={() => { logout(); router.replace("/login"); }} className="text-muted underline">Đăng xuất</button>
            <br /><button onClick={() => { logout(true); router.replace("/login"); }} className="text-muted underline">Mọi thiết bị</button></div>
        </div>
      </aside>
      <main id="main" className="flex-1 space-y-5 p-4 pb-24 md:p-8">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>{crumbs[path] ?? "Tiết kiệm / Chi tiết gói"}</span>
          <span className="flex items-center gap-4"><NotificationBell userId={user.id} /><span>{new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}</span></span>
        </div>
        {children}
      </main>
      <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface px-2 pb-3 pt-2 md:hidden">
        {items.map(([href, label, d]) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 text-[11px] ${active(href) ? "font-semibold text-ink" : "text-muted"}`}>{I(d)}{label}</Link>
        ))}
      </nav>
    </div>
  );
}
