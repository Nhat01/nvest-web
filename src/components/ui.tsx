import type { PaymentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import React from "react";

// Core Styling Tokens (Modern Fintech Design System)
export const card = "rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md";
export const input = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all";
export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover focus-visible:outline-primary disabled:opacity-50 transition-all cursor-pointer";
export const btnDark = "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50 transition-all cursor-pointer";
export const btnLight = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer";

// Table Tokens
export const th = "pb-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100";
export const td = "border-b border-slate-50 py-3.5 pr-4 text-sm text-slate-700 num";

// Status Badge / Chip
export function Chip({ tone = "neutral", children, className }: { tone?: "ok" | "wait" | "neutral" | "bad" | "primary"; children: React.ReactNode; className?: string }) {
  const styles = {
    ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
    wait: "bg-amber-50 text-amber-700 border-amber-200",
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    bad: "bg-red-50 text-red-700 border-red-200",
    primary: "bg-blue-50 text-blue-700 border-blue-200",
  }[tone];

  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", styles, className)}>
      {children}
    </span>
  );
}

export const paymentTone = (s: PaymentStatus) => (s === "SUCCEEDED" ? "ok" : s === "FAILED" ? "bad" : "wait");

// Progress Bar
export function Bar({ pct, h = "h-2", color = "bg-primary" }: { pct: number; h?: string; color?: string }) {
  return (
    <div className={cn(h, "w-full overflow-hidden rounded-full bg-slate-100")} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full transition-all duration-500 ease-out rounded-full", color)} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

// High-End KPI Card
export function Kpi({ label, value, sub, tone, icon }: { label: string; value: React.ReactNode; sub?: string; tone?: "grow" | "primary"; icon?: React.ReactNode }) {
  return (
    <div className={cn(card, "flex-1 !p-5 flex flex-col justify-between")}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        {icon && <div className="rounded-lg bg-slate-50 p-2 text-slate-600">{icon}</div>}
      </div>
      <div className="my-2">
        <p className={cn("num text-2xl font-bold tracking-tight", tone === "grow" ? "text-emerald-600" : tone === "primary" ? "text-primary" : "text-slate-900")}>
          {value}
        </p>
      </div>
      {sub && <p className="text-xs font-medium text-slate-500">{sub}</p>}
    </div>
  );
}

export function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between border-t border-slate-100 py-3 text-sm">
      <span className="text-slate-500 font-medium">{label}</span>
      <b className={cn("num font-semibold", highlight ? "text-emerald-600" : "text-slate-900")}>{value}</b>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 flex items-center gap-2">
      <span>⚠️</span>
      <span>{error instanceof Error ? error.message : "Có lỗi xảy ra, vui lòng thử lại."}</span>
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />;
}

export const Busy = ({ on, children }: { on: boolean; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-2">
    {on && <Spinner />}
    {children}
  </span>
);

export const Skeleton = ({ className = "" }: { className?: string }) => (
  <span aria-hidden="true" className={cn("block animate-pulse rounded-lg bg-slate-200/70", className)} />
);

export function TableSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Đang tải" className="space-y-3 py-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Đang tải" className="space-y-6">
      <div className="flex gap-4">
        <Skeleton className="h-36 flex-1 rounded-2xl" />
        <Skeleton className="h-36 flex-1 rounded-2xl" />
        <Skeleton className="h-36 flex-1 rounded-2xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
