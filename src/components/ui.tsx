import type { PaymentStatus } from "@/lib/types";

export const card = "rounded-xl border border-line bg-surface p-5";
export const input = "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-base";
export const btnDark = "inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0b2422] disabled:opacity-50";
export const btnLight = "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-medium hover:bg-wash";
export const th = "pb-2.5 pr-2 text-left text-xs font-medium text-muted";
export const td = "border-t border-line py-3 pr-2 text-sm num";

export function Chip({ tone = "neutral", children }: { tone?: "ok" | "wait" | "neutral" | "bad"; children: React.ReactNode }) {
  const t = { ok: "bg-okbg text-[#17614e]", wait: "bg-sunbg text-[#7a5200]", neutral: "bg-wash text-ink", bad: "bg-[#f6dcd9] text-danger" }[tone];
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}
export const paymentTone = (s: PaymentStatus) => (s === "SUCCEEDED" ? "ok" : s === "FAILED" ? "bad" : "wait");

export function Bar({ pct, h = "h-2" }: { pct: number; h?: string }) {
  return (
    <div className={`${h} overflow-hidden rounded-full bg-line`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-sun" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: string; tone?: "grow" }) {
  return (
    <div className={`${card} flex-1 !p-4`}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className={`num my-1 text-2xl font-semibold ${tone === "grow" ? "text-grow" : ""}`}>{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between border-t border-line py-2 text-sm"><span className="text-muted">{label}</span><b className="num font-semibold">{value}</b></div>;
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="text-sm text-danger">{error instanceof Error ? error.message : "Có lỗi xảy ra"}</p>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}
/** Hiện vòng xoay trước nội dung nút khi đang xử lý. */
export const Busy = ({ on, children }: { on: boolean; children: React.ReactNode }) => <>{on && <Spinner />}{children}</>;
export const Skeleton = ({ className = "" }: { className?: string }) => <span aria-hidden="true" className={`block animate-pulse rounded bg-line ${className}`} />;
export function TableSkeleton({ rows = 3 }: { rows?: number }) {
  return <div role="status" aria-label="Đang tải" className="space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>;
}
export function PageSkeleton() {
  return <div role="status" aria-label="Đang tải" className="space-y-4"><Skeleton className="h-4 w-40" /><Skeleton className="h-10 w-72" /><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div>;
}
