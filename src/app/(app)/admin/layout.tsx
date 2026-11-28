"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Chip } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const tabs = [
  ["/admin/dashboard", "Tổng quan"],
  ["/admin/users", "Người dùng"],
  ["/admin/audit", "Nhật ký"],
  ["/admin/products", "Sản phẩm"],
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const isAdmin = user?.role === "ADMIN";
  useEffect(() => { if (user && !isAdmin) router.replace("/"); }, [user, isAdmin, router]);
  if (!isAdmin) return <p className="text-muted">Trang này chỉ dành cho quản trị viên.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-1 text-2xl font-semibold">Quản trị</h1>
        <Chip>Quản trị viên</Chip>
        <nav className="flex flex-wrap gap-1 rounded-lg bg-wash p-1" aria-label="Quản trị">
          {tabs.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${path === href ? "bg-surface font-semibold" : "text-muted hover:text-ink"}`}>{label}</Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
